import { NextRequest, NextResponse } from "next/server";
import { getExistingGuestId, getSessionUser } from "@/lib/auth";
import { workerFetch, WorkerError } from "@/lib/worker-client";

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
    await workerFetch(`/alerts/${encodeURIComponent(id)}?${qs.toString()}`, { method: "DELETE" });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof WorkerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}
