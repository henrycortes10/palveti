import { describe, it, expect } from "vitest";
import {
  aggregateBatchIngredients,
  calculateRecipePricing,
  calculateRecipeProduction,
  convertBaseQtyToStockUnit,
  getCostPerBaseUnit,
  getStockAlertLevel,
  type RecipeIngredientInput,
} from "@/lib/bakery-math";

const sampleCampesinaIngredients: RecipeIngredientInput[] = [
  {
    ingredientId: "ing-flour-white",
    ingredientName: "Harina de Trigo Fuerza",
    role: "BASE_FLOUR",
    bakerPercentage: 80,
    stockUnit: "KILOGRAM",
    costPerUnit: 6500, // $6.50 / g
    currentStock: 25,
  },
  {
    ingredientId: "ing-flour-whole",
    ingredientName: "Harina Integral",
    role: "BASE_FLOUR",
    bakerPercentage: 20,
    stockUnit: "KILOGRAM",
    costPerUnit: 8000, // $8.00 / g
    currentStock: 10,
  },
  {
    ingredientId: "ing-water",
    ingredientName: "Agua Filtrada",
    role: "WATER",
    bakerPercentage: 75,
    stockUnit: "LITER",
    costPerUnit: 500, // $0.50 / ml
    currentStock: 100,
  },
  {
    ingredientId: "ing-starter",
    ingredientName: "Masa Madre Activa",
    role: "STARTER",
    bakerPercentage: 20,
    stockUnit: "GRAM",
    costPerUnit: 5, // $5.00 / g
    currentStock: 4000,
  },
  {
    ingredientId: "ing-salt",
    ingredientName: "Sal Marina",
    role: "SALT",
    bakerPercentage: 2.2,
    stockUnit: "KILOGRAM",
    costPerUnit: 4000, // $4.00 / g
    currentStock: 2,
  },
  {
    ingredientId: "ing-bag",
    ingredientName: "Bolsa Papel Kraft",
    role: "PACKAGING",
    bakerPercentage: 0,
    fixedQtyPerUnit: 1,
    stockUnit: "UNIT",
    costPerUnit: 950,
    currentStock: 50,
  },
];

