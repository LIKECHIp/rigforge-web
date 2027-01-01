import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { hashPassword, isRequestHttps, setSessionCookie, signSessionToken } from "@/lib/auth";
import { workerFetch, WorkerError } from "@/lib/worker-client";
import type { RegionCode } from "@/lib/types";

const registerSchema = z.object({
  email: z.string().email().max(120),
  name: z.string().min(2).max(80),
  password: z.string().min(6).max(120),
  region: z.enum(["IN", "US", "GB", "EU", "AE", "GLOBAL"]).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input" },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const data = await workerFetch<{
      user: { id: string; email: string; name: string; region: string; role: string };
    }>("/users/register", {
      method: "POST",
      body: JSON.stringify({
        email,
        name: parsed.data.name.trim(),
        passwordHash: hashPassword(parsed.data.password),
        region: parsed.data.region ?? "IN",
      }),
    });

    const user = data.user;
    const token = signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });
    await setSessionCookie(token, isRequestHttps(req));

    return NextResponse.json({ user: { ...user, region: (user.region || "IN") as RegionCode } }, { status: 201 });
  } catch (err) {
    if (err instanceof WorkerError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
