import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Correo electrónico inválido"),
  password: z.string().min(1, "Ingresa tu contraseña"),
});

export const ingredientCreateSchema = z.object({
  code: z.string().trim().min(2, "Código requerido").max(30),
  name: z.string().trim().min(2, "Nombre requerido").max(120),
  category: z.enum([
    "FLOUR",
    "WATER",
    "STARTER",
    "SALT",
    "SEEDS_INCLUSIONS",
    "PACKAGING",
    "OTHER",
  ]),
  unit: z.enum(["GRAM", "KILOGRAM", "MILLILITER", "LITER", "UNIT"]),
  currentStock: z.coerce.number().min(0, "El stock no puede ser negativo"),
  minStock: z.coerce.number().min(0, "El stock mínimo no puede ser negativo"),
  costPerUnit: z.coerce.number().min(0, "El costo no puede ser negativo"),
  supplier: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const ingredientUpdateSchema = ingredientCreateSchema.partial();

export const inventoryMovementSchema = z.object({
  type: z.enum(["PURCHASE", "MANUAL_ADJUSTMENT", "WASTE", "RETURN"]),
  quantity: z.coerce
    .number()
    .refine((val) => val !== 0, "La cantidad debe ser diferente de cero"),
  unitCost: z.coerce.number().min(0).optional().nullable(),
  notes: z.string().trim().max(400).optional().nullable(),
});

export const recipeIngredientItemSchema = z.object({
  ingredientId: z.string().min(1, "Ingrediente requerido"),
  role: z.enum([
    "BASE_FLOUR",
    "WATER",
    "STARTER",
    "SALT",
    "INCLUSION",
    "PACKAGING",
  ]),
  bakerPercentage: z.coerce.number().min(0).max(500),
  fixedQtyPerUnit: z.coerce.number().min(0).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  notes: z.string().trim().max(200).optional().nullable(),
});

export const recipeCreateSchema = z.object({
  code: z.string().trim().min(2, "Código requerido").max(30),
  name: z.string().trim().min(2, "Nombre requerido").max(120),
  description: z.string().trim().max(500).optional().nullable(),
  defaultLoafWeightG: z.coerce.number().positive("El peso por hogaza debe ser mayor a 0"),
  bakeTempC: z.coerce.number().int().min(50).max(400).optional().nullable(),
  bakeTimeMin: z.coerce.number().int().min(1).max(300).optional().nullable(),
  instructions: z.string().trim().max(4000).optional().nullable(),
  pricingMode: z.enum(["PERCENTAGE_MARGIN", "FIXED_MARGIN"]).default("PERCENTAGE_MARGIN"),
  marginValue: z.coerce.number().min(0).default(45),
  overheadCostPerUnit: z.coerce.number().min(0).default(0),
  manualSalePrice: z.coerce.number().min(0).optional().nullable(),
  isActive: z.boolean().optional(),
  ingredients: z
    .array(recipeIngredientItemSchema)
    .min(1, "Agrega al menos un ingrediente a la receta"),
});

export const recipeUpdateSchema = recipeCreateSchema.partial();

export const productionBatchCreateSchema = z.object({
  code: z.string().trim().min(2).max(40).optional(),
  name: z.string().trim().min(2, "Nombre del lote requerido").max(140),
  bakingDate: z.string().min(1, "Fecha de horneado requerida"),
  notes: z.string().trim().max(1000).optional().nullable(),
  items: z
    .array(
      z.object({
        recipeId: z.string().min(1, "Receta requerida"),
        quantity: z.coerce.number().int().min(1, "Mínimo 1 hogaza"),
        loafWeightG: z.coerce.number().positive("Peso debe ser mayor a 0"),
      })
    )
    .min(1, "Agrega al menos una receta al lote"),
});

export const productionBatchStatusSchema = z.object({
  status: z.enum([
    "DRAFT",
    "APPROVED",
    "IN_FERMENTATION",
    "BAKED",
    "COMPLETED",
    "CANCELLED",
  ]),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const customerCreateSchema = z.object({
  name: z.string().trim().min(2, "Nombre requerido").max(120),
  documentType: z.enum(["NONE", "CC", "NIT", "CE", "PASSPORT"]).default("NONE"),
  documentNumber: z.string().trim().max(40).optional().nullable(),
  phone: z.string().trim().max(40).optional().nullable(),
  email: z
    .string()
    .trim()
    .email("Correo inválido")
    .or(z.literal(""))
    .optional()
    .nullable(),
  address: z.string().trim().max(240).optional().nullable(),
  neighborhood: z.string().trim().max(120).optional().nullable(),
  breadPreferences: z.string().trim().max(600).optional().nullable(),
  notes: z.string().trim().max(600).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const customerUpdateSchema = customerCreateSchema.partial();

export const orderCreateSchema = z.object({
  customerId: z.string().min(1, "Selecciona o crea un cliente"),
  batchId: z.string().optional().nullable(),
  bakingDate: z.string().optional().nullable(),
  channel: z
    .enum(["WHATSAPP", "INSTAGRAM", "PHONE", "IN_PERSON", "WEB", "OTHER"])
    .default("WHATSAPP"),
  status: z
    .enum([
      "REGISTERED",
      "PAID",
      "IN_FERMENTATION",
      "BAKED",
      "DELIVERED",
      "CANCELLED",
    ])
    .default("REGISTERED"),
  paymentMethod: z
    .enum(["CASH", "NEQUI", "DAVIPLATA", "BANK_TRANSFER", "CARD", "OTHER"])
    .optional()
    .nullable(),
  discount: z.coerce.number().min(0).default(0),
  deliveryNotes: z.string().trim().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        recipeId: z.string().min(1),
        quantity: z.coerce.number().int().min(1),
        loafWeightG: z.coerce.number().positive(),
        unitPrice: z.coerce.number().min(0),
        notes: z.string().trim().max(200).optional().nullable(),
      })
    )
    .min(1, "Agrega al menos un producto al pedido"),
});

export const orderStatusUpdateSchema = z.object({
  status: z.enum([
    "REGISTERED",
    "PAID",
    "IN_FERMENTATION",
    "BAKED",
    "DELIVERED",
    "CANCELLED",
  ]),
  paymentMethod: z
    .enum(["CASH", "NEQUI", "DAVIPLATA", "BANK_TRANSFER", "CARD", "OTHER"])
    .optional()
    .nullable(),
  recordIncome: z.boolean().optional(),
});

export const fermentationLogSchema = z.object({
  batchId: z.string().min(1, "Selecciona un lote"),
  recipeId: z.string().optional().nullable(),
  logDate: z.string().optional(),
  ambientTempC: z.coerce.number().min(-10).max(60).optional().nullable(),
  ambientHumidityPct: z.coerce.number().min(0).max(100).optional().nullable(),
  flourTempC: z.coerce.number().min(-10).max(60).optional().nullable(),
  waterTempC: z.coerce.number().min(0).max(100).optional().nullable(),
  finalDoughTempC: z.coerce.number().min(0).max(60).optional().nullable(),
  autolyseMin: z.coerce.number().int().min(0).max(600).optional().nullable(),
  bulkFermentationMin: z.coerce.number().int().min(0).max(2000).optional().nullable(),
  foldsCount: z.coerce.number().int().min(0).max(20).optional().nullable(),
  coldRetardHours: z.coerce.number().min(0).max(120).optional().nullable(),
  coldRetardTempC: z.coerce.number().min(-10).max(30).optional().nullable(),
  bakingTempC: z.coerce.number().int().min(50).max(400).optional().nullable(),
  steamMin: z.coerce.number().int().min(0).max(120).optional().nullable(),
  totalBakeMin: z.coerce.number().int().min(0).max(240).optional().nullable(),
  crumbScore: z.coerce.number().int().min(1).max(5).optional().nullable(),
  crustScore: z.coerce.number().int().min(1).max(5).optional().nullable(),
  flavorScore: z.coerce.number().int().min(1).max(5).optional().nullable(),
  observations: z.string().trim().max(3000).optional().nullable(),
  photos: z.array(z.string()).max(6).optional(),
});

export const transactionCreateSchema = z.object({
  type: z.enum(["INCOME", "EXPENSE"]),
  category: z.enum([
    "BREAD_SALES",
    "RAW_MATERIALS",
    "PACKAGING",
    "UTILITIES",
    "EQUIPMENT",
    "DELIVERY",
    "MARKETING",
    "OTHER_INCOME",
    "OTHER_EXPENSE",
  ]),
  description: z.string().trim().min(2, "Descripción requerida").max(240),
  amount: z.coerce.number().positive("El monto debe ser mayor a 0"),
  transactionDate: z.string().min(1, "Fecha requerida"),
  paymentMethod: z
    .enum(["CASH", "NEQUI", "DAVIPLATA", "BANK_TRANSFER", "CARD", "OTHER"])
    .optional()
    .nullable(),
  supplierOrPayer: z.string().trim().max(120).optional().nullable(),
  invoiceReference: z.string().trim().max(80).optional().nullable(),
  notes: z.string().trim().max(600).optional().nullable(),
});

export const companySettingsSchema = z.object({
  businessName: z.string().trim().max(150),
  nit: z.string().trim().max(40),
  dv: z.string().trim().max(4),
  taxRegime: z.string().trim().max(120),
  address: z.string().trim().max(240),
  city: z.string().trim().max(100),
  department: z.string().trim().max(100),
  phone: z.string().trim().max(60),
  email: z.string().trim().max(120),
  website: z.string().trim().max(160),
  logoUrl: z.string().trim().max(500000),
  pdfFooterNote: z.string().trim().max(400),
  defaultMarginPct: z.coerce.number().min(0).max(1000),
  overheadCostPerUnit: z.coerce.number().min(0),
});

export const userCreateSchema = z.object({
  name: z.string().trim().min(2, "Nombre requerido").max(120),
  email: z.string().trim().email("Correo inválido"),
  password: z.string().min(8, "La contraseña debe tener mínimo 8 caracteres"),
  role: z.enum(["ADMIN", "BAKER", "VIEWER"]).default("BAKER"),
  isActive: z.boolean().default(true),
});

export const userUpdateSchema = z.object({
  name: z.string().trim().min(2, "Nombre requerido").max(120).optional(),
  email: z.string().trim().email("Correo inválido").optional(),
  role: z.enum(["ADMIN", "BAKER", "VIEWER"]).optional(),
  isActive: z.boolean().optional(),
  password: z
    .string()
    .min(8, "La contraseña debe tener mínimo 8 caracteres")
    .optional()
    .or(z.literal("")),
});

export const calendarTaskCreateSchema = z.object({
  title: z.string().trim().min(2, "Título de la tarea requerido").max(160),
  description: z.string().trim().max(1500).optional().nullable(),
  category: z
    .enum([
      "BAKING",
      "CLEANING",
      "MAINTENANCE",
      "PURCHASE",
      "DELIVERY",
      "ADMIN",
      "OTHER",
    ])
    .default("OTHER"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).default("MEDIUM"),
  status: z
    .enum(["PENDING", "IN_PROGRESS", "COMPLETED", "CANCELLED"])
    .default("PENDING"),
  dueDate: z.string().min(1, "Fecha programada requerida"),
  dueTime: z.string().trim().max(10).optional().nullable(),
  assignedTo: z.string().trim().max(120).optional().nullable(),
});

export const calendarTaskUpdateSchema = calendarTaskCreateSchema.partial();

export const equipmentCreateSchema = z.object({
  code: z.string().trim().min(2, "Código requerido").max(30),
  name: z.string().trim().min(2, "Nombre del equipo requerido").max(140),
  brand: z.string().trim().max(100).optional().nullable(),
  model: z.string().trim().max(100).optional().nullable(),
  serialNumber: z.string().trim().max(100).optional().nullable(),
  location: z.string().trim().max(120).optional().nullable(),
  purchaseDate: z.string().optional().nullable(),
  status: z
    .enum([
      "OPERATIONAL",
      "NEEDS_ATTENTION",
      "IN_MAINTENANCE",
      "OUT_OF_SERVICE",
    ])
    .default("OPERATIONAL"),
  maintenanceIntervalDays: z.coerce.number().int().min(1).max(3650).optional().nullable(),
  lastMaintenanceAt: z.string().optional().nullable(),
  nextMaintenanceAt: z.string().optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const equipmentUpdateSchema = equipmentCreateSchema.partial();

export const maintenanceRecordCreateSchema = z.object({
  equipmentId: z.string().min(1, "Selecciona un equipo"),
  type: z
    .enum(["PREVENTIVE", "CORRECTIVE", "CLEANING_CALIBRATION", "INSPECTION"])
    .default("PREVENTIVE"),
  status: z
    .enum(["SCHEDULED", "IN_PROGRESS", "COMPLETED", "CANCELLED"])
    .default("SCHEDULED"),
  scheduledDate: z.string().min(1, "Fecha programada requerida"),
  completedDate: z.string().optional().nullable(),
  technician: z.string().trim().max(120).optional().nullable(),
  cost: z.coerce.number().min(0).default(0),
  description: z.string().trim().min(2, "Descripción requerida").max(1500),
  findings: z.string().trim().max(1500).optional().nullable(),
  nextDueDate: z.string().optional().nullable(),
  recordExpense: z.boolean().optional(),
});

export const maintenanceRecordUpdateSchema = maintenanceRecordCreateSchema.partial();
