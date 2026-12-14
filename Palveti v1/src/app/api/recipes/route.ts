import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { recipeCreateSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { serializeRecipeWithPricing } from "@/lib/recipe-helpers";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const recipes = await prisma.recipe.findMany({
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    include: {
      ingredients: {
        include: { ingredient: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  return NextResponse.json({
    recipes: recipes.map(serializeRecipeWithPricing),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = recipeCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Receta inválida" },
        { status: 400 }
      );
    }

    const code = parsed.data.code.toUpperCase();
    const exists = await prisma.recipe.findUnique({ where: { code } });
    if (exists) {
      return NextResponse.json(
        { error: `Ya existe una receta con el código ${code}.` },
        { status: 409 }
      );
    }

    const created = await prisma.recipe.create({
      data: {
        code,
        name: parsed.data.name,
        description: parsed.data.description || null,
        defaultLoafWeightG: parsed.data.defaultLoafWeightG,
        bakeTempC: parsed.data.bakeTempC ?? null,
        bakeTimeMin: parsed.data.bakeTimeMin ?? null,
        instructions: parsed.data.instructions || null,
        pricingMode: parsed.data.pricingMode,
        marginValue: parsed.data.marginValue,
        overheadCostPerUnit: parsed.data.overheadCostPerUnit,
        manualSalePrice:
          parsed.data.manualSalePrice && parsed.data.manualSalePrice > 0
            ? parsed.data.manualSalePrice
            : null,
        isActive: parsed.data.isActive ?? true,
        ingredients: {
          create: parsed.data.ingredients.map((item, idx) => ({
            ingredientId: item.ingredientId,
            role: item.role,
            bakerPercentage: item.bakerPercentage,
            fixedQtyPerUnit: item.fixedQtyPerUnit ?? null,
            sortOrder: item.sortOrder ?? idx,
            notes: item.notes || null,
          })),
        },
      },
      include: {
        ingredients: {
          include: { ingredient: true },
          orderBy: { sortOrder: "asc" },
        },
      },
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "CREATE",
      entity: "Recipe",
      entityId: created.id,
      summary: `Creó receta ${created.code} - ${created.name}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json(
      { recipe: serializeRecipeWithPricing(created) },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/recipes]", error);
    return NextResponse.json(
      { error: "No se pudo crear la receta." },
      { status: 500 }
    );
  }
}
