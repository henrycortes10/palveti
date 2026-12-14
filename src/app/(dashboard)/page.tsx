"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ChefHat,
  Flame,
  ShoppingBag,
  TrendingUp,
  Wheat,
  ArrowRight,
  Thermometer,
  Package,
} from "lucide-react";
import { KpiCard } from "@/components/ui/KpiCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  formatCOP,
  formatDateCO,
  formatNumberCO,
  ORDER_STATUS_LABELS,
  PRODUCTION_STATUS_LABELS,
  UNIT_LABELS,
} from "@/lib/format";

interface DashboardData {
  kpis: {
    recipesCount: number;
    lowStockCount: number;
    pendingOrdersCount: number;
    monthLoavesSold: number;
    monthSales: number;
    monthEstimatedProfit: number;
    monthIncome: number;
    monthExpenses: number;
    monthNetCashFlow: number;
  };
  lowStockIngredients: Array<{
    id: string;
    code: string;
    name: string;
    unit: string;
    currentStock: number;
    minStock: number;
    alertLevel: string;
  }>;
  activeOrders: Array<{
    id: string;
    orderNumber: string;
    customerName: string;
    bakingDate: string;
    status: string;
    total: number;
    loaves: number;
  }>;
  upcomingBatches: Array<{
    id: string;
    code: string;
    name: string;
    bakingDate: string;
    status: string;
    inventoryDeducted: boolean;
    totalLoaves: number;
    recipes: string[];
  }>;
  recentLogs: Array<{
    id: string;
    batchCode: string;
    batchName: string;
    logDate: string;
    ambientTempC: number | null;
    bulkFermentationMin: number | null;
    coldRetardHours: number | null;
    crumbScore: number | null;
  }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((json) => setData(json))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-32 animate-pulse rounded-2xl bg-slate-200 dark:bg-slate-800"
          />
        ))}
      </div>
    );
  }

  const kpis = data?.kpis;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Panel de Control · PALVETI
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Resumen operativo del mes: producción de masa madre, preventas, inventario y finanzas.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link href="/recetas" className="btn-primary">
            <ChefHat className="h-4 w-4" />
            Calculadora de Masa
          </Link>
          <Link href="/pedidos" className="btn-secondary">
            <ShoppingBag className="h-4 w-4" />
            Nuevo Pedido
          </Link>
        </div>
      </div>

      {/* KPIs con degradados vibrantes */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Ventas del Mes"
          value={formatCOP(kpis?.monthSales ?? 0)}
          subtitle={`${kpis?.monthLoavesSold ?? 0} hogazas vendidas`}
          icon={TrendingUp}
          variant="vinotinto"
        />
        <KpiCard
          title="Margen Estimado (Mes)"
          value={formatCOP(kpis?.monthEstimatedProfit ?? 0)}
          subtitle={`Flujo neto caja: ${formatCOP(kpis?.monthNetCashFlow ?? 0)}`}
          icon={Wheat}
          variant="emerald"
        />
        <KpiCard
          title="Pedidos Activos"
          value={String(kpis?.pendingOrdersCount ?? 0)}
          subtitle={`${kpis?.recipesCount ?? 0} recetas estandarizadas`}
          icon={ShoppingBag}
          variant="violet"
        />
        <KpiCard
          title="Alertas de Stock"
          value={String(kpis?.lowStockCount ?? 0)}
          subtitle={
            (kpis?.lowStockCount ?? 0) > 0
              ? "Insumos por debajo del mínimo"
              : "Todos los insumos en nivel óptimo"
          }
          icon={AlertTriangle}
          variant={(kpis?.lowStockCount ?? 0) > 0 ? "rose" : "cyan"}
        />
      </div>

      {/* Alertas de inventario críticas */}
      {data && data.lowStockIngredients.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/90 p-5 dark:border-amber-500/40 dark:bg-amber-950/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              <h2 className="text-sm font-extrabold uppercase tracking-wide text-amber-900 dark:text-amber-200">
                Insumos bajo stock mínimo ({data.lowStockIngredients.length})
              </h2>
            </div>
            <Link
              href="/inventario"
              className="inline-flex items-center gap-1 text-xs font-bold text-amber-900 underline hover:text-amber-700 dark:text-amber-300"
            >
              Ajustar inventario y límites
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {data.lowStockIngredients.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 dark:border-amber-700/40 dark:bg-cyber-card"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Actual: {formatNumberCO(item.currentStock, 3)}{" "}
                    {UNIT_LABELS[item.unit]} · Mín: {formatNumberCO(item.minStock, 3)}{" "}
                    {UNIT_LABELS[item.unit]}
                  </p>
                </div>
                <StatusBadge
                  code={item.alertLevel}
                  label={item.alertLevel === "OUT" ? "Agotado" : "Bajo"}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bloques operativos */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Próximos lotes de producción */}
        <section className="app-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-700 dark:bg-orange-950/70 dark:text-orange-300">
                <Flame className="h-5 w-5" />
              </span>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Lotes y Órdenes de Producción
              </h2>
            </div>
            <Link
              href="/produccion"
              className="text-xs font-bold text-vinotinto-800 hover:underline dark:text-cyber-pink"
            >
              Ver todos
            </Link>
          </div>

          {!data || data.upcomingBatches.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              Aún no hay lotes activos. Crea uno desde la Calculadora o Producción.
            </p>
          ) : (
            <div className="space-y-3">
              {data.upcomingBatches.map((batch) => (
                <div
                  key={batch.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-cyber-border dark:bg-cyber-surface/70"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {batch.name}{" "}
                      <span className="text-xs font-semibold text-slate-500">
                        ({batch.code})
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      Horneado: {formatDateCO(batch.bakingDate)} · {batch.totalLoaves}{" "}
                      hogazas · {batch.recipes.join(", ")}
                    </p>
                  </div>
                  <StatusBadge
                    code={batch.status}
                    label={PRODUCTION_STATUS_LABELS[batch.status] ?? batch.status}
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Pedidos activos */}
        <section className="app-card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300">
                <ShoppingBag className="h-5 w-5" />
              </span>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Pedidos en Curso (Preventa)
              </h2>
            </div>
            <Link
              href="/pedidos"
              className="text-xs font-bold text-vinotinto-800 hover:underline dark:text-cyber-pink"
            >
              Gestionar
            </Link>
          </div>

          {!data || data.activeOrders.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No hay pedidos pendientes en este momento.
            </p>
          ) : (
            <div className="space-y-3">
              {data.activeOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-cyber-border dark:bg-cyber-surface/70"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">
                      {order.customerName}{" "}
                      <span className="text-xs font-medium text-slate-500">
                        · {order.orderNumber}
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {formatDateCO(order.bakingDate)} · {order.loaves} hogazas ·{" "}
                      <strong className="text-slate-800 dark:text-slate-200">
                        {formatCOP(order.total)}
                      </strong>
                    </p>
                  </div>
                  <StatusBadge
                    code={order.status}
                    label={ORDER_STATUS_LABELS[order.status] ?? order.status}
                  />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Últimas bitácoras de fermentación + Accesos rápidos */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="app-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-pink-100 text-pink-700 dark:bg-pink-950/70 dark:text-pink-300">
                <Thermometer className="h-5 w-5" />
              </span>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Últimos Registros de Fermentación
              </h2>
            </div>
            <Link
              href="/bitacora"
              className="text-xs font-bold text-vinotinto-800 hover:underline dark:text-cyber-pink"
            >
              Abrir bitácora
            </Link>
          </div>

          {!data || data.recentLogs.length === 0 ? (
            <p className="py-5 text-center text-sm text-slate-500 dark:text-slate-400">
              Registra temperatura ambiente, tiempos en bloque y frío para estandarizar tu pan.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {data.recentLogs.map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-cyber-border dark:bg-cyber-surface/70"
                >
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {log.batchName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {log.batchCode} · {formatDateCO(log.logDate)}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2 text-xs font-semibold">
                    {log.ambientTempC !== null && (
                      <span className="rounded-lg bg-white px-2 py-1 text-slate-700 shadow-sm dark:bg-cyber-card dark:text-slate-200">
                        Amb: {log.ambientTempC}°C
                      </span>
                    )}
                    {log.bulkFermentationMin !== null && (
                      <span className="rounded-lg bg-white px-2 py-1 text-slate-700 shadow-sm dark:bg-cyber-card dark:text-slate-200">
                        Bloque: {log.bulkFermentationMin} min
                      </span>
                    )}
                    {log.coldRetardHours !== null && (
                      <span className="rounded-lg bg-white px-2 py-1 text-slate-700 shadow-sm dark:bg-cyber-card dark:text-slate-200">
                        Frío: {log.coldRetardHours} h
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="app-card flex flex-col justify-between p-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Accesos Rápidos de Cocina
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Botones grandes diseñados para consultar cantidades mientras trabajas la masa.
            </p>
          </div>
          <div className="mt-4 grid gap-2.5">
            <Link href="/recetas" className="btn-primary justify-start py-3.5 text-base">
              <ChefHat className="h-5 w-5" />
              Modo Cocina / Pesaje
            </Link>
            <Link href="/inventario" className="btn-secondary justify-start py-3">
              <Package className="h-5 w-5 text-cyan-600 dark:text-cyber-cyan" />
              Revisar Insumos y Stock
            </Link>
            <Link href="/costos" className="btn-secondary justify-start py-3">
              <TrendingUp className="h-5 w-5 text-emerald-600 dark:text-cyber-emerald" />
              Simulador de Costos y Precios
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
