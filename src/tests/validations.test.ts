import { describe, it, expect } from "vitest";
import {
  calendarTaskCreateSchema,
  equipmentCreateSchema,
  ingredientCreateSchema,
  maintenanceRecordCreateSchema,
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

  it("permite crear pedido con canal WhatsApp sin fecha de horneado manual", () => {
    const parsed = orderCreateSchema.safeParse({
      customerId: "cust_1",
      channel: "WHATSAPP",
      status: "REGISTERED",
      paymentMethod: "NEQUI",
      discount: 0,
      items: [
        {
          recipeId: "rec_1",
          quantity: 1,
          loafWeightG: 850,
          unitPrice: 24000,
        },
      ],
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.channel).toBe("WHATSAPP");
    }
  });

  it("valida tareas del calendario, equipos y mantenimientos", () => {
    expect(
      calendarTaskCreateSchema.safeParse({
        title: "Aseo general de cámara de fermentación",
        category: "CLEANING",
        priority: "HIGH",
        dueDate: "2026-12-20",
      }).success
    ).toBe(true);

    expect(
      equipmentCreateSchema.safeParse({
        code: "EQ-001",
        name: "Horno de Piso Eléctrico",
        maintenanceIntervalDays: 90,
      }).success
    ).toBe(true);

    expect(
      maintenanceRecordCreateSchema.safeParse({
        equipmentId: "eq_1",
        type: "PREVENTIVE",
        scheduledDate: "2026-12-22",
        cost: 180000,
        description: "Limpieza de resistencias y revisión de empaques",
        recordExpense: true,
      }).success
    ).toBe(true);
  });
});
