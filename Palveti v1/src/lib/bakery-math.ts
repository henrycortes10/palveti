export type MeasurementUnitKey = "GRAM" | "KILOGRAM" | "MILLILITER" | "LITER" | "UNIT";

export type RecipeIngredientRoleKey =
  | "BASE_FLOUR"
  | "WATER"
  | "STARTER"
  | "SALT"
  | "INCLUSION"
  | "PACKAGING";

export type PricingModeKey = "PERCENTAGE_MARGIN" | "FIXED_MARGIN";

export interface RecipeIngredientInput {
  ingredientId: string;
  ingredientName: string;
  role: RecipeIngredientRoleKey;
  bakerPercentage: number;
  fixedQtyPerUnit?: number | null;
  stockUnit: MeasurementUnitKey;
  costPerUnit: number;
  currentStock?: number;
}

export interface CalculatedIngredientLine {
  ingredientId: string;
  ingredientName: string;
  role: RecipeIngredientRoleKey;
  bakerPercentage: number;
  fixedQtyPerUnit: number | null;
  baseUnitLabel: "g" | "ml" | "und";
  requiredQtyInBaseUnit: number;
  deductedQtyInStockUnit: number;
  stockUnit: MeasurementUnitKey;
  costPerBaseUnit: number;
  unitCostInStockUnit: number;
  totalCost: number;
  hasSufficientStock: boolean | null;
}

export interface ProductionCalculationResult {
  quantity: number;
  loafWeightG: number;
  totalDoughWeightG: number;
  baseFlourPercentageSum: number;
  totalDoughPercentageSum: number;
  hydrationPercentage: number;
  totalBaseFlourG: number;
  lines: CalculatedIngredientLine[];
  totalIngredientsCost: number;
  ingredientsCostPerUnit: number;
  warnings: string[];
}

export interface PricingCalculationResult {
  ingredientsCostPerUnit: number;
  overheadCostPerUnit: number;
  totalUnitCost: number;
  pricingMode: PricingModeKey;
  marginValue: number;
  suggestedSalePrice: number;
  finalSalePrice: number;
  profitPerUnit: number;
  realMarginOnSalesPct: number;
  realMarkupOnCostPct: number;
}

export function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Devuelve el factor de conversión de una unidad de inventario a su unidad base:
 * - KILOGRAM -> 1000 g
 * - GRAM -> 1 g
 * - LITER -> 1000 ml
 * - MILLILITER -> 1 ml
 * - UNIT -> 1 und
 */
export function getUnitBaseFactor(unit: MeasurementUnitKey): number {
  switch (unit) {
    case "KILOGRAM":
    case "LITER":
      return 1000;
    case "GRAM":
    case "MILLILITER":
    case "UNIT":
      return 1;
  }
}

export function getBaseUnitLabel(unit: MeasurementUnitKey): "g" | "ml" | "und" {
  switch (unit) {
    case "KILOGRAM":
    case "GRAM":
      return "g";
    case "LITER":
    case "MILLILITER":
      return "ml";
    case "UNIT":
      return "und";
  }
}

export function getCostPerBaseUnit(costPerUnit: number, unit: MeasurementUnitKey): number {
  const factor = getUnitBaseFactor(unit);
  if (factor <= 0) return 0;
  return costPerUnit / factor;
}

export function convertBaseQtyToStockUnit(
  qtyInBaseUnit: number,
  stockUnit: MeasurementUnitKey
): number {
  const factor = getUnitBaseFactor(stockUnit);
  return roundTo(qtyInBaseUnit / factor, 3);
}

/**
 * Calcula los gramos exactos de cada ingrediente según porcentajes de panadero,
 * número de hogazas y peso por hogaza, incluyendo empaques por unidad.
 */
