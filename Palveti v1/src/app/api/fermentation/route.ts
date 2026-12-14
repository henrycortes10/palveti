import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { fermentationLogSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { toNumber } from "@/lib/format";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const logs = await prisma.fermentationLog.findMany({
    orderBy: [{ logDate: "desc" }, { createdAt: "desc" }],
    include: {
      batch: { select: { id: true, code: true, name: true, bakingDate: true } },
      recipe: { select: { id: true, code: true, name: true } },
    },
  });

  return NextResponse.json({
    logs: logs.map((l) => ({
      ...l,
      logDate: l.logDate.toISOString(),
      createdAt: l.createdAt.toISOString(),
      ambientTempC: l.ambientTempC !== null ? toNumber(l.ambientTempC) : null,
      ambientHumidityPct:
        l.ambientHumidityPct !== null ? toNumber(l.ambientHumidityPct) : null,
      flourTempC: l.flourTempC !== null ? toNumber(l.flourTempC) : null,
      waterTempC: l.waterTempC !== null ? toNumber(l.waterTempC) : null,
      finalDoughTempC:
        l.finalDoughTempC !== null ? toNumber(l.finalDoughTempC) : null,
      coldRetardHours:
        l.coldRetardHours !== null ? toNumber(l.coldRetardHours) : null,
      coldRetardTempC:
        l.coldRetardTempC !== null ? toNumber(l.coldRetardTempC) : null,
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = fermentationLogSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Registro inválido" },
        { status: 400 }
      );
    }

    const created = await prisma.fermentationLog.create({
      data: {
        batchId: parsed.data.batchId,
        recipeId: parsed.data.recipeId || null,
        logDate: parsed.data.logDate ? new Date(parsed.data.logDate) : new Date(),
        ambientTempC: parsed.data.ambientTempC ?? null,
        ambientHumidityPct: parsed.data.ambientHumidityPct ?? null,
        flourTempC: parsed.data.flourTempC ?? null,
        waterTempC: parsed.data.waterTempC ?? null,
        finalDoughTempC: parsed.data.finalDoughTempC ?? null,
        autolyseMin: parsed.data.autolyseMin ?? null,
        bulkFermentationMin: parsed.data.bulkFermentationMin ?? null,
        foldsCount: parsed.data.foldsCount ?? null,
        coldRetardHours: parsed.data.coldRetardHours ?? null,
        coldRetardTempC: parsed.data.coldRetardTempC ?? null,
        bakingTempC: parsed.data.bakingTempC ?? null,
        steamMin: parsed.data.steamMin ?? null,
        totalBakeMin: parsed.data.totalBakeMin ?? null,
        crumbScore: parsed.data.crumbScore ?? null,
        crustScore: parsed.data.crustScore ?? null,
        flavorScore: parsed.data.flavorScore ?? null,
        observations: parsed.data.observations || null,
        photos: parsed.data.photos ?? [],
        createdById: auth.session.userId,
      },
      include: {
        batch: { select: { code: true, name: true } },
      },
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "CREATE",
      entity: "FermentationLog",
      entityId: created.id,
      summary: `Registró bitácora de fermentación para lote ${created.batch.code}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ log: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/fermentation]", error);
    return NextResponse.json(
      { error: "No se pudo guardar el registro de fermentación." },
      { status: 500 }
    );
  }
}
