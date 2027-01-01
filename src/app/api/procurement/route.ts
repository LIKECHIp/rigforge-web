import { NextRequest, NextResponse } from "next/server";
import { getExistingGuestId, getOrCreateGuestId, getSessionUser, isRequestHttps } from "@/lib/auth";
import { workerFetch } from "@/lib/worker-client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getSessionUser();
    const guestId = await getExistingGuestId();
    const ownerKey = user ? `user:${user.id}` : guestId ? `guest:${guestId}` : null;
    if (!ownerKey) return NextResponse.json({ cart: [], checklist: {} });

    const data = await workerFetch<{ cart?: unknown[]; checklist?: Record<string, unknown>; updatedAt?: string | null }>(
      `/procurement/${encodeURIComponent(ownerKey)}`
    );
    return NextResponse.json({
      cart: data.cart ?? [],
      checklist: data.checklist ?? {},
      updatedAt: data.updatedAt ?? null,
    });
  } catch {
    return NextResponse.json({ cart: [], checklist: {} });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = (await req.json()) as { cart?: unknown[]; checklist?: Record<string, unknown> };
    const user = await getSessionUser();
    const guestId = user ? null : await getOrCreateGuestId(isRequestHttps(req));
    const ownerKey = user ? `user:${user.id}` : `guest:${guestId}`;

    const data = await workerFetch<{ ok: boolean; updatedAt?: string }>(
      `/procurement/${encodeURIComponent(ownerKey)}`,
      {
        method: "PUT",
        body: JSON.stringify({
          userId: user?.id ?? null,
          guestId,
          cart: Array.isArray(body.cart) ? body.cart : [],
          checklist: body.checklist ?? {},
        }),
      }
    );
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sync failed" },
      { status: 500 }
    );
  }
}
