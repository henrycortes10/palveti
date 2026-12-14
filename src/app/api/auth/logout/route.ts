import { NextResponse } from "next/server";
import { clearSessionCookie, getCurrentSession } from "@/lib/auth";
import { getClientIp, recordAuditLog } from "@/lib/audit";

export async function POST(request: Request) {
  const session = await getCurrentSession();
  await clearSessionCookie();

  if (session) {
    await recordAuditLog({
      userId: session.userId,
      action: "LOGOUT",
      entity: "User",
      entityId: session.userId,
      summary: `Cierre de sesión de ${session.name}`,
      ipAddress: getClientIp(request),
    });
  }

  return NextResponse.json({ ok: true });
}
