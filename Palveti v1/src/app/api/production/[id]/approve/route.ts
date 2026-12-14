import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { mapRecipeIngredientsToMathInput } from "@/lib/recipe-helpers";
import { aggregateBatchIngredients, roundTo } from "@/lib/bakery-math";
import { toNumber } from "@/lib/format";

/**
 * Aprueba una orden de producción y descuenta automáticamente el inventario
 * de manera atómica e idempotente, registrando Kardex y snapshots congelados.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;

    const result = await prisma.$transaction(async (tx) => {
      const batch = await tx.productionBatch.findUnique({
        where: { id },
        include: {
          items: {
            include: {
              recipe: {
                include: {
                  ingredients: {
                    include: { ingredient: true },
                  },
                },
              },
            },
          },
        },
      });

      if (!batch) {
        throw new Error("NOT_FOUND");
      }

      if (batch.inventoryDeducted) {
        throw new Error("ALREADY_DEDUCTED");
      }

      const aggregated = aggregateBatchIngredients(
        batch.items.map((item) => ({
          ingredients: mapRecipeIngredientsToMathInput(item.recipe),
          quantity: item.quantity,
          loafWeightG: toNumber(item.loafWeightG),
        }))
      );

      const shortages: string[] = [];

      for (const line of aggregated) {
        const freshIngredient = await tx.ingredient.findUnique({
          where: { id: line.ingredientId },
        });
        if (!freshIngredient) continue;

        const currentStock = toNumber(freshIngredient.currentStock);
        const toDeduct = line.deductedQtyInStockUnit;
        const nextStock = roundTo(Math.max(0, currentStock - toDeduct), 3);

        if (currentStock + 0.0001 < toDeduct) {
          shortages.push(
            `${freshIngredient.name}: disponible ${currentStock} ${freshIngredient.unit}, requerido ${toDeduct} ${freshIngredient.unit}`
          );
        }

        await tx.ingredient.update({
          where: { id: freshIngredient.id },
          data: { currentStock: nextStock },
        });

        await tx.inventoryMovement.create({
          data: {
            ingredientId: freshIngredient.id,
            type: "PRODUCTION_DEDUCTION",
            quantity: -toDeduct,
            previousStock: currentStock,
            newStock: nextStock,
            unitCost: line.unitCostInStockUnit,
            totalCost: line.totalCost,
            referenceType: "PRODUCTION_BATCH",
            referenceId: batch.id,
            notes: `Descuento automático por lote ${batch.code} (${batch.name})`,
            createdById: auth.session.userId,
          },
        });

        await tx.productionIngredientSnapshot.create({
          data: {
            batchId: batch.id,
            ingredientId: freshIngredient.id,
            ingredientName: freshIngredient.name,
            requiredQtyInBaseUnit: line.requiredQtyInBaseUnit,
            deductedQtyInStockUnit: toDeduct,
            stockUnit: freshIngredient.unit,
            unitCostAtTime: line.unitCostInStockUnit,
            totalCost: line.totalCost,
          },
        });
      }

      const updatedBatch = await tx.productionBatch.update({
        where: { id: batch.id },
        data: {
          status: "APPROVED",
          inventoryDeducted: true,
          deductedAt: new Date(),
        },
      });

      return { updatedBatch, shortages, linesCount: aggregated.length };
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "APPROVE_PRODUCTION",
      entity: "ProductionBatch",
      entityId: id,
      summary: `Aprobó lote ${result.updatedBatch.code} y descontó ${result.linesCount} insumos del inventario`,
      metadata: { shortages: result.shortages },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      batch: result.updatedBatch,
      shortages: result.shortages,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "NOT_FOUND") {
      return NextResponse.json({ error: "Lote no encontrado." }, { status: 404 });
    }
    if (error instanceof Error && error.message === "ALREADY_DEDUCTED") {
      return NextResponse.json(
        { error: "El inventario de este lote ya fue descontado previamente." },
        { status: 409 }
      );
    }
    console.error("[POST /api/production/[id]/approve]", error);
    return NextResponse.json(
      { error: "No se pudo aprobar el lote y descontar el inventario." },
      { status: 500 }
    );
  }
}
