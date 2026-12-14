import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { productionBatchCreateSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { mapRecipeIngredientsToMathInput } from "@/lib/recipe-helpers";
import {
  aggregateBatchIngredients,
  calculateRecipePricing,
  roundTo,
  type PricingModeKey,
} from "@/lib/bakery-math";
import { toNumber } from "@/lib/format";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const batches = await prisma.productionBatch.findMany({
    orderBy: [{ bakingDate: "desc" }, { createdAt: "desc" }],
    include: {
      items: {
        include: {
          recipe: {
            include: {
              ingredients: { include: { ingredient: true } },
            },
          },
        },
      },
      ingredientSnapshots: true,
      _count: {
        select: { orders: true, fermentationLogs: true },
      },
    },
  });

  const serialized = batches.map((batch) => {
    const dynamicLines =
      batch.ingredientSnapshots.length > 0
        ? batch.ingredientSnapshots.map((s) => ({
            ingredientId: s.ingredientId,
            ingredientName: s.ingredientName,
            requiredQtyInBaseUnit: toNumber(s.requiredQtyInBaseUnit),
            deductedQtyInStockUnit: toNumber(s.deductedQtyInStockUnit),
            stockUnit: s.stockUnit,
            unitCostAtTime: toNumber(s.unitCostAtTime),
            totalCost: toNumber(s.totalCost),
          }))
        : aggregateBatchIngredients(
            batch.items.map((item) => ({
              ingredients: mapRecipeIngredientsToMathInput(item.recipe),
              quantity: item.quantity,
              loafWeightG: toNumber(item.loafWeightG),
            }))
          ).map((l) => ({
            ingredientId: l.ingredientId,
            ingredientName: l.ingredientName,
            requiredQtyInBaseUnit: l.requiredQtyInBaseUnit,
            deductedQtyInStockUnit: l.deductedQtyInStockUnit,
            stockUnit: l.stockUnit,
            unitCostAtTime: l.unitCostInStockUnit,
            totalCost: l.totalCost,
          }));

    const totalLoaves = batch.items.reduce((acc, i) => acc + i.quantity, 0);
    const totalDoughWeightG = batch.items.reduce(
      (acc, i) => acc + toNumber(i.totalDoughWeightG),
      0
    );
    const totalEstimatedCost = roundTo(
      dynamicLines.reduce((acc, l) => acc + l.totalCost, 0),
      2
    );

    return {
      id: batch.id,
      code: batch.code,
      name: batch.name,
      bakingDate: batch.bakingDate.toISOString(),
      status: batch.status,
      inventoryDeducted: batch.inventoryDeducted,
      deductedAt: batch.deductedAt?.toISOString() ?? null,
      notes: batch.notes,
      createdAt: batch.createdAt.toISOString(),
      totalLoaves,
      totalDoughWeightG,
      totalEstimatedCost,
      ordersCount: batch._count.orders,
      fermentationLogsCount: batch._count.fermentationLogs,
      items: batch.items.map((item) => ({
        id: item.id,
        recipeId: item.recipeId,
        recipeCode: item.recipe.code,
        recipeName: item.recipe.name,
        quantity: item.quantity,
        loafWeightG: toNumber(item.loafWeightG),
        totalDoughWeightG: toNumber(item.totalDoughWeightG),
        estimatedUnitCost: toNumber(item.estimatedUnitCost),
      })),
      ingredientsSummary: dynamicLines,
    };
  });

  return NextResponse.json({ batches: serialized });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = productionBatchCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    const recipeIds = Array.from(new Set(parsed.data.items.map((i) => i.recipeId)));
    const recipes = await prisma.recipe.findMany({
      where: { id: { in: recipeIds } },
      include: {
        ingredients: { include: { ingredient: true } },
      },
    });

    const recipeMap = new Map(recipes.map((r) => [r.id, r]));
    for (const item of parsed.data.items) {
      if (!recipeMap.has(item.recipeId)) {
        return NextResponse.json(
          { error: "Una de las recetas seleccionadas no existe." },
          { status: 404 }
        );
      }
    }

    const year = new Date().getFullYear();
    const count = await prisma.productionBatch.count();
    const code =
      parsed.data.code?.toUpperCase() ||
      `LOTE-${year}-${String(count + 1).padStart(3, "0")}`;

    const created = await prisma.productionBatch.create({
      data: {
        code,
        name: parsed.data.name,
        bakingDate: new Date(parsed.data.bakingDate),
        notes: parsed.data.notes || null,
        createdById: auth.session.userId,
        items: {
          create: parsed.data.items.map((item) => {
            const recipe = recipeMap.get(item.recipeId)!;
            const pricing = calculateRecipePricing({
              ingredients: mapRecipeIngredientsToMathInput(recipe),
              loafWeightG: item.loafWeightG,
              overheadCostPerUnit: toNumber(recipe.overheadCostPerUnit),
              pricingMode: recipe.pricingMode as PricingModeKey,
              marginValue: toNumber(recipe.marginValue),
              manualSalePrice:
                recipe.manualSalePrice !== null
                  ? toNumber(recipe.manualSalePrice)
                  : null,
            });
            return {
              recipeId: item.recipeId,
              quantity: item.quantity,
              loafWeightG: item.loafWeightG,
              totalDoughWeightG: roundTo(item.quantity * item.loafWeightG, 2),
              estimatedUnitCost: pricing.totalUnitCost,
            };
          }),
        },
      },
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "CREATE",
      entity: "ProductionBatch",
      entityId: created.id,
      summary: `Creó orden de producción ${created.code} - ${created.name}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ batch: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/production]", error);
    return NextResponse.json(
      { error: "No se pudo crear el lote de producción." },
      { status: 500 }
    );
  }
}