export function calculateRecipeProduction(
  ingredients: RecipeIngredientInput[],
  quantity: number,
  loafWeightG: number
): ProductionCalculationResult {
  const safeQuantity = Math.max(0, Math.floor(quantity));
  const safeLoafWeightG = Math.max(0, loafWeightG);
  const totalDoughWeightG = roundTo(safeQuantity * safeLoafWeightG, 2);
  const warnings: string[] = [];

  const doughIngredients = ingredients.filter(
    (item) => item.role !== "PACKAGING" && item.bakerPercentage > 0
  );

  const baseFlourPercentageSum = roundTo(
    doughIngredients
      .filter((item) => item.role === "BASE_FLOUR")
      .reduce((acc, item) => acc + item.bakerPercentage, 0),
    3
  );

  const waterPercentageSum = roundTo(
    doughIngredients
      .filter((item) => item.role === "WATER")
      .reduce((acc, item) => acc + item.bakerPercentage, 0),
    3
  );

  const totalDoughPercentageSum = roundTo(
    doughIngredients.reduce((acc, item) => acc + item.bakerPercentage, 0),
    3
  );

  if (doughIngredients.length > 0 && Math.abs(baseFlourPercentageSum - 100) > 0.01) {
    warnings.push(
      `La suma de harinas base es ${baseFlourPercentageSum}% (el estándar de panadero es 100%).`
    );
  }

  const totalBaseFlourG =
    totalDoughPercentageSum > 0
      ? totalDoughWeightG / (totalDoughPercentageSum / 100)
      : 0;

  const hydrationPercentage =
    baseFlourPercentageSum > 0
      ? roundTo((waterPercentageSum / baseFlourPercentageSum) * 100, 2)
      : 0;

  const lines: CalculatedIngredientLine[] = ingredients.map((item) => {
    const isFixedPackaging =
      item.role === "PACKAGING" ||
      (item.bakerPercentage <= 0 && (item.fixedQtyPerUnit ?? 0) > 0);

    const rawBaseQty = isFixedPackaging
      ? (item.fixedQtyPerUnit ?? 0) * safeQuantity
      : totalBaseFlourG * (item.bakerPercentage / 100);

    const requiredQtyInBaseUnit = roundTo(rawBaseQty, 2);
    const deductedQtyInStockUnit = convertBaseQtyToStockUnit(
      requiredQtyInBaseUnit,
      item.stockUnit
    );
    const costPerBaseUnit = getCostPerBaseUnit(item.costPerUnit, item.stockUnit);
    const totalCost = roundTo(requiredQtyInBaseUnit * costPerBaseUnit, 2);

    const hasSufficientStock =
      typeof item.currentStock === "number"
        ? item.currentStock + 0.0001 >= deductedQtyInStockUnit
        : null;

    return {
      ingredientId: item.ingredientId,
      ingredientName: item.ingredientName,
      role: item.role,
      bakerPercentage: item.bakerPercentage,
      fixedQtyPerUnit: item.fixedQtyPerUnit ?? null,
      baseUnitLabel: getBaseUnitLabel(item.stockUnit),
      requiredQtyInBaseUnit,
      deductedQtyInStockUnit,
      stockUnit: item.stockUnit,
      costPerBaseUnit: roundTo(costPerBaseUnit, 4),
      unitCostInStockUnit: item.costPerUnit,
      totalCost,
      hasSufficientStock,
    };
  });

  const totalIngredientsCost = roundTo(
    lines.reduce((acc, line) => acc + line.totalCost, 0),
    2
  );
  const ingredientsCostPerUnit =
    safeQuantity > 0 ? roundTo(totalIngredientsCost / safeQuantity, 2) : 0;

  return {
    quantity: safeQuantity,
    loafWeightG: safeLoafWeightG,
    totalDoughWeightG,
    baseFlourPercentageSum,
    totalDoughPercentageSum,
    hydrationPercentage,
    totalBaseFlourG: roundTo(totalBaseFlourG, 2),
    lines,
    totalIngredientsCost,
    ingredientsCostPerUnit,
    warnings,
  };
}

/**
 * Calcula costo por unidad de pan y precio de venta sugerido/final
 * aplicando margen porcentual sobre costo o margen fijo en COP.
 */
