"use client";

import React, { useState } from "react";
import {
  HelpCircle,
  ChevronDown,
  ShieldCheck,
  Send,
  Search,
  CheckCircle2,
  BookOpen,
} from "lucide-react";
import { useRigforgeStore } from "@/lib/store";
import { getRegionConfig } from "@/lib/regions";

const FAQS = [
  {
    q: "How does RIGFORGE isolate PC Parts, Laptops, and Mobile Phones?",
    a: "Switching the top navigation category updates activeDomain globally and filters /api/products, the Cmd/Ctrl+K search palette, the 3D WebGL backdrop, and the AI Tech Architect system context. When Mobile Phones is active, zero PC parts or laptops can appear anywhere.",
  },
  {
    q: "Is the database real on npm run dev without API keys?",
    a: "Yes. RIGFORGE runs on SQLite via Prisma ORM with curated PC, Laptop, and Phone listings across 6 global regions PLUS all 66,778 real PC part records imported from docyx/pc-part-dataset (MIT). Adding GEMINI_API_KEY, SERPAPI_KEY, or CRAWL4AI_KEY upgrades AI & pricing to live external streams.",
  },
  {
    q: "Why does the Smart Hybrid Build recommend buying PSU & SSD new?",
    a: "Power supplies and SSDs carry wear/safety risk when bought used without proof of hours or warranty. Pairing a brand-new Tier-B/A PSU and NVMe SSD with a stress-tested pre-owned GPU or CPU unlocks up to 30-40% more gaming FPS per rupee/dollar while keeping failure risk low.",
  },
  {
    q: "How do I switch from local SQLite to Supabase / PostgreSQL?",
    a: "Open prisma/schema.prisma, change provider = \"sqlite\" to provider = \"postgresql\", paste your Supabase PostgreSQL URI into DATABASE_URL, and run npx prisma db push && npx tsx prisma/seed.ts.",
  },
];

const INSPECTION_ITEMS = [
  { id: "gpu-furmark", group: "PC GPU", label: "Run FurMark + 3DMark Time Spy (15 min) — zero artifacting, hotspot delta <20°C" },
  { id: "gpu-invoice", group: "PC GPU", label: "Verify original GST/retail invoice, serial sticker match & remaining warranty" },
  { id: "ssd-smart", group: "PC Storage", label: "Check CrystalDiskInfo SMART health (>90%), TBW written & power-on hours" },
  { id: "cpu-bench", group: "PC CPU", label: "Inspect pins/pads physically + run Cinebench multi-core stability test" },
  { id: "laptop-bat", group: "Laptop", label: "Check battery wear & cycle count (powercfg /batteryreport or macOS SysInfo)" },
  { id: "laptop-screen", group: "Laptop", label: "Run dead-pixel, backlight bleed, keyboard & all-port USB/HDMI check" },
  { id: "phone-imei", group: "Phone", label: "Verify IMEI blacklist status (Sanchar Saathi in India / carrier check in US)" },
  { id: "phone-lock", group: "Phone", label: "Confirm zero iCloud Activation Lock / Google FRP lock & factory reset cleanly" },
];

