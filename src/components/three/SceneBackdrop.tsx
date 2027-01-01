"use client";

import React, { Component, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useRigforgeStore } from "@/lib/store";
import type { Domain } from "@/lib/types";

const RigforgeScene = dynamic(() => import("./RigforgeScene"), {
  ssr: false,
  loading: () => null,
});

interface ErrorState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<{ children: React.ReactNode; fallback: React.ReactNode }, ErrorState> {
  state: ErrorState = { hasError: false };
  static getDerivedStateFromError(): ErrorState {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function LiteBackdrop({ domain }: { domain: Domain }) {
  const glowColor =
    domain === "PC"
      ? "rgba(0, 229, 255, 0.16)"
      : domain === "LAPTOP"
        ? "rgba(255, 176, 32, 0.15)"
        : "rgba(16, 185, 129, 0.16)";
  return (
    <div
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-[#07090F] bg-command-grid"
      data-scene-backdrop
    >
      <div
        className="absolute -top-24 right-[-6rem] h-[36rem] w-[36rem] rounded-full blur-[120px] transition-colors duration-700"
        style={{ background: glowColor }}
      />
      <div
        className="absolute bottom-[-8rem] left-[-6rem] h-[28rem] w-[28rem] rounded-full blur-[110px]"
        style={{ background: "rgba(56, 189, 248, 0.08)" }}
      />
    </div>
  );
}

export function SceneBackdrop() {
  const activeDomain = useRigforgeStore((s) => s.activeDomain);
  const highQuality3D = useRigforgeStore((s) => s.highQuality3D);
  const [mounted, setMounted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);

    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      if (!gl) setWebglOk(false);
    } catch {
      setWebglOk(false);
    }

    return () => mq.removeEventListener("change", onChange);
  }, []);

  if (!mounted || !highQuality3D || !webglOk) {
    return <LiteBackdrop domain={activeDomain} />;
  }

  return (
    <div className="fixed inset-0 -z-10 pointer-events-none" data-scene-backdrop>
      <SceneErrorBoundary fallback={<LiteBackdrop domain={activeDomain} />}>
        <RigforgeScene domain={activeDomain} reducedMotion={reducedMotion} />
      </SceneErrorBoundary>
      {/* Subtle readability gradient vignette over the left/content zone */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 75% 40%, rgba(7,9,15,0.08) 0%, rgba(7,9,15,0.68) 56%, rgba(7,9,15,0.92) 100%)",
        }}
      />
    </div>
  );
}
