import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
    }

    await prisma.$transaction(async (tx) => {
      await tx.financialTransaction.deleteMany({ where: { orderId: id } });
      await tx.order.delete({ where: { id } });
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "DELETE",
      entity: "Order",
      entityId: id,
      summary: `Eliminó pedido ${order.orderNumber} y su movimiento financiero asociado`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[DELETE /api/orders/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el pedido." },
      { status: 500 }
    );
  }
}
