"use client";

import React, { useEffect, useState } from "react";
import {
  Package,
  Plus,
  AlertTriangle,
  ArrowUpDown,
  Edit3,
  Trash2,
  SlidersHorizontal,
  CheckCircle2,
} from "lucide-react";
import { KpiCard } from "@/components/ui/KpiCard";
import { SmartTable } from "@/components/ui/SmartTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import {
  formatCOP,
  formatCOPExact,
  formatNumberCO,
  INGREDIENT_CATEGORY_LABELS,
  UNIT_FULL_LABELS,
  UNIT_LABELS,
} from "@/lib/format";

interface IngredientDto {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  currentStock: number;
  minStock: number;
  costPerUnit: number;
  costPerBaseUnit: number;
  supplier: string | null;
  notes: string | null;
  isActive: boolean;
  alertLevel: "OK" | "LOW" | "OUT";
}

export default function InventarioPage() {
  const [ingredients, setIngredients] = useState<IngredientDto[]>([]);
  const [search, setSearch] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Modal crear/editar insumo
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<IngredientDto | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [category, setCategory] = useState("FLOUR");
  const [unit, setUnit] = useState("KILOGRAM");
  const [currentStock, setCurrentStock] = useState("0");
  const [minStock, setMinStock] = useState("5");
  const [costPerUnit, setCostPerUnit] = useState("0");
  const [supplier, setSupplier] = useState("");
  const [notes, setNotes] = useState("");

  // Modal movimiento de stock (compra / ajuste / merma)
  const [moveTarget, setMoveTarget] = useState<IngredientDto | null>(null);
  const [moveType, setMoveType] = useState<"PURCHASE" | "MANUAL_ADJUSTMENT" | "WASTE" | "RETURN">("PURCHASE");
  const [moveQty, setMoveQty] = useState("");
  const [moveCost, setMoveCost] = useState("");
  const [moveNotes, setMoveNotes] = useState("");
  const [moving, setMoving] = useState(false);

  // Edición rápida de alerta de stock mínimo
  const [quickMinTarget, setQuickMinTarget] = useState<IngredientDto | null>(null);
  const [quickMinVal, setQuickMinVal] = useState("");

  const loadData = async () => {
    const res = await fetch("/api/ingredients");
    const json = await res.json();
    setIngredients(json.ingredients ?? []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setCode(`INS-${String(ingredients.length + 1).padStart(3, "0")}`);
    setName("");
    setCategory("FLOUR");
    setUnit("KILOGRAM");
    setCurrentStock("0");
    setMinStock("5");
    setCostPerUnit("0");
    setSupplier("");
    setNotes("");
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEdit = (ing: IngredientDto) => {
    setEditing(ing);
    setCode(ing.code);
    setName(ing.name);
    setCategory(ing.category);
    setUnit(ing.unit);
    setCurrentStock(String(ing.currentStock));
    setMinStock(String(ing.minStock));
    setCostPerUnit(String(ing.costPerUnit));
    setSupplier(ing.supplier ?? "");
    setNotes(ing.notes ?? "");
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    try {
      const url = editing ? `/api/ingredients/${editing.id}` : "/api/ingredients";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          name,
          category,
          unit,
          currentStock: Number(currentStock),
          minStock: Number(minStock),
          costPerUnit: Number(costPerUnit),
          supplier: supplier || null,
          notes: notes || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Error guardando insumo.");
        return;
      }
      setModalOpen(false);
      setToast(editing ? "Insumo actualizado." : "Insumo creado en inventario.");
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveTarget) return;
    setMoving(true);
    try {
      const res = await fetch(`/api/ingredients/${moveTarget.id}/movements`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: moveType,
          quantity: Number(moveQty),
          unitCost: moveCost ? Number(moveCost) : null,
          notes: moveNotes || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "Error registrando movimiento.");
        return;
      }
      setMoveTarget(null);
      setMoveQty("");
      setMoveCost("");
      setMoveNotes("");
      setToast("Movimiento de inventario registrado en Kardex.");
      await loadData();
    } finally {
      setMoving(false);
    }
  };

  const handleQuickMinSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickMinTarget) return;
    await fetch(`/api/ingredients/${quickMinTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ minStock: Number(quickMinVal) }),
    });
    setQuickMinTarget(null);
    setToast("Límite mínimo de alerta actualizado.");
    await loadData();
  };

  const handleDelete = async (ing: IngredientDto) => {
    if (!window.confirm(`¿Eliminar o desactivar "${ing.name}"?`)) return;
    await fetch(`/api/ingredients/${ing.id}`, { method: "DELETE" });
    setToast("Insumo actualizado.");
    await loadData();
  };

  const filtered = ingredients.filter((i) => {
    const matchText =
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.code.toLowerCase().includes(search.toLowerCase());
    const matchLow = !onlyLow || i.alertLevel !== "OK";
    return matchText && matchLow;
  });

  const lowCount = ingredients.filter(
    (i) => i.isActive && i.alertLevel !== "OK"
  ).length;
  const totalValue = ingredients.reduce(
    (acc, i) => acc + i.currentStock * i.costPerUnit,
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Inventario y Materia Prima
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Control de harinas, sal, masa madre, semillas y empaques con alertas configurables y descuento automático.
          </p>
        </div>

        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Registrar Insumo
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
          title="Total Insumos"
          value={String(ingredients.length)}
          subtitle="Catálogo activo de materias primas"
          icon={Package}
          variant="cyan"
        />
        <KpiCard
          title="Alertas de Stock Bajo"
          value={String(lowCount)}
          subtitle="Ajustables en un clic según tu producción"
          icon={AlertTriangle}
          variant={lowCount > 0 ? "rose" : "emerald"}
        />
        <KpiCard
          title="Valor del Inventario"
          value={formatCOP(totalValue)}
          subtitle="Costo total valorizado en bodega"
          icon={SlidersHorizontal}
          variant="vinotinto"
        />
      </div>

      {/* Filtros */}
      <div className="app-card flex flex-wrap items-center justify-between gap-3 p-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre o código (ej: Harina, Sal, Bolsa)..."
          className="app-input max-w-md"
        />
        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
          <input
            type="checkbox"
            checked={onlyLow}
            onChange={(e) => setOnlyLow(e.target.checked)}
            className="h-4 w-4 accent-vinotinto-800"
          />
          Mostrar solo alertas de stock bajo
        </label>
      </div>

      <SmartTable
        minWidthClass="min-w-[960px]"
        isEmpty={filtered.length === 0}
        emptyMessage="No hay insumos que coincidan con el filtro."
      >
        <thead>
          <tr>
            <th>Código / Insumo</th>
            <th>Categoría</th>
            <th className="text-right">Stock Actual</th>
            <th className="text-right">Stock Mínimo</th>
            <th>Estado</th>
            <th className="text-right">Costo / Unidad</th>
            <th className="text-right">Costo / g o und</th>
            <th className="text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map((ing) => (
            <tr key={ing.id}>
              <td>
                <p className="font-bold text-slate-900 dark:text-white">
                  {ing.name}
                </p>
                <p className="text-xs text-slate-500">
                  {ing.code}
                  {ing.supplier ? ` · ${ing.supplier}` : ""}
                </p>
              </td>
              <td className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {INGREDIENT_CATEGORY_LABELS[ing.category] ?? ing.category}
              </td>
              <td className="text-right font-black text-slate-900 dark:text-white">
                {formatNumberCO(ing.currentStock, 3)} {UNIT_LABELS[ing.unit]}
              </td>
              <td className="text-right">
                <button
                  type="button"
                  onClick={() => {
                    setQuickMinTarget(ing);
                    setQuickMinVal(String(ing.minStock));
                  }}
                  title="Clic para ajustar límite de alerta rápidamente"
                  className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-2 py-1 text-xs font-semibold text-slate-700 hover:border-vinotinto-700 hover:text-vinotinto-800 dark:border-cyber-border dark:text-slate-300 dark:hover:border-cyber-cyan"
                >
                  {formatNumberCO(ing.minStock, 3)} {UNIT_LABELS[ing.unit]}
                  <SlidersHorizontal className="h-3 w-3" />
                </button>
              </td>
              <td>
                <StatusBadge
                  code={ing.alertLevel}
                  label={
                    ing.alertLevel === "OUT"
                      ? "Agotado"
                      : ing.alertLevel === "LOW"
                        ? "Stock Bajo"
                        : "Óptimo"
                  }
                />
              </td>
              <td className="text-right font-semibold">
                {formatCOP(ing.costPerUnit)} / {UNIT_LABELS[ing.unit]}
              </td>
              <td className="text-right text-xs font-semibold text-slate-600 dark:text-slate-300">
                {formatCOPExact(ing.costPerBaseUnit)}
              </td>
              <td className="text-right">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setMoveTarget(ing);
                      setMoveType("PURCHASE");
                      setMoveQty("");
                      setMoveCost(String(ing.costPerUnit));
                      setMoveNotes("");
                    }}
                    className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-700/50 dark:bg-emerald-950/50 dark:text-emerald-300"
                    title="Registrar compra, ajuste o merma"
                  >
                    <ArrowUpDown className="inline h-3.5 w-3.5" /> Stock
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(ing)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-vinotinto-800 dark:hover:bg-slate-800"
                    title="Editar"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(ing)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                    title="Eliminar"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </SmartTable>

      {/* Modal Crear / Editar Insumo */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Editar Insumo" : "Nuevo Insumo de Panadería"}
        subtitle="Define unidad de medida, costo en COP y umbral de alerta mínima."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="app-label">Código</label>
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="HAR-001"
                className="app-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="app-label">Nombre del Insumo</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Harina de Trigo Fuerza"
                className="app-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="app-label">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="app-input"
              >
                {Object.entries(INGREDIENT_CATEGORY_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="app-label">Unidad de Medida</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="app-input"
              >
                {Object.entries(UNIT_FULL_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="app-label">Stock Actual ({UNIT_LABELS[unit]})</label>
              <input
                type="number"
                step="any"
                required
                value={currentStock}
                onChange={(e) => setCurrentStock(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Stock Mínimo Alerta ({UNIT_LABELS[unit]})</label>
              <input
                type="number"
                step="any"
                required
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Costo por {UNIT_LABELS[unit]} (COP)</label>
              <input
                type="number"
                step="any"
                required
                value={costPerUnit}
                onChange={(e) => setCostPerUnit(e.target.value)}
                className="app-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="app-label">Proveedor (opcional)</label>
              <input
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="Ej: Molinos del Cauca"
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Observaciones</label>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej: Proteína 13.5%"
                className="app-input"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Guardando..." : "Guardar Insumo"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Movimiento de Stock */}
      <Modal
        open={Boolean(moveTarget)}
        onClose={() => setMoveTarget(null)}
        title={`Movimiento de Stock · ${moveTarget?.name ?? ""}`}
        subtitle={`Stock actual: ${formatNumberCO(moveTarget?.currentStock, 3)} ${UNIT_LABELS[moveTarget?.unit ?? "GRAM"]}`}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleMovement} className="space-y-4">
          <div>
            <label className="app-label">Tipo de Movimiento</label>
            <select
              value={moveType}
              onChange={(e) =>
                setMoveType(
                  e.target.value as
                    | "PURCHASE"
                    | "MANUAL_ADJUSTMENT"
                    | "WASTE"
                    | "RETURN"
                )
              }
              className="app-input"
            >
              <option value="PURCHASE">Compra / Entrada de Insumo (+)</option>
              <option value="MANUAL_ADJUSTMENT">Ajuste Manual (+/-)</option>
              <option value="WASTE">Merma / Desperdicio (-)</option>
              <option value="RETURN">Devolución (+)</option>
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="app-label">
                Cantidad ({UNIT_LABELS[moveTarget?.unit ?? "GRAM"]})
              </label>
              <input
                type="number"
                step="any"
                required
                value={moveQty}
                onChange={(e) => setMoveQty(e.target.value)}
                placeholder={
                  moveType === "MANUAL_ADJUSTMENT"
                    ? "Ej: 2.5 o -1.5"
                    : "Ej: 10"
                }
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Costo unitario (COP)</label>
              <input
                type="number"
                step="any"
                value={moveCost}
                onChange={(e) => setMoveCost(e.target.value)}
                className="app-input"
              />
            </div>
          </div>
          <div>
            <label className="app-label">Nota / Motivo</label>
            <input
              value={moveNotes}
              onChange={(e) => setMoveNotes(e.target.value)}
              placeholder="Ej: Compra bulto 25kg factura #123"
              className="app-input"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMoveTarget(null)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" disabled={moving} className="btn-primary">
              {moving ? "Aplicando..." : "Registrar Movimiento"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Rápido de Límite de Alerta */}
      <Modal
        open={Boolean(quickMinTarget)}
        onClose={() => setQuickMinTarget(null)}
        title={`Ajustar Alerta Mínima · ${quickMinTarget?.name ?? ""}`}
        subtitle="Modifica fácilmente este umbral cuando cambie tu volumen mensual de producción."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleQuickMinSave} className="space-y-4">
          <div>
            <label className="app-label">
              Nuevo Stock Mínimo ({UNIT_LABELS[quickMinTarget?.unit ?? "GRAM"]})
            </label>
            <input
              type="number"
              step="any"
              required
              value={quickMinVal}
              onChange={(e) => setQuickMinVal(e.target.value)}
              className="app-input"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setQuickMinTarget(null)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primary">
              Guardar Límite
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
