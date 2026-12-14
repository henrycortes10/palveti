import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { fermentationLogSchema } from "@/lib/validations";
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
    const parsed = fermentationLogSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    const updated = await prisma.fermentationLog.update({
      where: { id },
      data: {
        ...parsed.data,
        recipeId:
          parsed.data.recipeId === "" ? null : parsed.data.recipeId,
        logDate: parsed.data.logDate
          ? new Date(parsed.data.logDate)
          : undefined,
      },
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "UPDATE",
      entity: "FermentationLog",
      entityId: id,
      summary: `Actualizó bitácora de fermentación (${id})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ log: updated });
  } catch (error) {
    console.error("[PATCH /api/fermentation/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la bitácora." },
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
    await prisma.fermentationLog.delete({ where: { id } });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "DELETE",
      entity: "FermentationLog",
      entityId: id,
      summary: `Eliminó registro de bitácora (${id})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[DELETE /api/fermentation/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el registro." },
      { status: 500 }
    );
  }
}
