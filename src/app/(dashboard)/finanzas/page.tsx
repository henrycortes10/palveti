"use client";

import React, { useEffect, useState } from "react";
import {
  BarChart3,
  Plus,
  FileSpreadsheet,
  Printer,
  Trash2,
  TrendingUp,
  TrendingDown,
  Wallet,
  Wheat,
} from "lucide-react";
import { KpiCard } from "@/components/ui/KpiCard";
import { SmartTable } from "@/components/ui/SmartTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { PdfSheet, type CompanySettingsDto } from "@/components/pdf/PdfSheet";
import {
  formatCOP,
  formatDateCO,
  formatNumberCO,
  PAYMENT_METHOD_LABELS,
  TRANSACTION_CATEGORY_LABELS,
} from "@/lib/format";

interface FinanceReportDto {
  summary: {
    ordersCount: number;
    totalUnitsSold: number;
    totalSalesFromOrders: number;
    totalEstimatedCost: number;
    estimatedGrossProfit: number;
    estimatedMarginPct: number;
    totalIncome: number;
    totalExpenses: number;
    netCashFlow: number;
  };
  salesByRecipe: Array<{
    recipeId: string;
    recipeCode: string;
    recipeName: string;
    unitsSold: number;
    revenue: number;
    estimatedCost: number;
    grossProfit: number;
  }>;
}

interface TransactionDto {
  id: string;
  type: "INCOME" | "EXPENSE";
  category: string;
  description: string;
  amount: number;
  transactionDate: string;
  paymentMethod: string | null;
  supplierOrPayer: string | null;
  invoiceReference: string | null;
  order: { id: string; orderNumber: string } | null;
}

