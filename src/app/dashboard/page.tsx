"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  Copy,
  Trash2,
  Download,
  Bell,
  Share2,
  Wrench,
  Plus,
  CheckCircle2,
  User,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { formatMoney } from "@/lib/format";
import { getRegionConfig } from "@/lib/regions";

interface SavedBuildRecord {
  id: string;
  shareCode: string;
  name: string;
  domain: string;
  region: string;
  mode: string;
  items: Array<{ slot?: string; productId?: string; name?: string; condition?: string; storeName?: string; priceLocal?: number }>;
  totalPriceLocal: number;
  currency: string;
  estimatedWattage: number;
  notes?: string | null;
  updatedAt: string;
}

interface PriceAlertRecord {
  id: string;
  productName: string;
  domain: string;
  region: string;
  currency: string;
  targetPrice: number;
  currentPrice: number | null;
  condition: string;
  email: string;
  status: string;
}

export default function DashboardPage() {
  const user = useRigforgeStore((s) => s.user);
  const region = useRigforgeStore((s) => s.region);
  const activeDomain = useRigforgeStore((s) => s.activeDomain);
  const setAuthModalOpen = useRigforgeStore((s) => s.setAuthModalOpen);
  const showToast = useRigforgeStore((s) => s.showToast);

  const [builds, setBuilds] = useState<SavedBuildRecord[]>([]);
  const [alerts, setAlerts] = useState<PriceAlertRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Quick Price Alert form
  const [prodName, setProdName] = useState("");
  const [target, setTarget] = useState("");
  const [alertEmail, setAlertEmail] = useState("");
  const [alertCond, setAlertCond] = useState<"ANY" | "NEW" | "USED" | "REFURBISHED">("ANY");

  const regionCfg = getRegionConfig(region);

  const loadData = async () => {
    setLoading(true);
    try {
      const [bRes, aRes] = await Promise.all([fetch("/api/builds"), fetch("/api/alerts")]);
      const bData = await bRes.json();
      const aData = await aRes.json();
      setBuilds(bData.builds ?? []);
      setAlerts(aData.alerts ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const cloneBuild = async (id: string) => {
    const res = await fetch(`/api/builds/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "clone" }),
    });
    if (res.ok) {
      showToast("Build cloned!", "emerald");
      loadData();
    }
  };

  const deleteBuild = async (id: string) => {
    const res = await fetch(`/api/builds/${id}`, { method: "DELETE" });
    if (res.ok) {
      setBuilds((prev) => prev.filter((b) => b.id !== id));
      showToast("Build deleted", "cyan");
    }
  };

  const exportBuild = (b: SavedBuildRecord, fmt: "json" | "csv" | "md") => {
    let content = "";
    let ext = fmt;
    if (fmt === "json") {
      content = JSON.stringify(b, null, 2);
    } else if (fmt === "csv") {
      const header = "Slot,Part,Condition,Store,Price\n";
      content = header + b.items.map((it) => `"${it.slot ?? ""}","${(it.name ?? "").replace(/"/g, '""')}","${it.condition ?? ""}","${it.storeName ?? ""}",${it.priceLocal ?? 0}`).join("\n");
    } else {
      ext = "md";
      content = `# ${b.name}\nShare Code: \`${b.shareCode}\` | Total: ${formatMoney(b.totalPriceLocal, b.currency)}\n\n` + b.items.map((it) => `- **${it.slot ?? "item"}**: ${it.name} (${it.condition}) — ${it.storeName ?? ""} (${formatMoney(it.priceLocal ?? 0, b.currency)})`).join("\n");
    }
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${b.shareCode.toLowerCase()}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Exported ${b.shareCode}.${ext}`, "emerald");
  };

  const copyShareLink = (code: string) => {
    const url = `${window.location.origin}/builder?share=${encodeURIComponent(code)}`;
    navigator.clipboard.writeText(url);
    showToast(`Share link copied (${code})`, "cyan");
  };

  const createAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productName: prodName.trim(),
        domain: activeDomain,
        region,
        currency: regionCfg.currency,
        targetPrice: Number(target),
        lastVerifiedPrice: null,
        condition: alertCond,
        email: alertEmail.trim() || user?.email || "",
      }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast("Price alert created!", "emerald");
      setProdName("");
      setTarget("");
      loadData();
    } else {
      showToast(data.error || "Could not create alert", "rose");
    }
  };

  const deleteAlert = async (id: string) => {
    const res = await fetch(`/api/alerts/${id}`, { method: "DELETE" });
    if (res.ok) {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
      showToast("Alert removed", "cyan");
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-500/12 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-emerald-200">
            <LayoutDashboard className="h-3.5 w-3.5" /> Saved Builds &amp; Price Alerts
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Your Hardware Dashboard</h1>
          <p className="text-sm text-slate-300">
            Save, clone, share, and export builds as JSON / CSV / Markdown — plus track target price drops stored in the database.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!user && (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="flex items-center gap-2 rounded-xl border border-cyan-400/35 bg-cyan-500/12 px-4 py-2.5 text-xs font-semibold text-cyan-200 cursor-pointer hover:bg-cyan-500/20"
            >
              <User className="h-3.5 w-3.5" /> Sign In (Sync Account)
            </button>
          )}
          <Link href="/builder" className="flex items-center gap-2 rounded-xl bg-cyan-400 px-4 py-2.5 text-xs font-bold text-[#07090F] hover:bg-cyan-300">
            <Plus className="h-3.5 w-3.5" /> New Build
          </Link>
        </div>
      </div>

      {/* Saved Builds */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-white">Saved Builds ({builds.length})</h2>
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="h-48 rounded-2xl skeleton-shimmer" />
            <div className="h-48 rounded-2xl skeleton-shimmer" />
          </div>
        ) : builds.length === 0 ? (
          <div className="rounded-2xl glass-panel p-8 text-center space-y-3">
            <Wrench className="mx-auto h-9 w-9 text-slate-600" />
            <div className="text-sm font-medium text-white">No saved builds yet</div>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Create a rig in the PC Builder and click Save Build — or sign in with the seeded account (<code className="text-cyan-300">demo@rigforge.gg</code> / <code className="text-cyan-300">rigforge2027</code>) to view pre-seeded samples.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {builds.map((b) => (
              <div key={b.id} className="rounded-2xl glass-panel p-5 space-y-3.5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-base font-bold text-white">{b.name}</h3>
                      <span className="rounded bg-cyan-500/15 border border-cyan-400/30 px-2 py-0.5 font-mono text-[10px] text-cyan-200">
                        {b.shareCode}
                      </span>
                      <span className="rounded-full border border-white/[0.12] px-2 py-0.5 font-mono text-[9px] uppercase text-slate-300">
                        {b.mode}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 mt-1">
                      {b.items.length} parts · ~{b.estimatedWattage}W · {b.region}
                    </div>
                  </div>
                  <div className="font-mono text-lg font-bold text-white">
                    {formatMoney(b.totalPriceLocal, b.currency)}
                  </div>
                </div>

                {b.notes && <p className="text-xs text-slate-400">{b.notes}</p>}

                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-white/[0.07]">
                  <Link
                    href={`/builder?share=${encodeURIComponent(b.shareCode)}`}
                    className="flex items-center gap-1 rounded-lg bg-cyan-400 px-3 py-1.5 text-[11px] font-bold text-[#07090F] hover:bg-cyan-300"
                  >
                    <Wrench className="h-3 w-3" /> Load
                  </Link>
                  <button type="button" onClick={() => copyShareLink(b.shareCode)} className="flex items-center gap-1 rounded-lg border border-white/[0.12] px-2.5 py-1.5 text-[11px] text-slate-200 hover:border-cyan-400/40 cursor-pointer">
                    <Share2 className="h-3 w-3" /> Share
                  </button>
                  <button type="button" onClick={() => cloneBuild(b.id)} className="flex items-center gap-1 rounded-lg border border-white/[0.12] px-2.5 py-1.5 text-[11px] text-slate-200 hover:border-cyan-400/40 cursor-pointer">
                    <Copy className="h-3 w-3" /> Clone
                  </button>
                  {(["json", "csv", "md"] as const).map((fmt) => (
                    <button key={fmt} type="button" onClick={() => exportBuild(b, fmt)} className="flex items-center gap-1 rounded-lg border border-white/[0.1] px-2 py-1.5 font-mono text-[10px] uppercase text-slate-300 hover:text-white cursor-pointer">
                      <Download className="h-2.5 w-2.5" /> {fmt}
                    </button>
                  ))}
                  <button type="button" onClick={() => deleteBuild(b.id)} className="ml-auto rounded-lg p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer" aria-label="Delete build">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Price Alerts */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 space-y-3">
          <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
            <Bell className="h-5 w-5 text-amber-300" /> Active Price Alerts ({alerts.length})
          </h2>
          {alerts.length === 0 ? (
            <div className="rounded-2xl glass-panel p-6 text-xs text-slate-400">
              No price alerts yet. Create one on the right or click &ldquo;Alert&rdquo; inside any product&rsquo;s Store Comparison Drawer.
            </div>
          ) : (
            <div className="space-y-2.5">
              {alerts.map((a) => (
                <div key={a.id} className="rounded-xl glass-panel p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-white">{a.productName}</span>
                      <span className="rounded-full border border-amber-400/35 bg-amber-500/12 px-2 py-0.5 font-mono text-[9px] text-amber-300">
                        {a.condition}
                      </span>
                      <span className={`rounded-full px-2 py-0.5 font-mono text-[9px] font-bold ${a.status === "TRIGGERED" ? "bg-emerald-400 text-[#07090F]" : "bg-white/[0.08] text-cyan-200"}`}>
                        {a.status}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-400 mt-0.5">
                      {a.email} · {a.region} · Target {formatMoney(a.targetPrice, a.currency)}
                      {a.currentPrice !== null ? ` (Last Verified ${formatMoney(a.currentPrice, a.currency)})` : " (Awaiting live quote)"}
                    </div>
                  </div>
                  <button type="button" onClick={() => deleteAlert(a.id)} className="text-slate-500 hover:text-rose-400 p-1 cursor-pointer" aria-label="Delete alert">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={createAlert} className="xl:col-span-5 rounded-2xl glass-panel p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Set New Target Price Alert
          </div>
          <input
            required
            value={prodName}
            onChange={(e) => setProdName(e.target.value)}
            placeholder="Product name (e.g. RTX 5070 12GB or Pixel 9 Pro)"
            className="w-full rounded-lg border border-white/[0.1] bg-black/35 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              required
              type="number"
              min={1}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder={`Target (${regionCfg.currency})`}
              className="rounded-lg border border-white/[0.1] bg-black/35 px-3 py-2 font-mono text-xs text-white focus:border-cyan-400 focus:outline-none"
            />
            <select
              value={alertCond}
              onChange={(e) => setAlertCond(e.target.value as typeof alertCond)}
              className="rounded-lg border border-white/[0.1] bg-[#0B101C] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
            >
              <option value="ANY">Any Condition</option>
              <option value="NEW">Brand New</option>
              <option value="USED">Used / Pre-Owned</option>
              <option value="REFURBISHED">Refurbished</option>
            </select>
          </div>
          <input
            required
            type="email"
            value={alertEmail || user?.email || ""}
            onChange={(e) => setAlertEmail(e.target.value)}
            placeholder="Alert email address"
            className="w-full rounded-lg border border-white/[0.1] bg-black/35 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
          />
          <button type="submit" className="w-full rounded-xl bg-amber-400 py-2.5 text-xs font-bold text-[#07090F] hover:bg-amber-300 cursor-pointer">
            Create Persistent Alert (D1)
          </button>
        </form>
      </section>
    </div>
  );
}
