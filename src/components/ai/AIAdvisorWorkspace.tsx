"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Sparkles,
  Send,
  ShieldCheck,
  ShoppingCart,
  ExternalLink,
  Cpu,
  Laptop,
  Smartphone,
  RotateCcw,
  Bot,
  User,
  Search,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { conditionMeta, domainMeta, formatMoney, formatRelativeTime } from "@/lib/format";
import { getRegionConfig } from "@/lib/regions";
import type { AIChatMessage, ChatVerifiedQuote, Domain } from "@/lib/types";

const PRESETS: Record<Domain, string[]> = {
  PC: [
    "I want an RTX 3060 12GB in India. What are real live prices right now and is ₹15,000 realistic?",
    "Compare RTX 4060 vs RX 6600 live prices in India for 1080p gaming",
    "Best CPU between Ryzen 5 5600, Ryzen 5 7600, and i5-12400F with live quotes",
  ],
  LAPTOP: [
    "Best gaming laptop with RTX 4050/4060 under ₹85,000 in India — honest advice",
    "Should I buy a new MacBook Air or a pre-owned creator laptop for coding?",
    "What should I inspect before buying a used gaming laptop locally?",
  ],
  PHONE: [
    "What are live prices for iPhone 15 right now and should I buy new or refurbished?",
    "Best camera phone under ₹30,000 in India — pros, cons, and IMEI safety tips",
    "Compare OnePlus 13R vs iQOO 13 for gaming and battery life",
  ],
};

function safeHref(raw: string): string | null {
  try {
    const u = new URL(raw);
    if (u.protocol === "https:" || u.protocol === "http:") return u.toString();
    return null;
  } catch {
    return null;
  }
}

/** Safe inline React markdown renderer (bold, code, links) — ZERO dangerouslySetInnerHTML */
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
            className="text-cyan-300 underline decoration-cyan-400/50 hover:text-cyan-200 inline-flex items-center gap-0.5"
          >
            {m[2]}
            <ExternalLink className="h-2.5 w-2.5 inline shrink-0" />
          </a>
        );
      } else {
        nodes.push(m[2]);
      }
    } else if (m[4]) {
      nodes.push(
        <strong key={idx++} className="font-semibold text-white">
          {m[4]}
        </strong>
      );
    } else if (m[5]) {
      nodes.push(
        <code key={idx++} className="rounded bg-white/[0.08] px-1.5 py-0.5 font-mono text-[11px] text-cyan-200">
          {m[5]}
        </code>
      );
    }
    last = regex.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

