import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiAuth } from "@/lib/auth";
import { customerUpdateSchema } from "@/lib/validations";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = customerUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.errors[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      );
    }

    const updated = await prisma.customer.update({
      where: { id },
      data: {
        ...parsed.data,
        email: parsed.data.email === "" ? null : parsed.data.email,
      },
    });

    await recordAuditLog({
      userId: auth.session.userId,
      action: "UPDATE",
      entity: "Customer",
      entityId: updated.id,
      summary: `Actualizó cliente ${updated.name}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ customer: updated });
  } catch (error) {
    console.error("[PATCH /api/customers/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el cliente." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth(["ADMIN", "BAKER"]);
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const { id } = await context.params;
    const ordersCount = await prisma.order.count({ where: { customerId: id } });
    if (ordersCount > 0) {
      const archived = await prisma.customer.update({
        where: { id },
        data: { isActive: false },
      });
      await recordAuditLog({
        userId: auth.session.userId,
        action: "ARCHIVE",
        entity: "Customer",
        entityId: id,
        summary: `Archivó cliente ${archived.name} (tiene pedidos registrados)`,
        ipAddress: getClientIp(request),
      });
      return NextResponse.json({ archived: true });
    }

    const deleted = await prisma.customer.delete({ where: { id } });
    await recordAuditLog({
      userId: auth.session.userId,
      action: "DELETE",
      entity: "Customer",
      entityId: id,
      summary: `Eliminó cliente ${deleted.name}`,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[DELETE /api/customers/[id]]", error);
    return NextResponse.json(
      { error: "No se pudo eliminar el cliente." },
      { status: 500 }
    );
  }
}
