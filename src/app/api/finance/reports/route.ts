import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { toNumber } from "@/lib/format";
import { roundTo } from "@/lib/bakery-math";

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const startDate = from
    ? new Date(`${from}T00:00:00.000Z`)
    : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const endDate = to
    ? new Date(`${to}T23:59:59.999Z`)
    : new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0, 23, 59, 59);

  const [orders, transactions] = await Promise.all([
    prisma.order.findMany({
      where: {
        status: { not: "CANCELLED" },
        bakingDate: { gte: startDate, lte: endDate },
      },
      include: {
        customer: { select: { name: true } },
        items: {
          include: { recipe: { select: { id: true, code: true, name: true } } },
        },
      },
      orderBy: { bakingDate: "desc" },
    }),
    prisma.financialTransaction.findMany({
      where: {
        transactionDate: { gte: startDate, lte: endDate },
      },
      orderBy: { transactionDate: "desc" },
    }),
  ]);

  let totalSalesFromOrders = 0;
  let totalEstimatedCost = 0;
  let totalUnitsSold = 0;

  const byRecipeMap = new Map<
    string,
    {
      recipeId: string;
      recipeCode: string;
      recipeName: string;
      unitsSold: number;
      revenue: number;
      estimatedCost: number;
      grossProfit: number;
    }
  >();

  for (const order of orders) {
    totalSalesFromOrders += toNumber(order.total);
    totalEstimatedCost += toNumber(order.estimatedCost);

    for (const item of order.items) {
      totalUnitsSold += item.quantity;
      const lineRev = toNumber(item.lineTotal);
      const lineCost = item.quantity * toNumber(item.unitCost);
      const existing = byRecipeMap.get(item.recipeId);
      if (!existing) {
        byRecipeMap.set(item.recipeId, {
          recipeId: item.recipeId,
          recipeCode: item.recipe.code,
          recipeName: item.recipe.name,
          unitsSold: item.quantity,
          revenue: roundTo(lineRev, 2),
          estimatedCost: roundTo(lineCost, 2),
          grossProfit: roundTo(lineRev - lineCost, 2),
        });
      } else {
        existing.unitsSold += item.quantity;
        existing.revenue = roundTo(existing.revenue + lineRev, 2);
        existing.estimatedCost = roundTo(existing.estimatedCost + lineCost, 2);
        existing.grossProfit = roundTo(
          existing.revenue - existing.estimatedCost,
          2
        );
      }
    }
  }

  const totalIncome = roundTo(
    transactions
      .filter((t) => t.type === "INCOME")
      .reduce((acc, t) => acc + toNumber(t.amount), 0),
    2
  );
  const totalExpenses = roundTo(
    transactions
      .filter((t) => t.type === "EXPENSE")
      .reduce((acc, t) => acc + toNumber(t.amount), 0),
    2
  );
  const netCashFlow = roundTo(totalIncome - totalExpenses, 2);
  const estimatedGrossProfit = roundTo(
    totalSalesFromOrders - totalEstimatedCost,
    2
  );
  const estimatedMarginPct =
    totalSalesFromOrders > 0
      ? roundTo((estimatedGrossProfit / totalSalesFromOrders) * 100, 2)
      : 0;

  return NextResponse.json({
    period: {
      from: startDate.toISOString(),
      to: endDate.toISOString(),
    },
    summary: {
      ordersCount: orders.length,
      totalUnitsSold,
      totalSalesFromOrders: roundTo(totalSalesFromOrders, 2),
      totalEstimatedCost: roundTo(totalEstimatedCost, 2),
      estimatedGrossProfit,
      estimatedMarginPct,
      totalIncome,
      totalExpenses,
      netCashFlow,
    },
    salesByRecipe: Array.from(byRecipeMap.values()).sort(
      (a, b) => b.revenue - a.revenue
    ),
  });
}
