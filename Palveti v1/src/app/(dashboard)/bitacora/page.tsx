"use client";

import React, { useEffect, useState } from "react";
import {
  Thermometer,
  Plus,
  Trash2,
  Printer,
  ImagePlus,
  CheckCircle2,
  Star,
} from "lucide-react";
import { SmartTable } from "@/components/ui/SmartTable";
import { Modal } from "@/components/ui/Modal";
import { PdfSheet, type CompanySettingsDto } from "@/components/pdf/PdfSheet";
import { formatDateCO } from "@/lib/format";

interface BatchOption {
  id: string;
  code: string;
  name: string;
}

interface RecipeOption {
  id: string;
  code: string;
  name: string;
}

interface FermentationLogDto {
  id: string;
  logDate: string;
  ambientTempC: number | null;
  ambientHumidityPct: number | null;
  flourTempC: number | null;
  waterTempC: number | null;
  finalDoughTempC: number | null;
  autolyseMin: number | null;
  bulkFermentationMin: number | null;
  foldsCount: number | null;
  coldRetardHours: number | null;
  coldRetardTempC: number | null;
  bakingTempC: number | null;
  steamMin: number | null;
  totalBakeMin: number | null;
  crumbScore: number | null;
  crustScore: number | null;
  flavorScore: number | null;
  observations: string | null;
  photos: string[];
  batch: { id: string; code: string; name: string };
  recipe: { id: string; code: string; name: string } | null;
}

