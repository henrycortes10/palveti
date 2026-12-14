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
  CheckCircle2,
  BarChart3,
  Calculator,
  Sparkles,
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

  const todayFormatted = new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((json) => setData(json))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 animate-pulse rounded-3xl bg-linen-200 dark:bg-obsidian-card" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-2xl bg-linen-200 dark:bg-obsidian-card"
            />
          ))}
        </div>
      </div>
    );
  }

  const kpis = data?.kpis;
  const hasStockAlerts = (data?.lowStockIngredients.length ?? 0) > 0;

  return (
    <div className="space-y-7">
      {/* Cabecera editorial del Atelier */}
      <section className="app-card relative overflow-hidden p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-terracotta-200/35 blur-3xl dark:bg-obsidian-amber/10"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-terracotta-700 dark:text-obsidian-amber">
              <Sparkles className="h-3.5 w-3.5" />
              <span className="capitalize">{todayFormatted}</span>
            </p>
            <h1 className="font-editorial mt-2 text-3xl font-bold tracking-tight text-stone-900 dark:text-stone-50 sm:text-4xl">
              Mesa de Control del Obrador
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-stone-600 dark:text-stone-400">
              Panorama diario de ventas, fermentación de lotes, pedidos en preventa y estado de insumos.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link href="/recetas" className="btn-primary">
              <ChefHat className="h-4 w-4" />
              Calculadora / Modo Cocina
            </Link>
            <Link href="/pedidos" className="btn-secondary">
              <ShoppingBag className="h-4 w-4" />
              Nuevo Pedido
            </Link>
            <Link href="/produccion" className="btn-secondary">
              <Flame className="h-4 w-4 text-terracotta-600 dark:text-obsidian-amber" />
              Nuevo Lote
            </Link>
          </div>
        </div>
      </section>

      {/* Franja KPI Bento */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Ventas del Mes"
          value={formatCOP(kpis?.monthSales ?? 0)}
          subtitle={`${kpis?.monthLoavesSold ?? 0} hogazas vendidas`}
          icon={TrendingUp}
          variant="vinotinto"
        />
        <KpiCard
          title="Margen Estimado"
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
      </section>

      {/* Cuadrícula asimétrica 8 / 4 */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Columna principal (8 cols) */}
        <div className="space-y-6 xl:col-span-8">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Lotes de producción */}
            <section className="app-card p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-terracotta-100 text-terracotta-700 dark:bg-terracotta-950/80 dark:text-obsidian-amber">
                    <Flame className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-editorial text-lg font-bold text-stone-900 dark:text-stone-50">
                      Lotes de Producción
                    </h2>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      Próximos horneados programados
                    </p>
                  </div>
                </div>
                <Link
                  href="/produccion"
                  className="inline-flex items-center gap-1 text-xs font-bold text-terracotta-700 hover:underline dark:text-obsidian-amber"
                >
                  Ver todos
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {!data || data.upcomingBatches.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-300/80 px-4 py-8 text-center dark:border-obsidian-border">
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    Aún no hay lotes activos. Crea uno desde Producción o Recetas.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data.upcomingBatches.map((batch) => (
                    <div
                      key={batch.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200/80 bg-linen-100/60 p-3.5 transition hover:border-terracotta-300 dark:border-obsidian-border dark:bg-obsidian-surface/75"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-stone-900 dark:text-white">
                          {batch.name}{" "}
                          <span className="font-mono text-xs font-medium text-stone-500">
                            {batch.code}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                          {formatDateCO(batch.bakingDate)} · {batch.totalLoaves} hogazas ·{" "}
                          {batch.recipes.join(", ")}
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

            {/* Pedidos en curso */}
            <section className="app-card p-5">
              <div className="mb-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                    <ShoppingBag className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-editorial text-lg font-bold text-stone-900 dark:text-stone-50">
                      Pedidos en Preventa
                    </h2>
                    <p className="text-[11px] text-stone-500 dark:text-stone-400">
                      Entregas pendientes y pagadas
                    </p>
                  </div>
                </div>
                <Link
                  href="/pedidos"
                  className="inline-flex items-center gap-1 text-xs font-bold text-terracotta-700 hover:underline dark:text-obsidian-amber"
                >
                  Gestionar
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {!data || data.activeOrders.length === 0 ? (
                <div className="rounded-xl border border-dashed border-stone-300/80 px-4 py-8 text-center dark:border-obsidian-border">
                  <p className="text-sm text-stone-500 dark:text-stone-400">
                    No hay pedidos pendientes en este momento.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data.activeOrders.map((order) => (
                    <div
                      key={order.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200/80 bg-linen-100/60 p-3.5 transition hover:border-terracotta-300 dark:border-obsidian-border dark:bg-obsidian-surface/75"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-stone-900 dark:text-white">
                          {order.customerName}{" "}
                          <span className="font-mono text-xs font-medium text-stone-500">
                            · {order.orderNumber}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                          {formatDateCO(order.bakingDate)} · {order.loaves} hogazas ·{" "}
                          <strong className="font-mono text-stone-800 dark:text-stone-200">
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

          {/* Bitácora de fermentación */}
          <section className="app-card p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                  <Thermometer className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="font-editorial text-lg font-bold text-stone-900 dark:text-stone-50">
                    Bitácora de Fermentación Reciente
                  </h2>
                  <p className="text-[11px] text-stone-500 dark:text-stone-400">
                    Seguimiento térmico y tiempos en bloque/frío
                  </p>
                </div>
              </div>
              <Link
                href="/bitacora"
                className="inline-flex items-center gap-1 text-xs font-bold text-terracotta-700 hover:underline dark:text-obsidian-amber"
              >
                Abrir bitácora
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {!data || data.recentLogs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-stone-300/80 px-4 py-8 text-center dark:border-obsidian-border">
                <p className="text-sm text-stone-500 dark:text-stone-400">
                  Registra temperatura ambiente, tiempos en bloque y frío para estandarizar tu pan.
                </p>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {data.recentLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-stone-200/80 bg-linen-100/60 p-3.5 dark:border-obsidian-border dark:bg-obsidian-surface/75"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-stone-900 dark:text-white">
                        {log.batchName}
                      </p>
                      <span className="font-mono text-[11px] text-stone-500">
                        {log.batchCode}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-stone-500 dark:text-stone-400">
                      {formatDateCO(log.logDate)}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5 font-mono text-[11px] font-semibold">
                      {log.ambientTempC !== null && (
                        <span className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-stone-700 dark:border-obsidian-border dark:bg-obsidian-card dark:text-stone-200">
                          Amb {log.ambientTempC}°C
                        </span>
                      )}
                      {log.bulkFermentationMin !== null && (
                        <span className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-stone-700 dark:border-obsidian-border dark:bg-obsidian-card dark:text-stone-200">
                          Bloque {log.bulkFermentationMin} min
                        </span>
                      )}
                      {log.coldRetardHours !== null && (
                        <span className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-stone-700 dark:border-obsidian-border dark:bg-obsidian-card dark:text-stone-200">
                          Frío {log.coldRetardHours} h
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Columna lateral derecha (4 cols): Radar de Stock + Estación de Cocina */}
        <div className="space-y-6 xl:col-span-4">
          {/* Radar de Inventario */}
          <section
            className={`app-card p-5 ${
              hasStockAlerts
                ? "border-amber-300/90 dark:border-amber-600/50"
                : ""
            }`}
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {hasStockAlerts ? (
                  <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                ) : (
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                )}
                <h2 className="font-editorial text-lg font-bold text-stone-900 dark:text-stone-50">
                  Radar de Insumos
                </h2>
              </div>
              <Link
                href="/inventario"
                className="text-xs font-bold text-terracotta-700 hover:underline dark:text-obsidian-amber"
              >
                Inventario
              </Link>
            </div>

            {hasStockAlerts && data ? (
              <div className="space-y-2.5">
                {data.lowStockIngredients.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/65 px-3.5 py-2.5 dark:border-amber-700/40 dark:bg-amber-950/25"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-stone-900 dark:text-white">
                        {item.name}
                      </p>
                      <p className="font-mono text-[11px] text-stone-600 dark:text-stone-400">
                        {formatNumberCO(item.currentStock, 2)} / mín{" "}
                        {formatNumberCO(item.minStock, 2)} {UNIT_LABELS[item.unit]}
                      </p>
                    </div>
                    <StatusBadge
                      code={item.alertLevel}
                      label={item.alertLevel === "OUT" ? "Agotado" : "Bajo"}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-4 dark:border-emerald-800/40 dark:bg-emerald-950/25">
                <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                  Despensa en nivel óptimo
                </p>
                <p className="mt-1 text-xs text-emerald-800/80 dark:text-emerald-300/80">
                  Todos los insumos activos están por encima de su stock mínimo configurado.
                </p>
              </div>
            )}
          </section>

          {/* Estación rápida del obrador */}
          <section className="app-card p-5">
            <h2 className="font-editorial text-lg font-bold text-stone-900 dark:text-stone-50">
              Estación de Obrador
            </h2>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              Accesos directos de alto contraste pensados para trabajar junto a la balanza.
            </p>

            <div className="mt-4 grid gap-2.5">
              <Link
                href="/recetas"
                className="btn-primary justify-between py-3.5 text-sm"
              >
                <span className="inline-flex items-center gap-2.5">
                  <ChefHat className="h-5 w-5" />
                  Modo Cocina / Pesaje
                </span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/inventario"
                className="btn-secondary justify-between py-3 text-sm"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Package className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                  Stock y Compras
                </span>
                <ArrowRight className="h-4 w-4 opacity-60" />
              </Link>
              <Link
                href="/costos"
                className="btn-secondary justify-between py-3 text-sm"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Calculator className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Simulador de Costos
                </span>
                <ArrowRight className="h-4 w-4 opacity-60" />
              </Link>
              <Link
                href="/finanzas"
                className="btn-secondary justify-between py-3 text-sm"
              >
                <span className="inline-flex items-center gap-2.5">
                  <BarChart3 className="h-4 w-4 text-terracotta-600 dark:text-obsidian-amber" />
                  Reportes y Finanzas
                </span>
                <ArrowRight className="h-4 w-4 opacity-60" />
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
