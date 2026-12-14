import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { ingredientUpdateSchema } from "@/lib/validations";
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
    const parsed = ingredientUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    const updated = await prisma.ingredient.update({
      where: { id },
      data: {
        ...parsed.data,
        code: parsed.data.code ? parsed.data.code.toUpperCase() : undefined,
      },
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "UPDATE",
      entity: "Ingredient",
      entityId: updated.id,
      summary: `Actualizó insumo ${updated.code} - ${updated.name}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ingredient: updated });
  } catch (error) {
    console.error("[PATCH /api/ingredients/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el insumo." },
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
    const usedCount = await prisma.recipeIngredient.count({
      where: { ingredientId: id },
    });

    if (usedCount > 0) {
      const archived = await prisma.ingredient.update({
        where: { id },
        data: { isActive: false },
      });
      await recordAuditLog({
        userId: auth.session.userId,
        action: "ARCHIVE",
        entity: "Ingredient",
        entityId: id,
        summary: `Desactivó insumo ${archived.name} (usado en recetas activas)`,
        ipAddress: getClientIp(request),
      });
      return NextResponse.json({ archived: true, ingredient: archived });
    }

    const deleted = await prisma.ingredient.delete({ where: { id } });
    await recordAuditLog({
      userId: auth.session.userId,
      action: "DELETE",
      entity: "Ingredient",
      entityId: id,
      summary: `Eliminó insumo ${deleted.name}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[DELETE /api/ingredients/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el insumo." },
      { status: 500 }
    );
  }
}
