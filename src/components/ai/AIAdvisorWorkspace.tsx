"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Send,
  ShieldCheck,
  ShoppingBag,
  ExternalLink,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { conditionMeta, domainMeta, formatMoney, formatRelativeTime } from "@/lib/format";
import { getCategoryFallbackImage } from "@/lib/media";
import { getRegionConfig } from "@/lib/regions";
import type { AIChatMessage, ChatVerifiedQuote, Domain } from "@/lib/types";

const PRESETS: Record<Domain, string[]> = {
  PC: [
    "Live RTX 3060 12GB prices in India — is ₹15,000 realistic?",
    "Compare RTX 4060 vs RX 6600 with live store links",
    "Best AM4 vs AM5 upgrade path under ₹50,000",
  ],
  LAPTOP: [
    "Best RTX 4050/4060 gaming laptop under ₹85,000",
    "MacBook Air vs Windows ultrabook for coding",
    "Used gaming laptop inspection checklist",
  ],
  PHONE: [
    "Live iPhone 15 prices — new vs refurbished",
    "Best camera phone under ₹30,000 in India",
    "OnePlus 13R vs iQOO 13 for gaming",
  ],
};

function safeHref(raw: string): string | null {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : null;
  } catch {
    return null;
  }
}

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = /(\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|\*\*([^*]+)\*\*|`([^`]+)`)/g;
  let last = 0;
  let idx = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    if (m[2] && m[3]) {
      const href = safeHref(m[3]);
      if (href) {
        nodes.push(
          <a
            key={idx++}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#D4FF3A] underline decoration-[#D4FF3A]/40 hover:opacity-85 inline-flex items-center gap-0.5"
          >
            {m[2]}
            <ExternalLink className="h-2.5 w-2.5 inline shrink-0" />
          </a>
        );
      } else {
        nodes.push(m[2]);
      }
    } else if (m[4]) {
      nodes.push(<strong key={idx++} className="font-semibold text-white">{m[4]}</strong>);
    } else if (m[5]) {
      nodes.push(<code key={idx++} className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[11px] text-[#D4FF3A]">{m[5]}</code>);
    }
    last = regex.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function SafeMarkdown({ content }: { content: string }) {
  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed text-[#D4D4D8]">
      {content.split("\n").map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (/^#{1,4}\s+/.test(trimmed)) {
          return <h4 key={i} className="font-display text-sm font-bold text-[#F5F4F0] pt-1.5">{renderInline(trimmed.replace(/^#{1,4}\s+/, ""))}</h4>;
        }
        if (/^[-*+]\s+/.test(trimmed)) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1 w-1 rounded-full bg-[#D4FF3A] shrink-0" />
              <span>{renderInline(trimmed.replace(/^[-*+]\s+/, ""))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
}

function getOrCreateSessionId(domain: Domain): string {
  if (typeof window === "undefined") return `rf_${domain.toLowerCase()}_init`;
  const key = `rigforge_chat_sid_${domain}`;
  let sid = window.localStorage.getItem(key);
  if (!sid) {
    sid = `rf_${domain.toLowerCase()}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    window.localStorage.setItem(key, sid);
  }
  return sid;
}

