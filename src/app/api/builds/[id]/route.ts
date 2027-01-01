import { NextRequest, NextResponse } from "next/server";
import { getExistingGuestId, getSessionUser } from "@/lib/auth";
import { generateShareCode } from "@/lib/format";
import { workerFetch, WorkerError } from "@/lib/worker-client";
import { mapBuildRow } from "../route";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getSessionUser();
    const guestId = await getExistingGuestId();
    if (!user && !guestId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = (await req.json().catch(() => ({}))) as { action?: string };
    if (body.action !== "clone") {
      return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
    }

    const res = await workerFetch<{ build: Parameters<typeof mapBuildRow>[0] }>(
      `/builds/${encodeURIComponent(id)}`,
      {
        method: "POST",
        body: JSON.stringify({
          action: "clone",
          shareCode: generateShareCode(),
          userId: user?.id ?? null,
          guestId,
        }),
      }
    );
    return NextResponse.json({ build: mapBuildRow(res.build) }, { status: 201 });
  } catch (err) {
    if (err instanceof WorkerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Clone failed" }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const user = await getSessionUser();
    const guestId = await getExistingGuestId();
    if (!user && !guestId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const qs = new URLSearchParams();
    if (user?.id) qs.set("userId", user.id);
    if (guestId) qs.set("guestId", guestId);
    await workerFetch(`/builds/${encodeURIComponent(id)}?${qs.toString()}`, { method: "DELETE" });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof WorkerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
