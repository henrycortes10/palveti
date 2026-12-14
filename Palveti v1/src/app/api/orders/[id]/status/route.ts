import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { orderStatusUpdateSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { toNumber } from "@/lib/format";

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
        (nextStatus === "PAID" || parsed.data.recordIncome);

      const order = await tx.order.update({
        where: { id },
        data: {
          status: nextStatus,
          paymentMethod:
            parsed.data.paymentMethod !== undefined
              ? parsed.data.paymentMethod
              : undefined,
          paidAt: shouldSetPaid ? new Date() : undefined,
        },
      });

      const orderTotal = toNumber(existing.total);
      if (
        (nextStatus === "PAID" || parsed.data.recordIncome) &&
        !existing.financialTransaction &&
        orderTotal > 0
      ) {
        await tx.financialTransaction.create({
          data: {
            type: "INCOME",
            category: "BREAD_SALES",
            description: `Pago pedido ${existing.orderNumber} - ${existing.customer.name}`,
            amount: orderTotal,
            transactionDate: new Date(),
            paymentMethod:
              parsed.data.paymentMethod ?? existing.paymentMethod ?? null,
            orderId: existing.id,
            supplierOrPayer: existing.customer.name,
            createdById: auth.session.userId,
          },
        });
      }

      return order;
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "STATUS_CHANGE",
      entity: "Order",
      entityId: id,
      summary: `Cambió estado del pedido ${updated.orderNumber} a ${updated.status}`,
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
