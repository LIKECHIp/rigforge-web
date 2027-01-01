import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getExistingGuestId, getSessionUser } from "@/lib/auth";
import { generateShareCode, safeJsonParse } from "@/lib/format";

async function canAccess(build: { userId: string | null; guestId: string | null }) {
  const user = await getSessionUser();
  const guestId = await getExistingGuestId();
  if (user && build.userId === user.id) return true;
  if (guestId && build.guestId === guestId) return true;
  return false;
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  // Clone action
  const { id } = await context.params;
  const orig = await prisma.savedBuild.findUnique({ where: { id } });
  if (!orig || !(await canAccess(orig))) {
    return NextResponse.json({ error: "Build not found" }, { status: 404 });
  }
  const body = await req.json().catch(() => ({})) as { action?: string };
  if (body.action === "clone") {
    const cloned = await prisma.savedBuild.create({
      data: {
        userId: orig.userId,
        guestId: orig.guestId,
        shareCode: generateShareCode(),
        name: `${orig.name} (Copy)`,
        domain: orig.domain,
        region: orig.region,
        mode: orig.mode,
        itemsJson: orig.itemsJson,
        totalPriceLocal: orig.totalPriceLocal,
        currency: orig.currency,
        estimatedWattage: orig.estimatedWattage,
        compatibilityJson: orig.compatibilityJson,
        notes: orig.notes,
      },
    });
    return NextResponse.json({
      build: {
        ...cloned,
        items: safeJsonParse(cloned.itemsJson, []),
        compatibility: safeJsonParse(cloned.compatibilityJson, {}),
      },
    });
  }
  return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const orig = await prisma.savedBuild.findUnique({ where: { id } });
  if (!orig || !(await canAccess(orig))) {
    return NextResponse.json({ error: "Build not found" }, { status: 404 });
  }
  await prisma.savedBuild.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
