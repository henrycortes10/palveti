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
    const tx = await prisma.financialTransaction.delete({ where: { id } });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "DELETE",
      entity: "FinancialTransaction",
      entityId: id,
      summary: `Eliminó movimiento financiero: ${tx.description}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[DELETE /api/finance/transactions/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el movimiento." },
      { status: 500 }
    );
  }
}
