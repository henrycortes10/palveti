import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { productionBatchStatusSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = productionBatchStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Estado inválido" },
        { status: 400 }
      );
    }

    const updated = await prisma.productionBatch.update({
      where: { id },
      data: {
        status: parsed.data.status,
        notes: parsed.data.notes !== undefined ? parsed.data.notes : undefined,
      },
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "STATUS_CHANGE",
      entity: "ProductionBatch",
      entityId: id,
      summary: `Actualizó estado del lote ${updated.code} a ${updated.status}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ batch: updated });
  } catch (error) {
    console.error("[PATCH /api/production/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el lote." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const batch = await prisma.productionBatch.findUnique({ where: { id } });
    if (!batch) {
      return NextResponse.json({ error: "Lote no encontrado." }, { status: 404 });
    }

    if (batch.inventoryDeducted) {
      return NextResponse.json(
        {
          error:
            "Este lote ya descontó inventario. Cámbialo a estado Cancelado en lugar de eliminarlo.",
        },
        { status: 400 }
      );
    }

    await prisma.productionBatch.delete({ where: { id } });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "DELETE",
      entity: "ProductionBatch",
      entityId: id,
      summary: `Eliminó lote borrador ${batch.code} - ${batch.name}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[DELETE /api/production/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el lote." },
      { status: 500 }
    );
  }
}
