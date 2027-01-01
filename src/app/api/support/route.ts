import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getExistingGuestId, getOrCreateGuestId, getSessionUser, isRequestHttps } from "@/lib/auth";
import { generateTicketId } from "@/lib/format";
import { workerFetch, WorkerError } from "@/lib/worker-client";

export const dynamic = "force-dynamic";

interface D1TicketRow {
  id: string;
  ticket_id: string;
  name: string;
  email: string;
  category: string;
  region: string;
  order_or_store?: string | null;
  subject: string;
  message: string;
  status: string;
  created_at: string;
  updated_at: string;
}

function mapTicket(t: D1TicketRow) {
  return {
    id: t.id,
    ticketId: t.ticket_id,
    name: t.name,
    email: t.email,
    category: t.category,
    region: t.region,
    orderOrStore: t.order_or_store ?? null,
    subject: t.subject,
    message: t.message,
    status: t.status,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
  };
}

const ticketSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(120),
  category: z.string().min(2).max(60),
  region: z.enum(["IN", "US", "GB", "EU", "AE", "GLOBAL"]).default("IN"),
  orderOrStore: z.string().max(120).optional(),
  subject: z.string().min(4).max(160),
  message: z.string().min(10).max(2000),
});

export async function GET(req: NextRequest) {
  try {
    const lookup = req.nextUrl.searchParams.get("ticketId")?.trim().toUpperCase();
    if (lookup) {
      const res = await workerFetch<{ ticket: D1TicketRow }>(
        `/tickets?ticketId=${encodeURIComponent(lookup)}`
      );
      return NextResponse.json({ ticket: mapTicket(res.ticket) });
    }

    const user = await getSessionUser();
    const guestId = await getExistingGuestId();
    if (!user && !guestId) return NextResponse.json({ tickets: [] });

    const qs = new URLSearchParams();
    if (user?.id) qs.set("userId", user.id);
    if (guestId) qs.set("guestId", guestId);
    const res = await workerFetch<{ tickets: D1TicketRow[] }>(`/tickets?${qs.toString()}`);
    return NextResponse.json({ tickets: (res.tickets ?? []).map(mapTicket) });
  } catch (err) {
    if (err instanceof WorkerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Ticket lookup failed" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ticketSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Please complete all required fields." },
        { status: 400 }
      );
    }

    const user = await getSessionUser();
    const guestId = user ? null : await getOrCreateGuestId(isRequestHttps(req));

    const res = await workerFetch<{ ticket: D1TicketRow }>("/tickets", {
      method: "POST",
      body: JSON.stringify({
        ticketId: generateTicketId(),
        userId: user?.id ?? null,
        guestId,
        name: parsed.data.name.trim(),
        email: parsed.data.email.trim().toLowerCase(),
        category: parsed.data.category,
        region: parsed.data.region,
        orderOrStore: parsed.data.orderOrStore?.trim() || null,
        subject: parsed.data.subject.trim(),
        message: parsed.data.message.trim(),
      }),
    });

    return NextResponse.json({ ticket: mapTicket(res.ticket) }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not submit ticket" },
      { status: 500 }
    );
  }
}