export default function SupportPage() {
  const region = useRigforgeStore((s) => s.region);
  const user = useRigforgeStore((s) => s.user);
  const showToast = useRigforgeStore((s) => s.showToast);

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [lookupId, setLookupId] = useState("");
  const [foundTicket, setFoundTicket] = useState<{ ticketId: string; subject: string; status: string; category: string; createdAt: string } | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("Used-Part Inspection");
  const [orderOrStore, setOrderOrStore] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState<string | null>(null);

  const regionCfg = getRegionConfig(region);
  const doneCount = Object.values(checked).filter(Boolean).length;

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupId.trim()) return;
    const res = await fetch(`/api/support?ticketId=${encodeURIComponent(lookupId.trim())}`);
    if (res.ok) {
      const data = await res.json();
      setFoundTicket(data.ticket);
    } else {
      setFoundTicket(null);
      showToast("Ticket ID not found", "amber");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || user?.name || "",
          email: email.trim() || user?.email || "",
          category,
          region,
          orderOrStore,
          subject,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Ticket failed");
      setCreatedId(data.ticket.ticketId);
      setSubject("");
      setMessage("");
      showToast(`Ticket ${data.ticket.ticketId} logged in DB`, "emerald");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Error creating ticket", "rose");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 py-8 space-y-8">
      <div className="space-y-2 max-w-2xl">
        <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/12 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-200">
          <HelpCircle className="h-3.5 w-3.5" /> Care &amp; Support Command
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Safety Checklists, Policies &amp; Tickets</h1>
        <p className="text-sm text-slate-300">
          Protect every New or Used purchase with interactive stress-test checklists, regional store return guides, and DB-tracked support tickets.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Used-Part Checklist + FAQ */}
        <div className="xl:col-span-7 space-y-6">
          <section className="rounded-2xl glass-panel p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-amber-300" />
                <h2 className="font-display text-lg font-bold text-white">Interactive Used-Part Inspection Checklist</h2>
              </div>
              <span className="font-mono text-xs text-emerald-300">{doneCount}/{INSPECTION_ITEMS.length} verified</span>
            </div>
            <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
                style={{ width: `${(doneCount / INSPECTION_ITEMS.length) * 100}%` }}
              />
            </div>
            <div className="space-y-2">
              {INSPECTION_ITEMS.map((item) => {
                const isDone = Boolean(checked[item.id]);
                return (
                  <label
                    key={item.id}
                    className={`flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition text-xs ${
                      isDone ? "border-emerald-400/35 bg-emerald-500/[0.07]" : "border-white/[0.08] bg-black/25 hover:border-white/20"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isDone}
                      onChange={() => setChecked((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                      className="mt-0.5 accent-emerald-400"
                    />
                    <span>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-amber-300 mr-2">{item.group}</span>
                      <span className={isDone ? "line-through text-slate-400" : "text-slate-100"}>{item.label}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>

          {/* FAQ Accordion */}
          <section className="rounded-2xl glass-panel p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-white">Frequently Asked Questions</h2>
            <div className="space-y-2">
              {FAQS.map((faq, idx) => {
                const open = openFaq === idx;
                return (
                  <div key={idx} className="rounded-xl border border-white/[0.08] bg-black/25 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : idx)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-semibold text-white cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown className={`h-4 w-4 text-cyan-300 transition shrink-0 ${open ? "rotate-180" : ""}`} />
                    </button>
                    {open && (
                      <div className="border-t border-white/[0.06] px-4 py-3 text-xs text-slate-300 leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right: Ticket Form + Lookup */}
        <div className="xl:col-span-5 space-y-6">
          <section className="rounded-2xl glass-panel p-5 space-y-4">
            <h2 className="font-display text-lg font-bold text-white">Submit a Support Ticket</h2>
            {createdId && (
              <div className="rounded-xl border border-emerald-400/35 bg-emerald-500/12 p-3 flex items-center gap-2 text-xs text-emerald-100">
                <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                <span>Saved! Your Ticket Tracking ID is <strong className="font-mono text-white">{createdId}</strong></span>
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input required value={name || user?.name || ""} onChange={(e) => setName(e.target.value)} placeholder="Your Name" className="rounded-lg border border-white/[0.1] bg-black/35 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none" />
                <input required type="email" value={email || user?.email || ""} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="rounded-lg border border-white/[0.1] bg-black/35 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-lg border border-white/[0.1] bg-[#0B101C] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none">
                  <option>Used-Part Inspection</option>
                  <option>Compatibility Help</option>
                  <option>Store Price Discrepancy</option>
                  <option>Warranty / RMA Guide</option>
                </select>
                <input value={orderOrStore} onChange={(e) => setOrderOrStore(e.target.value)} placeholder="Store / Order Ref (Optional)" className="rounded-lg border border-white/[0.1] bg-black/35 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none" />
              </div>
              <input required minLength={4} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="w-full rounded-lg border border-white/[0.1] bg-black/35 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none" />
              <textarea required minLength={10} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tell us about your build, store, or question…" className="w-full rounded-lg border border-white/[0.1] bg-black/35 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none resize-none" />
              <button type="submit" disabled={submitting} className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 py-2.5 text-xs font-bold text-[#07090F] hover:bg-cyan-300 disabled:opacity-60 cursor-pointer">
                <Send className="h-3.5 w-3.5" /> {submitting ? "Submitting…" : "Create Tracked Ticket"}
              </button>
            </form>
          </section>

          <section className="rounded-2xl glass-panel p-5 space-y-3">
            <h3 className="font-display text-sm font-bold text-white">Track Ticket by ID</h3>
            <form onSubmit={handleLookup} className="flex gap-2">
              <input
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value)}
                placeholder="e.g. RF-2027-4821"
                className="flex-1 rounded-lg border border-white/[0.1] bg-black/35 px-3 py-2 font-mono text-xs text-white uppercase focus:border-cyan-400 focus:outline-none"
              />
              <button type="submit" className="flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/12 px-3 py-2 text-xs font-medium text-cyan-200 cursor-pointer">
                <Search className="h-3.5 w-3.5" /> Track
              </button>
            </form>
            {foundTicket && (
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/[0.06] p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="font-mono font-bold text-emerald-300">{foundTicket.ticketId}</span>
                  <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 font-mono text-[10px] text-emerald-200">{foundTicket.status}</span>
                </div>
                <div className="font-medium text-white">{foundTicket.subject}</div>
                <div className="text-[10px] text-slate-400">{foundTicket.category}</div>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Regional Warranty & Return Policy Guide */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-cyan-300" />
          <h2 className="font-display text-xl font-bold text-white">
            Warranty &amp; Return Policy Guide — {regionCfg.name} ({regionCfg.stores.length} Stores)
          </h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {regionCfg.stores.map((s) => (
            <div key={s.key} className="rounded-2xl glass-panel p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-white">{s.name}</h3>
                <span className={`rounded-full border px-2 py-0.5 font-mono text-[9px] ${s.type === "USED" ? "border-amber-400/35 bg-amber-500/12 text-amber-300" : "border-emerald-400/35 bg-emerald-500/12 text-emerald-300"}`}>
                  {s.type}
                </span>
              </div>
              <p className="text-[11px] text-slate-300"><strong className="text-slate-100">Returns:</strong> {s.returnPolicy}</p>
              <p className="text-[11px] text-slate-400"><strong className="text-slate-200">Warranty:</strong> {s.warrantyGuide}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
