"use client";

import React, { useEffect, useState } from "react";
import { ShoppingBag, Plus, Trash2, CheckCircle2 } from "lucide-react";
import { SmartTable } from "@/components/ui/SmartTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { KpiCard } from "@/components/ui/KpiCard";
import {
  formatCOP,
  formatDateCO,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/format";

interface CustomerOption {
  id: string;
  name: string;
  breadPreferences: string | null;
}

interface BatchOption {
  id: string;
  code: string;
  name: string;
  bakingDate: string;
}

interface RecipeOption {
  id: string;
  name: string;
  defaultLoafWeightG: number;
  pricing: { finalSalePrice: number };
}

interface OrderDto {
  id: string;
  orderNumber: string;
  bakingDate: string;
  status: string;
  paymentMethod: string | null;
  total: number;
  estimatedCost: number;
  totalLoaves: number;
  deliveryNotes: string | null;
  customer: {
    id: string;
    name: string;
    phone: string | null;
    breadPreferences: string | null;
  };
  batch: { id: string; code: string; name: string } | null;
  items: Array<{
    id: string;
    quantity: number;
    loafWeightG: number;
    unitPrice: number;
    lineTotal: number;
    recipe: { name: string };
  }>;
}

const ORDER_FLOW = [
  "REGISTERED",
  "PAID",
  "IN_FERMENTATION",
  "BAKED",
  "DELIVERED",
  "CANCELLED",
];

export default function PedidosPage() {
  const [orders, setOrders] = useState<OrderDto[]>([]);
  const [customers, setCustomers] = useState<CustomerOption[]>([]);
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [recipes, setRecipes] = useState<RecipeOption[]>([]);
  const [filterStatus, setFilterStatus] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  // Modal nuevo pedido
  const [modalOpen, setModalOpen] = useState(false);
  const [customerId, setCustomerId] = useState("");
  const [batchId, setBatchId] = useState("");
  const [bakingDate, setBakingDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState("REGISTERED");
  const [paymentMethod, setPaymentMethod] = useState("NEQUI");
  const [discount, setDiscount] = useState("0");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [items, setItems] = useState<
    Array<{ recipeId: string; quantity: string; loafWeightG: string; unitPrice: string }>
  >([]);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    const [oRes, cRes, bRes, rRes] = await Promise.all([
      fetch("/api/orders"),
      fetch("/api/customers"),
      fetch("/api/production"),
      fetch("/api/recipes"),
    ]);
    const [oJson, cJson, bJson, rJson] = await Promise.all([
      oRes.json(),
      cRes.json(),
      bRes.json(),
      rRes.json(),
    ]);
    setOrders(oJson.orders ?? []);
    setCustomers(cJson.customers ?? []);
    setBatches(bJson.batches ?? []);
    setRecipes(rJson.recipes ?? []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    const firstRecipe = recipes[0];
    setCustomerId(customers[0]?.id ?? "");
    setBatchId("");
    setBakingDate(new Date().toISOString().slice(0, 10));
    setStatus("REGISTERED");
    setPaymentMethod("NEQUI");
    setDiscount("0");
    setDeliveryNotes("");
    setItems(
      firstRecipe
        ? [
            {
              recipeId: firstRecipe.id,
              quantity: "1",
              loafWeightG: String(firstRecipe.defaultLoafWeightG),
              unitPrice: String(firstRecipe.pricing.finalSalePrice),
            },
          ]
        : []
    );
    setModalOpen(true);
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId,
          batchId: batchId || null,
          bakingDate,
          status,
          paymentMethod: paymentMethod || null,
          discount: Number(discount || 0),
          deliveryNotes: deliveryNotes || null,
          items: items.map((it) => ({
            recipeId: it.recipeId,
            quantity: Number(it.quantity),
            loafWeightG: Number(it.loafWeightG),
            unitPrice: Number(it.unitPrice),
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "No se pudo crear el pedido.");
        return;
      }
      setModalOpen(false);
      setToast("Pedido de preventa registrado correctamente.");
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (orderId: string, nextStatus: string) => {
    const res = await fetch(`/api/orders/${orderId}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: nextStatus,
        recordIncome: nextStatus === "PAID",
      }),
    });
    if (res.ok) {
      setToast(
        nextStatus === "PAID"
          ? "Estado actualizado a Pagado (ingreso registrado automáticamente en Finanzas)."
          : `Estado del pedido actualizado a ${ORDER_STATUS_LABELS[nextStatus]}.`
      );
      await loadData();
    }
  };

  const handleDelete = async (order: OrderDto) => {
    if (!window.confirm(`¿Eliminar pedido ${order.orderNumber}?`)) return;
    await fetch(`/api/orders/${order.id}`, { method: "DELETE" });
    await loadData();
  };

  const filtered = filterStatus
    ? orders.filter((o) => o.status === filterStatus)
    : orders;

  const activeOrders = orders.filter(
    (o) => !["DELIVERED", "CANCELLED"].includes(o.status)
  );
  const totalSales = orders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((acc, o) => acc + o.total, 0);

  const formSubtotal = items.reduce(
    (acc, it) => acc + Number(it.quantity || 0) * Number(it.unitPrice || 0),
    0
  );
  const formTotal = Math.max(0, formSubtotal - Number(discount || 0));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Gestión de Pedidos y Lotes (Preventa)
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Control completo por fecha de horneado o lote: Registrado → Pagado → En Fermentación → Horneado → Entregado.
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" />
          Nuevo Pedido
        </button>
      </div>

      {toast && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-600/50 dark:bg-emerald-950/50 dark:text-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast(null)} className="text-xs underline">
            Cerrar
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          title="Pedidos Activos"
          value={String(activeOrders.length)}
          subtitle="Por hornear o entregar"
          icon={ShoppingBag}
          variant="violet"
        />
        <KpiCard
          title="Total Pedidos Registrados"
          value={String(orders.length)}
          subtitle={`${orders.reduce((a, o) => a + o.totalLoaves, 0)} hogazas acumuladas`}
          icon={ShoppingBag}
          variant="vinotinto"
        />
        <KpiCard
          title="Ventas en Pedidos"
          value={formatCOP(totalSales)}
          subtitle="Excluyendo pedidos cancelados"
          icon={ShoppingBag}
          variant="emerald"
        />
      </div>

      {/* Filtro rápido por estado */}
      <div className="app-card flex flex-wrap items-center gap-2 p-3.5">
        <button
          type="button"
          onClick={() => setFilterStatus("")}
          className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
            filterStatus === ""
              ? "bg-vinotinto-800 text-white dark:bg-cyber-pink"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
          }`}
        >
          Todos ({orders.length})
        </button>
        {ORDER_FLOW.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilterStatus(st)}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              filterStatus === st
                ? "bg-vinotinto-800 text-white dark:bg-cyber-pink"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
            }`}
          >
            {ORDER_STATUS_LABELS[st]} ({orders.filter((o) => o.status === st).length})
          </button>
        ))}
      </div>

      <SmartTable
        minWidthClass="min-w-[1040px]"
        isEmpty={filtered.length === 0}
        emptyMessage="No hay pedidos en este estado."
      >
        <thead>
          <tr>
            <th>Pedido</th>
            <th>Cliente y Preferencias</th>
            <th>Lote / Fecha Horneado</th>
            <th>Detalle de Panes</th>
            <th className="text-right">Total COP</th>
            <th>Medio Pago</th>
            <th>Estado del Pedido</th>
            <th className="text-right">Acción</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((order) => (
            <tr key={order.id}>
              <td className="font-bold text-vinotinto-800 dark:text-cyber-cyan">
                {order.orderNumber}
              </td>
              <td>
                <p className="font-bold text-slate-900 dark:text-white">
                  {order.customer.name}
                </p>
                {order.customer.phone && (
                  <p className="text-xs text-slate-500">{order.customer.phone}</p>
                )}
                {order.customer.breadPreferences && (
                  <p className="mt-0.5 text-[11px] italic text-amber-700 dark:text-amber-300">
                    Pref: {order.customer.breadPreferences}
                  </p>
                )}
              </td>
              <td>
                <p className="font-semibold">{formatDateCO(order.bakingDate)}</p>
                {order.batch && (
                  <p className="text-xs text-slate-500">{order.batch.name}</p>
                )}
              </td>
              <td>
                <div className="space-y-0.5 text-xs">
                  {order.items.map((it) => (
                    <p key={it.id} className="font-semibold">
                      {it.quantity}× {it.recipe.name} ({it.loafWeightG}g)
                    </p>
                  ))}
                </div>
              </td>
              <td className="text-right font-black text-slate-900 dark:text-white">
                {formatCOP(order.total)}
              </td>
              <td className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {order.paymentMethod
                  ? PAYMENT_METHOD_LABELS[order.paymentMethod]
                  : "—"}
              </td>
              <td>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    code={order.status}
                    label={ORDER_STATUS_LABELS[order.status] ?? order.status}
                  />
                  <select
                    value={order.status}
                    onChange={(e) => handleStatusChange(order.id, e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800 dark:border-cyber-border dark:bg-cyber-card dark:text-slate-100"
                  >
                    {ORDER_FLOW.map((st) => (
                      <option key={st} value={st}>
                        {ORDER_STATUS_LABELS[st]}
                      </option>
                    ))}
                  </select>
                </div>
              </td>
              <td className="text-right">
                <button
                  type="button"
                  onClick={() => handleDelete(order)}
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  title="Eliminar pedido"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </SmartTable>

      {/* Modal Nuevo Pedido */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar Nuevo Pedido (Preventa)"
        subtitle="Vincula el pedido a un cliente y opcionalmente a un lote de horneado."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleCreateOrder} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="app-label">Cliente</label>
              <select
                required
                value={customerId}
                onChange={(e) => setCustomerId(e.target.value)}
                className="app-input"
              >
                <option value="">Selecciona un cliente...</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="app-label">Lote de Producción (Opcional)</label>
              <select
                value={batchId}
                onChange={(e) => {
                  setBatchId(e.target.value);
                  const found = batches.find((b) => b.id === e.target.value);
                  if (found) setBakingDate(found.bakingDate.slice(0, 10));
                }}
                className="app-input"
              >
                <option value="">Sin lote asignado todavía</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({formatDateCO(b.bakingDate)})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="app-label">Fecha de Horneado</label>
              <input
                type="date"
                required
                value={bakingDate}
                onChange={(e) => setBakingDate(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Estado Inicial</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="app-input"
              >
                {ORDER_FLOW.filter((s) => s !== "CANCELLED").map((st) => (
                  <option key={st} value={st}>
                    {ORDER_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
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

          <div className="space-y-2.5 rounded-2xl border border-slate-200 p-4 dark:border-cyber-border">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                Panes del Pedido
              </p>
              <button
                type="button"
                onClick={() => {
                  const first = recipes[0];
                  if (!first) return;
                  setItems((prev) => [
                    ...prev,
                    {
                      recipeId: first.id,
                      quantity: "1",
                      loafWeightG: String(first.defaultLoafWeightG),
                      unitPrice: String(first.pricing.finalSalePrice),
                    },
                  ]);
                }}
                className="btn-secondary py-1 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar pan
              </button>
            </div>

            {items.map((it, idx) => (
              <div
                key={idx}
                className="grid items-end gap-2 rounded-xl bg-slate-50 p-3 dark:bg-cyber-surface sm:grid-cols-12"
              >
                <div className="sm:col-span-5">
                  <label className="app-label">Receta</label>
                  <select
                    value={it.recipeId}
                    onChange={(e) => {
                      const rec = recipes.find((r) => r.id === e.target.value);
                      setItems((prev) =>
                        prev.map((row, i) =>
                          i === idx
                            ? {
                                ...row,
                                recipeId: e.target.value,
                                loafWeightG: rec
                                  ? String(rec.defaultLoafWeightG)
                                  : row.loafWeightG,
                                unitPrice: rec
                                  ? String(rec.pricing.finalSalePrice)
                                  : row.unitPrice,
                              }
                            : row
                        )
                      );
                    }}
                    className="app-input"
                  >
                    {recipes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="app-label">Cant.</label>
                  <input
                    type="number"
                    min={1}
                    step="1"
                    required
                    value={it.quantity}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, quantity: e.target.value } : row
                        )
                      )
                    }
                    className="app-input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="app-label">Peso (g)</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={it.loafWeightG}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, loafWeightG: e.target.value } : row
                        )
                      )
                    }
                    className="app-input"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="app-label">Precio (COP)</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={it.unitPrice}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, unitPrice: e.target.value } : row
                        )
                      )
                    }
                    className="app-input"
                  />
                </div>
                <div className="flex justify-end sm:col-span-1">
                  <button
                    type="button"
                    disabled={items.length <= 1}
                    onClick={() =>
                      setItems((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded-lg p-2 text-rose-600 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="app-label">Descuento (COP)</label>
              <input
                type="number"
                step="any"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="app-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="app-label">Notas de Entrega</label>
              <input
                value={deliveryNotes}
                onChange={(e) => setDeliveryNotes(e.target.value)}
                placeholder="Ej: Entregar tajado después de las 4 PM"
                className="app-input"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-vinotinto-50 px-4 py-3 dark:bg-cyber-surface">
            <span className="text-xs font-bold uppercase text-vinotinto-900 dark:text-slate-300">
              Total Pedido
            </span>
            <span className="text-xl font-black text-vinotinto-900 dark:text-cyber-cyan">
              {formatCOP(formTotal)}
            </span>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving || !customerId || items.length === 0}
              className="btn-primary"
            >
              {saving ? "Guardando..." : "Crear Pedido"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
