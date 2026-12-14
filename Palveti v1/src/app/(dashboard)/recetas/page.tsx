"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ChefHat,
  Plus,
  Minus,
  Trash2,
  Edit3,
  Flame,
  Maximize2,
  Minimize2,
  AlertTriangle,
  CheckCircle2,
  Printer,
} from "lucide-react";
import {
  calculateRecipeProduction,
  type MeasurementUnitKey,
  type RecipeIngredientRoleKey,
} from "@/lib/bakery-math";
import {
  formatCOP,
  formatNumberCO,
  RECIPE_ROLE_LABELS,
  UNIT_LABELS,
} from "@/lib/format";
import { Modal } from "@/components/ui/Modal";
import { SmartTable } from "@/components/ui/SmartTable";
import { PdfSheet, type CompanySettingsDto } from "@/components/pdf/PdfSheet";

interface IngredientOption {
  id: string;
  code: string;
  name: string;
  unit: MeasurementUnitKey;
  currentStock: number;
  costPerUnit: number;
  isActive: boolean;
}

interface RecipeDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  defaultLoafWeightG: number;
  bakeTempC: number | null;
  bakeTimeMin: number | null;
  instructions: string | null;
  pricingMode: "PERCENTAGE_MARGIN" | "FIXED_MARGIN";
  marginValue: number;
  overheadCostPerUnit: number;
  manualSalePrice: number | null;
  hydrationPct: number;
  isActive: boolean;
  ingredients: Array<{
    id: string;
    ingredientId: string;
    ingredientCode: string;
    ingredientName: string;
    ingredientUnit: MeasurementUnitKey;
    ingredientCostPerUnit: number;
    ingredientCurrentStock: number;
    role: RecipeIngredientRoleKey;
    bakerPercentage: number;
    fixedQtyPerUnit: number | null;
    sortOrder: number;
    notes: string | null;
  }>;
  pricing: {
    ingredientsCostPerUnit: number;
    totalUnitCost: number;
    finalSalePrice: number;
    profitPerUnit: number;
  };
}

interface RecipeFormLine {
  ingredientId: string;
  role: RecipeIngredientRoleKey;
  bakerPercentage: string;
  fixedQtyPerUnit: string;
  notes: string;
}

