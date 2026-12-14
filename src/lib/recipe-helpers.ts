import type {
  Ingredient,
  Recipe,
  RecipeIngredient,
} from "@prisma/client";
import {
  calculateRecipePricing,
  type MeasurementUnitKey,
  type PricingModeKey,
  type RecipeIngredientInput,
  type RecipeIngredientRoleKey,
} from "@/lib/bakery-math";
import { toNumber } from "@/lib/format";

export type RecipeWithIngredients = Recipe & {
  ingredients: (RecipeIngredient & {
    ingredient: Ingredient;
  })[];
};

export function mapRecipeIngredientsToMathInput(
  recipe: RecipeWithIngredients
): RecipeIngredientInput[] {
  return recipe.ingredients
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((ri) => ({
      ingredientId: ri.ingredientId,
      ingredientName: ri.ingredient.name,
      role: ri.role as RecipeIngredientRoleKey,
      bakerPercentage: toNumber(ri.bakerPercentage),
      fixedQtyPerUnit:
        ri.fixedQtyPerUnit !== null ? toNumber(ri.fixedQtyPerUnit) : null,
      stockUnit: ri.ingredient.unit as MeasurementUnitKey,
      costPerUnit: toNumber(ri.ingredient.costPerUnit),
      currentStock: toNumber(ri.ingredient.currentStock),
    }));
}

export function serializeRecipeWithPricing(recipe: RecipeWithIngredients) {
  const mathIngredients = mapRecipeIngredientsToMathInput(recipe);
  const loafWeightG = toNumber(recipe.defaultLoafWeightG);
  const pricing = calculateRecipePricing({
    ingredients: mathIngredients,
    loafWeightG,
    overheadCostPerUnit: toNumber(recipe.overheadCostPerUnit),
    pricingMode: recipe.pricingMode as PricingModeKey,
    marginValue: toNumber(recipe.marginValue),
    manualSalePrice:
      recipe.manualSalePrice !== null ? toNumber(recipe.manualSalePrice) : null,
  });

  const baseFlourSum = mathIngredients
    .filter((i) => i.role === "BASE_FLOUR")
    .reduce((acc, i) => acc + i.bakerPercentage, 0);
  const waterSum = mathIngredients
    .filter((i) => i.role === "WATER")
    .reduce((acc, i) => acc + i.bakerPercentage, 0);
  const hydrationPct =
    baseFlourSum > 0 ? Math.round((waterSum / baseFlourSum) * 1000) / 10 : 0;

  return {
    id: recipe.id,
    code: recipe.code,
    name: recipe.name,
    description: recipe.description,
    defaultLoafWeightG: loafWeightG,
    bakeTempC: recipe.bakeTempC,
    bakeTimeMin: recipe.bakeTimeMin,
    instructions: recipe.instructions,
    pricingMode: recipe.pricingMode,
    marginValue: toNumber(recipe.marginValue),
    overheadCostPerUnit: toNumber(recipe.overheadCostPerUnit),
    manualSalePrice:
      recipe.manualSalePrice !== null ? toNumber(recipe.manualSalePrice) : null,
    isActive: recipe.isActive,
    hydrationPct,
    createdAt: recipe.createdAt.toISOString(),
    updatedAt: recipe.updatedAt.toISOString(),
    ingredients: recipe.ingredients
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((ri) => ({
        id: ri.id,
        ingredientId: ri.ingredientId,
        ingredientCode: ri.ingredient.code,
        ingredientName: ri.ingredient.name,
        ingredientUnit: ri.ingredient.unit,
        ingredientCostPerUnit: toNumber(ri.ingredient.costPerUnit),
        ingredientCurrentStock: toNumber(ri.ingredient.currentStock),
        role: ri.role,
        bakerPercentage: toNumber(ri.bakerPercentage),
        fixedQtyPerUnit:
          ri.fixedQtyPerUnit !== null ? toNumber(ri.fixedQtyPerUnit) : null,
        sortOrder: ri.sortOrder,
        notes: ri.notes,
      })),
    pricing,
  };
}
