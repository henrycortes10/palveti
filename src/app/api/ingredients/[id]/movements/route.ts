import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { inventoryMovementSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { toNumber } from "@/lib/format";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = inventoryMovementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Movimiento inválido" },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const ingredient = await tx.ingredient.findUnique({ where: { id } });
      if (!ingredient) {
        throw new Error("NOT_FOUND");
      }

      const previousStock = toNumber(ingredient.currentStock);
      let delta = parsed.data.quantity;
      if (parsed.data.type === "WASTE" && delta > 0) {
        delta = -delta;
      }
      if (parsed.data.type === "PURCHASE" && delta < 0) {
        delta = Math.abs(delta);
      }

      const newStock = Math.max(0, previousStock + delta);
      const effectiveUnitCost =
        parsed.data.unitCost !== undefined && parsed.data.unitCost !== null
          ? parsed.data.unitCost
          : toNumber(ingredient.costPerUnit);

      const updated = await tx.ingredient.update({
        where: { id },
        data: {
          currentStock: newStock,
          costPerUnit:
            parsed.data.type === "PURCHASE" &&
            parsed.data.unitCost !== undefined &&
            parsed.data.unitCost !== null
              ? parsed.data.unitCost
              : undefined,
        },
      });

      const movement = await tx.inventoryMovement.create({
        data: {
          ingredientId: id,
          type: parsed.data.type,
          quantity: delta,
          previousStock,
          newStock,
          unitCost: effectiveUnitCost,
          totalCost: Math.abs(delta) * effectiveUnitCost,
          referenceType: "MANUAL",
          notes: parsed.data.notes || null,
          createdById: auth.session.userId,
        },
      });

      return { updated, movement };
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "STOCK_ADJUSTMENT",
      entity: "Ingredient",
      entityId: id,
      summary: `Movimiento de inventario (${parsed.data.type}) en ${result.updated.name}: ${parsed.data.quantity} ${result.updated.unit}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_FOUND") {
      return NextResponse.json(
        { error: "Insumo no encontrado." },
        { status: 404 }
      );
    }
    console.error("[POST /api/ingredients/[id]/movements]", error);
    return NextResponse.json(
      { error: "No se pudo registrar el movimiento de inventario." },
      { status: 500 }
    );
  }
}
