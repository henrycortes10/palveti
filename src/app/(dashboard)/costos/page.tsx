"use client";

import React, { useEffect, useState } from "react";
import { Calculator, Save, CheckCircle2, TrendingUp, DollarSign, Percent } from "lucide-react";
import {
  calculateRecipePricing,
  type MeasurementUnitKey,
  type PricingModeKey,
  type RecipeIngredientRoleKey,
} from "@/lib/bakery-math";
import { formatCOP, formatCOPExact, formatNumberCO } from "@/lib/format";
import { KpiCard } from "@/components/ui/KpiCard";
import { SmartTable } from "@/components/ui/SmartTable";

interface RecipeCostDto {
  id: string;
  code: string;
  name: string;
  defaultLoafWeightG: number;
  pricingMode: PricingModeKey;
  marginValue: number;
  overheadCostPerUnit: number;
  manualSalePrice: number | null;
  ingredients: Array<{
    ingredientId: string;
    ingredientName: string;
    ingredientUnit: MeasurementUnitKey;
    ingredientCostPerUnit: number;
    role: RecipeIngredientRoleKey;
    bakerPercentage: number;
    fixedQtyPerUnit: number | null;
  }>;
  pricing: {
    ingredientsCostPerUnit: number;
    overheadCostPerUnit: number;
    totalUnitCost: number;
    suggestedSalePrice: number;
    finalSalePrice: number;
    profitPerUnit: number;
    realMarginOnSalesPct: number;
    realMarkupOnCostPct: number;
  };
}

