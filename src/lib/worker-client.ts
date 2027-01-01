import type { Domain, RegionCode } from "./types";

const DEFAULT_WORKER_URL = "https://rigforge-api.opal-apps.workers.dev";

export function getWorkerUrl(): string {
  return (process.env.RIGFORGE_WORKER_URL || DEFAULT_WORKER_URL).replace(/\/+$/, "");
}

export function isWorkerConfigured(): boolean {
  return Boolean(process.env.RIGFORGE_WORKER_URL || DEFAULT_WORKER_URL);
}

export class WorkerError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function workerFetch<T = unknown>(
  path: string,
  init: RequestInit & { timeoutMs?: number } = {}
): Promise<T> {
  const { timeoutMs = 15000, headers, ...rest } = init;
  const secret = process.env.RIGFORGE_API_SECRET || "";
  const url = `${getWorkerUrl()}${path.startsWith("/") ? path : `/${path}`}`;

  const res = await fetch(url, {
    ...rest,
    cache: "no-store",
    signal: rest.signal ?? AbortSignal.timeout(timeoutMs),
    headers: {
      "Content-Type": "application/json",
      ...(secret ? { "X-Rigforge-Secret": secret } : {}),
      ...(headers as Record<string, string> | undefined),
    },
  });

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }

  if (!res.ok) {
    const msg =
      typeof data === "object" && data && "error" in data
        ? String((data as { error?: unknown }).error || `Worker HTTP ${res.status}`)
        : `Worker HTTP ${res.status}`;
    throw new WorkerError(msg, res.status);
  }
  return data as T;
}

export interface LiveVerifiedListingDTO {
  id: string;
  productId?: string | null;
  queryKey?: string;
  region?: RegionCode;
  domain?: Domain;
  storeKey: string;
  storeName: string;
  condition: "NEW" | "USED" | "REFURBISHED";
  title: string;
  priceLocal: number;
  currency: string;
  exactUrl: string;
  imageUrl?: string | null;
  inStock: boolean;
  source: string;
  verifiedAt: string;
  expiresAt: string;
}

export interface WorkerHealthResponse {
  status: string;
  worker: string;
  bindings: { d1: boolean; workersAi: boolean };
  integrations: { gemini: boolean; serpapi: boolean };
  counts: {
    verifiedListings: number;
    savedBuilds: number;
    priceAlerts: number;
    supportTickets: number;
    aiMessages: number;
    users: number;
  };
}

export interface WorkerLiveSearchResponse {
  query: string;
  region: RegionCode;
  domain: Domain;
  cached: boolean;
  listings: LiveVerifiedListingDTO[];
  sourcesChecked: string[];
  webGrounding?: { text: string; sources: Array<{ title: string; url: string }> } | null;
  note?: string | null;
}

export interface WorkerAiChatResponse {
  sessionId: string;
  reply: string;
  modelUsed: string;
  domain: Domain;
  region: RegionCode;
  searchQueries: string[];
  verifiedListings: LiveVerifiedListingDTO[];
  webSources: Array<{ title: string; url: string }>;
}

export interface D1BuildRow {
  id: string;
  user_id?: string | null;
  guest_id?: string | null;
  share_code: string;
  name: string;
  domain: string;
  region: string;
  mode: string;
  items_json: string;
  total_verified_local: number;
  unverified_count: number;
  currency: string;
  estimated_wattage: number;
  compatibility_json: string;
  notes?: string | null;
  created_at: string;
  updated_at: string;
}

export function mapD1BuildRow(b: D1BuildRow) {
  let items: unknown[] = [];
  let compatibility: Record<string, unknown> = {};
  try {
    items = JSON.parse(b.items_json || "[]");
  } catch {
    items = [];
  }
  try {
    compatibility = JSON.parse(b.compatibility_json || "{}");
  } catch {
    compatibility = {};
  }
  return {
    id: b.id,
    shareCode: b.share_code,
    name: b.name,
    domain: b.domain,
    region: b.region,
    mode: b.mode,
    items,
    totalPriceLocal: b.total_verified_local,
    totalVerifiedLocal: b.total_verified_local,
    unverifiedCount: b.unverified_count ?? 0,
    currency: b.currency,
    estimatedWattage: b.estimated_wattage,
    compatibility,
    notes: b.notes ?? null,
    createdAt: b.created_at,
    updatedAt: b.updated_at,
  };
}