describe("Motor de cálculos de panadería artesanal (bakery-math)", () => {
  it("convierte correctamente costos y cantidades entre unidades base y de inventario", () => {
    expect(getCostPerBaseUnit(6500, "KILOGRAM")).toBe(6.5);
    expect(getCostPerBaseUnit(5, "GRAM")).toBe(5);
    expect(getCostPerBaseUnit(950, "UNIT")).toBe(950);
    expect(convertBaseQtyToStockUnit(2500, "KILOGRAM")).toBe(2.5);
    expect(convertBaseQtyToStockUnit(350, "GRAM")).toBe(350);
    expect(convertBaseQtyToStockUnit(15, "UNIT")).toBe(15);
  });

  it("calcula gramos exactos por porcentaje de panadero para 15 hogazas de 850g", () => {
    const result = calculateRecipeProduction(sampleCampesinaIngredients, 15, 850);

    // 15 * 850g = 12,750g masa total
    // Suma % masa = 80 + 20 + 75 + 20 + 2.2 = 197.2%
    // Harina base total = 12750 / 1.972 = 6465.5172... g
    expect(result.totalDoughWeightG).toBe(12750);
    expect(result.baseFlourPercentageSum).toBe(100);
    expect(result.totalDoughPercentageSum).toBe(197.2);
    expect(result.hydrationPercentage).toBe(75);
    expect(result.warnings).toHaveLength(0);
    expect(result.totalBaseFlourG).toBeCloseTo(6465.52, 1);

    const whiteFlour = result.lines.find((l) => l.ingredientId === "ing-flour-white");
    const wholeFlour = result.lines.find((l) => l.ingredientId === "ing-flour-whole");
    const salt = result.lines.find((l) => l.ingredientId === "ing-salt");
    const bag = result.lines.find((l) => l.ingredientId === "ing-bag");

    expect(whiteFlour?.requiredQtyInBaseUnit).toBeCloseTo(5172.41, 1);
    expect(whiteFlour?.deductedQtyInStockUnit).toBeCloseTo(5.172, 2);
    expect(wholeFlour?.requiredQtyInBaseUnit).toBeCloseTo(1293.1, 1);
    expect(salt?.requiredQtyInBaseUnit).toBeCloseTo(142.24, 1);
    expect(bag?.requiredQtyInBaseUnit).toBe(15);
    expect(bag?.deductedQtyInStockUnit).toBe(15);
    expect(bag?.totalCost).toBe(14250);
  });

  it("genera advertencia si la suma de harinas base no es 100%", () => {
    const badFormula: RecipeIngredientInput[] = [
      {
        ingredientId: "f1",
        ingredientName: "Harina",
        role: "BASE_FLOUR",
        bakerPercentage: 90,
        stockUnit: "KILOGRAM",
        costPerUnit: 6000,
      },
      {
        ingredientId: "w1",
        ingredientName: "Agua",
        role: "WATER",
        bakerPercentage: 70,
        stockUnit: "LITER",
        costPerUnit: 0,
      },
    ];

    const result = calculateRecipeProduction(badFormula, 5, 800);
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it("calcula costos por hogaza y precio de venta con margen porcentual", () => {
    const pricing = calculateRecipePricing({
      ingredients: sampleCampesinaIngredients,
      loafWeightG: 850,
      overheadCostPerUnit: 1500,
      pricingMode: "PERCENTAGE_MARGIN",
      marginValue: 50,
    });

    expect(pricing.ingredientsCostPerUnit).toBeGreaterThan(0);
    expect(pricing.totalUnitCost).toBeCloseTo(
      pricing.ingredientsCostPerUnit + 1500,
      2
    );
    expect(pricing.suggestedSalePrice).toBeCloseTo(pricing.totalUnitCost * 1.5, 1);
    expect(pricing.finalSalePrice).toBe(pricing.suggestedSalePrice);
    expect(pricing.realMarkupOnCostPct).toBeCloseTo(50, 1);
  });

  it("calcula precio de venta con margen fijo en COP y respeta precio manual si se define", () => {
    const pricingFixed = calculateRecipePricing({
      ingredients: sampleCampesinaIngredients,
      loafWeightG: 850,
      overheadCostPerUnit: 1200,
      pricingMode: "FIXED_MARGIN",
      marginValue: 10000,
    });

    expect(pricingFixed.suggestedSalePrice).toBeCloseTo(
      pricingFixed.totalUnitCost + 10000,
      2
    );

    const pricingManual = calculateRecipePricing({
      ingredients: sampleCampesinaIngredients,
      loafWeightG: 850,
      overheadCostPerUnit: 1200,
      pricingMode: "FIXED_MARGIN",
      marginValue: 10000,
      manualSalePrice: 22000,
    });

    expect(pricingManual.finalSalePrice).toBe(22000);
    expect(pricingManual.profitPerUnit).toBeCloseTo(
      22000 - pricingManual.totalUnitCost,
      2
    );
  });

  it("consolida correctamente insumos de múltiples recetas en un mismo lote", () => {
    const consolidated = aggregateBatchIngredients([
      { ingredients: sampleCampesinaIngredients, quantity: 10, loafWeightG: 850 },
      { ingredients: sampleCampesinaIngredients, quantity: 5, loafWeightG: 850 },
    ]);

    const direct = calculateRecipeProduction(sampleCampesinaIngredients, 15, 850);
    const bagAgg = consolidated.find((l) => l.ingredientId === "ing-bag");
    const flourAgg = consolidated.find((l) => l.ingredientId === "ing-flour-white");
    const flourDirect = direct.lines.find((l) => l.ingredientId === "ing-flour-white");

    expect(bagAgg?.requiredQtyInBaseUnit).toBe(15);
    expect(flourAgg?.requiredQtyInBaseUnit).toBeCloseTo(
      flourDirect?.requiredQtyInBaseUnit ?? 0,
      0
    );
  });

  it("evalúa correctamente alertas de stock mínimo", () => {
    expect(getStockAlertLevel(0, 5)).toBe("OUT");
    expect(getStockAlertLevel(4.5, 5)).toBe("LOW");
    expect(getStockAlertLevel(5, 5)).toBe("LOW");
    expect(getStockAlertLevel(5.1, 5)).toBe("OK");
  });
});
