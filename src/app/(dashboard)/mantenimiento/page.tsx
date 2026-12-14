"use client";

import React, { useEffect, useState } from "react";
import {
  Wrench,
  Plus,
  CheckCircle2,
  Pencil,
  Trash2,
  AlertTriangle,
  Cog,
  CalendarClock,
  Wallet,
  AlertCircle,
} from "lucide-react";
import { KpiCard } from "@/components/ui/KpiCard";
import { SmartTable } from "@/components/ui/SmartTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import {
  EQUIPMENT_STATUS_LABELS,
  formatCOP,
  formatDateCO,
  MAINTENANCE_STATUS_LABELS,
  MAINTENANCE_TYPE_LABELS,
} from "@/lib/format";

interface EquipmentDto {
  id: string;
  code: string;
  name: string;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  location: string | null;
  purchaseDate: string | null;
  status: string;
  maintenanceIntervalDays: number | null;
  lastMaintenanceAt: string | null;
  nextMaintenanceAt: string | null;
  notes: string | null;
}

interface MaintenanceRecordDto {
  id: string;
  equipmentId: string;
  type: string;
  status: string;
  scheduledDate: string;
  completedDate: string | null;
  technician: string | null;
  cost: number;
  description: string;
  findings: string | null;
  nextDueDate: string | null;
  equipment: {
    id: string;
    code: string;
    name: string;
    location: string | null;
  };
}

