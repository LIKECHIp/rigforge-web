import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, isRequestHttps } from "@/lib/auth";

export async function POST(req: NextRequest) {
  await clearSessionCookie(isRequestHttps(req));
  return NextResponse.json({ ok: true });
}