export default function BitacoraPage() {
  const [logs, setLogs] = useState<FermentationLogDto[]>([]);
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [recipes, setRecipes] = useState<RecipeOption[]>([]);
  const [company, setCompany] = useState<CompanySettingsDto | null>(null);
  const [printLog, setPrintLog] = useState<FermentationLogDto | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Form fields
  const [batchId, setBatchId] = useState("");
  const [recipeId, setRecipeId] = useState("");
  const [logDate, setLogDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [ambientTempC, setAmbientTempC] = useState("");
  const [ambientHumidityPct, setAmbientHumidityPct] = useState("");
  const [flourTempC, setFlourTempC] = useState("");
  const [waterTempC, setWaterTempC] = useState("");
  const [finalDoughTempC, setFinalDoughTempC] = useState("");
  const [autolyseMin, setAutolyseMin] = useState("");
  const [bulkFermentationMin, setBulkFermentationMin] = useState("");
  const [foldsCount, setFoldsCount] = useState("");
  const [coldRetardHours, setColdRetardHours] = useState("");
  const [coldRetardTempC, setColdRetardTempC] = useState("");
  const [bakingTempC, setBakingTempC] = useState("");
  const [steamMin, setSteamMin] = useState("");
  const [totalBakeMin, setTotalBakeMin] = useState("");
  const [crumbScore, setCrumbScore] = useState("5");
  const [crustScore, setCrustScore] = useState("5");
  const [flavorScore, setFlavorScore] = useState("5");
  const [observations, setObservations] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);

  const loadData = async () => {
    const [lRes, bRes, rRes, cRes] = await Promise.all([
      fetch("/api/fermentation"),
      fetch("/api/production"),
      fetch("/api/recipes"),
      fetch("/api/settings/company"),
    ]);
    const [lJson, bJson, rJson, cJson] = await Promise.all([
      lRes.json(),
      bRes.json(),
      rRes.json(),
      cRes.json(),
    ]);
    setLogs(lJson.logs ?? []);
    setBatches(bJson.batches ?? []);
    setRecipes(rJson.recipes ?? []);
    setCompany(cJson.settings ?? null);
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setBatchId(batches[0]?.id ?? "");
    setRecipeId("");
    setLogDate(new Date().toISOString().slice(0, 10));
    setAmbientTempC("");
    setAmbientHumidityPct("");
    setFlourTempC("");
    setWaterTempC("");
    setFinalDoughTempC("");
    setAutolyseMin("");
    setBulkFermentationMin("");
    setFoldsCount("4");
    setColdRetardHours("");
    setColdRetardTempC("4");
    setBakingTempC("245");
    setSteamMin("20");
    setTotalBakeMin("40");
    setCrumbScore("5");
    setCrustScore("5");
    setFlavorScore("5");
    setObservations("");
    setPhotos([]);
    setModalOpen(true);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    Array.from(files)
      .slice(0, 6 - photos.length)
      .forEach((file) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            setPhotos((prev) => [...prev, reader.result as string].slice(0, 6));
          }
        };
        reader.readAsDataURL(file);
      });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const toNum = (v: string) => (v.trim() === "" ? null : Number(v));
      const res = await fetch("/api/fermentation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          batchId,
          recipeId: recipeId || null,
          logDate,
          ambientTempC: toNum(ambientTempC),
          ambientHumidityPct: toNum(ambientHumidityPct),
          flourTempC: toNum(flourTempC),
          waterTempC: toNum(waterTempC),
          finalDoughTempC: toNum(finalDoughTempC),
          autolyseMin: toNum(autolyseMin),
          bulkFermentationMin: toNum(bulkFermentationMin),
          foldsCount: toNum(foldsCount),
          coldRetardHours: toNum(coldRetardHours),
          coldRetardTempC: toNum(coldRetardTempC),
          bakingTempC: toNum(bakingTempC),
          steamMin: toNum(steamMin),
          totalBakeMin: toNum(totalBakeMin),
          crumbScore: toNum(crumbScore),
          crustScore: toNum(crustScore),
          flavorScore: toNum(flavorScore),
          observations: observations || null,
          photos,
        }),
      });
      if (!res.ok) {
        const j = await res.json();
        alert(j.error || "No se pudo guardar el registro.");
        return;
      }
      setModalOpen(false);
      setToast("Registro guardado en la Bitácora de Fermentación.");
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("¿Eliminar este registro de bitácora?")) return;
    await fetch(`/api/fermentation/${id}`, { method: "DELETE" });
    await loadData();
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Bitácora de Fermentación y Calidad
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Registra temperatura ambiente, tiempos en bloque y en frío, puntajes de miga/greña y fotos para estandarizar tu pan ante cambios de clima.
          </p>
        </div>

        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          Registrar Bitácora
        </button>
      </div>

      {toast && (
        <div className="no-print flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-600/50 dark:bg-emerald-950/50 dark:text-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            {toast}
          </span>
          <button type="button" onClick={() => setToast(null)} className="text-xs underline">
            Cerrar
          </button>
        </div>
      )}

      <SmartTable
        minWidthClass="min-w-[1000px]"
        isEmpty={logs.length === 0}
        emptyMessage="Aún no hay registros en la bitácora. Crea un lote de producción y registra tus parámetros de fermentación."
      >
        <thead>
          <tr>
            <th>Fecha / Lote</th>
            <th>Receta</th>
            <th className="text-right">Ambiente</th>
            <th className="text-right">Masa Final</th>
            <th className="text-right">Bloque / Pliegues</th>
            <th className="text-right">Frío</th>
            <th className="text-center">Calidad (1-5)</th>
            <th>Observaciones</th>
            <th className="text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log.id}>
              <td>
                <p className="font-bold text-slate-900 dark:text-white">
                  {log.batch.name}
                </p>
                <p className="text-xs text-slate-500">
                  {log.batch.code} · {formatDateCO(log.logDate)}
                </p>
              </td>
              <td className="text-xs font-semibold">
                {log.recipe?.name ?? "General del lote"}
              </td>
              <td className="text-right font-semibold">
                {log.ambientTempC !== null ? `${log.ambientTempC} °C` : "—"}
                {log.ambientHumidityPct !== null
                  ? ` · ${log.ambientHumidityPct}%`
                  : ""}
              </td>
              <td className="text-right font-semibold">
                {log.finalDoughTempC !== null ? `${log.finalDoughTempC} °C` : "—"}
              </td>
              <td className="text-right font-semibold">
                {log.bulkFermentationMin !== null
                  ? `${log.bulkFermentationMin} min`
                  : "—"}
                {log.foldsCount !== null ? ` (${log.foldsCount} pl.)` : ""}
              </td>
              <td className="text-right font-semibold">
                {log.coldRetardHours !== null ? `${log.coldRetardHours} h` : "—"}
                {log.coldRetardTempC !== null ? ` @ ${log.coldRetardTempC}°C` : ""}
              </td>
              <td className="text-center text-xs font-bold">
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-1 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  M:{log.crumbScore ?? "-"} C:{log.crustScore ?? "-"} S:
                  {log.flavorScore ?? "-"}
                </span>
              </td>
              <td className="max-w-xs truncate text-xs text-slate-600 dark:text-slate-300">
                {log.observations || "—"}
              </td>
              <td className="text-right">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPrintLog(log)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-cyber-border dark:text-slate-200"
                  >
                    <Printer className="inline h-3.5 w-3.5" /> PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(log.id)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </SmartTable>

      {/* Modal Nuevo Registro */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Registrar Bitácora de Fermentación y Calidad"
        subtitle="Documenta las variables climáticas y tiempos para replicar resultados consistentes."
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="app-label">Lote de Producción</label>
              <select
                required
                value={batchId}
                onChange={(e) => setBatchId(e.target.value)}
                className="app-input"
              >
                <option value="">Selecciona lote...</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.code})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="app-label">Receta (Opcional)</label>
              <select
                value={recipeId}
                onChange={(e) => setRecipeId(e.target.value)}
                className="app-input"
              >
                <option value="">General del lote</option>
                {recipes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="app-label">Fecha</label>
              <input
                type="date"
                value={logDate}
                onChange={(e) => setLogDate(e.target.value)}
                className="app-input"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-5">
            <div>
              <label className="app-label">Temp. Amb (°C)</label>
              <input
                type="number"
                step="any"
                value={ambientTempC}
                onChange={(e) => setAmbientTempC(e.target.value)}
                placeholder="22.5"
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Humedad (%)</label>
              <input
                type="number"
                step="any"
                value={ambientHumidityPct}
                onChange={(e) => setAmbientHumidityPct(e.target.value)}
                placeholder="65"
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Harina (°C)</label>
              <input
                type="number"
                step="any"
                value={flourTempC}
                onChange={(e) => setFlourTempC(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Agua (°C)</label>
              <input
                type="number"
                step="any"
                value={waterTempC}
                onChange={(e) => setWaterTempC(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Masa Final (°C)</label>
              <input
                type="number"
                step="any"
                value={finalDoughTempC}
                onChange={(e) => setFinalDoughTempC(e.target.value)}
                placeholder="25.5"
                className="app-input"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-5">
            <div>
              <label className="app-label">Autólisis (min)</label>
              <input
                type="number"
                step="any"
                value={autolyseMin}
                onChange={(e) => setAutolyseMin(e.target.value)}
                placeholder="45"
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Ferm. Bloque (min)</label>
              <input
                type="number"
                step="any"
                value={bulkFermentationMin}
                onChange={(e) => setBulkFermentationMin(e.target.value)}
                placeholder="240"
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Pliegues</label>
              <input
                type="number"
                step="1"
                value={foldsCount}
                onChange={(e) => setFoldsCount(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Ferm. Frío (horas)</label>
              <input
                type="number"
                step="any"
                value={coldRetardHours}
                onChange={(e) => setColdRetardHours(e.target.value)}
                placeholder="16"
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Temp. Nevera (°C)</label>
              <input
                type="number"
                step="any"
                value={coldRetardTempC}
                onChange={(e) => setColdRetardTempC(e.target.value)}
                className="app-input"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-6">
            <div>
              <label className="app-label">Horno (°C)</label>
              <input
                type="number"
                step="any"
                value={bakingTempC}
                onChange={(e) => setBakingTempC(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Vapor (min)</label>
              <input
                type="number"
                step="any"
                value={steamMin}
                onChange={(e) => setSteamMin(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Total Horno (m)</label>
              <input
                type="number"
                step="any"
                value={totalBakeMin}
                onChange={(e) => setTotalBakeMin(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Miga (1-5)</label>
              <input
                type="number"
                min={1}
                max={5}
                step="1"
                value={crumbScore}
                onChange={(e) => setCrumbScore(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Corteza (1-5)</label>
              <input
                type="number"
                min={1}
                max={5}
                step="1"
                value={crustScore}
                onChange={(e) => setCrustScore(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Sabor (1-5)</label>
              <input
                type="number"
                min={1}
                max={5}
                step="1"
                value={flavorScore}
                onChange={(e) => setFlavorScore(e.target.value)}
                className="app-input"
              />
            </div>
          </div>

          <div>
            <label className="app-label">Observaciones de Calidad y Clima</label>
            <textarea
              rows={3}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              placeholder="Ej: Día lluvioso y frío, se extendió 35 min la fermentación en bloque. Greña bien abierta y alveolado uniforme..."
              className="app-input"
            />
          </div>

          <div>
            <label className="app-label">Fotos de Miga / Greña (Opcional, máx. 6)</label>
            <label className="btn-secondary cursor-pointer text-xs">
              <ImagePlus className="h-4 w-4" />
              Adjuntar fotos
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
            {photos.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {photos.map((src, i) => (
                  <div key={i} className="relative overflow-hidden rounded-xl border border-slate-200">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Foto ${i + 1}`} className="h-28 w-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setPhotos((prev) => prev.filter((_, idx) => idx !== i))
                      }
                      className="absolute right-1 top-1 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white"
                    >
                      Quitar
                    </button>
                  </div>
                ))}
              </div>
            )}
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
              disabled={saving || !batchId}
              className="btn-primary"
            >
              <Thermometer className="h-4 w-4" />
              {saving ? "Guardando..." : "Guardar Registro"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Vista PDF de Ficha de Fermentación con cuadrícula horizontal de 2 columnas para fotos */}
      {printLog && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 p-4 print:static print:bg-white print:p-0">
          <div className="mx-auto max-w-3xl space-y-4">
            <div className="no-print flex justify-end">
              <button
                type="button"
                onClick={() => setPrintLog(null)}
                className="btn-secondary"
              >
                Cerrar vista previa
              </button>
            </div>

            <PdfSheet
              title="Bitácora de Fermentación y Control de Calidad"
              documentCode={printLog.batch.code}
              subtitle={`${printLog.batch.name} · ${formatDateCO(printLog.logDate)}`}
              company={company}
            >
              <div className="pdf-avoid-break grid grid-cols-4 gap-3 rounded-lg border border-slate-300 bg-slate-50 p-3 text-xs">
                <div>
                  <p className="text-slate-600">Temp. Ambiente</p>
                  <p className="text-sm font-black">
                    {printLog.ambientTempC ?? "—"} °C
                  </p>
                </div>
                <div>
                  <p className="text-slate-600">Temp. Masa Final</p>
                  <p className="text-sm font-black">
                    {printLog.finalDoughTempC ?? "—"} °C
                  </p>
                </div>
                <div>
                  <p className="text-slate-600">Bloque / Pliegues</p>
                  <p className="text-sm font-black">
                    {printLog.bulkFermentationMin ?? "—"} min ·{" "}
                    {printLog.foldsCount ?? "—"} pl.
                  </p>
                </div>
                <div>
                  <p className="text-slate-600">Fermentación Frío</p>
                  <p className="text-sm font-black">
                    {printLog.coldRetardHours ?? "—"} h @{" "}
                    {printLog.coldRetardTempC ?? "—"}°C
                  </p>
                </div>
              </div>

              <div className="pdf-avoid-break grid grid-cols-3 gap-3 rounded-lg border border-slate-300 p-3 text-xs">
                <div>
                  <strong>Miga:</strong> {printLog.crumbScore ?? "—"} / 5
                </div>
                <div>
                  <strong>Corteza / Greña:</strong> {printLog.crustScore ?? "—"} / 5
                </div>
                <div>
                  <strong>Sabor / Acidez:</strong> {printLog.flavorScore ?? "—"} / 5
                </div>
              </div>

              {printLog.observations && (
                <div className="pdf-avoid-break rounded-lg border border-slate-300 p-3 text-xs">
                  <p className="font-bold uppercase">Observaciones</p>
                  <p className="mt-1 whitespace-pre-line">{printLog.observations}</p>
                </div>
              )}

              {printLog.photos.length > 0 && (
                <div className="pdf-avoid-break space-y-2">
                  <p className="text-xs font-bold uppercase">
                    Registro Fotográfico ({printLog.photos.length})
                  </p>
                  <div
                    className={
                      printLog.photos.length >= 2
                        ? "pdf-photo-grid grid grid-cols-2 gap-3"
                        : "grid grid-cols-1 gap-3"
                    }
                  >
                    {printLog.photos.map((src, idx) => (
                      <div
                        key={idx}
                        className="overflow-hidden rounded-lg border border-slate-300"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={src}
                          alt={`Evidencia ${idx + 1}`}
                          className="h-48 w-full object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </PdfSheet>
          </div>
        </div>
      )}
    </div>
  );
}
