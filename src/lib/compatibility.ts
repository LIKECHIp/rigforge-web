import type { BuildState, CompatibilityIssue, CompatibilityReport, PCSlotKey } from "./types";

const FORM_FACTOR_SUPPORT: Record<string, string[]> = {
  "E-ATX": ["E-ATX", "ATX", "mATX", "Micro-ATX", "ITX", "Mini-ITX"],
  ATX: ["ATX", "mATX", "Micro-ATX", "ITX", "Mini-ITX"],
  "mATX": ["mATX", "Micro-ATX", "ITX", "Mini-ITX"],
  "Micro-ATX": ["mATX", "Micro-ATX", "ITX", "Mini-ITX"],
  ITX: ["ITX", "Mini-ITX"],
  "Mini-ITX": ["ITX", "Mini-ITX"],
};

function normFormFactor(ff?: string | null): string {
  if (!ff) return "";
  const u = ff.trim().toLowerCase();
  if (u.includes("e-atx") || u.includes("eatx")) return "E-ATX";
  if (u.includes("micro") || u.includes("matx") || u.includes("m-atx")) return "mATX";
  if (u.includes("mini") || u.includes("itx")) return "ITX";
  if (u.includes("atx")) return "ATX";
  return ff.trim();
}

function normSocket(s?: string | null): string {
  if (!s) return "";
  return s.toUpperCase().replace(/\s+/g, "").replace("LGA-", "LGA");
}

function normRam(r?: string | null): string {
  if (!r) return "";
  const u = r.toUpperCase();
  if (u.includes("DDR5")) return "DDR5";
  if (u.includes("DDR4")) return "DDR4";
  if (u.includes("DDR3")) return "DDR3";
  return u;
}

