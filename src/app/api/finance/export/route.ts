import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { buildExcelBuffer } from "@/lib/excel";
import {
  formatDateCO,
  ORDER_CHANNEL_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  toNumber,
  TRANSACTION_CATEGORY_LABELS,
} from "@/lib/format";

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
        createdAt: { gte: startDate, lte: endDate },
      },
      include: {
        customer: true,
        batch: { select: { name: true } },
        items: { include: { recipe: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.financialTransaction.findMany({
      where: {
        transactionDate: { gte: startDate, lte: endDate },
      },
      orderBy: { transactionDate: "desc" },
    }),
  ]);

  const salesRows = orders.map((order) => {
    const total = toNumber(order.total);
    const cost = toNumber(order.estimatedCost);
    const margin = total - cost;
    return {
      Pedido: order.orderNumber,
      FechaRegistro: formatDateCO(order.createdAt),
      Lote: order.batch?.name ?? "Sin lote",
      Canal: ORDER_CHANNEL_LABELS[order.channel] ?? order.channel,
      Cliente: order.customer.name,
      Estado: ORDER_STATUS_LABELS[order.status] ?? order.status,
      MedioPago: order.paymentMethod
        ? (PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod)
        : "Sin registrar",
      Hogazas: order.items.reduce((acc, i) => acc + i.quantity, 0),
      Detalle: order.items
        .map((i) => `${i.quantity}x ${i.recipe.name}`)
        .join(", "),
      VentaCOP: total,
      CostoEstimadoCOP: cost,
      GananciaEstimadaCOP: margin,
    };
  });

  const txRows = transactions.map((tx) => ({
    Fecha: formatDateCO(tx.transactionDate),
    Tipo: tx.type === "INCOME" ? "Ingreso" : "Egreso",
    Categoria: TRANSACTION_CATEGORY_LABELS[tx.category] ?? tx.category,
    Descripcion: tx.description,
    Tercero: tx.supplierOrPayer ?? "",
    FacturaRef: tx.invoiceReference ?? "",
    MedioPago: tx.paymentMethod
      ? (PAYMENT_METHOD_LABELS[tx.paymentMethod] ?? tx.paymentMethod)
      : "",
    MontoCOP: toNumber(tx.amount),
  }));

  const buffer = buildExcelBuffer([
    {
      name: "Ventas y Pedidos",
      rows:
        salesRows.length > 0
          ? salesRows
          : [{ Mensaje: "Sin pedidos en el período seleccionado" }],
    },
    {
      name: "Ingresos y Egresos",
      rows:
        txRows.length > 0
          ? txRows
          : [{ Mensaje: "Sin movimientos financieros en el período" }],
    },
  ]);

  const filename = `PALVETI_Reporte_${from || "mes"}_${to || "actual"}.xlsx`;

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