export default function RecetasPage() {
  const [recipes, setRecipes] = useState<RecipeDto[]>([]);
  const [ingredients, setIngredients] = useState<IngredientOption[]>([]);
  const [company, setCompany] = useState<CompanySettingsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string>("");

  // Calculadora dinámica
  const [calcQuantity, setCalcQuantity] = useState<number>(10);
  const [calcLoafWeight, setCalcLoafWeight] = useState<number>(850);
  const [kitchenMode, setKitchenMode] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);

  // Modal crear/editar receta
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<RecipeDto | null>(null);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Formulario de receta
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [defaultLoafWeightG, setDefaultLoafWeightG] = useState("850");
  const [bakeTempC, setBakeTempC] = useState("245");
  const [bakeTimeMin, setBakeTimeMin] = useState("40");
  const [instructions, setInstructions] = useState("");
  const [lines, setLines] = useState<RecipeFormLine[]>([]);

  // Modal crear lote directo desde calculadora
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchName, setBatchName] = useState("");
  const [batchDate, setBatchDate] = useState(
    () => new Date().toISOString().slice(0, 10)
  );
  const [creatingBatch, setCreatingBatch] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [recRes, ingRes, compRes] = await Promise.all([
        fetch("/api/recipes"),
        fetch("/api/ingredients"),
        fetch("/api/settings/company"),
      ]);
      const recJson = await recRes.json();
      const ingJson = await ingRes.json();
      const compJson = await compRes.json();

      const loadedRecipes: RecipeDto[] = recJson.recipes ?? [];
      setRecipes(loadedRecipes);
      setIngredients((ingJson.ingredients ?? []).filter((i: IngredientOption) => i.isActive));
      setCompany(compJson.settings ?? null);

      if (loadedRecipes.length > 0) {
        setSelectedId((prev) => {
          const exists = loadedRecipes.find((r) => r.id === prev);
          const target = exists ?? loadedRecipes[0]!;
          if (!exists) {
            setCalcLoafWeight(target.defaultLoafWeightG);
          }
          return target.id;
        });
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const selectedRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedId) ?? null,
    [recipes, selectedId]
  );

  const calculation = useMemo(() => {
    if (!selectedRecipe) return null;
    return calculateRecipeProduction(
      selectedRecipe.ingredients.map((ri) => ({
        ingredientId: ri.ingredientId,
        ingredientName: ri.ingredientName,
        role: ri.role,
        bakerPercentage: ri.bakerPercentage,
        fixedQtyPerUnit: ri.fixedQtyPerUnit,
        stockUnit: ri.ingredientUnit,
        costPerUnit: ri.ingredientCostPerUnit,
        currentStock: ri.ingredientCurrentStock,
      })),
      calcQuantity,
      calcLoafWeight
    );
  }, [selectedRecipe, calcQuantity, calcLoafWeight]);

  const openCreateModal = () => {
    setEditingRecipe(null);
    setCode(`REC-${String(recipes.length + 1).padStart(3, "0")}`);
    setName("");
    setDescription("");
    setDefaultLoafWeightG("850");
    setBakeTempC("245");
    setBakeTimeMin("40");
    setInstructions("");
    setLines([
      {
        ingredientId: ingredients[0]?.id ?? "",
        role: "BASE_FLOUR",
        bakerPercentage: "100",
        fixedQtyPerUnit: "",
        notes: "",
      },
    ]);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEditModal = (recipe: RecipeDto) => {
    setEditingRecipe(recipe);
    setCode(recipe.code);
    setName(recipe.name);
    setDescription(recipe.description ?? "");
    setDefaultLoafWeightG(String(recipe.defaultLoafWeightG));
    setBakeTempC(recipe.bakeTempC ? String(recipe.bakeTempC) : "");
    setBakeTimeMin(recipe.bakeTimeMin ? String(recipe.bakeTimeMin) : "");
    setInstructions(recipe.instructions ?? "");
    setLines(
      recipe.ingredients.map((ri) => ({
        ingredientId: ri.ingredientId,
        role: ri.role,
        bakerPercentage: String(ri.bakerPercentage),
        fixedQtyPerUnit:
          ri.fixedQtyPerUnit !== null ? String(ri.fixedQtyPerUnit) : "",
        notes: ri.notes ?? "",
      }))
    );
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSaveRecipe = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    try {
      const payload = {
        code,
        name,
        description,
        defaultLoafWeightG: Number(defaultLoafWeightG),
        bakeTempC: bakeTempC ? Number(bakeTempC) : null,
        bakeTimeMin: bakeTimeMin ? Number(bakeTimeMin) : null,
        instructions,
        ingredients: lines
          .filter((l) => l.ingredientId)
          .map((l, idx) => ({
            ingredientId: l.ingredientId,
            role: l.role,
            bakerPercentage: l.role === "PACKAGING" ? 0 : Number(l.bakerPercentage || 0),
            fixedQtyPerUnit:
              l.role === "PACKAGING" || l.fixedQtyPerUnit
                ? Number(l.fixedQtyPerUnit || 0)
                : null,
            sortOrder: idx,
            notes: l.notes || null,
          })),
      };

      const url = editingRecipe
        ? `/api/recipes/${editingRecipe.id}`
        : "/api/recipes";
      const method = editingRecipe ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "No se pudo guardar la receta.");
        return;
      }

      setModalOpen(false);
      setToast(editingRecipe ? "Receta actualizada correctamente." : "Receta creada correctamente.");
      await loadData();
      if (data.recipe?.id) {
        setSelectedId(data.recipe.id);
        setCalcLoafWeight(data.recipe.defaultLoafWeightG);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRecipe = async (recipe: RecipeDto) => {
    if (!window.confirm(`¿Eliminar o archivar la receta "${recipe.name}"?`)) return;
    await fetch(`/api/recipes/${recipe.id}`, { method: "DELETE" });
    setToast("Receta eliminada/archivada.");
    await loadData();
  };

  const handleCreateBatchFromCalc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRecipe) return;
    setCreatingBatch(true);
    try {
      const res = await fetch("/api/production", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name:
            batchName.trim() ||
            `Lote ${selectedRecipe.name} - ${calcQuantity} hogazas`,
          bakingDate: batchDate,
          items: [
            {
              recipeId: selectedRecipe.id,
              quantity: calcQuantity,
              loafWeightG: calcLoafWeight,
            },
          ],
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Error creando el lote");
        return;
      }
      setBatchModalOpen(false);
      setBatchName("");
      setToast(
        `Orden de producción creada (${data.batch.code}). Puedes aprobarla y descontar inventario en "Órdenes y Lotes".`
      );
    } finally {
      setCreatingBatch(false);
    }
  };

  const sumBaseFlourForm = lines
    .filter((l) => l.role === "BASE_FLOUR")
    .reduce((acc, l) => acc + Number(l.bakerPercentage || 0), 0);

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            Recetas Estandarizadas y Calculadora
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Fórmulas con porcentajes de panadero (100% harina base) y escalado automático en gramos.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {selectedRecipe && (
            <button
              type="button"
              onClick={() => setKitchenMode((v) => !v)}
              className="btn-secondary"
            >
              {kitchenMode ? (
                <>
                  <Minimize2 className="h-4 w-4" />
                  Salir de Modo Cocina
                </>
              ) : (
                <>
                  <Maximize2 className="h-4 w-4 text-vinotinto-800 dark:text-cyber-pink" />
                  Modo Cocina (Pantalla Grande)
                </>
              )}
            </button>
          )}
          <button type="button" onClick={openCreateModal} className="btn-primary">
            <Plus className="h-4 w-4" />
            Nueva Receta
          </button>
        </div>
      </div>

      {toast && (
        <div className="no-print flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800 dark:border-emerald-600/50 dark:bg-emerald-950/50 dark:text-emerald-200">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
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

      {/* Selector rápido de recetas + Calculadora */}
      {!loading && recipes.length === 0 ? (
        <div className="app-card p-10 text-center">
          <ChefHat className="mx-auto h-12 w-12 text-vinotinto-700 dark:text-cyber-pink" />
          <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">
            Aún no tienes recetas registradas
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
            Primero registra tus harinas, sal, masa madre y empaques en{" "}
            <strong>Inventario e Insumos</strong>, luego crea tu primera receta con porcentajes de panadero.
          </p>
          <button type="button" onClick={openCreateModal} className="btn-primary mt-5">
            <Plus className="h-4 w-4" />
            Crear primera receta
          </button>
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-12">
          {/* Lista de recetas (oculta en Modo Cocina para dar espacio máximo al pesaje) */}
          {!kitchenMode && (
            <div className="no-print space-y-3 xl:col-span-4">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Catálogo de Recetas ({recipes.length})
              </p>
              <div className="space-y-2.5">
                {recipes.map((recipe) => {
                  const active = recipe.id === selectedId;
                  return (
                    <div
                      key={recipe.id}
                      onClick={() => {
                        setSelectedId(recipe.id);
                        setCalcLoafWeight(recipe.defaultLoafWeightG);
                      }}
                      className={`cursor-pointer rounded-2xl border p-4 transition ${
                        active
                          ? "border-vinotinto-700 bg-vinotinto-50/70 shadow-sm dark:border-cyber-pink dark:bg-vinotinto-950/40 dark:shadow-neon-wine"
                          : "border-slate-200 bg-white hover:border-vinotinto-300 dark:border-cyber-border dark:bg-cyber-card dark:hover:border-cyber-cyan/50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="text-[11px] font-bold uppercase tracking-wider text-vinotinto-700 dark:text-cyber-cyan">
                            {recipe.code}
                          </span>
                          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                            {recipe.name}
                          </h3>
                        </div>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEditModal(recipe);
                            }}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-white hover:text-vinotinto-800 dark:hover:bg-slate-800 dark:hover:text-white"
                            title="Editar receta"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteRecipe(recipe);
                            }}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60"
                            title="Eliminar receta"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                        <span className="rounded-lg bg-slate-100 px-2 py-1 dark:bg-slate-800">
                          {formatNumberCO(recipe.defaultLoafWeightG)} g / hogaza
                        </span>
                        <span className="rounded-lg bg-sky-100 px-2 py-1 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300">
                          Hidratación {recipe.hydrationPct}%
                        </span>
                        <span className="rounded-lg bg-emerald-100 px-2 py-1 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                          PVP {formatCOP(recipe.pricing.finalSalePrice)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Calculadora dinámica de producción */}
          <div className={kitchenMode ? "xl:col-span-12" : "xl:col-span-8"}>
            {selectedRecipe && calculation && (
              <div className="app-card space-y-6 p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-cyber-border">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-vinotinto-800 dark:text-cyber-pink">
                      Calculadora Dinámica · {selectedRecipe.code}
                    </span>
                    <h2
                      className={`font-black text-slate-900 dark:text-white ${
                        kitchenMode ? "text-3xl sm:text-4xl" : "text-2xl"
                      }`}
                    >
                      {selectedRecipe.name}
                    </h2>
                    {selectedRecipe.description && (
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {selectedRecipe.description}
                      </p>
                    )}
                  </div>

                  <div className="no-print flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setShowPrintModal(true)}
                      className="btn-secondary"
                    >
                      <Printer className="h-4 w-4" />
                      Hoja PDF Pesaje
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setBatchName(
                          `Lote ${selectedRecipe.name} - ${calcQuantity} hogazas`
                        );
                        setBatchModalOpen(true);
                      }}
                      className="btn-primary"
                    >
                      <Flame className="h-4 w-4" />
                      Crear Orden de Producción
                    </button>
                  </div>
                </div>

                {/* Controles grandes tactiles (ideales para cocina) */}
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-cyber-border dark:bg-cyber-surface">
                    <label className="app-label">Unidades (Hogazas)</label>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCalcQuantity((q) => Math.max(1, q - 1))}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-vinotinto-800 text-white shadow transition hover:bg-vinotinto-900 active:scale-95 dark:bg-cyber-pink"
                      >
                        <Minus className="h-5 w-5" />
                      </button>
                      <input
                        type="number"
                        min={1}
                        step="1"
                        value={calcQuantity}
                        onChange={(e) =>
                          setCalcQuantity(Math.max(1, Number(e.target.value) || 1))
                        }
                        className="app-input h-12 text-center text-2xl font-black"
                      />
                      <button
                        type="button"
                        onClick={() => setCalcQuantity((q) => q + 1)}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-vinotinto-800 text-white shadow transition hover:bg-vinotinto-900 active:scale-95 dark:bg-cyber-pink"
                      >
                        <Plus className="h-5 w-5" />
                      </button>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-cyber-border dark:bg-cyber-surface">
                    <label className="app-label">Peso por Hogaza (gramos)</label>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setCalcLoafWeight((w) => Math.max(50, w - 50))
                        }
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 transition hover:bg-slate-100 dark:border-cyber-border dark:bg-cyber-card dark:text-white"
                      >
                        -50
                      </button>
                      <input
                        type="number"
                        min={50}
                        step="any"
                        value={calcLoafWeight}
                        onChange={(e) =>
                          setCalcLoafWeight(Math.max(1, Number(e.target.value) || 1))
                        }
                        className="app-input h-12 text-center text-2xl font-black"
                      />
                      <button
                        type="button"
                        onClick={() => setCalcLoafWeight((w) => w + 50)}
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-800 transition hover:bg-slate-100 dark:border-cyber-border dark:bg-cyber-card dark:text-white"
                      >
                        +50
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col justify-center rounded-2xl bg-gradient-to-br from-vinotinto-900 via-vinotinto-800 to-rose-700 p-4 text-white shadow-md dark:from-vinotinto-800 dark:to-cyber-pink">
                    <p className="text-xs font-semibold uppercase tracking-wider text-white/85">
                      Peso Total de Masa
                    </p>
                    <p className="mt-1 text-3xl font-black">
                      {formatNumberCO(calculation.totalDoughWeightG, 0)} g
                    </p>
                    <p className="mt-1 text-xs text-white/90">
                      ({formatNumberCO(calculation.totalDoughWeightG / 1000, 2)} kg) ·
                      Costo insumos: {formatCOP(calculation.totalIngredientsCost)}
                    </p>
                  </div>
                </div>

                {calculation.warnings.length > 0 && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-semibold text-amber-800 dark:border-amber-500/50 dark:bg-amber-950/40 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div>{calculation.warnings.join(" ")}</div>
                  </div>
                )}

                {/* Tabla de pesaje exacto */}
                <SmartTable minWidthClass="min-w-[680px]">
                  <thead>
                    <tr>
                      <th>Ingrediente</th>
                      <th>Función</th>
                      <th className="text-right">% Panadero</th>
                      <th className="text-right">Cantidad Exacta a Pesar</th>
                      <th className="text-right">Descuento Stock</th>
                      <th className="text-right">Costo Estimado</th>
                    </tr>
                  </thead>
                  <tbody>
                    {calculation.lines.map((line) => (
                      <tr key={line.ingredientId}>
                        <td
                          className={`font-bold text-slate-900 dark:text-white ${
                            kitchenMode ? "text-xl" : "text-sm"
                          }`}
                        >
                          {line.ingredientName}
                          {line.hasSufficientStock === false && (
                            <span className="ml-2 inline-flex rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                              Stock insuficiente
                            </span>
                          )}
                        </td>
                        <td className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {RECIPE_ROLE_LABELS[line.role] ?? line.role}
                        </td>
                        <td className="text-right font-semibold">
                          {line.role === "PACKAGING"
                            ? `${line.fixedQtyPerUnit ?? 0} / und`
                            : `${formatNumberCO(line.bakerPercentage, 2)}%`}
                        </td>
                        <td
                          className={`text-right font-black text-vinotinto-900 dark:text-cyber-cyan ${
                            kitchenMode ? "text-2xl" : "text-base"
                          }`}
                        >
                          {formatNumberCO(line.requiredQtyInBaseUnit, 1)}{" "}
                          {line.baseUnitLabel}
                        </td>
                        <td className="text-right text-xs font-semibold text-slate-600 dark:text-slate-300">
                          {formatNumberCO(line.deductedQtyInStockUnit, 3)}{" "}
                          {UNIT_LABELS[line.stockUnit]}
                        </td>
                        <td className="text-right font-semibold text-slate-800 dark:text-slate-200">
                          {formatCOP(line.totalCost)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </SmartTable>

                {selectedRecipe.instructions && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-cyber-border dark:bg-cyber-surface">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Procedimiento y Notas de Horneado
                      {selectedRecipe.bakeTempC
                        ? ` · ${selectedRecipe.bakeTempC}°C`
                        : ""}
                      {selectedRecipe.bakeTimeMin
                        ? ` · ${selectedRecipe.bakeTimeMin} min`
                        : ""}
                    </h3>
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
                      {selectedRecipe.instructions}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal Crear / Editar Receta */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingRecipe ? "Editar Receta Estandarizada" : "Nueva Receta de Masa Madre"}
        subtitle="Define los ingredientes usando porcentajes de panadero (harinas base = 100%)."
        maxWidth="max-w-4xl"
      >
        <form onSubmit={handleSaveRecipe} className="space-y-5">
          {errorMsg && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="app-label">Código</label>
              <input
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="REC-001"
                className="app-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="app-label">Nombre de la Receta</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej: Hogaza Campesina Clásica"
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Peso Hogaza (g)</label>
              <input
                type="number"
                step="any"
                required
                value={defaultLoafWeightG}
                onChange={(e) => setDefaultLoafWeightG(e.target.value)}
                className="app-input"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="app-label">Descripción corta</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Corteza crujiente, 75% hidratación"
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Temp. Horno (°C)</label>
              <input
                type="number"
                step="any"
                value={bakeTempC}
                onChange={(e) => setBakeTempC(e.target.value)}
                className="app-input"
              />
            </div>
            <div>
              <label className="app-label">Tiempo Horneado (min)</label>
              <input
                type="number"
                step="any"
                value={bakeTimeMin}
                onChange={(e) => setBakeTimeMin(e.target.value)}
                className="app-input"
              />
            </div>
          </div>

          {/* Ingredientes con porcentajes de panadero */}
          <div className="space-y-3 rounded-2xl border border-slate-200 p-4 dark:border-cyber-border">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Fórmula de Ingredientes
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Suma actual de Harinas Base:{" "}
                  <strong
                    className={
                      Math.abs(sumBaseFlourForm - 100) < 0.01
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-600 dark:text-amber-400"
                    }
                  >
                    {formatNumberCO(sumBaseFlourForm, 2)}%
                  </strong>{" "}
                  (estándar: 100%)
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setLines((prev) => [
                    ...prev,
                    {
                      ingredientId: ingredients[0]?.id ?? "",
                      role: "WATER",
                      bakerPercentage: "70",
                      fixedQtyPerUnit: "",
                      notes: "",
                    },
                  ])
                }
                className="btn-secondary py-1.5 text-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar ingrediente
              </button>
            </div>

            {ingredients.length === 0 ? (
              <p className="text-xs font-semibold text-rose-600">
                No tienes insumos creados todavía. Ve primero al módulo de Inventario e Insumos.
              </p>
            ) : (
              <div className="space-y-2.5">
                {lines.map((line, idx) => (
                  <div
                    key={idx}
                    className="grid items-end gap-2 rounded-xl bg-slate-50 p-3 dark:bg-cyber-surface sm:grid-cols-12"
                  >
                    <div className="sm:col-span-4">
                      <label className="app-label">Insumo</label>
                      <select
                        required
                        value={line.ingredientId}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? { ...item, ingredientId: e.target.value }
                                : item
                            )
                          )
                        }
                        className="app-input"
                      >
                        <option value="">Selecciona...</option>
                        {ingredients.map((ing) => (
                          <option key={ing.id} value={ing.id}>
                            {ing.name} ({UNIT_LABELS[ing.unit]})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="app-label">Rol en receta</label>
                      <select
                        value={line.role}
                        onChange={(e) =>
                          setLines((prev) =>
                            prev.map((item, i) =>
                              i === idx
                                ? {
                                    ...item,
                                    role: e.target.value as RecipeIngredientRoleKey,
                                  }
                                : item
                            )
                          )
                        }
                        className="app-input"
                      >
                        {Object.entries(RECIPE_ROLE_LABELS).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-4">
                      {line.role === "PACKAGING" ? (
                        <>
                          <label className="app-label">Cant. fija / hogaza</label>
                          <input
                            type="number"
                            step="any"
                            required
                            value={line.fixedQtyPerUnit}
                            onChange={(e) =>
                              setLines((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, fixedQtyPerUnit: e.target.value }
                                    : item
                                )
                              )
                            }
                            placeholder="Ej: 1"
                            className="app-input"
                          />
                        </>
                      ) : (
                        <>
                          <label className="app-label">% Panadero</label>
                          <input
                            type="number"
                            step="any"
                            required
                            value={line.bakerPercentage}
                            onChange={(e) =>
                              setLines((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, bakerPercentage: e.target.value }
                                    : item
                                )
                              )
                            }
                            placeholder="Ej: 75"
                            className="app-input"
                          />
                        </>
                      )}
                    </div>

                    <div className="flex justify-end sm:col-span-1">
                      <button
                        type="button"
                        onClick={() =>
                          setLines((prev) => prev.filter((_, i) => i !== idx))
                        }
                        disabled={lines.length <= 1}
                        className="rounded-xl p-2.5 text-rose-600 hover:bg-rose-50 disabled:opacity-30 dark:hover:bg-rose-950/60"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="app-label">Instrucciones de proceso (autólisis, pliegues, horneado)</label>
            <textarea
              rows={3}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Ej: Autólisis 45 min, incorporar masa madre y sal, 4 pliegues cada 30 min..."
              className="app-input"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? "Guardando..." : "Guardar Receta"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Crear Orden de Producción desde Calculadora */}
      <Modal
        open={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
        title="Crear Orden de Producción"
        subtitle="Se creará el lote con las cantidades calculadas. Podrás aprobarlo para descontar inventario."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreateBatchFromCalc} className="space-y-4">
          <div>
            <label className="app-label">Nombre del Lote</label>
            <input
              required
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
              placeholder="Ej: Lote Viernes - 15 hogazas"
              className="app-input"
            />
          </div>
          <div>
            <label className="app-label">Fecha de Horneado</label>
            <input
              type="date"
              required
              value={batchDate}
              onChange={(e) => setBatchDate(e.target.value)}
              className="app-input"
            />
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700 dark:bg-cyber-surface dark:text-slate-200">
            <strong>{selectedRecipe?.name}</strong>: {calcQuantity} hogazas ×{" "}
            {formatNumberCO(calcLoafWeight)} g ={" "}
            <strong>{formatNumberCO(calcQuantity * calcLoafWeight)} g</strong> masa total.
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setBatchModalOpen(false)}
              className="btn-secondary"
            >
              Cancelar
            </button>
            <button type="submit" disabled={creatingBatch} className="btn-primary">
              {creatingBatch ? "Creando..." : "Crear Lote"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Hoja PDF de Pesaje del Día */}
      {showPrintModal && selectedRecipe && calculation && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 p-4 print:static print:bg-white print:p-0">
          <div className="mx-auto max-w-3xl space-y-4">
            <div className="no-print flex justify-end">
              <button
                type="button"
                onClick={() => setShowPrintModal(false)}
                className="btn-secondary"
              >
                Cerrar vista previa
              </button>
            </div>
            <PdfSheet
              title="Hoja de Pesaje y Producción"
              documentCode={selectedRecipe.code}
              subtitle={`${selectedRecipe.name} · ${calcQuantity} hogazas de ${calcLoafWeight} g`}
              company={company}
            >
              <div className="pdf-avoid-break grid grid-cols-3 gap-3 rounded-lg border border-slate-300 bg-slate-50 p-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-600">Unidades</p>
                  <p className="text-base font-black">{calcQuantity} hogazas</p>
                </div>
                <div>
                  <p className="font-semibold text-slate-600">Peso Total Masa</p>
                  <p className="text-base font-black">
                    {formatNumberCO(calculation.totalDoughWeightG, 0)} g
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-600">Hidratación</p>
                  <p className="text-base font-black">
                    {calculation.hydrationPercentage}%
                  </p>
                </div>
              </div>

              <table className="w-full border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr>
                    <th className="border border-slate-300 px-3 py-2 text-left">
                      Ingrediente
                    </th>
                    <th className="border border-slate-300 px-3 py-2 text-right">
                      % Panadero
                    </th>
                    <th className="border border-slate-300 px-3 py-2 text-right">
                      Peso Exacto
                    </th>
                    <th className="border border-slate-300 px-3 py-2 text-center">
                      Pesado ✓
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {calculation.lines.map((line) => (
                    <tr key={line.ingredientId}>
                      <td className="border border-slate-300 px-3 py-2 font-bold">
                        {line.ingredientName}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right">
                        {line.role === "PACKAGING"
                          ? `${line.fixedQtyPerUnit ?? 0} / und`
                          : `${formatNumberCO(line.bakerPercentage, 2)}%`}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-right text-sm font-black">
                        {formatNumberCO(line.requiredQtyInBaseUnit, 1)}{" "}
                        {line.baseUnitLabel}
                      </td>
                      <td className="border border-slate-300 px-3 py-2 text-center">
                        ☐
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {selectedRecipe.instructions && (
                <div className="pdf-avoid-break rounded-lg border border-slate-300 p-3 text-xs">
                  <p className="font-bold uppercase">Proceso y Horneado</p>
                  <p className="mt-1 whitespace-pre-line">
                    {selectedRecipe.instructions}
                  </p>
                </div>
              )}
            </PdfSheet>
          </div>
        </div>
      )}
    </div>
  );
}
