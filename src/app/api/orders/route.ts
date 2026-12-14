import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { orderCreateSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { mapRecipeIngredientsToMathInput } from "@/lib/recipe-helpers";
import {
  calculateRecipePricing,
  roundTo,
  type PricingModeKey,
} from "@/lib/bakery-math";
import { ORDER_CHANNEL_LABELS, toNumber } from "@/lib/format";

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || undefined;
  const batchId = searchParams.get("batchId") || undefined;

  const orders = await prisma.order.findMany({
    where: {
      status: status as never,
      batchId: batchId || undefined,
    },
    orderBy: [{ createdAt: "desc" }],
    include: {
      customer: true,
      batch: { select: { id: true, code: true, name: true, bakingDate: true } },
      financialTransaction: { select: { id: true } },
      items: {
        include: {
          recipe: { select: { id: true, code: true, name: true } },
        },
      },
    },
  });

  return NextResponse.json({
    orders: orders.map((order) => ({
      ...order,
      bakingDate: order.bakingDate.toISOString(),
      paidAt: order.paidAt?.toISOString() ?? null,
      createdAt: order.createdAt.toISOString(),
      subtotal: toNumber(order.subtotal),
      discount: toNumber(order.discount),
      total: toNumber(order.total),
      estimatedCost: toNumber(order.estimatedCost),
      totalLoaves: order.items.reduce((acc, i) => acc + i.quantity, 0),
      syncedToFinance: Boolean(order.financialTransaction),
      batch: order.batch
        ? {
            ...order.batch,
            bakingDate: order.batch.bakingDate.toISOString(),
          }
        : null,
      items: order.items.map((item) => ({
        ...item,
        loafWeightG: toNumber(item.loafWeightG),
        unitPrice: toNumber(item.unitPrice),
        unitCost: toNumber(item.unitCost),
        lineTotal: toNumber(item.lineTotal),
      })),
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = orderCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Pedido inválido" },
        { status: 400 }
      );
    }

    const recipeIds = Array.from(new Set(parsed.data.items.map((i) => i.recipeId)));
    const [recipes, customer, linkedBatch] = await Promise.all([
      prisma.recipe.findMany({
        where: { id: { in: recipeIds } },
        include: { ingredients: { include: { ingredient: true } } },
      }),
      prisma.customer.findUnique({
        where: { id: parsed.data.customerId },
      }),
      parsed.data.batchId
        ? prisma.productionBatch.findUnique({
            where: { id: parsed.data.batchId },
            select: { id: true, bakingDate: true, name: true },
          })
        : Promise.resolve(null),
    ]);

    const recipeMap = new Map(recipes.map((r) => [r.id, r]));

    if (!customer) {
      return NextResponse.json(
        { error: "Cliente no encontrado." },
        { status: 404 }
      );
    }

    let subtotal = 0;
    let estimatedCost = 0;

    const preparedItems = parsed.data.items.map((item) => {
      const recipe = recipeMap.get(item.recipeId);
      if (!recipe) {
        throw new Error("RECIPE_NOT_FOUND");
      }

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

      const lineTotal = roundTo(item.quantity * item.unitPrice, 2);
      subtotal = roundTo(subtotal + lineTotal, 2);
      estimatedCost = roundTo(estimatedCost + item.quantity * pricing.totalUnitCost, 2);

      return {
        recipeId: item.recipeId,
        quantity: item.quantity,
        loafWeightG: item.loafWeightG,
        unitPrice: item.unitPrice,
        unitCost: pricing.totalUnitCost,
        lineTotal,
        notes: item.notes || null,
      };
    });

    const total = roundTo(Math.max(0, subtotal - parsed.data.discount), 2);
    const year = new Date().getFullYear();
    const prefix = `PED-${year}-`;
    const latestOrder = await prisma.order.findFirst({
      where: { orderNumber: { startsWith: prefix } },
      orderBy: { orderNumber: "desc" },
      select: { orderNumber: true },
    });
    const lastSeq = latestOrder
      ? Number(latestOrder.orderNumber.slice(prefix.length)) || 0
      : 0;
    const orderNumber = `${prefix}${String(lastSeq + 1).padStart(4, "0")}`;

    const effectiveBakingDate = linkedBatch
      ? linkedBatch.bakingDate
      : parsed.data.bakingDate
      ? new Date(parsed.data.bakingDate)
      : new Date();

    const channelLabel =
      ORDER_CHANNEL_LABELS[parsed.data.channel] ?? parsed.data.channel;

    const created = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          orderNumber,
          customerId: parsed.data.customerId,
          batchId: linkedBatch?.id ?? null,
          bakingDate: effectiveBakingDate,
          status: parsed.data.status,
          channel: parsed.data.channel,
          paymentMethod: parsed.data.paymentMethod ?? null,
          paidAt: parsed.data.status === "PAID" ? new Date() : null,
          subtotal,
          discount: parsed.data.discount,
          total,
          estimatedCost,
          deliveryNotes: parsed.data.deliveryNotes || null,
          createdById: auth.session.userId,
          items: { create: preparedItems },
        },
      });

      // Automatización: todo pedido activo con valor > 0 se registra automáticamente en Finanzas
      if (parsed.data.status !== "CANCELLED" && total > 0) {
        await tx.financialTransaction.create({
          data: {
            type: "INCOME",
            category: "BREAD_SALES",
            description: `Pedido ${orderNumber} (${channelLabel}) - ${customer.name}`,
            amount: total,
            transactionDate: new Date(),
            paymentMethod: parsed.data.paymentMethod ?? null,
            orderId: order.id,
            supplierOrPayer: customer.name,
            invoiceReference: orderNumber,
            createdById: auth.session.userId,
          },
        });
      }

      return order;
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "CREATE",
      entity: "Order",
      entityId: created.id,
      summary: `Creó pedido ${created.orderNumber} vía ${channelLabel} para ${customer.name} por $${total.toLocaleString("es-CO")} (sincronizado con Finanzas)`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ order: created }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "RECIPE_NOT_FOUND") {
      return NextResponse.json(
        { error: "Una de las recetas del pedido no existe." },
        { status: 404 }
      );
    }
    console.error("[POST /api/orders]", error);
    return NextResponse.json(
      { error: "No se pudo crear el pedido." },
      { status: 500 }
    );
  }
}