function SafeMarkdown({ content }: { content: string }) {
  const lines = content.split("\n");
  return (
    <div className="space-y-1.5 text-[13px] leading-relaxed text-slate-200">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (/^#{1,4}\s+/.test(trimmed)) {
          return (
            <h4 key={i} className="font-display text-sm font-bold text-white pt-1.5">
              {renderInline(trimmed.replace(/^#{1,4}\s+/, ""))}
            </h4>
          );
        }
        if (/^[-*+]\s+/.test(trimmed)) {
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1.5 w-1.5 rounded-full bg-cyan-400 shrink-0" />
              <span>{renderInline(trimmed.replace(/^[-*+]\s+/, ""))}</span>
            </div>
          );
        }
        if (/^\d+\.\s+/.test(trimmed)) {
          const num = trimmed.match(/^(\d+\.)\s+/)?.[1];
          return (
            <div key={i} className="flex items-start gap-2 pl-1">
              <span className="font-mono text-[11px] text-cyan-300 shrink-0 mt-0.5">{num}</span>
              <span>{renderInline(trimmed.replace(/^\d+\.\s+/, ""))}</span>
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
  const DomainIcon = activeDomain === "PC" ? Cpu : activeDomain === "LAPTOP" ? Laptop : Smartphone;

  // Load persistent D1 history for current domain session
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

    const tempUserMsg: AIChatMessage = {
      id: `tmp_${Date.now()}`,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setLoading(true);

    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          domain: activeDomain,
          region,
          sessionId: sid,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI request failed");

      const assistantMsg: AIChatMessage = {
        id: `ai_${Date.now()}`,
        role: "assistant",
        content: data.reply,
        modelUsed: data.modelUsed,
        searchQueries: data.searchQueries ?? [],
        verifiedListings: data.verifiedListings ?? [],
        webSources: data.webSources ?? [],
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not reach AI backend", "rose");
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: "assistant",
          content: `I hit a temporary backend error: ${err instanceof Error ? err.message : "please try again in a moment"}.`,
          createdAt: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleNewChat = () => {
    const fresh = `rf_${activeDomain.toLowerCase()}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
    if (typeof window !== "undefined") {
      window.localStorage.setItem(`rigforge_chat_sid_${activeDomain}`, fresh);
    }
    setSessionId(fresh);
    setMessages([]);
    showToast("Started a fresh persistent chat session", "cyan");
  };

  const addVerifiedQuoteToCart = (q: ChatVerifiedQuote) => {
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
        deliveryLabel: q.inStock ? "Live Verified Quote" : "Check Stock on Store",
        paymentMethods: ["UPI", "CARD"],
        url: q.exactUrl,
        sellerRating: 4.6,
        verified: true,
        verifiedAt: q.verifiedAt,
        source: q.source,
      },
    ]);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Live engine status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.09] bg-white/[0.03] px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <DomainIcon className="h-4 w-4" style={{ color: dm.accent }} />
          <span className="text-slate-200 font-medium">
            Isolated to <strong className="text-white">{dm.label}</strong>
          </span>
          <span className="text-slate-500">·</span>
          <span className="font-mono text-[11px] text-cyan-300">
            {regionCfg.name} ({regionCfg.currency})
          </span>
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-2 py-0.5 font-mono text-[9px] text-emerald-300">
            <ShieldCheck className="h-2.5 w-2.5" /> Live Store APIs + Workers AI + D1
          </span>
        </div>
        <button
          type="button"
          onClick={handleNewChat}
          className="flex items-center gap-1 rounded-lg border border-white/[0.12] px-2.5 py-1 text-[11px] text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200 cursor-pointer"
        >
          <RotateCcw className="h-3 w-3" /> New Chat
        </button>
      </div>

      {/* Chat thread */}
      <div
        className={`rounded-2xl glass-panel border border-white/[0.09] overflow-y-auto p-4 space-y-4 ${
          compact ? "min-h-[340px] max-h-[55vh]" : "min-h-[420px] max-h-[62vh]"
        }`}
      >
        {historyLoading ? (
          <div className="space-y-3">
            <div className="h-14 w-3/4 rounded-xl skeleton-shimmer" />
            <div className="h-24 w-5/6 rounded-xl skeleton-shimmer" />
          </div>
        ) : messages.length === 0 ? (
          <div className="py-6 space-y-4 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-500/15 text-cyan-300">
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="space-y-1 max-w-lg mx-auto">
              <h3 className="font-display text-base font-bold text-white">
                Ask anything about {dm.label.toLowerCase()} — I check live prices before replying
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Every reply runs a live check against crawl-friendly store APIs (EliteHubs, PrimeABGB &amp; GameLoot in India, plus SerpApi/Gemini when configured), saves history permanently in Cloudflare D1, and refuses to invent fake ₹15,000 deals.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              {PRESETS[activeDomain].map((p, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => sendMessage(p)}
                  className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-left text-[11px] text-slate-200 hover:border-cyan-400/45 hover:text-cyan-200 transition cursor-pointer max-w-xs"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {msg.role === "assistant" && (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-500/15 text-cyan-300 mt-0.5">
                  <Bot className="h-4 w-4" />
                </span>
              )}

              <div
                className={`space-y-3 max-w-[88%] ${
                  msg.role === "user"
                    ? "rounded-2xl rounded-tr-sm border border-cyan-400/35 bg-cyan-500/15 px-4 py-3 text-[13px] text-white"
                    : "rounded-2xl rounded-tl-sm border border-white/[0.09] bg-black/35 px-4 py-3.5"
                }`}
              >
                {msg.role === "assistant" && (msg.searchQueries?.length || msg.modelUsed) && (
                  <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-white/[0.07]">
                    {msg.searchQueries && msg.searchQueries.length > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-2 py-0.5 font-mono text-[9px] text-cyan-200">
                        <Search className="h-2.5 w-2.5" /> Checked: {msg.searchQueries.join(", ")}
                      </span>
                    )}
                    {msg.modelUsed && (
                      <span className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 font-mono text-[9px] text-slate-400">
                        {msg.modelUsed.replace("@cf/", "")}
                      </span>
                    )}
                  </div>
                )}

                {msg.role === "assistant" ? (
                  <SafeMarkdown content={msg.content} />
                ) : (
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                )}

                {/* Grounded Verified Live Source Cards */}
                {msg.role === "assistant" && msg.verifiedListings && msg.verifiedListings.length > 0 && (
                  <div className="pt-2.5 border-t border-white/[0.08] space-y-2">
                    <div className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.15em] text-emerald-300">
                      <ShieldCheck className="h-3 w-3" /> Verified Live Listings Used ({msg.verifiedListings.length})
                    </div>
                    <div className={`grid gap-2 ${compact ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2"}`}>
                      {msg.verifiedListings.slice(0, 6).map((q) => {
                        const cond = conditionMeta(q.condition);
                        return (
                          <div
                            key={q.id}
                            className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-2.5 flex items-start justify-between gap-2 text-[11px]"
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="font-semibold text-white">{q.storeName}</span>
                                <span className={`rounded-full border px-1.5 py-0.5 font-mono text-[8px] ${cond.className}`}>
                                  {cond.short}
                                </span>
                                <span
                                  className={`rounded-full px-1.5 py-0.5 font-mono text-[8px] font-bold ${
                                    q.inStock ? "bg-emerald-400/90 text-[#07090F]" : "bg-rose-500/20 text-rose-300"
                                  }`}
                                >
                                  {q.inStock ? "In Stock" : "OOS"}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-300 line-clamp-2">{q.title}</div>
                              <div className="font-mono text-[9px] text-slate-500">
                                {formatRelativeTime(q.verifiedAt)} · {q.source}
                              </div>
                            </div>

                            <div className="text-right shrink-0 space-y-1.5">
                              <div className="font-mono text-xs font-bold text-white">
                                {formatMoney(q.priceLocal, q.currency)}
                              </div>
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  type="button"
                                  onClick={() => addVerifiedQuoteToCart(q)}
                                  title="Add verified quote to cart"
                                  className="rounded bg-cyan-400/20 border border-cyan-400/35 px-1.5 py-1 text-[9px] font-semibold text-cyan-200 hover:bg-cyan-400/30 cursor-pointer"
                                >
                                  <ShoppingCart className="h-2.5 w-2.5" />
                                </button>
                                <a
                                  href={q.exactUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="rounded border border-emerald-400/35 bg-emerald-500/10 px-1.5 py-1 text-[9px] text-emerald-200 hover:bg-emerald-500/20 flex items-center gap-0.5"
                                >
                                  Link <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {msg.role === "assistant" && msg.webSources && msg.webSources.length > 0 && (
                  <div className="pt-2 border-t border-white/[0.06] flex flex-wrap gap-1.5">
                    {msg.webSources.slice(0, 4).map((w, i) => (
                      <a
                        key={i}
                        href={w.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full border border-white/[0.1] bg-white/[0.04] px-2 py-0.5 text-[9px] text-cyan-200 hover:border-cyan-400/40"
                      >
                        {w.title.slice(0, 32)}
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {msg.role === "user" && (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/[0.14] bg-white/[0.07] text-slate-200 mt-0.5">
                  <User className="h-4 w-4" />
                </span>
              )}
            </div>
          ))
        )}

        {loading && (
          <div className="flex gap-3 items-start">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-cyan-400/35 bg-cyan-500/15 text-cyan-300">
              <Sparkles className="h-4 w-4 animate-pulse" />
            </span>
            <div className="rounded-2xl rounded-tl-sm border border-cyan-400/25 bg-cyan-500/[0.08] px-4 py-3 text-xs text-cyan-200 space-y-1">
              <div className="flex items-center gap-2 font-medium">
                <Search className="h-3.5 w-3.5 animate-spin" /> Checking live store APIs &amp; reasoning with Workers AI…
              </div>
              <div className="text-[10px] text-slate-400">
                Pulling real prices with exact URLs from D1 / EliteHubs / PrimeABGB / GameLoot
              </div>
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="rounded-2xl glass-panel p-3 space-y-2.5"
      >
        <div className="flex items-end gap-2">
          <textarea
            rows={compact ? 2 : 2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendMessage();
              }
            }}
            placeholder={`Ask a question or follow-up about ${dm.label.toLowerCase()}… (Enter to send)`}
            className="flex-1 resize-none bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none px-1.5 py-1"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="flex items-center gap-1.5 rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-bold text-[#07090F] shadow-[0_0_20px_rgba(0,229,255,0.24)] hover:bg-cyan-300 disabled:opacity-50 cursor-pointer shrink-0"
          >
            <Send className="h-3.5 w-3.5" />
            {loading ? "Thinking…" : "Send"}
          </button>
        </div>

        {messages.length > 0 && (
          <div className="flex flex-wrap gap-1.5 border-t border-white/[0.06] pt-2">
            <span className="font-mono text-[9px] text-slate-500 self-center mr-1">Follow-up:</span>
            {[
              "What if I buy used instead — what should I test?",
              "Compare the best option against one tier higher",
              "Which store link above is actually in stock?",
            ].map((chip, i) => (
              <button
                key={i}
                type="button"
                onClick={() => sendMessage(chip)}
                className="rounded-full border border-white/[0.09] bg-white/[0.03] px-2.5 py-1 text-[10px] text-slate-300 hover:border-cyan-400/40 hover:text-cyan-200 cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
        )}
      </form>
    </div>
  );
}