export function calculateRecipePricing(params: {
  ingredients: RecipeIngredientInput[];
  loafWeightG: number;
  overheadCostPerUnit: number;
  pricingMode: PricingModeKey;
  marginValue: number;
  manualSalePrice?: number | null;
}): PricingCalculationResult {
  const oneUnitCalc = calculateRecipeProduction(
    params.ingredients,
    1,
    params.loafWeightG
  );

  const ingredientsCostPerUnit = oneUnitCalc.ingredientsCostPerUnit;
  const overheadCostPerUnit = roundTo(Math.max(0, params.overheadCostPerUnit), 2);
  const totalUnitCost = roundTo(ingredientsCostPerUnit + overheadCostPerUnit, 2);

  const suggestedSalePrice =
    params.pricingMode === "PERCENTAGE_MARGIN"
      ? roundTo(totalUnitCost * (1 + params.marginValue / 100), 2)
      : roundTo(totalUnitCost + params.marginValue, 2);

  const finalSalePrice =
    params.manualSalePrice !== undefined &&
    params.manualSalePrice !== null &&
    params.manualSalePrice > 0
      ? roundTo(params.manualSalePrice, 2)
      : suggestedSalePrice;

  const profitPerUnit = roundTo(finalSalePrice - totalUnitCost, 2);
  const realMarginOnSalesPct =
    finalSalePrice > 0 ? roundTo((profitPerUnit / finalSalePrice) * 100, 2) : 0;
  const realMarkupOnCostPct =
    totalUnitCost > 0 ? roundTo((profitPerUnit / totalUnitCost) * 100, 2) : 0;

  return {
    ingredientsCostPerUnit,
    overheadCostPerUnit,
    totalUnitCost,
    pricingMode: params.pricingMode,
    marginValue: params.marginValue,
    suggestedSalePrice,
    finalSalePrice,
    profitPerUnit,
    realMarginOnSalesPct,
    realMarkupOnCostPct,
  };
}

export type StockAlertLevel = "OUT" | "LOW" | "OK";

export function getStockAlertLevel(
  currentStock: number,
  minStock: number
): StockAlertLevel {
  if (currentStock <= 0) return "OUT";
  if (minStock > 0 && currentStock <= minStock) return "LOW";
  return "OK";
}

/**
 * Agrupa y consolida los requerimientos de insumos de múltiples ítems dentro de un mismo lote.
 */
export function aggregateBatchIngredients(
  items: Array<{
    ingredients: RecipeIngredientInput[];
    quantity: number;
    loafWeightG: number;
  }>
): CalculatedIngredientLine[] {
  const map = new Map<string, CalculatedIngredientLine>();

  for (const item of items) {
    const calc = calculateRecipeProduction(
      item.ingredients,
      item.quantity,
      item.loafWeightG
    );

    for (const line of calc.lines) {
      const existing = map.get(line.ingredientId);
      if (!existing) {
        map.set(line.ingredientId, { ...line });
      } else {
        const nextBaseQty = roundTo(
          existing.requiredQtyInBaseUnit + line.requiredQtyInBaseUnit,
          2
        );
        const nextStockQty = convertBaseQtyToStockUnit(
          nextBaseQty,
          existing.stockUnit
        );
        const nextCost = roundTo(existing.totalCost + line.totalCost, 2);

        const sourceInput = item.ingredients.find(
          (ing) => ing.ingredientId === line.ingredientId
        );
        const hasSufficientStock =
          typeof sourceInput?.currentStock === "number"
            ? sourceInput.currentStock + 0.0001 >= nextStockQty
            : existing.hasSufficientStock;

        map.set(line.ingredientId, {
          ...existing,
          requiredQtyInBaseUnit: nextBaseQty,
          deductedQtyInStockUnit: nextStockQty,
          totalCost: nextCost,
          hasSufficientStock,
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    a.ingredientName.localeCompare(b.ingredientName, "es-CO")
  );
}
