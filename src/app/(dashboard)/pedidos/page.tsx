"use client";

import React, { useEffect, useState } from "react";
import {
  ShoppingBag,
  Plus,
  Trash2,
  CheckCircle2,
  UserPlus,
  X,
  MessageCircle,
  MapPin,
  Phone,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { SmartTable } from "@/components/ui/SmartTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { KpiCard } from "@/components/ui/KpiCard";
import {
  formatCOP,
  formatDateCO,
  ORDER_CHANNEL_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/format";

interface CustomerOption {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  neighborhood: string | null;
  email: string | null;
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
  createdAt: string;
  status: string;
  channel: string;
  paymentMethod: string | null;
  total: number;
  estimatedCost: number;
  totalLoaves: number;
  syncedToFinance?: boolean;
  deliveryNotes: string | null;
  customer: {
    id: string;
    name: string;
    phone: string | null;
    address: string | null;
    neighborhood: string | null;
    breadPreferences: string | null;
  };
  batch: { id: string; code: string; name: string; bakingDate: string } | null;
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
  const [channel, setChannel] = useState("WHATSAPP");
  const [status, setStatus] = useState("REGISTERED");
  const [paymentMethod, setPaymentMethod] = useState("NEQUI");
  const [discount, setDiscount] = useState("0");
  const [deliveryNotes, setDeliveryNotes] = useState("");
  const [items, setItems] = useState<
    Array<{ recipeId: string; quantity: string; loafWeightG: string; unitPrice: string }>
  >([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Creación rápida inline de cliente con botón "+"
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custAddress, setCustAddress] = useState("");
  const [custNeighborhood, setCustNeighborhood] = useState("");
  const [custEmail, setCustEmail] = useState("");
  const [custDocType, setCustDocType] = useState("NONE");
  const [custDocNumber, setCustDocNumber] = useState("");
  const [custPrefs, setCustPrefs] = useState("");
  const [savingCustomer, setSavingCustomer] = useState(false);
  const [customerError, setCustomerError] = useState<string | null>(null);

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

  const resetInlineCustomer = () => {
    setCustName("");
    setCustPhone("");
    setCustAddress("");
    setCustNeighborhood("");
    setCustEmail("");
    setCustDocType("NONE");
    setCustDocNumber("");
    setCustPrefs("");
    setCustomerError(null);
  };

  const openCreateModal = () => {
    const firstRecipe = recipes[0];
    setCustomerId(customers[0]?.id ?? "");
    setBatchId("");
    setChannel("WHATSAPP");
    setStatus("REGISTERED");
    setPaymentMethod("NEQUI");
    setDiscount("0");
    setDeliveryNotes("");
    setFormError(null);
    setShowNewCustomer(customers.length === 0);
    resetInlineCustomer();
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

  const handleSaveInlineCustomer = async () => {
    if (custName.trim().length < 2) {
      setCustomerError("Ingresa el nombre completo del cliente.");
      return;
    }

    setSavingCustomer(true);
    setCustomerError(null);
    try {
      const res = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: custName.trim(),
          phone: custPhone.trim() || null,
          address: custAddress.trim() || null,
          neighborhood: custNeighborhood.trim() || null,
          email: custEmail.trim() || null,
          documentType: custDocType,
          documentNumber: custDocNumber.trim() || null,
          breadPreferences: custPrefs.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCustomerError(json.error || "No se pudo guardar el cliente.");
        return;
      }

      const created: CustomerOption = json.customer;
      setCustomers((prev) => [created, ...prev]);
      setCustomerId(created.id);
      setShowNewCustomer(false);
      resetInlineCustomer();
    } catch {
      setCustomerError("Error de conexión al registrar el cliente.");
    } finally {
      setSavingCustomer(false);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!customerId) {
      setFormError("Selecciona un cliente o créalo con el botón '+'.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId,
          batchId: batchId || null,
          channel,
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
        setFormError(json.error || "No se pudo crear el pedido.");
        return;
      }
      setModalOpen(false);
      setToast(
        "Pedido registrado y sincronizado automáticamente con Finanzas."
      );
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
        recordIncome: nextStatus !== "CANCELLED",
      }),
    });
    if (res.ok) {
      setToast(
        nextStatus === "CANCELLED"
          ? "Pedido cancelado y movimiento retirado automáticamente de Finanzas."
          : `Estado actualizado a ${ORDER_STATUS_LABELS[nextStatus]} (sincronizado con Finanzas).`
      );
      await loadData();
    }
  };

  const handleDelete = async (order: OrderDto) => {
    if (
      !window.confirm(
        `¿Eliminar pedido ${order.orderNumber}? También se eliminará su registro automático en Finanzas.`
      )
    )
      return;
    await fetch(`/api/orders/${order.id}`, { method: "DELETE" });
    setToast(`Pedido ${order.orderNumber} eliminado de Pedidos y Finanzas.`);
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

  const selectedCustomer = customers.find((c) => c.id === customerId) ?? null;

  const formSubtotal = items.reduce(
    (acc, it) => acc + Number(it.quantity || 0) * Number(it.unitPrice || 0),
    0
  );
  const formTotal = Math.max(0, formSubtotal - Number(discount || 0));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Gestión de Pedidos y Clientes
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Registra clientes y pedidos por canal (WhatsApp, Instagram, etc.), vincúlalos a un lote de producción y sincroniza ingresos automáticamente en Finanzas.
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
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toast}
          </span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs underline"
          >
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
          subtitle={`${orders.reduce((a, o) => a + o.totalLoaves, 0)} hogazas · ${customers.length} clientes`}
          icon={ShoppingBag}
          variant="vinotinto"
        />
        <KpiCard
          title="Ventas Sincronizadas"
          value={formatCOP(totalSales)}
          subtitle="Registradas automáticamente en Finanzas"
          icon={Sparkles}
          variant="emerald"
        />
      </div>

      {/* Filtro rápido por estado */}
      <div className="app-card flex flex-wrap items-center gap-2 p-3.5">
        <button
          type="button"
          onClick={() => setFilterStatus("")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            filterStatus === ""
              ? "bg-vinotinto-800 text-white dark:bg-vinotinto-600"
              : "bg-linen-200/70 text-slate-700 hover:bg-linen-200 dark:bg-obsidian-elevated dark:text-slate-200"
          }`}
        >
          Todos ({orders.length})
        </button>
        {ORDER_FLOW.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilterStatus(st)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              filterStatus === st
                ? "bg-vinotinto-800 text-white dark:bg-vinotinto-600"
                : "bg-linen-200/70 text-slate-700 hover:bg-linen-200 dark:bg-obsidian-elevated dark:text-slate-200"
            }`}
          >
            {ORDER_STATUS_LABELS[st]} ({orders.filter((o) => o.status === st).length})
          </button>
        ))}
      </div>

      <SmartTable
        minWidthClass="min-w-[1120px]"
        isEmpty={filtered.length === 0}
        emptyMessage="No hay pedidos en este estado."
      >
        <thead>
          <tr>
            <th>Pedido / Canal</th>
            <th>Cliente y Entrega</th>
            <th>Lote de Producción</th>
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
              <td>
                <p className="font-mono font-bold text-vinotinto-800 dark:text-rose-300">
                  {order.orderNumber}
                </p>
                <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-vinotinto-200 bg-vinotinto-50 px-2 py-0.5 text-[10px] font-bold text-vinotinto-800 dark:border-vinotinto-700/60 dark:bg-vinotinto-950/60 dark:text-rose-200">
                  <MessageCircle className="h-3 w-3" />
                  {ORDER_CHANNEL_LABELS[order.channel] ?? order.channel}
                </span>
              </td>
              <td>
                <p className="font-bold text-slate-900 dark:text-white">
                  {order.customer.name}
                </p>
                {order.customer.phone && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {order.customer.phone}
                  </p>
                )}
                {(order.customer.address || order.customer.neighborhood) && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {[order.customer.address, order.customer.neighborhood]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                )}
                {order.customer.breadPreferences && (
                  <p className="mt-0.5 text-[11px] italic text-vinotinto-700 dark:text-rose-300">
                    Pref: {order.customer.breadPreferences}
                  </p>
                )}
              </td>
              <td>
                {order.batch ? (
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {order.batch.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {order.batch.code} · {formatDateCO(order.batch.bakingDate)}
                    </p>
                  </div>
                ) : (
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      Sin lote asignado
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Reg: {formatDateCO(order.createdAt)}
                    </p>
                  </div>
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
              <td className="text-right">
                <p className="font-mono font-black text-slate-900 dark:text-white">
                  {formatCOP(order.total)}
                </p>
                {order.syncedToFinance && (
                  <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                    En Finanzas ✓
                  </span>
                )}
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
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800 dark:border-obsidian-border dark:bg-obsidian-card dark:text-slate-100"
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
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                  title="Eliminar pedido"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </SmartTable>

      {/* Modal Nuevo Pedido con registro inline de cliente (+) */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar Nuevo Pedido"
        subtitle="Selecciona un cliente o presiona '+' para crear uno nuevo. El ingreso se sincroniza automáticamente con Finanzas."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleCreateOrder} className="space-y-4">
          {formError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-600/60 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Cliente + Botón "+" inline */}
          <div className="space-y-3 rounded-2xl border border-slate-200/90 bg-linen-100/50 p-4 dark:border-obsidian-border dark:bg-obsidian-surface/60">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="app-label">Cliente</label>
                <div className="flex items-center gap-2">
                  <select
                    required={!showNewCustomer}
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="app-input flex-1"
                  >
                    <option value="">Selecciona un cliente...</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.phone ? ` · ${c.phone}` : ""}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setShowNewCustomer((prev) => !prev);
                      setCustomerError(null);
                    }}
                    title="Agregar nuevo cliente"
                    aria-label="Agregar nuevo cliente"
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border font-bold transition ${
                      showNewCustomer
                        ? "border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-600 dark:bg-rose-950/60 dark:text-rose-200"
                        : "border-vinotinto-700 bg-vinotinto-800 text-white hover:bg-vinotinto-900 dark:border-vinotinto-500 dark:bg-vinotinto-600"
                    }`}
                  >
                    {showNewCustomer ? (
                      <X className="h-4 w-4" />
                    ) : (
                      <Plus className="h-5 w-5" />
                    )}
                  </button>
                </div>

                {selectedCustomer && !showNewCustomer && (
                  <div className="mt-2 flex flex-wrap gap-3 text-[11px] text-slate-600 dark:text-slate-300">
                    {selectedCustomer.phone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3 text-vinotinto-700 dark:text-rose-300" />
                        {selectedCustomer.phone}
                      </span>
                    )}
                    {(selectedCustomer.address || selectedCustomer.neighborhood) && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-vinotinto-700 dark:text-rose-300" />
                        {[selectedCustomer.address, selectedCustomer.neighborhood]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="app-label">Lote de Producción (Opcional)</label>
                <select
                  value={batchId}
                  onChange={(e) => setBatchId(e.target.value)}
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

            {/* Formulario inline de nuevo cliente al pulsar "+" */}
            {showNewCustomer && (
              <div className="space-y-3 rounded-xl border border-vinotinto-200 bg-white p-4 shadow-sm dark:border-vinotinto-700/60 dark:bg-obsidian-card">
                <div className="flex items-center justify-between">
                  <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-vinotinto-800 dark:text-rose-300">
                    <UserPlus className="h-4 w-4" />
                    Datos del Nuevo Cliente
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowNewCustomer(false)}
                    className="text-xs font-semibold text-slate-500 hover:underline"
                  >
                    Ocultar
                  </button>
                </div>

                {customerError && (
                  <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-200">
                    {customerError}
                  </p>
                )}

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="app-label">Nombre Completo *</label>
                    <input
                      value={custName}
                      onChange={(e) => setCustName(e.target.value)}
                      placeholder="Ej: Laura Gómez"
                      className="app-input"
                    />
                  </div>
                  <div>
                    <label className="app-label">Teléfono / WhatsApp</label>
                    <input
                      value={custPhone}
                      onChange={(e) => setCustPhone(e.target.value)}
                      placeholder="Ej: 300 123 4567"
                      className="app-input"
                    />
                  </div>
                  <div>
                    <label className="app-label">Dirección</label>
                    <input
                      value={custAddress}
                      onChange={(e) => setCustAddress(e.target.value)}
                      placeholder="Ej: Calle 45 # 12-34 Apto 301"
                      className="app-input"
                    />
                  </div>
                  <div>
                    <label className="app-label">Barrio / Sector</label>
                    <input
                      value={custNeighborhood}
                      onChange={(e) => setCustNeighborhood(e.target.value)}
                      placeholder="Ej: Chapinero / Laureles"
                      className="app-input"
                    />
                  </div>
                  <div>
                    <label className="app-label">Correo Electrónico</label>
                    <input
                      type="email"
                      value={custEmail}
                      onChange={(e) => setCustEmail(e.target.value)}
                      placeholder="cliente@correo.com"
                      className="app-input"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="app-label">Doc.</label>
                      <select
                        value={custDocType}
                        onChange={(e) => setCustDocType(e.target.value)}
                        className="app-input px-2"
                      >
                        <option value="NONE">—</option>
                        <option value="CC">CC</option>
                        <option value="NIT">NIT</option>
                        <option value="CE">CE</option>
                        <option value="PASSPORT">Pas.</option>
                      </select>
                    </div>
                    <div className="col-span-2">
                      <label className="app-label">Número</label>
                      <input
                        value={custDocNumber}
                        onChange={(e) => setCustDocNumber(e.target.value)}
                        placeholder="Opcional"
                        className="app-input"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="app-label">Preferencias de Pan</label>
                  <input
                    value={custPrefs}
                    onChange={(e) => setCustPrefs(e.target.value)}
                    placeholder="Ej: Corteza bien tostada, tajado delgado, sin semillas"
                    className="app-input"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={savingCustomer}
                    onClick={handleSaveInlineCustomer}
                    className="btn-primary py-2 text-xs"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    {savingCustomer ? "Guardando cliente..." : "Guardar y Seleccionar Cliente"}
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Canal del pedido, Estado y Medio de Pago (SIN Fecha de Horneado) */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="app-label">Medio del Pedido</label>
              <select
                value={channel}
                onChange={(e) => setChannel(e.target.value)}
                className="app-input"
              >
                {Object.entries(ORDER_CHANNEL_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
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

          <div className="space-y-2.5 rounded-2xl border border-slate-200 p-4 dark:border-obsidian-border">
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
                className="grid items-end gap-2 rounded-xl bg-linen-100/70 p-3 dark:bg-obsidian-surface sm:grid-cols-12"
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

          <div className="flex items-center justify-between rounded-xl bg-vinotinto-50 px-4 py-3 dark:bg-obsidian-surface">
            <div>
              <span className="text-xs font-bold uppercase text-vinotinto-900 dark:text-slate-300">
                Total Pedido
              </span>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                Se registrará automáticamente como ingreso en Finanzas.
              </p>
            </div>
            <span className="font-mono text-xl font-black text-vinotinto-900 dark:text-rose-300">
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
