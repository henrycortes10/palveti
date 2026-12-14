"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  AlertTriangle,
  Info,
  Package,
  Flame,
  CalendarDays,
  Wrench,
  ShoppingBag,
  RefreshCw,
  CheckCheck,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import { KpiCard } from "@/components/ui/KpiCard";
import { formatDateCO } from "@/lib/format";

interface NotificationItem {
  id: string;
  category: "INVENTORY" | "BAKING" | "TASK" | "MAINTENANCE" | "ORDER";
  severity: "CRITICAL" | "WARNING" | "INFO";
  title: string;
  message: string;
  href: string;
  date: string;
}

interface NotificationCounts {
  total: number;
  critical: number;
  warning: number;
  info: number;
}

const CATEGORY_META: Record<
  NotificationItem["category"],
  { label: string; icon: React.ComponentType<{ className?: string }> }
> = {
  INVENTORY: { label: "Insumos y Stock", icon: Package },
  BAKING: { label: "Horneos y Lotes", icon: Flame },
  TASK: { label: "Tareas y Aseos", icon: CalendarDays },
  MAINTENANCE: { label: "Mantenimiento", icon: Wrench },
  ORDER: { label: "Pedidos", icon: ShoppingBag },
};

const READ_STORAGE_KEY = "palveti-read-notifications-v1";

export default function NotificacionesPage() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [counts, setCounts] = useState<NotificationCounts>({
    total: 0,
    critical: 0,
    warning: 0,
    info: 0,
  });
  const [filterCategory, setFilterCategory] = useState<string>("");
  const [readIds, setReadIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/notifications");
      const json = await res.json();
      setNotifications(json.notifications ?? []);
      if (json.counts) setCounts(json.counts);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(READ_STORAGE_KEY);
      if (saved) setReadIds(JSON.parse(saved));
    } catch {
      // ignore
    }
    loadData();
  }, [loadData]);

  const toggleRead = (id: string) => {
    setReadIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id].slice(-200);
      try {
        window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const markAllRead = () => {
    const all = notifications.map((n) => n.id);
    setReadIds(all);
    try {
      window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(all));
    } catch {
      // ignore
    }
  };

  const resetRead = () => {
    setReadIds([]);
    try {
      window.localStorage.removeItem(READ_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const filtered = filterCategory
    ? notifications.filter((n) => n.category === filterCategory)
    : notifications;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-editorial text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            Centro de Notificaciones
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Supervisa en tiempo real desabastecimiento de insumos, aseos generales, horneos programados, mantenimientos y pedidos.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={loadData} className="btn-secondary">
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Actualizar
          </button>
          {notifications.length > 0 && (
            <button type="button" onClick={markAllRead} className="btn-primary">
              <CheckCheck className="h-4 w-4" />
              Marcar todo leído
            </button>
          )}
          {readIds.length > 0 && (
            <button type="button" onClick={resetRead} className="btn-secondary">
              <RotateCcw className="h-4 w-4" />
              Restaurar no leídas
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Alertas Críticas"
          value={String(counts.critical)}
          subtitle="Insumos agotados, vencidos o fuera de servicio"
          icon={AlertTriangle}
          variant="rose"
        />
        <KpiCard
          title="Advertencias"
          value={String(counts.warning)}
          subtitle="Stock bajo, tareas de hoy o preventivos próximos"
          icon={Bell}
          variant="amber"
        />
        <KpiCard
          title="Informativas"
          value={String(counts.info)}
          subtitle="Próximos horneos, tareas y pedidos registrados"
          icon={Info}
          variant="cyan"
        />
        <KpiCard
          title="Total Activas"
          value={String(counts.total)}
          subtitle={`${notifications.filter((n) => !readIds.includes(n.id)).length} pendientes de revisión`}
          icon={CheckCheck}
          variant="vinotinto"
        />
      </div>

      {/* Filtros por categoría */}
      <div className="app-card flex flex-wrap items-center gap-2 p-3.5">
        <button
          type="button"
          onClick={() => setFilterCategory("")}
          className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
            filterCategory === ""
              ? "bg-vinotinto-800 text-white dark:bg-vinotinto-600"
              : "bg-linen-200/80 text-slate-700 hover:bg-linen-200 dark:bg-obsidian-elevated dark:text-slate-200"
          }`}
        >
          Todas ({notifications.length})
        </button>
        {(Object.keys(CATEGORY_META) as Array<NotificationItem["category"]>).map(
          (cat) => {
            const Icon = CATEGORY_META[cat].icon;
            const count = notifications.filter((n) => n.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  filterCategory === cat
                    ? "bg-vinotinto-800 text-white dark:bg-vinotinto-600"
                    : "bg-linen-200/80 text-slate-700 hover:bg-linen-200 dark:bg-obsidian-elevated dark:text-slate-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {CATEGORY_META[cat].label} ({count})
              </button>
            );
          }
        )}
      </div>

      {/* Lista de notificaciones */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl bg-linen-200 dark:bg-obsidian-card"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="app-card px-6 py-14 text-center">
          <Bell className="mx-auto h-10 w-10 text-emerald-500" />
          <h2 className="font-editorial mt-3 text-xl font-bold text-slate-900 dark:text-white">
            Sin notificaciones en esta categoría
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Tu obrador está al día. Cualquier alerta de stock, aseo, horneo o mantenimiento aparecerá aquí automáticamente.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((n) => {
            const CatIcon = CATEGORY_META[n.category].icon;
            const isRead = readIds.includes(n.id);
            return (
              <div
                key={n.id}
                className={`app-card flex flex-wrap items-center justify-between gap-4 p-4 transition ${
                  isRead ? "opacity-65" : ""
                } ${
                  n.severity === "CRITICAL"
                    ? "border-l-4 border-l-rose-600"
                    : n.severity === "WARNING"
                    ? "border-l-4 border-l-amber-500"
                    : "border-l-4 border-l-sky-500"
                }`}
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <span
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                      n.severity === "CRITICAL"
                        ? "bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300"
                        : n.severity === "WARNING"
                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
                        : "bg-sky-100 text-sky-700 dark:bg-sky-950/70 dark:text-sky-300"
                    }`}
                  >
                    <CatIcon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-linen-200 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-700 dark:bg-obsidian-elevated dark:text-slate-300">
                        {CATEGORY_META[n.category].label}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400">
                        {formatDateCO(n.date)}
                      </span>
                      {!isRead && (
                        <span className="rounded-full bg-vinotinto-100 px-2 py-0.5 text-[10px] font-bold text-vinotinto-800 dark:bg-vinotinto-950 dark:text-rose-200">
                          Nueva
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                      {n.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {n.message}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleRead(n.id)}
                    className="btn-secondary py-1.5 text-xs"
                  >
                    {isRead ? "Marcar no leída" : "Marcar leída"}
                  </button>
                  <Link
                    href={n.href}
                    onClick={() => {
                      if (!isRead) toggleRead(n.id);
                    }}
                    className="btn-primary py-1.5 text-xs"
                  >
                    Ir al módulo
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
