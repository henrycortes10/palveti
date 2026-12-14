"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  Flame,
  Wrench,
  Clock,
  User as UserIcon,
  AlertCircle,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { KpiCard } from "@/components/ui/KpiCard";
import {
  formatDateCO,
  MAINTENANCE_TYPE_LABELS,
  PRODUCTION_STATUS_LABELS,
  TASK_CATEGORY_LABELS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
} from "@/lib/format";

interface CalendarTaskDto {
  id: string;
  title: string;
  description: string | null;
  category: string;
  priority: string;
  status: string;
  dueDate: string;
  dueTime: string | null;
  assignedTo: string | null;
  completedAt: string | null;
}

interface CalendarBatchDto {
  id: string;
  code: string;
  name: string;
  bakingDate: string;
  status: string;
}

interface CalendarMaintenanceDto {
  id: string;
  type: string;
  status: string;
  description: string;
  scheduledDate: string;
  equipment: { id: string; code: string; name: string };
}

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function toYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default function CalendarioPage() {
  const todayStr = toYMD(new Date());
  const [viewMonth, setViewMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState<string>(todayStr);

  const [tasks, setTasks] = useState<CalendarTaskDto[]>([]);
  const [batches, setBatches] = useState<CalendarBatchDto[]>([]);
  const [maintenance, setMaintenance] = useState<CalendarMaintenanceDto[]>([]);
  const [filterCategory, setFilterCategory] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  // Modal Crear / Editar tarea
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<CalendarTaskDto | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("CLEANING");
  const [priority, setPriority] = useState("MEDIUM");
  const [status, setStatus] = useState("PENDING");
  const [dueDate, setDueDate] = useState(todayStr);
  const [dueTime, setDueTime] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const monthRange = useMemo(() => {
    const y = viewMonth.getFullYear();
    const m = viewMonth.getMonth();
    const firstOfMonth = new Date(y, m, 1);
    const lastOfMonth = new Date(y, m + 1, 0);
    // Rango extendido para incluir días visibles de semanas anterior/siguiente
    const start = new Date(y, m, 1 - 7);
    const end = new Date(y, m + 1, 7);
    return {
      firstOfMonth,
      lastOfMonth,
      from: toYMD(start),
      to: toYMD(end),
    };
  }, [viewMonth]);

  const loadData = useCallback(async () => {
    const res = await fetch(
      `/api/tasks?from=${monthRange.from}&to=${monthRange.to}`
    );
    const json = await res.json();
    setTasks(json.tasks ?? []);
    setBatches(json.batches ?? []);
    setMaintenance(json.maintenance ?? []);
  }, [monthRange.from, monthRange.to]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Construcción de las celdas del calendario (lunes a domingo)
  const calendarDays = useMemo(() => {
    const y = viewMonth.getFullYear();
    const m = viewMonth.getMonth();
    const first = new Date(y, m, 1);
    const last = new Date(y, m + 1, 0);

    // Convertir Sunday=0 a Monday=0..Sunday=6
    const startOffset = (first.getDay() + 6) % 7;
    const totalCells = Math.ceil((startOffset + last.getDate()) / 7) * 7;

    return Array.from({ length: totalCells }, (_, i) => {
      const date = new Date(y, m, 1 - startOffset + i);
      return {
        date,
        ymd: toYMD(date),
        inCurrentMonth: date.getMonth() === m,
      };
    });
  }, [viewMonth]);

  const openCreateModal = (presetDate?: string) => {
    setEditingTask(null);
    setTitle("");
    setDescription("");
    setCategory("CLEANING");
    setPriority("MEDIUM");
    setStatus("PENDING");
    setDueDate(presetDate || selectedDay || todayStr);
    setDueTime("");
    setAssignedTo("");
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (t: CalendarTaskDto) => {
    setEditingTask(t);
    setTitle(t.title);
    setDescription(t.description ?? "");
    setCategory(t.category);
    setPriority(t.priority);
    setStatus(t.status);
    setDueDate(t.dueDate.slice(0, 10));
    setDueTime(t.dueTime ?? "");
    setAssignedTo(t.assignedTo ?? "");
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const isEditing = Boolean(editingTask);
      const res = await fetch(
        isEditing ? `/api/tasks/${editingTask!.id}` : "/api/tasks",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title,
            description: description || null,
            category,
            priority,
            status,
            dueDate,
            dueTime: dueTime || null,
            assignedTo: assignedTo || null,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "No se pudo guardar la tarea.");
        return;
      }
      setModalOpen(false);
      setSelectedDay(dueDate);
      setToast(
        isEditing
          ? "Tarea actualizada correctamente."
          : "Tarea programada en el calendario."
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  };

  const handleToggleComplete = async (t: CalendarTaskDto) => {
    const nextStatus = t.status === "COMPLETED" ? "PENDING" : "COMPLETED";
    const res = await fetch(`/api/tasks/${t.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setToast(
        nextStatus === "COMPLETED"
          ? `Tarea "${t.title}" marcada como completada.`
          : `Tarea "${t.title}" reabierta.`
      );
      await loadData();
    }
  };

  const handleDelete = async (t: CalendarTaskDto) => {
    if (!window.confirm(`¿Eliminar tarea "${t.title}"?`)) return;
    await fetch(`/api/tasks/${t.id}`, { method: "DELETE" });
    setToast(`Tarea "${t.title}" eliminada.`);
    await loadData();
  };

  const visibleTasks = filterCategory
    ? tasks.filter((t) => t.category === filterCategory)
    : tasks;

  const selectedDayTasks = visibleTasks.filter(
    (t) => t.dueDate.slice(0, 10) === selectedDay
  );
  const selectedDayBatches = batches.filter(
    (b) => b.bakingDate.slice(0, 10) === selectedDay
  );
  const selectedDayMaint = maintenance.filter(
    (m) => m.scheduledDate.slice(0, 10) === selectedDay
  );

  const pendingCount = tasks.filter(
    (t) => t.status === "PENDING" || t.status === "IN_PROGRESS"
  ).length;
  const completedCount = tasks.filter((t) => t.status === "COMPLETED").length;
  const todayTasksCount = tasks.filter(
    (t) => t.dueDate.slice(0, 10) === todayStr && t.status !== "COMPLETED"
  ).length;

  const monthLabel = new Intl.DateTimeFormat("es-CO", {
    month: "long",
    year: "numeric",
  }).format(viewMonth);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Calendario de Tareas y Obrador
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Agenda aseos generales, compras, entregas y visualiza tus horneos y mantenimientos programados en un solo calendario.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreateModal(selectedDay)}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" />
          Nueva Tarea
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Pendientes del Mes"
          value={String(pendingCount)}
          subtitle="Tareas por ejecutar"
          icon={CalendarDays}
          variant="vinotinto"
        />
        <KpiCard
          title="Para Hoy"
          value={String(todayTasksCount)}
          subtitle={formatDateCO(todayStr)}
          icon={Clock}
          variant="amber"
        />
        <KpiCard
          title="Horneos en Mes"
          value={String(batches.length)}
          subtitle="Lotes programados en Producción"
          icon={Flame}
          variant="violet"
        />
        <KpiCard
          title="Tareas Completadas"
          value={String(completedCount)}
          subtitle="Cumplimiento del período"
          icon={CheckCircle2}
          variant="emerald"
        />
      </div>

      {/* Filtro rápido por categoría */}
      <div className="app-card flex flex-wrap items-center gap-2 p-3.5">
        <button
          type="button"
          onClick={() => setFilterCategory("")}
          className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
            filterCategory === ""
              ? "bg-vinotinto-800 text-white dark:bg-vinotinto-600"
              : "bg-linen-200/80 text-slate-700 hover:bg-linen-200 dark:bg-obsidian-elevated dark:text-slate-200"
          }`}
        >
          Todas las categorías ({tasks.length})
        </button>
        {Object.entries(TASK_CATEGORY_LABELS).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilterCategory(k)}
            className={`rounded-full px-3 py-1.5 text-xs font-bold transition ${
              filterCategory === k
                ? "bg-vinotinto-800 text-white dark:bg-vinotinto-600"
                : "bg-linen-200/80 text-slate-700 hover:bg-linen-200 dark:bg-obsidian-elevated dark:text-slate-200"
            }`}
          >
            {lbl} ({tasks.filter((t) => t.category === k).length})
          </button>
        ))}
      </div>

      {/* Cuadrícula principal: Calendario mensual (8 cols) + Agenda del día (4 cols) */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Calendario mensual */}
        <section className="app-card overflow-hidden xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-obsidian-border">
            <h2 className="font-editorial text-xl font-bold capitalize text-slate-900 dark:text-white">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                  setSelectedDay(todayStr);
                }}
                className="btn-secondary py-1.5 text-xs"
              >
                Hoy
              </button>
              <button
                type="button"
                onClick={() =>
                  setViewMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                  )
                }
                aria-label="Mes anterior"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:border-vinotinto-500 dark:border-obsidian-border dark:bg-obsidian-card dark:text-slate-200"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setViewMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                  )
                }
                aria-label="Mes siguiente"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:border-vinotinto-500 dark:border-obsidian-border dark:bg-obsidian-card dark:text-slate-200"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 border-b border-slate-200/80 bg-linen-100/70 text-center text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:border-obsidian-border dark:bg-obsidian-surface dark:text-rose-200/75">
            {WEEKDAYS.map((wd) => (
              <div key={wd} className="py-2.5">
                {wd}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {calendarDays.map((cell) => {
              const dayTasks = visibleTasks.filter(
                (t) => t.dueDate.slice(0, 10) === cell.ymd
              );
              const dayBatches = batches.filter(
                (b) => b.bakingDate.slice(0, 10) === cell.ymd
              );
              const dayMaint = maintenance.filter(
                (m) => m.scheduledDate.slice(0, 10) === cell.ymd
              );
              const isToday = cell.ymd === todayStr;
              const isSelected = cell.ymd === selectedDay;

              return (
                <button
                  key={cell.ymd}
                  type="button"
                  onClick={() => setSelectedDay(cell.ymd)}
                  className={`min-h-[96px] border-b border-r border-slate-200/70 p-2 text-left align-top transition dark:border-obsidian-border/70 ${
                    !cell.inCurrentMonth
                      ? "bg-linen-100/40 opacity-50 dark:bg-obsidian-bg/40"
                      : "bg-white/60 hover:bg-vinotinto-50/40 dark:bg-obsidian-card/40 dark:hover:bg-obsidian-elevated/60"
                  } ${
                    isSelected
                      ? "ring-2 ring-inset ring-vinotinto-700 dark:ring-rose-400"
                      : ""
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                        isToday
                          ? "bg-vinotinto-800 text-white dark:bg-vinotinto-600"
                          : "text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      {cell.date.getDate()}
                    </span>
                    {dayTasks.length + dayBatches.length + dayMaint.length > 0 && (
                      <span className="font-mono text-[10px] font-bold text-slate-400">
                        {dayTasks.length + dayBatches.length + dayMaint.length}
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 space-y-1">
                    {dayBatches.slice(0, 1).map((b) => (
                      <div
                        key={b.id}
                        className="truncate rounded bg-orange-100 px-1.5 py-0.5 text-[10px] font-bold text-orange-900 dark:bg-orange-950/80 dark:text-orange-200"
                      >
                        Horneo: {b.name}
                      </div>
                    ))}
                    {dayMaint.slice(0, 1).map((m) => (
                      <div
                        key={m.id}
                        className="truncate rounded bg-sky-100 px-1.5 py-0.5 text-[10px] font-bold text-sky-900 dark:bg-sky-950/80 dark:text-sky-200"
                      >
                        Mant: {m.equipment.name}
                      </div>
                    ))}
                    {dayTasks.slice(0, 2).map((t) => (
                      <div
                        key={t.id}
                        className={`truncate rounded px-1.5 py-0.5 text-[10px] font-bold ${
                          t.status === "COMPLETED"
                            ? "bg-emerald-100 text-emerald-800 line-through opacity-75 dark:bg-emerald-950/70 dark:text-emerald-300"
                            : t.priority === "URGENT" || t.priority === "HIGH"
                            ? "bg-vinotinto-100 text-vinotinto-900 dark:bg-vinotinto-900/70 dark:text-rose-100"
                            : "bg-slate-100 text-slate-800 dark:bg-obsidian-elevated dark:text-slate-200"
                        }`}
                      >
                        {t.dueTime ? `${t.dueTime} ` : ""}
                        {t.title}
                      </div>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Panel derecho: Agenda del día seleccionado */}
        <section className="app-card flex flex-col p-5 xl:col-span-4">
          <div className="flex items-start justify-between gap-2 border-b border-slate-200/80 pb-4 dark:border-obsidian-border">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-vinotinto-700 dark:text-rose-300">
                Agenda del día
              </p>
              <h2 className="font-editorial mt-0.5 text-xl font-bold text-slate-900 dark:text-white">
                {formatDateCO(`${selectedDay}T12:00:00Z`)}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => openCreateModal(selectedDay)}
              className="btn-primary py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar
            </button>
          </div>

          <div className="mt-4 flex-1 space-y-4 overflow-y-auto">
            {/* Horneos del día */}
            {selectedDayBatches.length > 0 && (
              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-orange-700 dark:text-orange-300">
                  <Flame className="h-3.5 w-3.5" />
                  Horneos Programados
                </p>
                {selectedDayBatches.map((b) => (
                  <Link
                    key={b.id}
                    href="/produccion"
                    className="block rounded-xl border border-orange-200/90 bg-orange-50/70 p-3 transition hover:border-orange-400 dark:border-orange-800/50 dark:bg-orange-950/30"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-slate-900 dark:text-white">
                        {b.name} ({b.code})
                      </p>
                      <StatusBadge
                        code={b.status}
                        label={PRODUCTION_STATUS_LABELS[b.status] ?? b.status}
                      />
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Mantenimientos del día */}
            {selectedDayMaint.length > 0 && (
              <div className="space-y-2">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-sky-700 dark:text-sky-300">
                  <Wrench className="h-3.5 w-3.5" />
                  Mantenimiento de Equipos
                </p>
                {selectedDayMaint.map((m) => (
                  <Link
                    key={m.id}
                    href="/mantenimiento"
                    className="block rounded-xl border border-sky-200/90 bg-sky-50/70 p-3 transition hover:border-sky-400 dark:border-sky-800/50 dark:bg-sky-950/30"
                  >
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {m.equipment.name} · {MAINTENANCE_TYPE_LABELS[m.type] ?? m.type}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                      {m.description}
                    </p>
                  </Link>
                ))}
              </div>
            )}

            {/* Tareas del día */}
            <div className="space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Tareas Registradas ({selectedDayTasks.length})
              </p>

              {selectedDayTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-obsidian-border">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Sin tareas registradas para este día.
                  </p>
                  <button
                    type="button"
                    onClick={() => openCreateModal(selectedDay)}
                    className="mt-2 text-xs font-bold text-vinotinto-800 hover:underline dark:text-rose-300"
                  >
                    + Crear tarea para esta fecha
                  </button>
                </div>
              ) : (
                selectedDayTasks.map((t) => {
                  const done = t.status === "COMPLETED";
                  return (
                    <div
                      key={t.id}
                      className={`rounded-xl border border-slate-200/90 bg-linen-100/60 p-3.5 dark:border-obsidian-border dark:bg-obsidian-surface/75 ${
                        done ? "opacity-70" : ""
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <button
                          type="button"
                          onClick={() => handleToggleComplete(t)}
                          title={done ? "Reabrir tarea" : "Marcar completada"}
                          className="mt-0.5 text-vinotinto-800 transition hover:scale-110 dark:text-rose-300"
                        >
                          {done ? (
                            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                          ) : (
                            <Circle className="h-5 w-5" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p
                            className={`text-sm font-bold text-slate-900 dark:text-white ${
                              done ? "line-through" : ""
                            }`}
                          >
                            {t.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <StatusBadge
                              code={t.priority}
                              label={TASK_PRIORITY_LABELS[t.priority] ?? t.priority}
                            />
                            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-obsidian-card dark:text-slate-300">
                              {TASK_CATEGORY_LABELS[t.category] ?? t.category}
                            </span>
                            {t.dueTime && (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                                <Clock className="h-3 w-3" />
                                {t.dueTime}
                              </span>
                            )}
                          </div>
                          {t.assignedTo && (
                            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-slate-500">
                              <UserIcon className="h-3 w-3" />
                              {t.assignedTo}
                            </p>
                          )}
                          {t.description && (
                            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                              {t.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditModal(t)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-vinotinto-800 dark:hover:bg-obsidian-card"
                            title="Editar tarea"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(t)}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                            title="Eliminar tarea"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>
      </div>

      {/* Modal Crear / Editar Tarea */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? "Editar Tarea" : "Programar Nueva Tarea"}
        subtitle="Las tareas próximas o vencidas también aparecerán en tu Centro de Notificaciones."
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-600/60 dark:bg-rose-950/50 dark:text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="app-label">Título de la Tarea *</label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Aseo general de mesones y cámara de fermentación"
              className="app-input"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="app-label">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="app-input"
              >
                {Object.entries(TASK_CATEGORY_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="app-label">Prioridad</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="app-input"
              >
                {Object.entries(TASK_PRIORITY_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="app-label">Fecha *</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Hora (Opcional)</label>
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Estado</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="app-input"
              >
                {Object.entries(TASK_STATUS_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="app-label">Responsable (Opcional)</label>
            <input
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              placeholder="Ej: Equipo de turno mañana / Henry"
              className="app-input"
            />
          </div>

          <div>
            <label className="app-label">Descripción / Detalles</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Notas adicionales, insumos necesarios o lista de chequeo..."
              className="app-input"
            />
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
              {saving
                ? "Guardando..."
                : editingTask
                ? "Guardar Cambios"
                : "Crear Tarea"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
