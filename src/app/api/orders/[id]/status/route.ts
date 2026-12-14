import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { orderStatusUpdateSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { ORDER_CHANNEL_LABELS, toNumber } from "@/lib/format";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = orderStatusUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Estado inválido" },
        { status: 400 }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const existing = await tx.order.findUnique({
        where: { id },
        include: { customer: true, financialTransaction: true },
      });

      if (!existing) throw new Error("NOT_FOUND");

      const nextStatus = parsed.data.status;
      const shouldSetPaid =
        (nextStatus === "PAID" ||
          nextStatus === "IN_FERMENTATION" ||
          nextStatus === "BAKED" ||
          nextStatus === "DELIVERED") &&
        !existing.paidAt &&
        nextStatus === "PAID";

      const order = await tx.order.update({
        where: { id },
        data: {
          status: nextStatus,
          paymentMethod:
            parsed.data.paymentMethod !== undefined
              ? parsed.data.paymentMethod
              : undefined,
          paidAt:
            nextStatus === "CANCELLED"
              ? null
              : shouldSetPaid
              ? new Date()
              : undefined,
        },
      });

      const orderTotal = toNumber(existing.total);
      const channelLabel =
        ORDER_CHANNEL_LABELS[existing.channel] ?? existing.channel;

      if (nextStatus === "CANCELLED") {
        // Si el pedido se cancela, eliminar su ingreso automático de Finanzas
        if (existing.financialTransaction) {
          await tx.financialTransaction.delete({
            where: { id: existing.financialTransaction.id },
          });
        }
      } else if (orderTotal > 0) {
        if (!existing.financialTransaction) {
          await tx.financialTransaction.create({
            data: {
              type: "INCOME",
              category: "BREAD_SALES",
              description: `Pedido ${existing.orderNumber} (${channelLabel}) - ${existing.customer.name}`,
              amount: orderTotal,
              transactionDate: new Date(),
              paymentMethod:
                parsed.data.paymentMethod ?? existing.paymentMethod ?? null,
              orderId: existing.id,
              supplierOrPayer: existing.customer.name,
              invoiceReference: existing.orderNumber,
              createdById: auth.session.userId,
            },
          });
        } else if (parsed.data.paymentMethod !== undefined) {
          await tx.financialTransaction.update({
            where: { id: existing.financialTransaction.id },
            data: { paymentMethod: parsed.data.paymentMethod },
          });
        }
      }

      return order;
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "STATUS_CHANGE",
      entity: "Order",
      entityId: id,
      summary: `Cambió estado del pedido ${updated.orderNumber} a ${updated.status} (Finanzas sincronizado)`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ order: updated });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_FOUND") {
      return NextResponse.json(
        { error: "Pedido no encontrado." },
        { status: 404 }
      );
    }
    console.error("[PATCH /api/orders/[id]/status]", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el estado del pedido." },
      { status: 500 }
    );
  }
}
