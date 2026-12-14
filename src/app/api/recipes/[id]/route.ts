import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { recipeUpdateSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { serializeRecipeWithPricing } from "@/lib/recipe-helpers";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = recipeUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    const { ingredients, ...rest } = parsed.data;

    const updated = await prisma.$transaction(async (tx) => {
      if (ingredients) {
        await tx.recipeIngredient.deleteMany({ where: { recipeId: id } });
      }

      return tx.recipe.update({
        where: { id },
        data: {
          ...rest,
          code: rest.code ? rest.code.toUpperCase() : undefined,
          manualSalePrice:
            rest.manualSalePrice !== undefined
              ? rest.manualSalePrice && rest.manualSalePrice > 0
                ? rest.manualSalePrice
                : null
              : undefined,
          ingredients: ingredients
            ? {
                create: ingredients.map((item, idx) => ({
                  ingredientId: item.ingredientId,
                  role: item.role,
                  bakerPercentage: item.bakerPercentage,
                  fixedQtyPerUnit: item.fixedQtyPerUnit ?? null,
                  sortOrder: item.sortOrder ?? idx,
                  notes: item.notes || null,
                })),
              }
            : undefined,
        },
        include: {
          ingredients: {
            include: { ingredient: true },
            orderBy: { sortOrder: "asc" },
          },
        },
      });
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "UPDATE",
      entity: "Recipe",
      entityId: updated.id,
      summary: `Actualizó receta ${updated.code} - ${updated.name}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ recipe: serializeRecipeWithPricing(updated) });
  } catch (error) {
    console.error("[PATCH /api/recipes/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo actualizar la receta." },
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
    const refs =
      (await prisma.productionBatchItem.count({ where: { recipeId: id } })) +
      (await prisma.orderItem.count({ where: { recipeId: id } }));

    if (refs > 0) {
      const archived = await prisma.recipe.update({
        where: { id },
        data: { isActive: false },
      });
      await recordAuditLog({
        userId: auth.session.userId,
        action: "ARCHIVE",
        entity: "Recipe",
        entityId: id,
        summary: `Archivó receta ${archived.name} (tiene historial de lotes/pedidos)`,
        ipAddress: getClientIp(request),
      });
      return NextResponse.json({ archived: true });
    }

    const deleted = await prisma.recipe.delete({ where: { id } });
    await recordAuditLog({
      userId: auth.session.userId,
      action: "DELETE",
      entity: "Recipe",
      entityId: id,
      summary: `Eliminó receta ${deleted.name}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[DELETE /api/recipes/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo eliminar la receta." },
      { status: 500 }
    );
  }
}
