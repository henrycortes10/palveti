"use client";

import React, { useEffect, useState } from "react";
import {
  Flame,
  Plus,
  CheckCircle2,
  Printer,
  Trash2,
  PackageCheck,
} from "lucide-react";
import { SmartTable } from "@/components/ui/SmartTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { PdfSheet, type CompanySettingsDto } from "@/components/pdf/PdfSheet";
import {
  formatCOP,
  formatDateCO,
  formatNumberCO,
  PRODUCTION_STATUS_LABELS,
  UNIT_LABELS,
} from "@/lib/format";

interface RecipeSimple {
  id: string;
  code: string;
  name: string;
  defaultLoafWeightG: number;
}

interface BatchDto {
  id: string;
  code: string;
  name: string;
  bakingDate: string;
  status: string;
  inventoryDeducted: boolean;
  deductedAt: string | null;
  notes: string | null;
  totalLoaves: number;
  totalDoughWeightG: number;
  totalEstimatedCost: number;
  ordersCount: number;
  items: Array<{
    id: string;
    recipeId: string;
    recipeCode: string;
    recipeName: string;
    quantity: number;
    loafWeightG: number;
    totalDoughWeightG: number;
    estimatedUnitCost: number;
  }>;
  ingredientsSummary: Array<{
    ingredientId: string;
    ingredientName: string;
    requiredQtyInBaseUnit: number;
    deductedQtyInStockUnit: number;
    stockUnit: string;
    unitCostAtTime: number;
    totalCost: number;
  }>;
}

