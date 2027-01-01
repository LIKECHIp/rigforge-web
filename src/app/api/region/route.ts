import { NextRequest, NextResponse } from "next/server";
import { countryCodeToRegion, getRegionConfig } from "@/lib/regions";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const forwarded = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const realIp = req.headers.get("x-real-ip")?.trim();
  const vercelCountry = req.headers.get("x-vercel-ip-country")?.trim();

  // Fast path on Vercel deployments
  if (vercelCountry) {
    const code = countryCodeToRegion(vercelCountry);
    const cfg = getRegionConfig(code);
    return NextResponse.json({
      region: cfg.code,
      country: vercelCountry.toUpperCase(),
      currency: cfg.currency,
      symbol: cfg.symbol,
      source: "vercel-geo-header",
    });
  }

  const ipParam =
    forwarded && !["127.0.0.1", "::1"].includes(forwarded) && !forwarded.startsWith("192.168.")
      ? forwarded
      : realIp && !["127.0.0.1", "::1"].includes(realIp)
        ? realIp
        : "";

  // Attempt ipwho.is then ipapi.co with short timeouts, graceful fallback to IN
  try {
    const url = ipParam ? `https://ipwho.is/${encodeURIComponent(ipParam)}` : "https://ipwho.is/";
    const res = await fetch(url, { signal: AbortSignal.timeout(2500), cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { success?: boolean; country_code?: string; country?: string; city?: string };
      if (data.success !== false && data.country_code) {
        const code = countryCodeToRegion(data.country_code);
        const cfg = getRegionConfig(code);
        return NextResponse.json({
          region: cfg.code,
          country: data.country ?? data.country_code,
          city: data.city ?? null,
          currency: cfg.currency,
          symbol: cfg.symbol,
          source: "ipwho.is",
        });
      }
    }
  } catch {
    // Fall through to ipapi.co
  }

  try {
    const url = ipParam
      ? `https://ipapi.co/${encodeURIComponent(ipParam)}/json/`
      : "https://ipapi.co/json/";
    const res = await fetch(url, { signal: AbortSignal.timeout(2500), cache: "no-store" });
    if (res.ok) {
      const data = (await res.json()) as { country_code?: string; country_name?: string; city?: string };
      if (data.country_code) {
        const code = countryCodeToRegion(data.country_code);
        const cfg = getRegionConfig(code);
        return NextResponse.json({
          region: cfg.code,
          country: data.country_name ?? data.country_code,
          city: data.city ?? null,
          currency: cfg.currency,
          symbol: cfg.symbol,
          source: "ipapi.co",
        });
      }
    }
  } catch {
    // Graceful fallback to India
  }

  const fallback = getRegionConfig("IN");
  return NextResponse.json({
    region: fallback.code,
    country: "India",
    currency: fallback.currency,
    symbol: fallback.symbol,
    source: "default-fallback",
  });
}
