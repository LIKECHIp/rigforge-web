"use client";

import React, { useState } from "react";
import Link from "next/link";
import { X, HelpCircle, Send, CheckCircle2, ArrowRight, ShieldCheck } from "lucide-react";
import { useRigforgeStore } from "@/lib/store";

export function SupportModal() {
  const open = useRigforgeStore((s) => s.supportModalOpen);
  const setOpen = useRigforgeStore((s) => s.setSupportModalOpen);
  const region = useRigforgeStore((s) => s.region);
  const user = useRigforgeStore((s) => s.user);
  const showToast = useRigforgeStore((s) => s.showToast);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [category, setCategory] = useState("Compatibility Help");
  const [orderOrStore, setOrderOrStore] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createdTicketId, setCreatedTicketId] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim() || user?.name || "Guest Builder",
          email: email.trim() || user?.email || "",
          category,
          region,
          orderOrStore,
          subject,
          message,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create ticket");
      setCreatedTicketId(data.ticket.ticketId);
      showToast(`Support ticket ${data.ticket.ticketId} created`, "emerald");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Ticket failed", "rose");
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setOpen(false);
    setCreatedTicketId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="Care & Support Modal"
    >
      <div
        className="w-full max-w-lg rounded-2xl glass-panel border border-white/[0.14] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-2">
            <HelpCircle className="h-5 w-5 text-cyan-300" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">Care &amp; Support</h2>
              <p className="text-[11px] text-slate-400">Open a tracked ticket or visit the full Help Center</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
            aria-label="Close support modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">
          {createdTicketId ? (
            <div className="space-y-4 text-center py-4">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
              <div>
                <div className="font-display text-lg font-bold text-white">Ticket Logged Successfully</div>
                <p className="mt-1 text-xs text-slate-400">Save your tracking ID to check updates anytime in /support:</p>
                <div className="mt-3 inline-block rounded-xl border border-emerald-400/35 bg-emerald-500/12 px-5 py-2 font-mono text-lg font-bold tracking-wider text-emerald-300">
                  {createdTicketId}
                </div>
              </div>
              <div className="flex justify-center gap-2 pt-2">
                <Link
                  href="/support"
                  onClick={handleClose}
                  className="rounded-lg bg-cyan-400 px-4 py-2 text-xs font-bold text-[#07090F] hover:bg-cyan-300"
                >
                  Open Support Center
                </Link>
                <button
                  type="button"
                  onClick={handleClose}
                  className="rounded-lg border border-white/[0.12] px-4 py-2 text-xs text-slate-300 hover:text-white cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={name || user?.name || ""}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name"
                  className="rounded-lg border border-white/[0.1] bg-black/35 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
                <input
                  required
                  type="email"
                  value={email || user?.email || ""}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="rounded-lg border border-white/[0.1] bg-black/35 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-lg border border-white/[0.1] bg-[#0B101C] px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                >
                  <option>Compatibility Help</option>
                  <option>Used-Part Inspection</option>
                  <option>Store Price Discrepancy</option>
                  <option>Warranty / RMA Guide</option>
                  <option>Account / Saved Builds</option>
                </select>
                <input
                  value={orderOrStore}
                  onChange={(e) => setOrderOrStore(e.target.value)}
                  placeholder="Store or Order Ref (Optional)"
                  className="rounded-lg border border-white/[0.1] bg-black/35 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <input
                required
                minLength={4}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief subject (e.g., Will RTX 4070 SUPER fit in my case?)"
                className="w-full rounded-lg border border-white/[0.1] bg-black/35 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none"
              />

              <textarea
                required
                minLength={10}
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe your parts, budget, store, or issue…"
                className="w-full rounded-lg border border-white/[0.1] bg-black/35 px-3 py-2 text-xs text-white focus:border-cyan-400 focus:outline-none resize-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <Link
                  href="/support"
                  onClick={handleClose}
                  className="flex items-center gap-1.5 text-[11px] text-cyan-300 hover:underline"
                >
                  <ShieldCheck className="h-3.5 w-3.5" /> Full FAQ &amp; Used Checklist <ArrowRight className="h-3 w-3" />
                </Link>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center gap-1.5 rounded-lg bg-cyan-400 px-4 py-2 text-xs font-bold text-[#07090F] hover:bg-cyan-300 disabled:opacity-60 cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" /> {submitting ? "Submitting…" : "Submit Ticket"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