export default function FinanzasPage() {
  const now = new Date();
  const defaultFrom = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .slice(0, 10);
  const defaultTo = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    .toISOString()
    .slice(0, 10);

  const [from, setFrom] = useState(defaultFrom);
  const [to, setTo] = useState(defaultTo);
  const [report, setReport] = useState<FinanceReportDto | null>(null);
  const [transactions, setTransactions] = useState<TransactionDto[]>([]);
  const [company, setCompany] = useState<CompanySettingsDto | null>(null);
  const [showPdf, setShowPdf] = useState(false);

  // Modal movimiento
  const [modalOpen, setModalOpen] = useState(false);
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [category, setCategory] = useState("RAW_MATERIALS");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [transactionDate, setTransactionDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [paymentMethod, setPaymentMethod] = useState("NEQUI");
  const [supplierOrPayer, setSupplierOrPayer] = useState("");
  const [invoiceReference, setInvoiceReference] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = async (f = from, t = to) => {
    const [repRes, txRes, compRes] = await Promise.all([
      fetch(`/api/finance/reports?from=${f}&to=${t}`),
      fetch(`/api/finance/transactions?from=${f}&to=${t}`),
      fetch("/api/settings/company"),
    ]);
    const [repJson, txJson, compJson] = await Promise.all([
      repRes.json(),
      txRes.json(),
      compRes.json(),
    ]);
    setReport(repJson);
    setTransactions(txJson.transactions ?? []);
    setCompany(compJson.settings ?? null);
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateTx = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/finance/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          category,
          description,
          amount: Number(amount),
          transactionDate,
          paymentMethod,
          supplierOrPayer: supplierOrPayer || null,
          invoiceReference: invoiceReference || null,
        }),
      });
      if (!res.ok) {
        const j = await res.json();
        alert(j.error || "No se pudo registrar el movimiento.");
        return;
      }
      setModalOpen(false);
      setDescription("");
      setAmount("");
      setSupplierOrPayer("");
      setInvoiceReference("");
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTx = async (id: string) => {
    if (!window.confirm("¿Eliminar este movimiento financiero?")) return;
    await fetch(`/api/finance/transactions/${id}`, { method: "DELETE" });
    await loadData();
  };

  const s = report?.summary;

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Reportes y Finanzas
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Sincronización automática con Pedidos y Mantenimiento: ventas, costos, flujo de caja y exportación a Excel y PDF.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={`/api/finance/export?from=${from}&to=${to}`}
            className="btn-secondary"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            Exportar Excel (.xlsx)
          </a>
          <button
            type="button"
            onClick={() => setShowPdf(true)}
            className="btn-secondary"
          >
            <Printer className="h-4 w-4" />
            Reporte PDF
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" />
            Registrar Ingreso / Egreso
          </button>
        </div>
      </div>

      {/* Banner automatización con Pedidos */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/75 px-4 py-3 text-xs font-semibold text-emerald-900 dark:border-emerald-800/50 dark:bg-emerald-950/30 dark:text-emerald-200">
        <span>
          Sincronización automática activa: cada pedido creado en <strong>Pedidos</strong> genera su ingreso automáticamente aquí (y se ajusta al cancelar o eliminar).
        </span>
      </div>

      {/* Filtro de período */}
      <div className="no-print app-card flex flex-wrap items-end gap-3 p-4">
        <div>
          <label className="app-label">Desde</label>
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="app-input"
          />
        </div>
        <div>
          <label className="app-label">Hasta</label>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="app-input"
          />
        </div>
        <button
          type="button"
          onClick={() => loadData(from, to)}
          className="btn-primary"
        >
          <BarChart3 className="h-4 w-4" />
          Consultar Período
        </button>
      </div>

      {/* KPIs Financieros */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Ventas del Período"
          value={formatCOP(s?.totalSalesFromOrders ?? 0)}
          subtitle={`${s?.totalUnitsSold ?? 0} hogazas en ${s?.ordersCount ?? 0} pedidos`}
          icon={Wheat}
          variant="vinotinto"
        />
        <KpiCard
          title="Ganancia Estimada (Ventas)"
          value={formatCOP(s?.estimatedGrossProfit ?? 0)}
          subtitle={`Margen bruto: ${formatNumberCO(s?.estimatedMarginPct ?? 0, 1)}% (Costo: ${formatCOP(s?.totalEstimatedCost ?? 0)})`}
          icon={TrendingUp}
          variant="emerald"
        />
        <KpiCard
          title="Egresos Operativos"
          value={formatCOP(s?.totalExpenses ?? 0)}
          subtitle={`Ingresos caja: ${formatCOP(s?.totalIncome ?? 0)}`}
          icon={TrendingDown}
          variant="rose"
        />
        <KpiCard
          title="Flujo Neto de Caja"
          value={formatCOP(s?.netCashFlow ?? 0)}
          subtitle="Ingresos cobrados menos gastos"
          icon={Wallet}
          variant="cyan"
        />
      </div>

      {/* Ventas por receta */}
      <div className="space-y-2.5">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
          Rentabilidad por Receta (Período Seleccionado)
        </h2>
        <SmartTable
          minWidthClass="min-w-[720px]"
          isEmpty={!report || report.salesByRecipe.length === 0}
          emptyMessage="No hay ventas registradas en este rango de fechas."
        >
          <thead>
            <tr>
              <th>Receta</th>
              <th className="text-right">Unidades Vendidas</th>
              <th className="text-right">Ventas Totales</th>
              <th className="text-right">Costo Estimado</th>
              <th className="text-right">Margen Bruto</th>
            </tr>
          </thead>
          <tbody>
            {report?.salesByRecipe.map((row) => (
              <tr key={row.recipeId}>
                <td>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {row.recipeName}
                  </p>
                  <p className="text-xs text-slate-500">{row.recipeCode}</p>
                </td>
                <td className="text-right font-bold">{row.unitsSold} und</td>
                <td className="text-right font-bold">{formatCOP(row.revenue)}</td>
                <td className="text-right text-slate-600 dark:text-slate-300">
                  {formatCOP(row.estimatedCost)}
                </td>
                <td className="text-right font-black text-emerald-700 dark:text-emerald-400">
                  {formatCOP(row.grossProfit)}
                </td>
              </tr>
            ))}
          </tbody>
        </SmartTable>
      </div>

      {/* Ingresos y Egresos */}
      <div className="space-y-2.5">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
          Libro de Ingresos y Egresos Operativos
        </h2>
        <SmartTable
          minWidthClass="min-w-[900px]"
          isEmpty={transactions.length === 0}
          emptyMessage="No hay movimientos de caja en este período."
        >
          <thead>
            <tr>
              <th>Fecha</th>
              <th>Tipo</th>
              <th>Categoría</th>
              <th>Descripción</th>
              <th>Tercero / Ref.</th>
              <th>Medio Pago</th>
              <th className="text-right">Monto COP</th>
              <th className="text-right">Acción</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((tx) => (
              <tr key={tx.id}>
                <td className="font-semibold">{formatDateCO(tx.transactionDate)}</td>
                <td>
                  <StatusBadge
                    code={tx.type}
                    label={tx.type === "INCOME" ? "Ingreso" : "Egreso"}
                  />
                </td>
                <td className="text-xs font-semibold">
                  {TRANSACTION_CATEGORY_LABELS[tx.category] ?? tx.category}
                </td>
                <td className="font-bold text-slate-900 dark:text-white">
                  <div className="flex flex-wrap items-center gap-2">
                    <span>{tx.description}</span>
                    {tx.order && (
                      <span className="rounded-full border border-vinotinto-200 bg-vinotinto-50 px-2 py-0.5 font-mono text-[10px] font-bold text-vinotinto-800 dark:border-vinotinto-700/60 dark:bg-vinotinto-950/70 dark:text-rose-200">
                        Auto · {tx.order.orderNumber}
                      </span>
                    )}
                  </div>
                </td>
                <td className="text-xs text-slate-500">
                  {tx.supplierOrPayer || "—"}
                  {tx.invoiceReference ? ` · Ref: ${tx.invoiceReference}` : ""}
                </td>
                <td className="text-xs">
                  {tx.paymentMethod
                    ? PAYMENT_METHOD_LABELS[tx.paymentMethod]
                    : "—"}
                </td>
                <td
                  className={`text-right font-black ${
                    tx.type === "INCOME"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-rose-600 dark:text-rose-400"
                  }`}
                >
                  {tx.type === "INCOME" ? "+" : "-"}
                  {formatCOP(tx.amount)}
                </td>
                <td className="text-right">
                  <button
                    type="button"
                    onClick={() => handleDeleteTx(tx.id)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </SmartTable>
      </div>

      {/* Modal Nuevo Movimiento */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar Ingreso o Gasto Operativo"
        subtitle="Lleva control de compras de harina, servicios, gas, empaques y ventas."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleCreateTx} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="app-label">Tipo</label>
              <select
                value={type}
                onChange={(e) => {
                  const next = e.target.value as "INCOME" | "EXPENSE";
                  setType(next);
                  setCategory(next === "INCOME" ? "BREAD_SALES" : "RAW_MATERIALS");
                }}
                className="app-input"
              >
                <option value="EXPENSE">Egreso / Gasto Operativo</option>
                <option value="INCOME">Ingreso</option>
              </select>
            </div>
            <div>
              <label className="app-label">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="app-input"
              >
                {Object.entries(TRANSACTION_CATEGORY_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="app-label">Descripción</label>
            <input
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej: Compra 2 bultos harina fuerza 25kg"
              className="app-input"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="app-label">Monto (COP)</label>
              <input
                type="number"
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Fecha</label>
              <input
                type="date"
                required
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Medio de Pago</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="app-input"
              >
                {Object.entries(PAYMENT_METHOD_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="app-label">Proveedor / Pagador</label>
              <input
                value={supplierOrPayer}
                onChange={(e) => setSupplierOrPayer(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">N° Factura / Recibo</label>
              <input
                value={invoiceReference}
                onChange={(e) => setInvoiceReference(e.target.value)}
                className="app-input"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Guardando..." : "Registrar Movimiento"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Vista PDF de Reporte Financiero */}
      {showPdf && report && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 p-4 print:static print:bg-white print:p-0">
          <div className="mx-auto max-w-4xl space-y-4">
            <div className="no-print flex justify-end">
              <button
                type="button"
                onClick={() => setShowPdf(false)}
                className="btn-secondary"
              >
                Cerrar vista previa
              </button>
            </div>

            <PdfSheet
              title="Reporte Financiero y de Ventas"
              subtitle={`Período: ${formatDateCO(from)} al ${formatDateCO(to)}`}
              company={company}
            >
              <div className="pdf-avoid-break grid grid-cols-4 gap-3 rounded-lg border border-slate-300 bg-slate-50 p-3 text-xs">
                <div>
                  <p className="text-slate-600">Ventas Pedidos</p>
                  <p className="text-sm font-black">
                    {formatCOP(report.summary.totalSalesFromOrders)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-600">Costo Estimado</p>
                  <p className="text-sm font-black">
                    {formatCOP(report.summary.totalEstimatedCost)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-600">Ingresos Caja</p>
                  <p className="text-sm font-black">
                    {formatCOP(report.summary.totalIncome)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-600">Egresos Caja</p>
                  <p className="text-sm font-black">
                    {formatCOP(report.summary.totalExpenses)}
                  </p>
                </div>
              </div>

              <div className="pdf-avoid-break">
                <h3 className="mb-2 text-xs font-extrabold uppercase">
                  Ventas por Receta
                </h3>
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr>
                      <th className="border border-slate-300 px-3 py-2 text-left">Receta</th>
                      <th className="border border-slate-300 px-3 py-2 text-right">Unidades</th>
                      <th className="border border-slate-300 px-3 py-2 text-right">Ventas</th>
                      <th className="border border-slate-300 px-3 py-2 text-right">Costo Est.</th>
                      <th className="border border-slate-300 px-3 py-2 text-right">Margen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.salesByRecipe.map((row) => (
                      <tr key={row.recipeId}>
                        <td className="border border-slate-300 px-3 py-1.5 font-bold">
                          {row.recipeName}
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 text-right">
                          {row.unitsSold}
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 text-right">
                          {formatCOP(row.revenue)}
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 text-right">
                          {formatCOP(row.estimatedCost)}
                        </td>
                        <td className="border border-slate-300 px-3 py-1.5 text-right font-bold">
                          {formatCOP(row.grossProfit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </PdfSheet>
          </div>
        </div>
      )}
    </div>
  );
}
