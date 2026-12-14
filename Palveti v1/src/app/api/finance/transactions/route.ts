import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { transactionCreateSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { toNumber } from "@/lib/format";

export async function GET(request: Request) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const dateFilter: { gte?: Date; lte?: Date } = {};
  if (from) dateFilter.gte = new Date(`${from}T00:00:00.000Z`);
  if (to) dateFilter.lte = new Date(`${to}T23:59:59.999Z`);

  const transactions = await prisma.financialTransaction.findMany({
    where:
      from || to
        ? { transactionDate: dateFilter }
        : undefined,
    orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }],
    include: {
      order: { select: { id: true, orderNumber: true } },
    },
  });

  return NextResponse.json({
    transactions: transactions.map((t) => ({
      ...t,
      amount: toNumber(t.amount),
      transactionDate: t.transactionDate.toISOString(),
      createdAt: t.createdAt.toISOString(),
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = transactionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Movimiento inválido" },
        { status: 400 }
      );
    }

    const created = await prisma.financialTransaction.create({
      data: {
        type: parsed.data.type,
        category: parsed.data.category,
        description: parsed.data.description,
        amount: parsed.data.amount,
        transactionDate: new Date(parsed.data.transactionDate),
        paymentMethod: parsed.data.paymentMethod ?? null,
        supplierOrPayer: parsed.data.supplierOrPayer || null,
        invoiceReference: parsed.data.invoiceReference || null,
        notes: parsed.data.notes || null,
        createdById: auth.session.userId,
      },
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "CREATE",
      entity: "FinancialTransaction",
      entityId: created.id,
      summary: `Registró ${created.type === "INCOME" ? "ingreso" : "egreso"}: ${created.description} ($${parsed.data.amount.toLocaleString("es-CO")})`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ transaction: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/finance/transactions]", error);
    return NextResponse.json(
      { error: "No se pudo registrar el movimiento financiero." },
      { status: 500 }
    );
  }
}
