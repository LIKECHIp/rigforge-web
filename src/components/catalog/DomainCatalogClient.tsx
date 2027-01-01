"use client";

import React, { useEffect, useState } from "react";
import { Search, SlidersHorizontal, Sparkles, ShieldCheck, Laptop, Smartphone } from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { getRegionConfig } from "@/lib/regions";
import { LAPTOP_CATEGORIES, PHONE_CATEGORIES, type ProductDTO } from "@/lib/types";
import { ProductCard } from "./ProductCard";

interface DomainCatalogClientProps {
  domain: "LAPTOP" | "PHONE";
  title: string;
  subtitle: string;
}

export function DomainCatalogClient({ domain, title, subtitle }: DomainCatalogClientProps) {
  const region = useRigforgeStore((s) => s.region);
  const setActiveDomain = useRigforgeStore((s) => s.setActiveDomain);
  const setAiDrawerOpen = useRigforgeStore((s) => s.setAiDrawerOpen);

  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("all");
  const [condition, setCondition] = useState<"ALL" | "NEW" | "USED" | "REFURBISHED">("ALL");
  const [sort, setSort] = useState<"featured" | "price_asc" | "price_desc" | "rating" | "performance">("featured");
  const [maxPrice, setMaxPrice] = useState("");
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [brands, setBrands] = useState<string[]>([]);

  useEffect(() => {
    setActiveDomain(domain);
  }, [domain, setActiveDomain]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setLoading(true);
      const sp = new URLSearchParams({
        domain,
        region,
        category,
        brand,
        condition,
        sort,
      });
      if (search.trim()) sp.set("q", search.trim());
      if (maxPrice && Number(maxPrice) > 0) sp.set("maxPrice", maxPrice);

      fetch(`/api/products?${sp.toString()}`)
        .then((r) => r.json())
        .then((d) => {
          setProducts(d.products ?? []);
          if (brand === "all" && Array.isArray(d.brands)) setBrands(d.brands);
        })
        .catch(() => setProducts([]))
        .finally(() => setLoading(false));
    }, 150);

    return () => window.clearTimeout(timer);
  }, [domain, region, category, search, brand, condition, sort, maxPrice]);

  const categories = domain === "LAPTOP" ? LAPTOP_CATEGORIES : PHONE_CATEGORIES;
  const regionCfg = getRegionConfig(region);
  const Icon = domain === "LAPTOP" ? Laptop : Smartphone;
  const accentText = domain === "LAPTOP" ? "text-amber-300" : "text-emerald-300";
  const accentBg = domain === "LAPTOP" ? "bg-amber-400/18 border-amber-400/40 text-amber-200" : "bg-emerald-400/18 border-emerald-400/40 text-emerald-200";

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] ${accentBg}`}>
            <Icon className="h-3.5 w-3.5" />
            100% Isolated · Zero {domain === "LAPTOP" ? "PC Parts or Phones" : "PC Parts or Laptops"}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">{title}</h1>
          <p className="text-sm text-slate-300">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setAiDrawerOpen(true)}
          className="flex items-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/12 px-4 py-2.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20 cursor-pointer"
        >
          <Sparkles className="h-4 w-4" /> Ask AI {domain === "LAPTOP" ? "Laptop" : "Phone"} Advisor
        </button>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat.key}
            type="button"
            onClick={() => setCategory(cat.key)}
            className={`rounded-full border px-4 py-1.5 text-xs font-medium transition cursor-pointer ${
              category === cat.key
                ? accentBg
                : "border-white/[0.09] bg-white/[0.03] text-slate-300 hover:border-white/25 hover:text-white"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-2xl glass-panel p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        <div className="relative xl:col-span-2">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${domain === "LAPTOP" ? "MacBook, Legion, Zephyrus, OLED…" : "iPhone, S25, Pixel, OnePlus, 200MP…"}`}
            className="w-full rounded-xl border border-white/[0.1] bg-black/35 pl-9 pr-3 py-2.5 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <select
          value={brand}
          onChange={(e) => setBrand(e.target.value)}
          aria-label="Filter by brand"
          className="rounded-xl border border-white/[0.1] bg-[#0B101C] px-3 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
        >
          <option value="all">All Brands</option>
          {brands.map((b) => (
            <option key={b} value={b}>{b}</option>
          ))}
        </select>

        <select
          value={condition}
          onChange={(e) => setCondition(e.target.value as typeof condition)}
          aria-label="Filter by condition"
          className="rounded-xl border border-white/[0.1] bg-[#0B101C] px-3 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
        >
          <option value="ALL">All Conditions (New + Used)</option>
          <option value="NEW">Brand New Only</option>
          <option value="USED">Used / Pre-Owned</option>
          <option value="REFURBISHED">Certified Refurbished</option>
        </select>

        <div className="flex gap-2">
          <input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            placeholder={`Max ${regionCfg.symbol.trim()}`}
            className="w-28 rounded-xl border border-white/[0.1] bg-black/35 px-2.5 py-2.5 font-mono text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            aria-label="Sort results"
            className="flex-1 rounded-xl border border-white/[0.1] bg-[#0B101C] px-2.5 py-2.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
          >
            <option value="featured">Featured</option>
            <option value="price_asc">Price: Low</option>
            <option value="price_desc">Price: High</option>
            <option value="performance">Performance</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>
      </div>

      {/* Results meta */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
        <span className="flex items-center gap-1.5 font-mono">
          <SlidersHorizontal className={`h-3.5 w-3.5 ${accentText}`} />
          Showing <strong className="text-white">{products.length}</strong> {domain === "LAPTOP" ? "laptops" : "smartphones"} in {regionCfg.name} ({regionCfg.currency})
        </span>
        <span className="flex items-center gap-1.5 text-[11px] text-emerald-300/90">
          <ShieldCheck className="h-3.5 w-3.5" />
          Live verified quotes shown with timestamps · Direct search links when unverified
        </span>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <div key={i} className="h-80 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-2xl glass-panel p-12 text-center space-y-3">
          <div className="text-base font-semibold text-white">No matching {domain === "LAPTOP" ? "laptops" : "phones"} found</div>
          <p className="text-xs text-slate-400">Try clearing your brand filter, raising the max budget, or resetting search.</p>
          <button
            type="button"
            onClick={() => { setCategory("all"); setSearch(""); setBrand("all"); setCondition("ALL"); setMaxPrice(""); }}
            className="rounded-xl border border-cyan-400/35 bg-cyan-500/12 px-4 py-2 text-xs font-medium text-cyan-200 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