export function AIAdvisorWorkspace({ compact = false }: { compact?: boolean; onNavigate?: () => void }) {
  const activeDomain = useRigforgeStore((s) => s.activeDomain);
  const setActiveDomain = useRigforgeStore((s) => s.setActiveDomain);
  const region = useRigforgeStore((s) => s.region);
  const addManyToCart = useRigforgeStore((s) => s.addManyToCart);
  const showToast = useRigforgeStore((s) => s.showToast);

  const [sessionId, setSessionId] = useState("");
  const [messages, setMessages] = useState<AIChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(true);
  const endRef = useRef<HTMLDivElement>(null);

  const dm = domainMeta(activeDomain);
  const regionCfg = getRegionConfig(region);

  // Latest verified listings surfaced on the side photo shelf
  const latestQuotes: ChatVerifiedQuote[] =
    [...messages].reverse().find((m) => m.verifiedListings && m.verifiedListings.length > 0)?.verifiedListings ?? [];

  useEffect(() => {
    const sid = getOrCreateSessionId(activeDomain);
    setSessionId(sid);
    setHistoryLoading(true);
    fetch(`/api/ai/chat?sessionId=${encodeURIComponent(sid)}&domain=${activeDomain}`)
      .then((r) => r.json())
      .then((d) => setMessages(Array.isArray(d.messages) ? d.messages : []))
      .catch(() => setMessages([]))
      .finally(() => setHistoryLoading(false));
  }, [activeDomain]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, loading]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;
    const sid = sessionId || getOrCreateSessionId(activeDomain);
    setSessionId(sid);
    setInput("");
    setMessages((prev) => [...prev, { id: `u_${Date.now()}`, role: "user", content: text, createdAt: new Date().toISOString() }]);
    setLoading(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, domain: activeDomain, region, sessionId: sid }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI request failed");
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: "assistant",
          content: data.reply,
          modelUsed: data.modelUsed,
          searchQueries: data.searchQueries ?? [],
          verifiedListings: data.verifiedListings ?? [],
          webSources: data.webSources ?? [],
          createdAt: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not reach AI backend", "rose");
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    const fresh = `rf_${activeDomain.toLowerCase()}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    if (typeof window !== "undefined") window.localStorage.setItem(`rigforge_chat_sid_${activeDomain}`, fresh);
    setSessionId(fresh);
    setMessages([]);
    showToast("Started fresh chat", "cyan");
  };

  const addQuoteToBag = (q: ChatVerifiedQuote) => {
    addManyToCart([
      {
        id: `live::${q.storeKey}::${q.id}`,
        productId: q.id,
        slug: q.id,
        name: q.title,
        brand: q.storeName,
        domain: activeDomain,
        category: activeDomain === "PC" ? "gpu" : activeDomain === "LAPTOP" ? "laptop_gaming" : "phone_flagship",
        condition: q.condition,
        storeKey: q.storeKey,
        storeName: q.storeName,
        storeType: q.condition === "NEW" ? "NEW" : "USED",
        region,
        currency: q.currency,
        unitPrice: q.priceLocal,
        shippingCost: 0,
        quantity: 1,
        deliveryDaysMin: 3,
        deliveryDaysMax: 7,
        deliveryLabel: q.inStock ? "Live Verified Quote" : "Out of Stock",
        paymentMethods: ["UPI", "CARD"],
        url: q.exactUrl,
        imageUrl: q.imageUrl ?? null,
        sellerRating: 4.6,
        verified: true,
        verifiedAt: q.verifiedAt,
        source: q.source,
      },
    ]);
  };

  return (
    <div className={`grid gap-6 ${compact ? "grid-cols-1" : "grid-cols-1 xl:grid-cols-12 items-start"}`}>
      {/* Chat Column */}
      <div className={`flex flex-col gap-4 ${compact ? "" : "xl:col-span-7"}`}>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#111113] border border-white/[0.08] px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            {(["PC", "LAPTOP", "PHONE"] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setActiveDomain(d)}
                className={`rounded-full px-3 py-1 font-medium cursor-pointer transition ${
                  activeDomain === d ? "bg-[#F5F4F0] text-[#09090B]" : "text-[#9A9A9E] hover:text-white"
                }`}
              >
                {d === "PC" ? "PC" : d === "LAPTOP" ? "Laptop" : "Phone"}
              </button>
            ))}
            <span className="font-mono text-[10px] text-[#71717A] ml-1">{regionCfg.currency}</span>
          </div>
          <button
            type="button"
            onClick={handleNewChat}
            className="flex items-center gap-1 rounded-full border border-white/[0.12] px-3 py-1 text-[11px] text-[#D4D4D8] hover:border-white/30 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" /> Reset
          </button>
        </div>

        <div className="rounded-3xl bg-[#111113] border border-white/[0.08] overflow-y-auto p-5 space-y-5 min-h-[420px] max-h-[60vh]">
          {historyLoading ? (
            <div className="space-y-3">
              <div className="h-14 w-2/3 rounded-2xl skeleton-shimmer" />
              <div className="h-24 w-4/5 rounded-2xl skeleton-shimmer" />
            </div>
          ) : messages.length === 0 ? (
            <div className="py-10 text-center space-y-5">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#D4FF3A] text-[#09090B]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="font-display text-lg font-bold text-[#F5F4F0]">
                  Real hardware advisor for {dm.label.toLowerCase()}
                </h3>
                <p className="text-xs text-[#9A9A9E] leading-relaxed">
                  Every reply searches live store APIs with real photos and exact URLs, then reasons using Llama 3.3 on Cloudflare Workers AI.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {PRESETS[activeDomain].map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => sendMessage(p)}
                    className="rounded-full border border-white/[0.12] bg-[#09090B] px-3.5 py-2 text-[11px] text-[#E4E4E7] hover:border-[#D4FF3A] hover:text-[#D4FF3A] transition cursor-pointer"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                <div
                  className={
                    msg.role === "user"
                      ? "max-w-[82%] rounded-2xl rounded-br-sm bg-[#F5F4F0] px-4 py-2.5 text-[13px] font-medium text-[#09090B]"
                      : "max-w-[92%] rounded-2xl rounded-bl-sm bg-[#09090B] border border-white/[0.08] px-4 py-3.5 space-y-2.5"
                  }
                >
                  {msg.role === "assistant" && (msg.searchQueries?.length || msg.modelUsed) && (
                    <div className="flex flex-wrap gap-1.5 pb-2 border-b border-white/[0.07]">
                      {msg.searchQueries && msg.searchQueries.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-0.5 font-mono text-[9px] text-[#D4FF3A]">
                          <Search className="h-2.5 w-2.5" /> {msg.searchQueries.join(", ")}
                        </span>
                      )}
                      {msg.modelUsed && (
                        <span className="rounded-full border border-white/[0.1] px-2 py-0.5 font-mono text-[9px] text-[#9A9A9E]">
                          {msg.modelUsed.replace("@cf/", "")}
                        </span>
                      )}
                    </div>
                  )}
                  {msg.role === "assistant" ? <SafeMarkdown content={msg.content} /> : <p>{msg.content}</p>}
                </div>
              </div>
            ))
          )}
          {loading && (
            <div className="inline-flex items-center gap-2 rounded-full bg-[#09090B] border border-white/[0.1] px-4 py-2.5 text-xs text-[#D4FF3A]">
              <Search className="h-3.5 w-3.5 animate-spin" /> Checking live store APIs &amp; photos…
            </div>
          )}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-end gap-2 rounded-2xl bg-[#111113] border border-white/[0.1] p-2.5"
        >
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder={`Ask about ${dm.label.toLowerCase()} (Enter to send)…`}
            className="flex-1 resize-none bg-transparent text-sm text-[#F5F4F0] placeholder:text-[#71717A] focus:outline-none px-2 py-1"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="btn-volt h-10 px-5 text-xs disabled:opacity-40 cursor-pointer shrink-0"
          >
            <Send className="h-3.5 w-3.5" /> Send
          </button>
        </form>
      </div>

      {/* Live Verified Photo Shelf Column */}
      <aside className={`space-y-3 ${compact ? "" : "xl:col-span-5 xl:sticky xl:top-20"}`}>
        <div className="flex items-center justify-between">
          <span className="mono-label text-emerald-400 flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5" /> Verified Live Photos ({latestQuotes.length})
          </span>
          <span className="font-mono text-[10px] text-[#71717A]">Exact retailer URLs</span>
        </div>

        {latestQuotes.length === 0 ? (
          <div className="rounded-3xl bg-[#111113] border border-dashed border-white/[0.12] p-8 text-center space-y-2">
            <div className="text-xs font-medium text-[#E4E4E7]">Real product cards appear here automatically</div>
            <p className="text-[11px] text-[#71717A]">
              Ask about any GPU, CPU, laptop, or phone and every verified live quote with its exact photo will populate this shelf.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-3 max-h-[68vh] overflow-y-auto pr-1">
            {latestQuotes.slice(0, 8).map((q) => {
              const cond = conditionMeta(q.condition);
              return (
                <div key={q.id} className="rounded-2xl bg-[#111113] border border-white/[0.08] p-3 flex gap-3 items-center">
                  <div className="h-16 w-16 shrink-0 rounded-xl overflow-hidden bg-[#F5F5F3] border border-white/[0.08]">
                    <img
                      src={q.imageUrl || getCategoryFallbackImage(activeDomain)}
                      alt={q.title}
                      loading="lazy"
                      className="h-full w-full object-contain p-1"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[10px] font-mono font-semibold text-white">{q.storeName}</span>
                      <span className={`rounded-full border px-1.5 py-0.5 font-mono text-[8px] ${cond.className}`}>{cond.short}</span>
                      <span className={`font-mono text-[8px] font-bold ${q.inStock ? "text-emerald-400" : "text-rose-400"}`}>
                        {q.inStock ? "IN STOCK" : "OOS"}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#D4D4D8] line-clamp-1">{q.title}</div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#F5F4F0] tabular-nums">
                        {formatMoney(q.priceLocal, q.currency)}
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="font-mono text-[9px] text-[#71717A] mr-1">{formatRelativeTime(q.verifiedAt)}</span>
                        <button
                          type="button"
                          onClick={() => addQuoteToBag(q)}
                          className="rounded-full bg-[#D4FF3A] p-1.5 text-[#09090B] hover:bg-[#E2FF6A] cursor-pointer"
                          title="Add to Bag"
                        >
                          <ShoppingBag className="h-3 w-3" />
                        </button>
                        <a
                          href={q.exactUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-full border border-white/[0.15] p-1.5 text-[#D4D4D8] hover:text-white"
                          title="Open retailer link"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </aside>
    </div>
  );
}