export function evaluateCompatibility(build: BuildState): CompatibilityReport {
  const issues: CompatibilityIssue[] = [];
  let checksPassed = 0;
  let totalChecks = 0;

  const cpu = build.cpu?.product;
  const mobo = build.motherboard?.product;
  const gpu = build.gpu?.product;
  const ram = build.ram?.product;
  const storage = build.storage?.product;
  const psu = build.psu?.product;
  const pcCase = build.case?.product;
  const cooler = build.cooler?.product;
  const fan = build.fan?.product;

  // 1. CPU <-> Motherboard socket check
  if (cpu && mobo) {
    totalChecks++;
    const cs = normSocket(cpu.socket);
    const ms = normSocket(mobo.socket);
    if (cs && ms && cs !== ms) {
      issues.push({
        id: "socket-mismatch",
        severity: "error",
        code: "SOCKET_MISMATCH",
        title: `Socket Mismatch: ${cpu.socket} vs ${mobo.socket}`,
        detail: `${cpu.name} requires a ${cpu.socket} motherboard, but ${mobo.name} uses ${mobo.socket}. Swap one of them to boot.`,
        slots: ["cpu", "motherboard"],
      });
    } else {
      checksPassed++;
      issues.push({
        id: "socket-ok",
        severity: "ok",
        code: "SOCKET_OK",
        title: `Socket Match (${cpu.socket || mobo.socket || "Verified"})`,
        detail: `${cpu.name} fits cleanly into ${mobo.name}.`,
        slots: ["cpu", "motherboard"],
      });
    }
  }

  // 2. RAM generation <-> Motherboard check
  if (ram && mobo) {
    totalChecks++;
    const rt = normRam(ram.ramType);
    const mt = normRam(mobo.ramType);
    if (rt && mt && rt !== mt) {
      issues.push({
        id: "ram-mismatch",
        severity: "error",
        code: "RAM_GEN_MISMATCH",
        title: `Memory Generation Mismatch: ${rt} vs ${mt}`,
        detail: `${ram.name} is ${rt}, but ${mobo.name} only supports ${mt} slots. They are physically keyed differently.`,
        slots: ["ram", "motherboard"],
      });
    } else {
      checksPassed++;
      issues.push({
        id: "ram-ok",
        severity: "ok",
        code: "RAM_OK",
        title: `Memory Match (${rt || mt || "Verified"})`,
        detail: `${ram.name} matches the DIMM slots on ${mobo.name}.`,
        slots: ["ram", "motherboard"],
      });
    }
  }

  // 3. Case Form Factor <-> Motherboard check
  if (pcCase && mobo) {
    totalChecks++;
    const cf = normFormFactor(pcCase.formFactor);
    const mf = normFormFactor(mobo.formFactor);
    const allowed = FORM_FACTOR_SUPPORT[cf] ?? [cf];
    if (cf && mf && !allowed.includes(mf)) {
      issues.push({
        id: "form-factor-mismatch",
        severity: "error",
        code: "FORM_FACTOR_MISMATCH",
        title: `Case Clearance Error: ${mf} board in ${cf} cabinet`,
        detail: `${mobo.name} (${mf}) will not mount inside ${pcCase.name} (supports up to ${cf}). Choose a larger cabinet or smaller board.`,
        slots: ["case", "motherboard"],
      });
    } else {
      checksPassed++;
      issues.push({
        id: "form-factor-ok",
        severity: "ok",
        code: "FORM_FACTOR_OK",
        title: `Form Factor Fit (${mf} inside ${cf})`,
        detail: `${pcCase.name} supports ${mobo.name} standoffs cleanly.`,
        slots: ["case", "motherboard"],
      });
    }
  }

  // 4. GPU length clearance
  if (pcCase && gpu && pcCase.maxGpuLengthMm && gpu.gpuLengthMm) {
    totalChecks++;
    const margin = pcCase.maxGpuLengthMm - gpu.gpuLengthMm;
    if (margin < 0) {
      issues.push({
        id: "gpu-length-fail",
        severity: "error",
        code: "GPU_TOO_LONG",
        title: `GPU Clearance Exceeded by ${Math.abs(margin)} mm`,
        detail: `${gpu.name} (${gpu.gpuLengthMm} mm) exceeds ${pcCase.name}'s max GPU clearance (${pcCase.maxGpuLengthMm} mm).`,
        slots: ["gpu", "case"],
      });
    } else if (margin < 15) {
      issues.push({
        id: "gpu-length-tight",
        severity: "warning",
        code: "GPU_TIGHT_FIT",
        title: `Tight GPU Fit (${margin} mm clearance)`,
        detail: `${gpu.name} fits inside ${pcCase.name}, leaving only ${margin} mm for front fans or radiator tubes.`,
        slots: ["gpu", "case"],
      });
    } else {
      checksPassed++;
      issues.push({
        id: "gpu-length-ok",
        severity: "ok",
        code: "GPU_CLEARANCE_OK",
        title: `GPU Clearance OK (${margin} mm spare)`,
        detail: `${gpu.gpuLengthMm} mm card easily clears ${pcCase.maxGpuLengthMm} mm cabinet limit.`,
        slots: ["gpu", "case"],
      });
    }
  }

  // 5. Cooler height clearance
  if (pcCase && cooler && pcCase.maxCoolerHeightMm && cooler.coolerHeightMm) {
    totalChecks++;
    if (cooler.coolerHeightMm > pcCase.maxCoolerHeightMm) {
      issues.push({
        id: "cooler-height-fail",
        severity: "error",
        code: "COOLER_TOO_TALL",
        title: `CPU Cooler Exceeds Side Panel (${cooler.coolerHeightMm} mm > ${pcCase.maxCoolerHeightMm} mm)`,
        detail: `${cooler.name} is too tall for ${pcCase.name}. Pick a lower-profile air cooler or AIO.`,
        slots: ["cooler", "case"],
      });
    } else {
      checksPassed++;
    }
  }

  // 6. System Wattage & PSU Headroom (20% headroom rule)
  const baseOverhead = mobo || cpu ? 65 : 0; // mobo VRM, USB, fans
  const cpuTdp = cpu ? Math.max(cpu.tdpWatts, 45) : 0;
  const gpuTdp = gpu ? Math.max(gpu.tdpWatts, 0) : 0;
  const ramWatts = ram ? 10 : 0;
  const storageWatts = storage ? 10 : 0;
  const coolerWatts = cooler ? Math.max(cooler.tdpWatts, 8) : 0;
  const fanWatts = fan ? Math.max(fan.tdpWatts, 10) : 0;
  const estimatedWattage = Math.round(baseOverhead + cpuTdp + gpuTdp + ramWatts + storageWatts + coolerWatts + fanWatts);
  const recommendedPsuWatts = estimatedWattage > 0 ? Math.ceil((estimatedWattage * 1.25) / 50) * 50 : 0;
  const psuWattage = psu?.wattage ?? null;
  let headroomPct: number | null = null;

  if (psuWattage && estimatedWattage > 0) {
    totalChecks++;
    headroomPct = Math.round(((psuWattage - estimatedWattage) / psuWattage) * 100);
    if (psuWattage < estimatedWattage) {
      issues.push({
        id: "psu-overload",
        severity: "error",
        code: "PSU_UNDERPOWERED",
        title: `PSU Underpowered (${psuWattage}W < ${estimatedWattage}W load)`,
        detail: `High risk of shutdowns or GPU transient trips. Upgrade to at least ${recommendedPsuWatts}W.`,
        slots: ["psu"],
      });
    } else if (psuWattage < estimatedWattage * 1.2) {
      issues.push({
        id: "psu-headroom",
        severity: "warning",
        code: "PSU_LOW_HEADROOM",
        title: `Low PSU Headroom (${headroomPct}% margin — under 20%)`,
        detail: `${psu?.name} covers raw load (${estimatedWattage}W) but misses the recommended 20% headroom buffer (${recommendedPsuWatts}W recommended).`,
        slots: ["psu"],
      });
    } else {
      checksPassed++;
      issues.push({
        id: "psu-ok",
        severity: "ok",
        code: "PSU_OK",
        title: `PSU Headroom Healthy (${headroomPct}% margin)`,
        detail: `${psuWattage}W handles the ${estimatedWattage}W load with solid peak-transient reserve.`,
        slots: ["psu"],
      });
    }
  }

  // 7. CPU vs GPU bottleneck tier balance
  let bottleneckPct: number | null = null;
  let bottleneckSummary = "Select both a CPU and GPU to analyze tier balance.";
  let bottleneckTarget: CompatibilityReport["bottleneckTarget"] = "unknown";

  if (cpu && gpu) {
    const diff = cpu.performanceScore - gpu.performanceScore;
    const absDiff = Math.abs(diff);
    bottleneckPct = Math.min(48, Math.round(absDiff * 0.72));

    if (absDiff <= 12) {
      bottleneckTarget = "balanced";
      bottleneckSummary = `Well-balanced pairing (${bottleneckPct}% variance). Ideal across 1080p/1440p gaming and streaming.`;
    } else if (diff < -12) {
      bottleneckTarget = "cpu";
      bottleneckSummary = `CPU-limited by ~${bottleneckPct}%. ${cpu.name} may hold back ${gpu.name} at 1080p high-refresh.`;
      issues.push({
        id: "bottleneck-cpu",
        severity: absDiff > 24 ? "warning" : "ok",
        code: "CPU_BOTTLENECK",
        title: `CPU Tier Bottleneck (~${bottleneckPct}%)`,
        detail: bottleneckSummary,
        slots: ["cpu", "gpu"],
      });
    } else {
      bottleneckTarget = "gpu";
      bottleneckSummary = `GPU-bound by ~${bottleneckPct}%. Great for esports/productivity, or pair a stronger GPU to unlock full headroom.`;
      if (absDiff > 24) {
        issues.push({
          id: "bottleneck-gpu",
          severity: "warning",
          code: "GPU_BOTTLENECK",
          title: `GPU Tier Bottleneck (~${bottleneckPct}%)`,
          detail: bottleneckSummary,
          slots: ["cpu", "gpu"],
        });
      }
    }
  }

  // Missing cooler note for high-TDP CPU
  if (cpu && !cooler && cpu.tdpWatts >= 105) {
    issues.push({
      id: "cooler-recommended",
      severity: "warning",
      code: "COOLER_RECOMMENDED",
      title: `Dedicated Cooler Recommended (${cpu.tdpWatts}W TDP)`,
      detail: `${cpu.name} runs warm or ships without a box cooler. Add a tower air cooler or 240/360mm AIO.`,
      slots: ["cooler", "cpu"],
    });
  }

  const hasError = issues.some((i) => i.severity === "error");
  const hasWarning = issues.some((i) => i.severity === "warning");

  return {
    status: hasError ? "incompatible" : hasWarning ? "warning" : "compatible",
    estimatedWattage,
    recommendedPsuWatts,
    psuWattage,
    headroomPct,
    bottleneckPct,
    bottleneckSummary,
    bottleneckTarget,
    issues,
    checksPassed,
    totalChecks,
  };
}

export function getSelectedSlotCount(build: BuildState): number {
  return (Object.keys(build) as PCSlotKey[]).filter((k) => Boolean(build[k])).length;
}
