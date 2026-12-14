import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { ingredientCreateSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { toNumber } from "@/lib/format";
import { getCostPerBaseUnit, getStockAlertLevel, type MeasurementUnitKey } from "@/lib/bakery-math";

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const onlyLowStock = searchParams.get("lowStock") === "true";

  const ingredients = await prisma.ingredient.findMany({
    orderBy: [{ isActive: "desc" }, { category: "asc" }, { name: "asc" }],
    include: {
      movements: {
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
  });

  const mapped = ingredients.map((ing) => {
    const currentStock = toNumber(ing.currentStock);
    const minStock = toNumber(ing.minStock);
    const costPerUnit = toNumber(ing.costPerUnit);
    const alertLevel = getStockAlertLevel(currentStock, minStock);

    return {
      ...ing,
      currentStock,
      minStock,
      costPerUnit,
      costPerBaseUnit: getCostPerBaseUnit(
        costPerUnit,
        ing.unit as MeasurementUnitKey
      ),
      alertLevel,
      movements: ing.movements.map((m) => ({
        ...m,
        quantity: toNumber(m.quantity),
        previousStock: toNumber(m.previousStock),
        newStock: toNumber(m.newStock),
        unitCost: m.unitCost !== null ? toNumber(m.unitCost) : null,
        totalCost: m.totalCost !== null ? toNumber(m.totalCost) : null,
      })),
    };
  });

  const filtered = onlyLowStock
    ? mapped.filter((i) => i.isActive && i.alertLevel !== "OK")
    : mapped;

  return NextResponse.json({ ingredients: filtered });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = ingredientCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    const code = parsed.data.code.toUpperCase();
    const exists = await prisma.ingredient.findUnique({ where: { code } });
    if (exists) {
      return NextResponse.json(
        { error: `Ya existe un insumo con el código ${code}.` },
        { status: 409 }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const ing = await tx.ingredient.create({
        data: {
          code,
          name: parsed.data.name,
          category: parsed.data.category,
          unit: parsed.data.unit,
          currentStock: parsed.data.currentStock,
          minStock: parsed.data.minStock,
          costPerUnit: parsed.data.costPerUnit,
          supplier: parsed.data.supplier || null,
          notes: parsed.data.notes || null,
          isActive: parsed.data.isActive ?? true,
        },
      });

      if (parsed.data.currentStock > 0) {
        await tx.inventoryMovement.create({
          data: {
            ingredientId: ing.id,
            type: "PURCHASE",
            quantity: parsed.data.currentStock,
            previousStock: 0,
            newStock: parsed.data.currentStock,
            unitCost: parsed.data.costPerUnit,
            totalCost: parsed.data.currentStock * parsed.data.costPerUnit,
            referenceType: "INITIAL_STOCK",
            notes: "Stock inicial registrado al crear el insumo",
            createdById: auth.session.userId,
          },
        });
      }

      return ing;
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "CREATE",
      entity: "Ingredient",
      entityId: created.id,
      summary: `Registró insumo ${created.code} - ${created.name}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ingredient: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/ingredients]", error);
    return NextResponse.json(
      { error: "No se pudo crear el insumo." },
      { status: 500 }
    );
  }
}