export default function CostosPage() {
  const [recipes, setRecipes] = useState<RecipeCostDto[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [pricingMode, setPricingMode] = useState<PricingModeKey>("PERCENTAGE_MARGIN");
  const [marginValue, setMarginValue] = useState<string>("45");
  const [overheadCostPerUnit, setOverheadCostPerUnit] = useState<string>("0");
  const [manualSalePrice, setManualSalePrice] = useState<string>("");
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const loadRecipes = async () => {
    const res = await fetch("/api/recipes");
    const json = await res.json();
    const list: RecipeCostDto[] = json.recipes ?? [];
    setRecipes(list);
    if (list.length > 0 && !selectedId) {
      selectRecipe(list[0]!);
    }
  };

  useEffect(() => {
    loadRecipes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectRecipe = (rec: RecipeCostDto) => {
    setSelectedId(rec.id);
    setPricingMode(rec.pricingMode);
    setMarginValue(String(rec.marginValue));
    setOverheadCostPerUnit(String(rec.overheadCostPerUnit));
    setManualSalePrice(rec.manualSalePrice ? String(rec.manualSalePrice) : "");
    setSavedMsg(null);
  };

  const selected = recipes.find((r) => r.id === selectedId) ?? null;

  const livePricing = selected
    ? calculateRecipePricing({
        ingredients: selected.ingredients.map((ri) => ({
          ingredientId: ri.ingredientId,
          ingredientName: ri.ingredientName,
          role: ri.role,
          bakerPercentage: ri.bakerPercentage,
          fixedQtyPerUnit: ri.fixedQtyPerUnit,
          stockUnit: ri.ingredientUnit,
          costPerUnit: ri.ingredientCostPerUnit,
        })),
        loafWeightG: selected.defaultLoafWeightG,
        overheadCostPerUnit: Number(overheadCostPerUnit || 0),
        pricingMode,
        marginValue: Number(marginValue || 0),
        manualSalePrice: manualSalePrice ? Number(manualSalePrice) : null,
      })
    : null;

  const handleSavePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setSavedMsg(null);
    try {
      const res = await fetch(`/api/recipes/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pricingMode,
          marginValue: Number(marginValue || 0),
          overheadCostPerUnit: Number(overheadCostPerUnit || 0),
          manualSalePrice: manualSalePrice ? Number(manualSalePrice) : null,
        }),
      });
      if (res.ok) {
        setSavedMsg("Estructura de costos y precio de venta guardada.");
        await loadRecipes();
      }
    } finally {
      setSaving(false);
    }
  };

  const avgMargin =
    recipes.length > 0
      ? recipes.reduce((acc, r) => acc + r.pricing.realMarginOnSalesPct, 0) /
        recipes.length
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
          Módulo de Costos y Precios
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Calcula el costo real por unidad de pan a partir del precio por gramo/unidad de tus insumos y define tu precio de venta con margen porcentual o fijo.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard
          title="Recetas Costeadas"
          value={String(recipes.length)}
          subtitle="Conectadas a precios de inventario"
          icon={Calculator}
          variant="vinotinto"
        />
        <KpiCard
          title="Margen Promedio s/ Venta"
          value={`${formatNumberCO(avgMargin, 1)}%`}
          subtitle="Rentabilidad media del catálogo"
          icon={Percent}
          variant="emerald"
        />
        <KpiCard
          title="Precio Seleccionado"
          value={formatCOP(livePricing?.finalSalePrice ?? 0)}
          subtitle={
            livePricing
              ? `Ganancia: ${formatCOP(livePricing.profitPerUnit)} / hogaza`
              : "Selecciona una receta"
          }
          icon={DollarSign}
          variant="amber"
        />
      </div>

      {/* Tabla general de costos y precios */}
      <SmartTable
        minWidthClass="min-w-[880px]"
        isEmpty={recipes.length === 0}
        emptyMessage="Crea recetas e insumos con precio para ver el cálculo automático de costos y precios."
      >
        <thead>
          <tr>
            <th>Receta</th>
            <th className="text-right">Peso</th>
            <th className="text-right">Costo Insumos</th>
            <th className="text-right">Indirectos</th>
            <th className="text-right">Costo Total / Und</th>
            <th className="text-right">Precio Sugerido</th>
            <th className="text-right">Precio Final</th>
            <th className="text-right">Ganancia / Und</th>
            <th className="text-right">Margen</th>
          </tr>
        </thead>
        <tbody>
          {recipes.map((rec) => {
            const active = rec.id === selectedId;
            return (
              <tr
                key={rec.id}
                onClick={() => selectRecipe(rec)}
                className={`cursor-pointer ${
                  active ? "bg-vinotinto-50/70 dark:bg-cyber-pink/15" : ""
                }`}
              >
                <td>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {rec.name}
                  </p>
                  <p className="text-xs text-slate-500">{rec.code}</p>
                </td>
                <td className="text-right">{formatNumberCO(rec.defaultLoafWeightG)} g</td>
                <td className="text-right">
                  {formatCOPExact(rec.pricing.ingredientsCostPerUnit)}
                </td>
                <td className="text-right">
                  {formatCOP(rec.pricing.overheadCostPerUnit)}
                </td>
                <td className="text-right font-bold">
                  {formatCOP(rec.pricing.totalUnitCost)}
                </td>
                <td className="text-right text-slate-600 dark:text-slate-300">
                  {formatCOP(rec.pricing.suggestedSalePrice)}
                </td>
                <td className="text-right font-black text-vinotinto-800 dark:text-cyber-cyan">
                  {formatCOP(rec.pricing.finalSalePrice)}
                </td>
                <td className="text-right font-bold text-emerald-700 dark:text-emerald-400">
                  {formatCOP(rec.pricing.profitPerUnit)}
                </td>
                <td className="text-right font-semibold">
                  {formatNumberCO(rec.pricing.realMarginOnSalesPct, 1)}%
                </td>
              </tr>
            );
          })}
        </tbody>
      </SmartTable>

      {/* Simulador interactivo de margen y precio */}
      {selected && livePricing && (
        <form onSubmit={handleSavePricing} className="app-card space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-cyber-border">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-vinotinto-800 dark:text-cyber-pink">
                Configurador de Precio · {selected.code}
              </span>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                {selected.name} ({formatNumberCO(selected.defaultLoafWeightG)} g)
              </h2>
            </div>
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="h-4 w-4" />
              {saving ? "Guardando..." : "Guardar Precio y Margen"}
            </button>
          </div>

          {savedMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-600/50 dark:bg-emerald-950/50 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4" />
              {savedMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="app-label">Tipo de Margen</label>
              <select
                value={pricingMode}
                onChange={(e) => setPricingMode(e.target.value as PricingModeKey)}
                className="app-input"
              >
                <option value="PERCENTAGE_MARGIN">Margen Porcentual (%)</option>
                <option value="FIXED_MARGIN">Margen Fijo (COP $)</option>
              </select>
            </div>

            <div>
              <label className="app-label">
                {pricingMode === "PERCENTAGE_MARGIN"
                  ? "Porcentaje sobre Costo (%)"
                  : "Ganancia Fija por Hogaza (COP)"}
              </label>
              <input
                type="number"
                step="any"
                required
                value={marginValue}
                onChange={(e) => setMarginValue(e.target.value)}
                className="app-input"
              />
            </div>

            <div>
              <label className="app-label">Costos Indirectos / Hogaza (COP)</label>
              <input
                type="number"
                step="any"
                value={overheadCostPerUnit}
                onChange={(e) => setOverheadCostPerUnit(e.target.value)}
                placeholder="Gas, luz, horno..."
                className="app-input"
              />
            </div>

            <div>
              <label className="app-label">Precio Final Manual (Opcional)</label>
              <input
                type="number"
                step="any"
                value={manualSalePrice}
                onChange={(e) => setManualSalePrice(e.target.value)}
                placeholder="Ej: 22000 (dejar vacío = sugerido)"
                className="app-input"
              />
            </div>
          </div>

          <div className="grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-cyber-border dark:bg-cyber-surface sm:grid-cols-4">
            <div>
              <p className="text-xs font-semibold text-slate-500">Costo Insumos</p>
              <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                {formatCOPExact(livePricing.ingredientsCostPerUnit)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Costo Total Unitario</p>
              <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                {formatCOP(livePricing.totalUnitCost)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Precio Sugerido</p>
              <p className="mt-1 text-lg font-extrabold text-vinotinto-800 dark:text-cyber-cyan">
                {formatCOP(livePricing.suggestedSalePrice)}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Utilidad Neta / Und</p>
              <p className="mt-1 flex items-center gap-1.5 text-lg font-black text-emerald-700 dark:text-emerald-400">
                <TrendingUp className="h-4 w-4" />
                {formatCOP(livePricing.profitPerUnit)} (
                {formatNumberCO(livePricing.realMarginOnSalesPct, 1)}%)
              </p>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
