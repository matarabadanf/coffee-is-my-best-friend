import type { ClickRecord, UserId } from "../types/models";
import { getClickCaffeineMg } from "./caffeine";

/** Standard biological half-life of caffeine in healthy adults (hours). */
export const CAFFEINE_HALF_LIFE_HOURS = 5.0;
/** Default threshold below which caffeine typically no longer disrupts sleep onset (mg). */
export const SLEEP_THRESHOLD_MG = 50;

export interface DecayPoint {
  readonly offsetHours: number;
  readonly timeLabel: string;
  readonly activeMg: number;
  readonly simulatedMg: number | null;
}

export interface CaffeineMetabolismSnapshot {
  readonly activeMgNow: number;
  readonly simulatedMgNow: number | null;
  readonly peakNext18hMg: number;
  readonly sleepThresholdMg: number;
  readonly sleepReadyNow: boolean;
  readonly sleepReadyTimeLabel: string;
  readonly hoursUntilSleepReady: number;
  readonly simSleepReadyTimeLabel: string | null;
  readonly simHoursDelta: number;
  readonly curve: readonly DecayPoint[];
}

function formatMadridTime(ms: number): string {
  return new Date(ms).toLocaleTimeString("en-GB", {
    timeZone: "Europe/Madrid",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function computeActiveCaffeineAt(
  userClicks: readonly ClickRecord[],
  atMs: number
): number {
  const windowMs = 36 * 3_600_000;
  let totalMg = 0;

  for (const c of userClicks) {
    const dtMs = atMs - c.createdAtMs;
    if (dtMs < 0 || dtMs > windowMs) continue;
    const doseMg = getClickCaffeineMg(c);
    const dtHours = dtMs / 3_600_000;
    totalMg += doseMg * Math.pow(0.5, dtHours / CAFFEINE_HALF_LIFE_HOURS);
  }

  return Math.round(totalMg * 10) / 10;
}

function computeSleepReadyHours(activeMg: number, thresholdMg: number): number {
  if (activeMg <= thresholdMg) return 0;
  return (
    Math.round(CAFFEINE_HALF_LIFE_HOURS * Math.log2(activeMg / thresholdMg) * 10) / 10
  );
}

export function computeCaffeineMetabolism(
  clicks: readonly ClickRecord[],
  user: UserId,
  nowMs: number,
  options?: {
    readonly sleepThresholdMg?: number;
    readonly simulatedExtraMg?: number; // e.g. 95 for What-If Coffee, 35 for Tea
  }
): CaffeineMetabolismSnapshot {
  const thresholdMg = options?.sleepThresholdMg ?? SLEEP_THRESHOLD_MG;
  const extraMg = options?.simulatedExtraMg ?? 0;

  const userClicks = clicks.filter(
    (c) =>
      c.userName === user &&
      nowMs - c.createdAtMs <= 36 * 3_600_000 &&
      c.createdAtMs <= nowMs
  );

  const activeMgNow = Math.round(computeActiveCaffeineAt(userClicks, nowMs));
  const simulatedMgNow = extraMg > 0 ? activeMgNow + extraMg : null;
  const sleepReadyNow = activeMgNow <= thresholdMg;

  const curve: DecayPoint[] = [];
  let peakNext18hMg = simulatedMgNow ?? activeMgNow;

  for (let h = 0; h <= 18; h++) {
    const tMs = nowMs + h * 3_600_000;
    const baseMg = computeActiveCaffeineAt(userClicks, tMs);
    const mg = Math.round(baseMg);
    const simMg =
      extraMg > 0
        ? Math.round(baseMg + extraMg * Math.pow(0.5, h / CAFFEINE_HALF_LIFE_HOURS))
        : null;

    if (mg > peakNext18hMg) peakNext18hMg = mg;
    if (simMg !== null && simMg > peakNext18hMg) peakNext18hMg = simMg;

    curve.push({
      offsetHours: h,
      timeLabel: h === 0 ? "Now" : formatMadridTime(tMs),
      activeMg: mg,
      simulatedMg: simMg,
    });
  }

  const hoursUntilSleepReady = computeSleepReadyHours(activeMgNow, thresholdMg);
  const sleepReadyTimeLabel =
    hoursUntilSleepReady === 0
      ? "Now"
      : formatMadridTime(nowMs + hoursUntilSleepReady * 3_600_000);

  let simSleepReadyTimeLabel: string | null = null;
  let simHoursDelta = 0;
  if (simulatedMgNow !== null) {
    const simHours = computeSleepReadyHours(simulatedMgNow, thresholdMg);
    simSleepReadyTimeLabel =
      simHours === 0 ? "Now" : formatMadridTime(nowMs + simHours * 3_600_000);
    simHoursDelta = Math.round((simHours - hoursUntilSleepReady) * 10) / 10;
  }

  return {
    activeMgNow,
    simulatedMgNow,
    peakNext18hMg,
    sleepThresholdMg: thresholdMg,
    sleepReadyNow,
    sleepReadyTimeLabel,
    hoursUntilSleepReady,
    simSleepReadyTimeLabel,
    simHoursDelta,
    curve,
  };
}