export default function MantenimientoPage() {
  const [tab, setTab] = useState<"equipment" | "records">("equipment");
  const [equipment, setEquipment] = useState<EquipmentDto[]>([]);
  const [records, setRecords] = useState<MaintenanceRecordDto[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Modal Equipo
  const [eqModalOpen, setEqModalOpen] = useState(false);
  const [editingEq, setEditingEq] = useState<EquipmentDto | null>(null);
  const [eqCode, setEqCode] = useState("");
  const [eqName, setEqName] = useState("");
  const [eqBrand, setEqBrand] = useState("");
  const [eqModel, setEqModel] = useState("");
  const [eqSerial, setEqSerial] = useState("");
  const [eqLocation, setEqLocation] = useState("");
  const [eqPurchaseDate, setEqPurchaseDate] = useState("");
  const [eqStatus, setEqStatus] = useState("OPERATIONAL");
  const [eqInterval, setEqInterval] = useState("90");
  const [eqLastAt, setEqLastAt] = useState("");
  const [eqNextAt, setEqNextAt] = useState("");
  const [eqNotes, setEqNotes] = useState("");
  const [eqSaving, setEqSaving] = useState(false);
  const [eqError, setEqError] = useState<string | null>(null);

  // Modal Mantenimiento
  const [recModalOpen, setRecModalOpen] = useState(false);
  const [editingRec, setEditingRec] = useState<MaintenanceRecordDto | null>(null);
  const [recEquipmentId, setRecEquipmentId] = useState("");
  const [recType, setRecType] = useState("PREVENTIVE");
  const [recStatus, setRecStatus] = useState("SCHEDULED");
  const [recScheduledDate, setRecScheduledDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [recCompletedDate, setRecCompletedDate] = useState("");
  const [recTechnician, setRecTechnician] = useState("");
  const [recCost, setRecCost] = useState("0");
  const [recDescription, setRecDescription] = useState("");
  const [recFindings, setRecFindings] = useState("");
  const [recNextDueDate, setRecNextDueDate] = useState("");
  const [recRecordExpense, setRecRecordExpense] = useState(true);
  const [recSaving, setRecSaving] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);

  const loadData = async () => {
    const [eRes, rRes] = await Promise.all([
      fetch("/api/equipment"),
      fetch("/api/maintenance"),
    ]);
    const [eJson, rJson] = await Promise.all([eRes.json(), rRes.json()]);
    setEquipment(eJson.equipment ?? []);
    setRecords(rJson.records ?? []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateEquipment = () => {
    setEditingEq(null);
    setEqCode(`EQ-${String(equipment.length + 1).padStart(3, "0")}`);
    setEqName("");
    setEqBrand("");
    setEqModel("");
    setEqSerial("");
    setEqLocation("Obrador principal");
    setEqPurchaseDate("");
    setEqStatus("OPERATIONAL");
    setEqInterval("90");
    setEqLastAt("");
    setEqNextAt("");
    setEqNotes("");
    setEqError(null);
    setEqModalOpen(true);
  };

  const openEditEquipment = (eq: EquipmentDto) => {
    setEditingEq(eq);
    setEqCode(eq.code);
    setEqName(eq.name);
    setEqBrand(eq.brand ?? "");
    setEqModel(eq.model ?? "");
    setEqSerial(eq.serialNumber ?? "");
    setEqLocation(eq.location ?? "");
    setEqPurchaseDate(eq.purchaseDate ? eq.purchaseDate.slice(0, 10) : "");
    setEqStatus(eq.status);
    setEqInterval(eq.maintenanceIntervalDays ? String(eq.maintenanceIntervalDays) : "");
    setEqLastAt(eq.lastMaintenanceAt ? eq.lastMaintenanceAt.slice(0, 10) : "");
    setEqNextAt(eq.nextMaintenanceAt ? eq.nextMaintenanceAt.slice(0, 10) : "");
    setEqNotes(eq.notes ?? "");
    setEqError(null);
    setEqModalOpen(true);
  };

  const handleSubmitEquipment = async (e: React.FormEvent) => {
    e.preventDefault();
    setEqSaving(true);
    setEqError(null);
    try {
      const isEditing = Boolean(editingEq);
      const res = await fetch(
        isEditing ? `/api/equipment/${editingEq!.id}` : "/api/equipment",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            code: eqCode,
            name: eqName,
            brand: eqBrand || null,
            model: eqModel || null,
            serialNumber: eqSerial || null,
            location: eqLocation || null,
            purchaseDate: eqPurchaseDate || null,
            status: eqStatus,
            maintenanceIntervalDays: eqInterval ? Number(eqInterval) : null,
            lastMaintenanceAt: eqLastAt || null,
            nextMaintenanceAt: eqNextAt || null,
            notes: eqNotes || null,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setEqError(json.error || "No se pudo guardar el equipo.");
        return;
      }
      setEqModalOpen(false);
      setToast(
        isEditing
          ? "Equipo actualizado correctamente."
          : "Equipo registrado en el inventario técnico."
      );
      await loadData();
    } finally {
      setEqSaving(false);
    }
  };

  const handleDeleteEquipment = async (eq: EquipmentDto) => {
    if (
      !window.confirm(
        `¿Eliminar el equipo ${eq.code} (${eq.name}) y todo su historial de mantenimiento?`
      )
    )
      return;
    await fetch(`/api/equipment/${eq.id}`, { method: "DELETE" });
    setToast(`Equipo ${eq.name} eliminado.`);
    await loadData();
  };

  const openCreateRecord = (presetEquipmentId?: string) => {
    setEditingRec(null);
    setRecEquipmentId(presetEquipmentId || equipment[0]?.id || "");
    setRecType("PREVENTIVE");
    setRecStatus("SCHEDULED");
    setRecScheduledDate(new Date().toISOString().slice(0, 10));
    setRecCompletedDate("");
    setRecTechnician("");
    setRecCost("0");
    setRecDescription("");
    setRecFindings("");
    setRecNextDueDate("");
    setRecRecordExpense(true);
    setRecError(null);
    setRecModalOpen(true);
  };

  const openEditRecord = (rec: MaintenanceRecordDto) => {
    setEditingRec(rec);
    setRecEquipmentId(rec.equipmentId);
    setRecType(rec.type);
    setRecStatus(rec.status);
    setRecScheduledDate(rec.scheduledDate.slice(0, 10));
    setRecCompletedDate(rec.completedDate ? rec.completedDate.slice(0, 10) : "");
    setRecTechnician(rec.technician ?? "");
    setRecCost(String(rec.cost));
    setRecDescription(rec.description);
    setRecFindings(rec.findings ?? "");
    setRecNextDueDate(rec.nextDueDate ? rec.nextDueDate.slice(0, 10) : "");
    setRecRecordExpense(false);
    setRecError(null);
    setRecModalOpen(true);
  };

  const handleSubmitRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecSaving(true);
    setRecError(null);
    try {
      const isEditing = Boolean(editingRec);
      const res = await fetch(
        isEditing ? `/api/maintenance/${editingRec!.id}` : "/api/maintenance",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            equipmentId: recEquipmentId,
            type: recType,
            status: recStatus,
            scheduledDate: recScheduledDate,
            completedDate: recCompletedDate || null,
            technician: recTechnician || null,
            cost: Number(recCost || 0),
            description: recDescription,
            findings: recFindings || null,
            nextDueDate: recNextDueDate || null,
            recordExpense: !isEditing && recRecordExpense && Number(recCost || 0) > 0,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setRecError(json.error || "No se pudo guardar el mantenimiento.");
        return;
      }
      setRecModalOpen(false);
      setTab("records");
      setToast(
        isEditing
          ? "Registro de mantenimiento actualizado."
          : recRecordExpense && Number(recCost || 0) > 0
          ? "Mantenimiento registrado y gasto contabilizado en Finanzas."
          : "Orden de mantenimiento registrada."
      );
      await loadData();
    } finally {
      setRecSaving(false);
    }
  };

  const handleQuickCompleteRecord = async (rec: MaintenanceRecordDto) => {
    const res = await fetch(`/api/maintenance/${rec.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "COMPLETED",
        completedDate: new Date().toISOString().slice(0, 10),
      }),
    });
    if (res.ok) {
      setToast(
        `Mantenimiento de ${rec.equipment.name} completado (próxima fecha preventiva actualizada).`
      );
      await loadData();
    }
  };

  const handleDeleteRecord = async (rec: MaintenanceRecordDto) => {
    if (!window.confirm("¿Eliminar este registro de mantenimiento?")) return;
    await fetch(`/api/maintenance/${rec.id}`, { method: "DELETE" });
    setToast("Registro de mantenimiento eliminado.");
    await loadData();
  };

  const operationalCount = equipment.filter(
    (e) => e.status === "OPERATIONAL"
  ).length;
  const attentionCount = equipment.filter(
    (e) => e.status !== "OPERATIONAL"
  ).length;
  const scheduledCount = records.filter(
    (r) => r.status === "SCHEDULED" || r.status === "IN_PROGRESS"
  ).length;
  const totalMaintCost = records
    .filter((r) => r.status !== "CANCELLED")
    .reduce((acc, r) => acc + r.cost, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Mantenimiento de Equipos
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Hoja de vida de hornos, amasadoras, neveras y balanzas: control preventivo, correctivo, calibraciones y costos.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={openCreateEquipment}
            className="btn-secondary"
          >
            <Plus className="h-4 w-4" />
            Nuevo Equipo
          </button>
          <button
            type="button"
            onClick={() => openCreateRecord()}
            disabled={equipment.length === 0}
            className="btn-primary"
          >
            <Wrench className="h-4 w-4" />
            Registrar Mantenimiento
          </button>
        </div>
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Equipos Registrados"
          value={String(equipment.length)}
          subtitle={`${operationalCount} operativos`}
          icon={Cog}
          variant="vinotinto"
        />
        <KpiCard
          title="Requieren Atención"
          value={String(attentionCount)}
          subtitle="En mantenimiento, revisión o fuera de servicio"
          icon={AlertTriangle}
          variant={attentionCount > 0 ? "rose" : "emerald"}
        />
        <KpiCard
          title="Órdenes Programadas"
          value={String(scheduledCount)}
          subtitle="Preventivos y correctivos abiertos"
          icon={CalendarClock}
          variant="amber"
        />
        <KpiCard
          title="Inversión Acumulada"
          value={formatCOP(totalMaintCost)}
          subtitle="Total en mantenimientos"
          icon={Wallet}
          variant="cyan"
        />
      </div>

      {/* Selector de vista */}
      <div className="app-card flex flex-wrap items-center gap-2 p-3">
        <button
          type="button"
          onClick={() => setTab("equipment")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
            tab === "equipment"
              ? "bg-vinotinto-800 text-white dark:bg-vinotinto-600"
              : "bg-linen-200/80 text-slate-700 hover:bg-linen-200 dark:bg-obsidian-elevated dark:text-slate-200"
          }`}
        >
          <Cog className="h-4 w-4" />
          Equipos del Obrador ({equipment.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("records")}
          className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition ${
            tab === "records"
              ? "bg-vinotinto-800 text-white dark:bg-vinotinto-600"
              : "bg-linen-200/80 text-slate-700 hover:bg-linen-200 dark:bg-obsidian-elevated dark:text-slate-200"
          }`}
        >
          <Wrench className="h-4 w-4" />
          Historial y Programación ({records.length})
        </button>
      </div>

      {tab === "equipment" ? (
        <SmartTable
          minWidthClass="min-w-[1000px]"
          isEmpty={equipment.length === 0}
          emptyMessage="Aún no has registrado equipos (ej. Horno de piso, Amasadora espiral, Nevera de retardo)."
        >
          <thead>
            <tr>
              <th>Código / Equipo</th>
              <th>Marca / Modelo</th>
              <th>Ubicación</th>
              <th>Estado</th>
              <th>Frecuencia Prev.</th>
              <th>Último / Próximo Mant.</th>
              <th className="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {equipment.map((eq) => (
              <tr key={eq.id}>
                <td>
                  <p className="font-mono text-xs font-bold text-vinotinto-800 dark:text-rose-300">
                    {eq.code}
                  </p>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {eq.name}
                  </p>
                </td>
                <td className="text-xs text-slate-600 dark:text-slate-300">
                  {[eq.brand, eq.model].filter(Boolean).join(" · ") || "—"}
                  {eq.serialNumber && (
                    <p className="font-mono text-[11px] text-slate-400">
                      S/N: {eq.serialNumber}
                    </p>
                  )}
                </td>
                <td className="text-xs font-medium">{eq.location || "—"}</td>
                <td>
                  <StatusBadge
                    code={eq.status}
                    label={EQUIPMENT_STATUS_LABELS[eq.status] ?? eq.status}
                  />
                </td>
                <td className="font-mono text-xs font-semibold">
                  {eq.maintenanceIntervalDays
                    ? `Cada ${eq.maintenanceIntervalDays} días`
                    : "Manual"}
                </td>
                <td className="text-xs">
                  <p className="text-slate-500">
                    Últ: {formatDateCO(eq.lastMaintenanceAt)}
                  </p>
                  <p className="font-bold text-slate-900 dark:text-white">
                    Próx: {formatDateCO(eq.nextMaintenanceAt)}
                  </p>
                </td>
                <td className="text-right">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => openCreateRecord(eq.id)}
                      className="btn-secondary py-1.5 text-xs"
                    >
                      <Wrench className="h-3.5 w-3.5" />
                      Mant.
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditEquipment(eq)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-linen-200 hover:text-vinotinto-800 dark:hover:bg-obsidian-elevated"
                      title="Editar equipo"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteEquipment(eq)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                      title="Eliminar equipo"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </SmartTable>
      ) : (
        <SmartTable
          minWidthClass="min-w-[1060px]"
          isEmpty={records.length === 0}
          emptyMessage="Aún no hay registros de mantenimiento preventivo o correctivo."
        >
          <thead>
            <tr>
              <th>Fecha Prog.</th>
              <th>Equipo</th>
              <th>Tipo</th>
              <th>Estado</th>
              <th>Descripción y Hallazgos</th>
              <th>Técnico</th>
              <th className="text-right">Costo COP</th>
              <th className="text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {records.map((rec) => (
              <tr key={rec.id}>
                <td className="whitespace-nowrap text-xs">
                  <p className="font-bold text-slate-900 dark:text-white">
                    {formatDateCO(rec.scheduledDate)}
                  </p>
                  {rec.completedDate && (
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                      Ejec: {formatDateCO(rec.completedDate)}
                    </p>
                  )}
                </td>
                <td>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {rec.equipment.name}
                  </p>
                  <p className="font-mono text-[11px] text-slate-500">
                    {rec.equipment.code}
                  </p>
                </td>
                <td>
                  <StatusBadge
                    code={rec.type}
                    label={MAINTENANCE_TYPE_LABELS[rec.type] ?? rec.type}
                  />
                </td>
                <td>
                  <StatusBadge
                    code={rec.status}
                    label={MAINTENANCE_STATUS_LABELS[rec.status] ?? rec.status}
                  />
                </td>
                <td className="max-w-xs text-xs">
                  <p className="font-semibold text-slate-800 dark:text-slate-100">
                    {rec.description}
                  </p>
                  {rec.findings && (
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Hallazgos: {rec.findings}
                    </p>
                  )}
                </td>
                <td className="text-xs font-medium">{rec.technician || "—"}</td>
                <td className="text-right font-mono font-bold text-slate-900 dark:text-white">
                  {formatCOP(rec.cost)}
                </td>
                <td className="text-right">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    {rec.status !== "COMPLETED" && rec.status !== "CANCELLED" && (
                      <button
                        type="button"
                        onClick={() => handleQuickCompleteRecord(rec)}
                        className="btn-primary py-1 text-xs"
                        title="Marcar completado"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Completar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditRecord(rec)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-linen-200 hover:text-vinotinto-800 dark:hover:bg-obsidian-elevated"
                      title="Editar"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRecord(rec)}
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
      )}

      {/* Modal Equipo */}
      <Modal
        open={eqModalOpen}
        onClose={() => setEqModalOpen(false)}
        title={editingEq ? "Editar Equipo" : "Registrar Nuevo Equipo"}
        subtitle="Controla la hoja de vida y ciclos preventivos de tu maquinaria de panadería."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmitEquipment} className="space-y-4">
          {eqError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-600/60 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{eqError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="app-label">Código *</label>
              <input
                required
                value={eqCode}
                onChange={(e) => setEqCode(e.target.value)}
                placeholder="EQ-001"
                className="app-input font-mono uppercase"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="app-label">Nombre del Equipo *</label>
              <input
                required
                value={eqName}
                onChange={(e) => setEqName(e.target.value)}
                placeholder="Ej: Horno de Piso Eléctrico 2 Cámaras"
                className="app-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="app-label">Marca</label>
              <input
                value={eqBrand}
                onChange={(e) => setEqBrand(e.target.value)}
                placeholder="Ej: Rational / Venancio"
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Modelo</label>
              <input
                value={eqModel}
                onChange={(e) => setEqModel(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Serial</label>
              <input
                value={eqSerial}
                onChange={(e) => setEqSerial(e.target.value)}
                className="app-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="app-label">Ubicación</label>
              <input
                value={eqLocation}
                onChange={(e) => setEqLocation(e.target.value)}
                placeholder="Ej: Zona hornos / Cuarto frío"
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Estado Actual</label>
              <select
                value={eqStatus}
                onChange={(e) => setEqStatus(e.target.value)}
                className="app-input"
              >
                {Object.entries(EQUIPMENT_STATUS_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="app-label">Frecuencia Prev. (días)</label>
              <input
                type="number"
                min={1}
                value={eqInterval}
                onChange={(e) => setEqInterval(e.target.value)}
                placeholder="90"
                className="app-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="app-label">Fecha Compra</label>
              <input
                type="date"
                value={eqPurchaseDate}
                onChange={(e) => setEqPurchaseDate(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Último Mantenimiento</label>
              <input
                type="date"
                value={eqLastAt}
                onChange={(e) => setEqLastAt(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Próximo Preventivo</label>
              <input
                type="date"
                value={eqNextAt}
                onChange={(e) => setEqNextAt(e.target.value)}
                className="app-input"
              />
            </div>
          </div>

          <div>
            <label className="app-label">Notas Técnicas / Proveedor</label>
            <textarea
              rows={2}
              value={eqNotes}
              onChange={(e) => setEqNotes(e.target.value)}
              placeholder="Contacto del técnico, repuestos habituales, calibración..."
              className="app-input"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEqModalOpen(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" disabled={eqSaving} className="btn-primary">
              {eqSaving
                ? "Guardando..."
                : editingEq
                ? "Guardar Cambios"
                : "Registrar Equipo"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Registro de Mantenimiento */}
      <Modal
        open={recModalOpen}
        onClose={() => setRecModalOpen(false)}
        title={
          editingRec
            ? "Editar Registro de Mantenimiento"
            : "Registrar / Programar Mantenimiento"
        }
        subtitle="Preventivo, correctivo, limpieza técnica o calibración. También aparece en el Calendario y Notificaciones."
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmitRecord} className="space-y-4">
          {recError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-600/60 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{recError}</span>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="app-label">Equipo *</label>
              <select
                required
                value={recEquipmentId}
                onChange={(e) => setRecEquipmentId(e.target.value)}
                className="app-input"
              >
                <option value="">Selecciona un equipo...</option>
                {equipment.map((eq) => (
                  <option key={eq.id} value={eq.id}>
                    {eq.code} · {eq.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="app-label">Tipo</label>
                <select
                  value={recType}
                  onChange={(e) => setRecType(e.target.value)}
                  className="app-input"
                >
                  {Object.entries(MAINTENANCE_TYPE_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="app-label">Estado</label>
                <select
                  value={recStatus}
                  onChange={(e) => setRecStatus(e.target.value)}
                  className="app-input"
                >
                  {Object.entries(MAINTENANCE_STATUS_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>
                      {lbl}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="app-label">Fecha Programada *</label>
              <input
                type="date"
                required
                value={recScheduledDate}
                onChange={(e) => setRecScheduledDate(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Fecha Ejecución</label>
              <input
                type="date"
                value={recCompletedDate}
                onChange={(e) => setRecCompletedDate(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Próxima Fecha Prev.</label>
              <input
                type="date"
                value={recNextDueDate}
                onChange={(e) => setRecNextDueDate(e.target.value)}
                className="app-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="app-label">Técnico / Proveedor</label>
              <input
                value={recTechnician}
                onChange={(e) => setRecTechnician(e.target.value)}
                placeholder="Ej: ServiHornos Bogotá"
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Costo (COP)</label>
              <input
                type="number"
                min={0}
                step="any"
                value={recCost}
                onChange={(e) => setRecCost(e.target.value)}
                className="app-input font-mono"
              />
            </div>
          </div>

          <div>
            <label className="app-label">Trabajo a Realizar / Descripción *</label>
            <textarea
              required
              rows={2}
              value={recDescription}
              onChange={(e) => setRecDescription(e.target.value)}
              placeholder="Ej: Limpieza de resistencias, revisión de termostato y empaques de puerta"
              className="app-input"
            />
          </div>

          <div>
            <label className="app-label">Hallazgos / Repuestos Cambiados</label>
            <textarea
              rows={2}
              value={recFindings}
              onChange={(e) => setRecFindings(e.target.value)}
              placeholder="Observaciones técnicas luego de la revisión..."
              className="app-input"
            />
          </div>

          {!editingRec && Number(recCost || 0) > 0 && (
            <label className="flex items-center gap-2.5 rounded-xl border border-vinotinto-200 bg-vinotinto-50/70 px-3.5 py-2.5 text-xs font-semibold text-vinotinto-900 dark:border-vinotinto-700/50 dark:bg-vinotinto-950/40 dark:text-rose-200">
              <input
                type="checkbox"
                checked={recRecordExpense}
                onChange={(e) => setRecRecordExpense(e.target.checked)}
                className="h-4 w-4 accent-vinotinto-800"
              />
              Registrar automáticamente este costo ({formatCOP(Number(recCost))}) como egreso en Finanzas
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setRecModalOpen(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" disabled={recSaving} className="btn-primary">
              {recSaving
                ? "Guardando..."
                : editingRec
                ? "Guardar Cambios"
                : "Guardar Mantenimiento"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