export default function ProduccionPage() {
  const [batches, setBatches] = useState<BatchDto[]>([]);
  const [recipes, setRecipes] = useState<RecipeSimple[]>([]);
  const [company, setCompany] = useState<CompanySettingsDto | null>(null);
  const [printBatch, setPrintBatch] = useState<BatchDto | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Modal nuevo lote
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [bakingDate, setBakingDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<
    Array<{ recipeId: string; quantity: string; loafWeightG: string }>
  >([]);
  const [saving, setSaving] = useState(false);

  const loadData = async () => {
    const [bRes, rRes, cRes] = await Promise.all([
      fetch("/api/production"),
      fetch("/api/recipes"),
      fetch("/api/settings/company"),
    ]);
    const bJson = await bRes.json();
    const rJson = await rRes.json();
    const cJson = await cRes.json();
    setBatches(bJson.batches ?? []);
    setRecipes(rJson.recipes ?? []);
    setCompany(cJson.settings ?? null);
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    const first = recipes[0];
    setName("");
    setBakingDate(new Date().toISOString().slice(0, 10));
    setNotes("");
    setItems(
      first
        ? [
            {
              recipeId: first.id,
              quantity: "10",
              loafWeightG: String(first.defaultLoafWeightG),
            },
          ]
        : []
    );
    setModalOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/production", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          bakingDate,
          notes: notes || null,
          items: items.map((i) => ({
            recipeId: i.recipeId,
            quantity: Number(i.quantity),
            loafWeightG: Number(i.loafWeightG),
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        alert(json.error || "Error creando lote.");
        return;
      }
      setModalOpen(false);
      setToast("Orden de producción creada.");
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleApproveAndDeduct = async (batch: BatchDto) => {
    if (
      !window.confirm(
        `¿Aprobar el lote "${batch.name}" y descontar automáticamente todos sus insumos del inventario?`
      )
    ) {
      return;
    }

    const res = await fetch(`/api/production/${batch.id}/approve`, {
      method: "POST",
    });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "No se pudo aprobar el lote.");
      return;
    }

    const shortageMsg =
      json.shortages?.length > 0
        ? ` Nota: faltante detectado en ${json.shortages.join("; ")}.`
        : "";
    setToast(`Lote ${batch.code} aprobado e inventario descontado.${shortageMsg}`);
    await loadData();
  };

  const handleStatusChange = async (batchId: string, status: string) => {
    await fetch(`/api/production/${batchId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await loadData();
  };

  const handleDelete = async (batch: BatchDto) => {
    if (!window.confirm(`¿Eliminar lote "${batch.name}"?`)) return;
    const res = await fetch(`/api/production/${batch.id}`, { method: "DELETE" });
    const json = await res.json();
    if (!res.ok) {
      alert(json.error || "No se pudo eliminar.");
      return;
    }
    setToast("Lote eliminado.");
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Órdenes de Producción y Lotes
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Aprueba lotes para descontar insumos del inventario automáticamente e imprime la orden de pesaje en PDF.
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className="btn-primary">
          <Plus className="h-4 w-4" />
          Nueva Orden de Producción
        </button>
      </div>

      {toast && (
        <div className="no-print flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-600/50 dark:bg-emerald-950/50 dark:text-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast(null)} className="text-xs underline">
            Cerrar
          </button>
        </div>
      )}

      <SmartTable
        minWidthClass="min-w-[980px]"
        isEmpty={batches.length === 0}
        emptyMessage="No hay órdenes de producción creadas todavía."
      >
        <thead>
          <tr>
            <th>Lote</th>
            <th>Fecha Horneado</th>
            <th>Recetas / Hogazas</th>
            <th className="text-right">Masa Total</th>
            <th className="text-right">Costo Est.</th>
            <th>Estado</th>
            <th>Inventario</th>
            <th className="text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {batches.map((batch) => (
            <tr key={batch.id}>
              <td>
                <p className="font-bold text-slate-900 dark:text-white">
                  {batch.name}
                </p>
                <p className="text-xs text-slate-500">{batch.code}</p>
              </td>
              <td className="font-semibold">{formatDateCO(batch.bakingDate)}</td>
              <td>
                <div className="space-y-0.5 text-xs">
                  {batch.items.map((it) => (
                    <p key={it.id} className="font-semibold">
                      {it.quantity}× {it.recipeName} ({formatNumberCO(it.loafWeightG)}g)
                    </p>
                  ))}
                </div>
              </td>
              <td className="text-right font-bold">
                {formatNumberCO(batch.totalDoughWeightG, 0)} g
              </td>
              <td className="text-right font-semibold">
                {formatCOP(batch.totalEstimatedCost)}
              </td>
              <td>
                <select
                  value={batch.status}
                  onChange={(e) => handleStatusChange(batch.id, e.target.value)}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800 dark:border-cyber-border dark:bg-cyber-card dark:text-slate-100"
                >
                  {Object.entries(PRODUCTION_STATUS_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </td>
              <td>
                {batch.inventoryDeducted ? (
                  <StatusBadge code="COMPLETED" label="Descontado" />
                ) : (
                  <button
                    type="button"
                    onClick={() => handleApproveAndDeduct(batch)}
                    className="inline-flex items-center gap-1 rounded-lg bg-vinotinto-800 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-vinotinto-900 dark:bg-cyber-pink"
                  >
                    <PackageCheck className="h-3.5 w-3.5" />
                    Aprobar y Descontar
                  </button>
                )}
              </td>
              <td className="text-right">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPrintBatch(batch)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-cyber-border dark:text-slate-200 dark:hover:bg-slate-800"
                    title="Imprimir Orden de Producción del Día"
                  >
                    <Printer className="inline h-3.5 w-3.5" /> PDF
                  </button>
                  {!batch.inventoryDeducted && (
                    <button
                      type="button"
                      onClick={() => handleDelete(batch)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      title="Eliminar borrador"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </SmartTable>

      {/* Modal crear lote */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Nueva Orden de Producción / Lote"
        subtitle="Combina una o varias recetas para tu jornada de horneado."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="app-label">Nombre del Lote</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Lote Viernes - 15 hogazas"
                className="app-input"
              />
            </div>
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
          </div>

          <div className="space-y-2.5 rounded-2xl border border-slate-200 p-4 dark:border-cyber-border">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold uppercase text-slate-600 dark:text-slate-300">
                Panes incluidos en el lote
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
                      quantity: "5",
                      loafWeightG: String(first.defaultLoafWeightG),
                    },
                  ]);
                }}
                className="btn-secondary py-1 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar receta
              </button>
            </div>

            {items.map((item, idx) => (
              <div
                key={idx}
                className="grid items-end gap-2 rounded-xl bg-slate-50 p-3 dark:bg-cyber-surface sm:grid-cols-12"
              >
                <div className="sm:col-span-6">
                  <label className="app-label">Receta</label>
                  <select
                    value={item.recipeId}
                    onChange={(e) => {
                      const rec = recipes.find((r) => r.id === e.target.value);
                      setItems((prev) =>
                        prev.map((it, i) =>
                          i === idx
                            ? {
                                ...it,
                                recipeId: e.target.value,
                                loafWeightG: rec
                                  ? String(rec.defaultLoafWeightG)
                                  : it.loafWeightG,
                              }
                            : it
                        )
                      );
                    }}
                    className="app-input"
                  >
                    {recipes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name} ({r.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="app-label">Hogazas</label>
                  <input
                    type="number"
                    min={1}
                    step="1"
                    required
                    value={item.quantity}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((it, i) =>
                          i === idx ? { ...it, quantity: e.target.value } : it
                        )
                      )
                    }
                    className="app-input"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="app-label">Peso (g)</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={item.loafWeightG}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((it, i) =>
                          i === idx ? { ...it, loafWeightG: e.target.value } : it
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

          <div>
            <label className="app-label">Notas del lote</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ej: Refrescar masa madre a las 7:00 AM..."
              className="app-input"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" disabled={saving || items.length === 0} className="btn-primary">
              <Flame className="h-4 w-4" />
              {saving ? "Creando..." : "Guardar Orden"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Vista previa PDF Orden de Producción del Día */}
      {printBatch && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 p-4 print:static print:bg-white print:p-0">
          <div className="mx-auto max-w-3xl space-y-4">
            <div className="no-print flex justify-end">
              <button
                type="button"
                onClick={() => setPrintBatch(null)}
                className="btn-secondary"
              >
                Cerrar vista previa
              </button>
            </div>

            <PdfSheet
              title="Orden de Producción del Día"
              documentCode={printBatch.code}
              subtitle={`${printBatch.name} · Horneado: ${formatDateCO(printBatch.bakingDate)}`}
              company={company}
            >
              <div className="pdf-avoid-break grid grid-cols-3 gap-3 rounded-lg border border-slate-300 bg-slate-50 p-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-600">Total Hogazas</p>
                  <p className="text-base font-black">{printBatch.totalLoaves}</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-600">Masa Total</p>
                  <p className="text-base font-black">
                    {formatNumberCO(printBatch.totalDoughWeightG, 0)} g
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-600">Costo Insumos</p>
                  <p className="text-base font-black">
                    {formatCOP(printBatch.totalEstimatedCost)}
                  </p>
                </div>
              </div>

              <div className="pdf-avoid-break">
                <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider">
                  1. Panes a Hornear
                </h3>
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr>
                      <th className="border border-slate-300 px-3 py-2 text-left">Receta</th>
                      <th className="border border-slate-300 px-3 py-2 text-right">Cantidad</th>
                      <th className="border border-slate-300 px-3 py-2 text-right">Peso/Hogaza</th>
                      <th className="border border-slate-300 px-3 py-2 text-right">Masa Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {printBatch.items.map((it) => (
                      <tr key={it.id}>
                        <td className="border border-slate-300 px-3 py-2 font-bold">
                          {it.recipeName}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-right font-bold">
                          {it.quantity} und
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-right">
                          {formatNumberCO(it.loafWeightG)} g
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-right font-bold">
                          {formatNumberCO(it.totalDoughWeightG)} g
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="pdf-avoid-break">
                <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider">
                  2. Lista Consolidada de Pesaje (Insumos)
                </h3>
                <table className="w-full border-collapse border border-slate-300 text-xs">
                  <thead>
                    <tr>
                      <th className="border border-slate-300 px-3 py-2 text-left">Insumo</th>
                      <th className="border border-slate-300 px-3 py-2 text-right">
                        Cantidad a Pesar
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-right">
                        Equiv. Inventario
                      </th>
                      <th className="border border-slate-300 px-3 py-2 text-center">
                        Listo ✓
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {printBatch.ingredientsSummary.map((line) => (
                      <tr key={line.ingredientId}>
                        <td className="border border-slate-300 px-3 py-2 font-bold">
                          {line.ingredientName}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-right text-sm font-black">
                          {formatNumberCO(line.requiredQtyInBaseUnit, 1)}{" "}
                          {line.stockUnit === "UNIT"
                            ? "und"
                            : line.stockUnit === "LITER" ||
                                line.stockUnit === "MILLILITER"
                              ? "ml"
                              : "g"}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-right">
                          {formatNumberCO(line.deductedQtyInStockUnit, 3)}{" "}
                          {UNIT_LABELS[line.stockUnit]}
                        </td>
                        <td className="border border-slate-300 px-3 py-2 text-center">
                          ☐
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {printBatch.notes && (
                <div className="pdf-avoid-break rounded-lg border border-slate-300 p-3 text-xs">
                  <strong>Notas del Lote:</strong> {printBatch.notes}
                </div>
              )}
            </PdfSheet>
          </div>
        </div>
      )}
    </div>
  );
}
