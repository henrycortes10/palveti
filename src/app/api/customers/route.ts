import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { customerCreateSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";
import { toNumber } from "@/lib/format";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const customers = await prisma.customer.findMany({
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    include: {
      orders: {
        where: { status: { not: "CANCELLED" } },
        select: { id: true, total: true, bakingDate: true },
        orderBy: { bakingDate: "desc" },
      },
    },
  });

  return NextResponse.json({
    customers: customers.map((c) => ({
      ...c,
      ordersCount: c.orders.length,
      totalSpent: c.orders.reduce((acc, o) => acc + toNumber(o.total), 0),
      lastOrderDate: c.orders[0]?.bakingDate.toISOString() ?? null,
    })),
  });
}

export async function POST(request: Request) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const body = await request.json();
    const parsed = customerCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    const created = await prisma.customer.create({
      data: {
        name: parsed.data.name,
        documentType: parsed.data.documentType,
        documentNumber: parsed.data.documentNumber || null,
        phone: parsed.data.phone || null,
        email: parsed.data.email || null,
        address: parsed.data.address || null,
        neighborhood: parsed.data.neighborhood || null,
        breadPreferences: parsed.data.breadPreferences || null,
        notes: parsed.data.notes || null,
        isActive: parsed.data.isActive ?? true,
      },
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "CREATE",
      entity: "Customer",
      entityId: created.id,
      summary: `Registró cliente ${created.name}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ customer: created }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/customers]", error);
    return NextResponse.json(
      { error: "No se pudo crear el cliente." },
      { status: 500 }
    );
  }
}
