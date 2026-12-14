import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { toNumber } from "@/lib/format";
import { getStockAlertLevel } from "@/lib/bakery-math";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    ingredients,
    recipesCount,
    activeOrders,
    monthOrders,
    monthTransactions,
    upcomingBatches,
    recentLogs,
  ] = await Promise.all([
    prisma.ingredient.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    }),
    prisma.recipe.count({ where: { isActive: true } }),
    prisma.order.findMany({
      where: {
        status: { in: ["REGISTERED", "PAID", "IN_FERMENTATION", "BAKED"] },
      },
      include: {
        customer: { select: { name: true, phone: true } },
        items: { select: { quantity: true } },
      },
      orderBy: { bakingDate: "asc" },
      take: 8,
    }),
    prisma.order.findMany({
      where: {
        status: { not: "CANCELLED" },
        bakingDate: { gte: monthStart },
      },
      include: { items: { select: { quantity: true } } },
    }),
    prisma.financialTransaction.findMany({
      where: { transactionDate: { gte: monthStart } },
    }),
    prisma.productionBatch.findMany({
      where: {
        status: { in: ["DRAFT", "APPROVED", "IN_FERMENTATION", "BAKED"] },
      },
      include: {
        items: {
          include: { recipe: { select: { name: true } } },
        },
      },
      orderBy: { bakingDate: "asc" },
      take: 6,
    }),
    prisma.fermentationLog.findMany({
      orderBy: { logDate: "desc" },
      take: 4,
      include: {
        batch: { select: { code: true, name: true } },
      },
    }),
  ]);

  const lowStockIngredients = ingredients
    .map((ing) => ({
      id: ing.id,
      code: ing.code,
      name: ing.name,
      unit: ing.unit,
      currentStock: toNumber(ing.currentStock),
      minStock: toNumber(ing.minStock),
      alertLevel: getStockAlertLevel(
        toNumber(ing.currentStock),
        toNumber(ing.minStock)
      ),
    }))
    .filter((i) => i.alertLevel !== "OK");

  const monthLoavesSold = monthOrders.reduce(
    (acc, o) => acc + o.items.reduce((s, i) => s + i.quantity, 0),
    0
  );
  const monthSales = monthOrders.reduce((acc, o) => acc + toNumber(o.total), 0);
  const monthEstimatedCost = monthOrders.reduce(
    (acc, o) => acc + toNumber(o.estimatedCost),
    0
  );
  const monthIncome = monthTransactions
    .filter((t) => t.type === "INCOME")
    .reduce((acc, t) => acc + toNumber(t.amount), 0);
  const monthExpenses = monthTransactions
    .filter((t) => t.type === "EXPENSE")
    .reduce((acc, t) => acc + toNumber(t.amount), 0);

  return NextResponse.json({
    kpis: {
      recipesCount,
      lowStockCount: lowStockIngredients.length,
      pendingOrdersCount: activeOrders.length,
      monthLoavesSold,
      monthSales,
      monthEstimatedProfit: monthSales - monthEstimatedCost,
      monthIncome,
      monthExpenses,
      monthNetCashFlow: monthIncome - monthExpenses,
    },
    lowStockIngredients,
    activeOrders: activeOrders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customer.name,
      bakingDate: o.bakingDate.toISOString(),
      status: o.status,
      total: toNumber(o.total),
      loaves: o.items.reduce((acc, i) => acc + i.quantity, 0),
    })),
    upcomingBatches: upcomingBatches.map((b) => ({
      id: b.id,
      code: b.code,
      name: b.name,
      bakingDate: b.bakingDate.toISOString(),
      status: b.status,
      inventoryDeducted: b.inventoryDeducted,
      totalLoaves: b.items.reduce((acc, i) => acc + i.quantity, 0),
      recipes: b.items.map((i) => `${i.quantity}x ${i.recipe.name}`),
    })),
    recentLogs: recentLogs.map((l) => ({
      id: l.id,
      batchCode: l.batch.code,
      batchName: l.batch.name,
      logDate: l.logDate.toISOString(),
      ambientTempC: l.ambientTempC !== null ? toNumber(l.ambientTempC) : null,
      bulkFermentationMin: l.bulkFermentationMin,
      coldRetardHours:
        l.coldRetardHours !== null ? toNumber(l.coldRetardHours) : null,
      crumbScore: l.crumbScore,
    })),
  });
}
