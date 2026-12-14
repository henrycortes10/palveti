import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { companySettingsSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { toNumber } from "@/lib/format";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const settings = await prisma.companySettings.upsert({
    where: { id: "default" },
    update: {},
    create: { id: "default" },
  });

  return NextResponse.json({
    settings: {
      ...settings,
      defaultMarginPct: toNumber(settings.defaultMarginPct),
      overheadCostPerUnit: toNumber(settings.overheadCostPerUnit),
    },
  });
}

export async function PUT(request: Request) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = companySettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    const updated = await prisma.companySettings.upsert({
      where: { id: "default" },
      update: parsed.data,
      create: { id: "default", ...parsed.data },
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "UPDATE",
      entity: "CompanySettings",
      entityId: "default",
      summary: `Actualizó datos de empresa y membrete PDF (${updated.businessName || "Sin nombre"})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      settings: {
        ...updated,
        defaultMarginPct: toNumber(updated.defaultMarginPct),
        overheadCostPerUnit: toNumber(updated.overheadCostPerUnit),
      },
    });
  } catch (error) {
    console.error("[PUT /api/settings/company]", error);
    return NextResponse.json(
      { error: "No se pudo guardar la configuración de empresa." },
      { status: 500 }
    );
  }
}
