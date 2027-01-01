import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getExistingGuestId, getOrCreateGuestId, getSessionUser, isRequestHttps } from "@/lib/auth";
import { safeJsonParse } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionUser();
  const guestId = await getExistingGuestId();
  const ownerKey = user ? `user:${user.id}` : guestId ? `guest:${guestId}` : null;
  if (!ownerKey) return NextResponse.json({ cart: [], checklist: {} });

  const state = await prisma.procurementState.findUnique({ where: { ownerKey } });
  if (!state) return NextResponse.json({ cart: [], checklist: {} });
  return NextResponse.json({
    cart: safeJsonParse(state.cartJson, []),
    checklist: safeJsonParse(state.checklistJson, {}),
    updatedAt: state.updatedAt.toISOString(),
  });
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as { cart?: unknown[]; checklist?: Record<string, unknown> };
    const user = await getSessionUser();
    const guestId = user ? null : await getOrCreateGuestId(isRequestHttps(req));
    const ownerKey = user ? `user:${user.id}` : `guest:${guestId}`;

    const saved = await prisma.procurementState.upsert({
      where: { ownerKey },
      update: {
        cartJson: JSON.stringify(Array.isArray(body.cart) ? body.cart : []),
        checklistJson: JSON.stringify(body.checklist ?? {}),
      },
      create: {
        ownerKey,
        userId: user?.id ?? null,
        guestId,
        cartJson: JSON.stringify(Array.isArray(body.cart) ? body.cart : []),
        checklistJson: JSON.stringify(body.checklist ?? {}),
      },
    });
    return NextResponse.json({ ok: true, updatedAt: saved.updatedAt.toISOString() });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sync failed" },
      { status: 500 }
    );
  }
}
