import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getExistingGuestId, getSessionUser } from "@/lib/auth";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getSessionUser();
  const guestId = await getExistingGuestId();
  const alert = await prisma.priceAlert.findUnique({ where: { id } });
  if (!alert) return NextResponse.json({ error: "Alert not found" }, { status: 404 });
  if (!((user && alert.userId === user.id) || (guestId && alert.guestId === guestId))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  await prisma.priceAlert.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
