"use client";

import React, { useEffect, useRef, useState } from "react";
import { Search, X, ExternalLink, Database, ArrowRight } from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { categoryLabel, conditionMeta, domainMeta, formatMoney } from "@/lib/format";
import { getRegionConfig } from "@/lib/regions";
import type { ProductDTO } from "@/lib/types";

interface DatasetMatch {
  id: number;
  name: string;
  brand: string;
  category: string;
  sourceFile: string;
  priceUsd: number | null;
}

export function CommandPalette() {
  const open = useRigforgeStore((s) => s.commandOpen);
  const setOpen = useRigforgeStore((s) => s.setCommandOpen);
  const activeDomain = useRigforgeStore((s) => s.activeDomain);
  const region = useRigforgeStore((s) => s.region);
  const setCompareProduct = useRigforgeStore((s) => s.setCompareProduct);
  const addToCart = useRigforgeStore((s) => s.addToCart);

  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ProductDTO[]>([]);
  const [datasetMatches, setDatasetMatches] = useState<DatasetMatch[]>([]);
  const [datasetTotal, setDatasetTotal] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      window.setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery("");
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      setLoading(true);
      const sp = new URLSearchParams({
        domain: activeDomain,
        region,
        limit: "12",
        includeDataset: activeDomain === "PC" ? "1" : "0",
      });
      if (query.trim()) sp.set("q", query.trim());

      fetch(`/api/products?${sp.toString()}`)
        .then((r) => r.json())
        .then((d) => {
          setResults(d.products ?? []);
          setDatasetMatches(d.datasetMatches ?? []);
          setDatasetTotal(d.datasetTotal ?? 0);
        })
        .catch(() => {
          setResults([]);
          setDatasetMatches([]);
        })
        .finally(() => setLoading(false));
    }, 180);

    return () => window.clearTimeout(timer);
  }, [open, query, activeDomain, region]);

  if (!open) return null;

  const dm = domainMeta(activeDomain);
  const regionCfg = getRegionConfig(region);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 backdrop-blur-sm p-4 pt-20"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Global Category-Isolated Search"
    >
      <div
        className="w-full max-w-2xl rounded-2xl glass-panel border border-white/[0.14] overflow-hidden shadow-[0_32px_90px_rgba(0,0,0,0.75)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header / Input */}
        <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
          <Search className="h-4 w-4 text-cyan-300 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ONLY ${dm.label} (${regionCfg.name})…`}
            className="flex-1 bg-transparent text-sm text-white placeholder:text-slate-500 focus:outline-none"
          />
          <span className="rounded-full border border-white/[0.12] bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] text-cyan-200 whitespace-nowrap">
            {dm.short.toUpperCase()} ONLY
          </span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-[65vh] overflow-y-auto p-2">
          {loading ? (
            <div className="space-y-2 p-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-14 rounded-xl skeleton-shimmer" />
              ))}
            </div>
          ) : results.length === 0 && datasetMatches.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No {dm.label.toLowerCase()} matched &ldquo;{query}&rdquo;.
              <span className="block mt-1 text-xs text-slate-500">
                Strict isolation is active — switch the top category pill to search another domain.
              </span>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="px-2.5 py-1.5 text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 flex items-center justify-between">
                <span>Curated {dm.label} ({results.length})</span>
                {activeDomain === "PC" && datasetTotal > 0 && (
                  <span className="text-cyan-300/80">{datasetTotal.toLocaleString()} indexed open-dataset parts</span>
                )}
              </div>

              {results.map((p) => {
                const best = p.bestOverallListing;
                const cond = best ? conditionMeta(best.condition) : null;
                return (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 hover:bg-white/[0.06] transition group"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        setCompareProduct(p);
                      }}
                      className="flex-1 text-left cursor-pointer min-w-0"
                    >
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium text-white group-hover:text-cyan-200 transition">
                          {p.name}
                        </span>
                        <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-slate-300 shrink-0">
                          {categoryLabel(p.category)}
                        </span>
                        {cond && (
                          <span className={`rounded-full border px-1.5 py-0.5 font-mono text-[9px] shrink-0 ${cond.className}`}>
                            {cond.short}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">
                        {best?.storeName ?? "Regional stores"} · {p.brand} · Score {p.performanceScore}/100
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-xs font-semibold text-white">
                        {best?.verified && best.priceLocal !== null
                          ? formatMoney(best.priceLocal, best.currency)
                          : p.refMsrpLocal
                            ? `~${formatMoney(p.refMsrpLocal, p.refCurrency ?? regionCfg.currency)} ref.`
                            : "Verify"}
                      </span>
                      <button
                        type="button"
                        onClick={() => (best ? addToCart(p, best) : setCompareProduct(p))}
                        className="rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/22 cursor-pointer"
                      >
                        {best?.verified ? "+ Cart" : "Check"}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpen(false);
                          setCompareProduct(p);
                        }}
                        className="text-slate-500 hover:text-cyan-300 cursor-pointer"
                        aria-label={`Compare stores for ${p.name}`}
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Real 66,778+ docyx open-dataset matches (ONLY in PC mode) */}
              {activeDomain === "PC" && datasetMatches.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/[0.08]">
                  <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-[0.16em] text-amber-300/90 flex items-center gap-1.5">
                    <Database className="h-3 w-3" />
                    Open Dataset Archive Matches ({datasetMatches.length} shown)
                  </div>
                  {datasetMatches.slice(0, 10).map((ds) => {
                    const searchLink =
                      regionCfg.stores.find((s) => s.domains.includes("PC"))?.searchUrl(ds.name) ?? "#";
                    return (
                      <div
                        key={ds.id}
                        className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs hover:bg-white/[0.04]"
                      >
                        <div className="min-w-0">
                          <div className="text-slate-200 truncate">{ds.name}</div>
                          <div className="text-[10px] font-mono text-slate-500">
                            {categoryLabel(ds.category)} · {ds.sourceFile}
                            {ds.priceUsd ? ` · ref $${ds.priceUsd.toFixed(0)}` : ""}
                          </div>
                        </div>
                        <a
                          href={searchLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 rounded-lg border border-white/[0.1] px-2 py-1 text-[10px] text-cyan-200 hover:border-cyan-400/40 shrink-0"
                        >
                          Find in {regionCfg.code} <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.07] bg-black/25 px-4 py-2 text-[10px] font-mono text-slate-500">
          <span>Click any item to compare all regional New &amp; Used stores</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
}
