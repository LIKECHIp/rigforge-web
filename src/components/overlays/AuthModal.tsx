"use client";

import React, { useState } from "react";
import { X, LogOut, User, Shield, Sparkles } from "lucide-react";
import { useRigforgeStore } from "@/lib/store";

export function AuthModal() {
  const open = useRigforgeStore((s) => s.authModalOpen);
  const setOpen = useRigforgeStore((s) => s.setAuthModalOpen);
  const user = useRigforgeStore((s) => s.user);
  const setUser = useRigforgeStore((s) => s.setUser);
  const region = useRigforgeStore((s) => s.region);
  const showToast = useRigforgeStore((s) => s.showToast);

  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload = mode === "login" ? { email, password } : { name, email, password, region };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Authentication failed");
      setUser(data.user);
      showToast(`Signed in as ${data.user.name}`, "emerald");
      setOpen(false);
      setPassword("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    showToast("Signed out — guest session stays persisted", "cyan");
    setOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={() => setOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="RIGFORGE Account"
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#111113] border border-white/[0.12] overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#D4FF3A] text-[#09090B]">
              <User className="h-3.5 w-3.5" />
            </span>
            <h2 className="font-display text-base font-semibold text-white">
              {user ? "Account Session" : mode === "login" ? "Sign In to RIGFORGE" : "Create Account"}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/[0.06] hover:text-white cursor-pointer"
            aria-label="Close auth modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {user ? (
            <div className="space-y-4">
              <div className="rounded-xl glass-subtle p-4 space-y-1">
                <div className="font-display text-base font-bold text-white">{user.name}</div>
                <div className="font-mono text-xs text-slate-400">{user.email}</div>
                <div className="pt-2 flex items-center gap-2 text-[11px] text-emerald-300">
                  <Shield className="h-3.5 w-3.5" /> HTTP-Only JWT session active · Cloudflare D1 synced
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-400/35 bg-rose-500/12 px-4 py-2.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/20 cursor-pointer"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.09] bg-white/[0.03] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => { setMode("login"); setError(null); }}
                  className={`rounded-lg py-2 font-medium transition cursor-pointer ${
                    mode === "login" ? "bg-[#D4FF3A] text-[#09090B] font-semibold" : "text-[#9A9A9E] hover:text-white"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => { setMode("register"); setError(null); }}
                  className={`rounded-lg py-2 font-medium transition cursor-pointer ${
                    mode === "register" ? "bg-[#D4FF3A] text-[#09090B] font-semibold" : "text-[#9A9A9E] hover:text-white"
                  }`}
                >
                  Register
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3">
                {mode === "register" && (
                  <input
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3 py-2.5 text-xs text-white focus:border-[#D4FF3A] focus:outline-none"
                  />
                )}
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3 py-2.5 text-xs text-white focus:border-[#D4FF3A] focus:outline-none"
                />
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password (min 6 chars)"
                  className="w-full rounded-xl border border-white/[0.1] bg-[#09090B] px-3 py-2.5 text-xs text-white focus:border-[#D4FF3A] focus:outline-none"
                />

                {error && (
                  <div className="rounded-lg border border-rose-400/35 bg-rose-500/12 px-3 py-2 text-xs text-rose-200">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-volt w-full py-2.5 text-xs disabled:opacity-60 cursor-pointer"
                >
                  {loading ? "Authenticating…" : mode === "login" ? "Sign In" : "Create Account"}
                </button>
              </form>

              {mode === "login" && (
                <button
                  type="button"
                  onClick={() => {
                    setEmail("demo@rigforge.gg");
                    setPassword("rigforge2027");
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-400/25 bg-amber-500/[0.06] px-3 py-2 text-[11px] text-amber-200 hover:bg-amber-500/12 cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" /> Fill demo account (demo@rigforge.gg)
                </button>
              )}

              <p className="text-[11px] text-slate-500 text-center">
                Saved builds, cart, alerts, and tickets also work immediately as a Guest via cookie persistence.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
