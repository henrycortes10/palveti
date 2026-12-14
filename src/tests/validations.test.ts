import { describe, it, expect } from "vitest";
import {
  ingredientCreateSchema,
  orderCreateSchema,
  recipeCreateSchema,
  userUpdateSchema,
} from "@/lib/validations";

describe("Validaciones Zod de PALVETI", () => {
  it("acepta insumos válidos con decimales exactos", () => {
    const parsed = ingredientCreateSchema.safeParse({
      code: "HAR-001",
      name: "Harina de Fuerza",
      category: "FLOUR",
      unit: "KILOGRAM",
      currentStock: "12.55",
      minStock: "5.25",
      costPerUnit: "6450.5",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.currentStock).toBe(12.55);
      expect(parsed.data.costPerUnit).toBe(6450.5);
    }
  });

  it("rechaza recetas sin ingredientes", () => {
    const parsed = recipeCreateSchema.safeParse({
      code: "REC-01",
      name: "Campesina",
      defaultLoafWeightG: 850,
      ingredients: [],
    });

    expect(parsed.success).toBe(false);
  });

  it("valida creación de pedidos con estados en español/enum", () => {
    const parsed = orderCreateSchema.safeParse({
      customerId: "cust_1",
      bakingDate: "2026-12-18",
      status: "REGISTERED",
      paymentMethod: "NEQUI",
      discount: 0,
      items: [
        {
          recipeId: "rec_1",
          quantity: 2,
          loafWeightG: 850,
          unitPrice: 22000,
        },
      ],
    });

    expect(parsed.success).toBe(true);
  });

  it("permite editar usuario con correo, rol y contraseña opcional", () => {
    const withoutPassword = userUpdateSchema.safeParse({
      name: "María Panadera",
      email: "maria@palveti.co",
      role: "BAKER",
      isActive: true,
      password: "",
    });
    expect(withoutPassword.success).toBe(true);

    const shortPassword = userUpdateSchema.safeParse({
      name: "María Panadera",
      password: "123",
    });
    expect(shortPassword.success).toBe(false);
  });
});
