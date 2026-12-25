import { USERS, type ClickRecord, type UserId } from "../types/models";
import {
  COFFEE_COST_EUR,
  getClickCaffeineMg,
  getMadridDateParts,
  isCoffeeDrink,
  isIcedDrink,
  TEA_COST_EUR,
} from "./caffeine";

export type DrinkFilter = "all" | "coffee" | "tea";
export type TimescaleFilter = "7d" | "30d" | "ytd" | "all" | `year:${number}`;
export type AverageMode = "normalized" | "active";
export type ForecastHorizon = "week" | "month" | "year";

export interface CumulativePoint {
  readonly dateKey: string;
  readonly label: string;
  readonly Cris: number;
  readonly Bea: number;
  readonly Fer: number;
}

export interface MonthlyPoint {
  readonly month: string;
  readonly Cris: number;
  readonly Bea: number;
  readonly Fer: number;
}

export interface HourlyPoint {
  readonly hour: string;
  readonly Cris: number;
  readonly Bea: number;
  readonly Fer: number;
}

export interface WeekdayPoint {
  readonly day: string;
  readonly Cris: number;
  readonly Bea: number;
  readonly Fer: number;
}

export interface TempBreakdownPoint {
  readonly user: UserId;
  readonly hotCoffee: number;
  readonly icedCoffee: number;
  readonly hotTea: number;
  readonly icedTea: number;
  readonly hot: number;
  readonly iced: number;
}

export interface UserExpenseStat {
  readonly user: UserId;
  readonly coffees: number;
  readonly teas: number;
  readonly totalDrinks: number;
  readonly totalCaffeineMg: number;
  readonly totalCostEur: number;
  readonly totalLiters: number;
}

export interface ShareSlice {
  readonly name: UserId;
  readonly value: number;
}

export interface HeatmapCell {
  readonly dateKey: string;
  readonly count: number;
  readonly level: 0 | 1 | 2 | 3 | 4;
}

export interface BlanketDayCell {
  readonly dateKey: string;
  readonly coffeeCount: number;
  readonly teaCount: number;
  readonly coffeeLevel: 0 | 1 | 2 | 3 | 4;
  readonly teaLevel: 0 | 1 | 2 | 3 | 4;
}

export interface ProjectionPoint {
  readonly label: string;
  readonly CrisActual: number | null;
  readonly BeaActual: number | null;
  readonly FerActual: number | null;
  readonly CrisProj: number | null;
  readonly BeaProj: number | null;
  readonly FerProj: number | null;
}

export interface ForecastResult {
  readonly horizon: ForecastHorizon;
  readonly points: readonly ProjectionPoint[];
  readonly predictedTotals: Readonly<Record<UserId, number>>;
  readonly currentTotals: Readonly<Record<UserId, number>>;
}

export interface AnalyticsSnapshot {
  readonly availableYears: readonly number[];
  readonly filteredCount: number;
  readonly totalDrinks: number;
  readonly totalCoffees: number;
  readonly totalTeas: number;
  readonly totalHot: number;
  readonly totalIced: number;
  readonly totalCaffeineMg: number;
  readonly totalCostEur: number;
  readonly totalLiters: number;
  readonly busiestDay: string;
  readonly peakHourLabel: string;
  readonly share: readonly ShareSlice[];
  readonly cumulative: readonly CumulativePoint[];
  readonly monthly: readonly MonthlyPoint[];
  readonly hourly: readonly HourlyPoint[];
  readonly weekdayTotals: readonly WeekdayPoint[];
  readonly weekdayAverages: readonly WeekdayPoint[];
  readonly tempBreakdown: readonly TempBreakdownPoint[];
  readonly expenses: readonly UserExpenseStat[];
  readonly heatmapYear: number;
  readonly heatmap: readonly HeatmapCell[];
}

const WEEKDAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const WEEKDAY_FULL = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;
const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function toUtcDateKey(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function parseDateKeyUtcMs(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  return Date.UTC(y ?? 2026, (m ?? 1) - 1, d ?? 1);
}

export function getAvailableYears(clicks: readonly ClickRecord[], nowMs: number): readonly number[] {
  const currentYear = Number(getMadridDateParts(nowMs).dateKey.slice(0, 4));
  const years = new Set<number>([currentYear]);
  for (const c of clicks) {
    years.add(Number(getMadridDateParts(c.createdAtMs).dateKey.slice(0, 4)));
  }
  return Array.from(years).sort((a, b) => b - a);
}

function getWindowBounds(
  clicks: readonly ClickRecord[],
  timescale: TimescaleFilter,
  nowMs: number
): { startMs: number; endMs: number } {
  const todayKey = getMadridDateParts(nowMs).dateKey;
  const todayUtcEnd = parseDateKeyUtcMs(todayKey) + 86_400_000 - 1;
  const currentYear = Number(todayKey.slice(0, 4));

  if (timescale === "7d") {
    return { startMs: parseDateKeyUtcMs(todayKey) - 6 * 86_400_000, endMs: todayUtcEnd };
  }
  if (timescale === "30d") {
    return { startMs: parseDateKeyUtcMs(todayKey) - 29 * 86_400_000, endMs: todayUtcEnd };
  }
  if (timescale === "ytd") {
    return { startMs: Date.UTC(currentYear, 0, 1), endMs: todayUtcEnd };
  }
  if (timescale.startsWith("year:")) {
    const year = Number(timescale.slice(5));
    const endOfYear = Date.UTC(year, 11, 31, 23, 59, 59, 999);
    return {
      startMs: Date.UTC(year, 0, 1),
      endMs: year === currentYear ? Math.min(todayUtcEnd, endOfYear) : endOfYear,
    };
  }
  // "all"
  if (clicks.length === 0) {
    return { startMs: parseDateKeyUtcMs(todayKey) - 29 * 86_400_000, endMs: todayUtcEnd };
  }
  let minMs = clicks[0]!.createdAtMs;
  for (const c of clicks) {
    if (c.createdAtMs < minMs) minMs = c.createdAtMs;
  }
  const minKey = getMadridDateParts(minMs).dateKey;
  return { startMs: parseDateKeyUtcMs(minKey), endMs: todayUtcEnd };
}

export function filterClicks(
  clicks: readonly ClickRecord[],
  drinkFilter: DrinkFilter,
  timescale: TimescaleFilter,
  nowMs: number
): readonly ClickRecord[] {
  const { startMs, endMs } = getWindowBounds(clicks, timescale, nowMs);

  return clicks.filter((c) => {
    const dayMs = parseDateKeyUtcMs(getMadridDateParts(c.createdAtMs).dateKey);
    if (dayMs < startMs || dayMs > endMs) return false;
    const coffee = isCoffeeDrink(c.drinkId);
    if (drinkFilter === "coffee" && !coffee) return false;
    if (drinkFilter === "tea" && coffee) return false;
    return true;
  });
}

export function computeAnalytics(
  clicks: readonly ClickRecord[],
  drinkFilter: DrinkFilter,
  timescale: TimescaleFilter,
  averageMode: AverageMode,
  nowMs: number
): AnalyticsSnapshot {
  const availableYears = getAvailableYears(clicks, nowMs);
  const currentYear = Number(getMadridDateParts(nowMs).dateKey.slice(0, 4));
  const heatmapYear = timescale.startsWith("year:")
    ? Number(timescale.slice(5))
    : currentYear;

  const { startMs, endMs } = getWindowBounds(clicks, timescale, nowMs);
  const filtered = filterClicks(clicks, drinkFilter, timescale, nowMs);
  const sorted = [...filtered].sort((a, b) => a.createdAtMs - b.createdAtMs);

  // Per-day map
  const byDay = new Map<string, Record<UserId, number>>();
  const hourlyBuckets: Record<UserId, number>[] = Array.from({ length: 24 }, () => ({
    Cris: 0,
    Bea: 0,
    Fer: 0,
  }));
  const weekdayBuckets: Record<UserId, number>[] = Array.from({ length: 7 }, () => ({
    Cris: 0,
    Bea: 0,
    Fer: 0,
  }));
  const weekdayActiveDates: Record<UserId, Set<string>>[] = Array.from({ length: 7 }, () => ({
    Cris: new Set<string>(),
    Bea: new Set<string>(),
    Fer: new Set<string>(),
  }));
  const monthlyBuckets: Record<UserId, number>[] = Array.from({ length: 12 }, () => ({
    Cris: 0,
    Bea: 0,
    Fer: 0,
  }));

  const tempCounts: Record<
    UserId,
    { hotCoffee: number; icedCoffee: number; hotTea: number; icedTea: number }
  > = {
    Cris: { hotCoffee: 0, icedCoffee: 0, hotTea: 0, icedTea: 0 },
    Bea: { hotCoffee: 0, icedCoffee: 0, hotTea: 0, icedTea: 0 },
    Fer: { hotCoffee: 0, icedCoffee: 0, hotTea: 0, icedTea: 0 },
  };
  const drinkCounts: Record<UserId, { coffees: number; teas: number; caffeineMg: number }> = {
    Cris: { coffees: 0, teas: 0, caffeineMg: 0 },
    Bea: { coffees: 0, teas: 0, caffeineMg: 0 },
    Fer: { coffees: 0, teas: 0, caffeineMg: 0 },
  };

  let totalCoffees = 0;
  let totalTeas = 0;
  let totalHot = 0;
  let totalIced = 0;
  let totalCaffeineMg = 0;
  const weekdayTotalsAll = [0, 0, 0, 0, 0, 0, 0];
  const hourTotalsAll = Array.from({ length: 24 }, () => 0);

  for (const c of sorted) {
    const parts = getMadridDateParts(c.createdAtMs);
    let row = byDay.get(parts.dateKey);
    if (!row) {
      row = { Cris: 0, Bea: 0, Fer: 0 };
      byDay.set(parts.dateKey, row);
    }
    row[c.userName] += c.value;

    hourlyBuckets[parts.hour]![c.userName] += c.value;
    hourTotalsAll[parts.hour]! += c.value;

    weekdayBuckets[parts.weekdayIndex]![c.userName] += c.value;
    weekdayActiveDates[parts.weekdayIndex]![c.userName].add(parts.dateKey);
    weekdayTotalsAll[parts.weekdayIndex]! += c.value;

    const monthIdx = Number(parts.dateKey.slice(5, 7)) - 1;
    if (monthIdx >= 0 && monthIdx < 12) {
      monthlyBuckets[monthIdx]![c.userName] += c.value;
    }

    const coffee = isCoffeeDrink(c.drinkId);
    const iced = isIcedDrink(c.drinkId);
    const mg = getClickCaffeineMg(c);
    totalCaffeineMg += mg;
    drinkCounts[c.userName].caffeineMg += mg;
    if (coffee) {
      totalCoffees += c.value;
      drinkCounts[c.userName].coffees += c.value;
    } else {
      totalTeas += c.value;
      drinkCounts[c.userName].teas += c.value;
    }
    if (iced) totalIced += c.value;
    else totalHot += c.value;

    if (c.drinkId === 1) tempCounts[c.userName].hotCoffee += c.value;
    else if (c.drinkId === 3) tempCounts[c.userName].icedCoffee += c.value;
    else if (c.drinkId === 2) tempCounts[c.userName].hotTea += c.value;
    else tempCounts[c.userName].icedTea += c.value;
  }

  // Continuous calendar cumulative series (auto-downsampled if > 90 days for crisp rendering)
  const totalSpanDays = Math.max(1, Math.round((endMs - startMs) / 86_400_000) + 1);
  const stepDays = totalSpanDays > 180 ? 7 : totalSpanDays > 75 ? 3 : 1;
  const multiYear = toUtcDateKey(startMs).slice(0, 4) !== toUtcDateKey(endMs).slice(0, 4);

  const running: Record<UserId, number> = { Cris: 0, Bea: 0, Fer: 0 };
  const cumulative: CumulativePoint[] = [];
  const calendarWeekdayOccurrences = [0, 0, 0, 0, 0, 0, 0];

  for (let d = 0; d < totalSpanDays; d++) {
    const curMs = startMs + d * 86_400_000;
    const dk = toUtcDateKey(curMs);
    const dayRow = byDay.get(dk);
    if (dayRow) {
      running.Cris += dayRow.Cris;
      running.Bea += dayRow.Bea;
      running.Fer += dayRow.Fer;
    }
    const utcDay = new Date(curMs).getUTCDay();
    const monIdx = (utcDay + 6) % 7;
    calendarWeekdayOccurrences[monIdx]! += 1;

    if (d % stepDays === 0 || d === totalSpanDays - 1) {
      const mIdx = Number(dk.slice(5, 7)) - 1;
      const dayNum = Number(dk.slice(8, 10));
      const label = multiYear
        ? `${MONTH_LABELS[mIdx]} '${dk.slice(2, 4)}`
        : `${MONTH_LABELS[mIdx]} ${dayNum}`;
      cumulative.push({
        dateKey: dk,
        label,
        Cris: running.Cris,
        Bea: running.Bea,
        Fer: running.Fer,
      });
    }
  }

  // Monthly breakdown (Jan..Dec)
  const monthly: MonthlyPoint[] = MONTH_LABELS.map((month, idx) => ({
    month,
    Cris: monthlyBuckets[idx]!.Cris,
    Bea: monthlyBuckets[idx]!.Bea,
    Fer: monthlyBuckets[idx]!.Fer,
  }));

  // Hourly
  const hourly: HourlyPoint[] = hourlyBuckets.map((b, h) => ({
    hour: `${String(h).padStart(2, "0")}h`,
    Cris: b.Cris,
    Bea: b.Bea,
    Fer: b.Fer,
  }));

  // Weekday totals & averages
  const weekdayTotals: WeekdayPoint[] = weekdayBuckets.map((b, i) => ({
    day: WEEKDAY_LABELS[i]!,
    Cris: b.Cris,
    Bea: b.Bea,
    Fer: b.Fer,
  }));

  const weekdayAverages: WeekdayPoint[] = weekdayBuckets.map((b, i) => {
    const calDenom = Math.max(1, calendarWeekdayOccurrences[i]!);
    const round2 = (n: number) => Math.round(n * 100) / 100;
    if (averageMode === "normalized") {
      return {
        day: WEEKDAY_LABELS[i]!,
        Cris: round2(b.Cris / calDenom),
        Bea: round2(b.Bea / calDenom),
        Fer: round2(b.Fer / calDenom),
      };
    }
    return {
      day: WEEKDAY_LABELS[i]!,
      Cris: round2(b.Cris / Math.max(1, weekdayActiveDates[i]!.Cris.size)),
      Bea: round2(b.Bea / Math.max(1, weekdayActiveDates[i]!.Bea.size)),
      Fer: round2(b.Fer / Math.max(1, weekdayActiveDates[i]!.Fer.size)),
    };
  });

  // Temp breakdown
  const tempBreakdown: TempBreakdownPoint[] = USERS.map((u) => {
    const t = tempCounts[u];
    return {
      user: u,
      hotCoffee: t.hotCoffee,
      icedCoffee: t.icedCoffee,
      hotTea: t.hotTea,
      icedTea: t.icedTea,
      hot: t.hotCoffee + t.hotTea,
      iced: t.icedCoffee + t.icedTea,
    };
  });

  // Expenses & volume (approx 0.24 L per cup)
  const expenses: UserExpenseStat[] = USERS.map((u) => {
    const { coffees, teas, caffeineMg } = drinkCounts[u];
    const total = coffees + teas;
    return {
      user: u,
      coffees,
      teas,
      totalDrinks: total,
      totalCaffeineMg: Math.round(caffeineMg),
      totalCostEur: coffees * COFFEE_COST_EUR + teas * TEA_COST_EUR,
      totalLiters: Math.round(total * 0.24 * 10) / 10,
    };
  });

  const share: ShareSlice[] = expenses.map((e) => ({
    name: e.user,
    value: e.totalDrinks,
  }));

  // Peak Day & Peak Hour
  let busiestIdx = 0;
  for (let i = 1; i < 7; i++) {
    if (weekdayTotalsAll[i]! > weekdayTotalsAll[busiestIdx]!) busiestIdx = i;
  }
  let peakHourIdx = 0;
  for (let h = 1; h < 24; h++) {
    if (hourTotalsAll[h]! > hourTotalsAll[peakHourIdx]!) peakHourIdx = h;
  }

  // 365-day Heatmap for heatmapYear (respecting drinkFilter)
  const yearDayCounts = new Map<string, number>();
  for (const c of clicks) {
    const coffee = isCoffeeDrink(c.drinkId);
    if (drinkFilter === "coffee" && !coffee) continue;
    if (drinkFilter === "tea" && coffee) continue;
    const dk = getMadridDateParts(c.createdAtMs).dateKey;
    if (Number(dk.slice(0, 4)) === heatmapYear) {
      yearDayCounts.set(dk, (yearDayCounts.get(dk) ?? 0) + c.value);
    }
  }
  const yearStartMs = Date.UTC(heatmapYear, 0, 1);
  const yearEndMs = Date.UTC(heatmapYear, 11, 31);
  const heatmap: HeatmapCell[] = [];
  for (let ms = yearStartMs; ms <= yearEndMs; ms += 86_400_000) {
    const dk = toUtcDateKey(ms);
    const count = yearDayCounts.get(dk) ?? 0;
    const level: 0 | 1 | 2 | 3 | 4 =
      count === 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count <= 4 ? 3 : 4;
    heatmap.push({ dateKey: dk, count, level });
  }

  const totalDrinks = totalCoffees + totalTeas;

  return {
    availableYears,
    filteredCount: sorted.length,
    totalDrinks,
    totalCoffees,
    totalTeas,
    totalHot,
    totalIced,
    totalCaffeineMg: Math.round(totalCaffeineMg),
    totalCostEur: totalCoffees * COFFEE_COST_EUR + totalTeas * TEA_COST_EUR,
    totalLiters: Math.round(totalDrinks * 0.24 * 10) / 10,
    busiestDay: totalDrinks > 0 ? WEEKDAY_FULL[busiestIdx]! : "—",
    peakHourLabel: totalDrinks > 0 ? `${String(peakHourIdx).padStart(2, "0")}:00` : "—",
    share,
    cumulative,
    monthly,
    hourly,
    weekdayTotals,
    weekdayAverages,
    tempBreakdown,
    expenses,
    heatmapYear,
    heatmap,
  };
}

export function computeBrewBlankets(
  clicks: readonly ClickRecord[],
  userFilter: UserId | "ALL",
  options: { readonly mode: "recent90"; readonly nowMs: number } | { readonly mode: "year"; readonly year: number }
): readonly BlanketDayCell[] {
  const coffeeByDay = new Map<string, number>();
  const teaByDay = new Map<string, number>();

  for (const c of clicks) {
    if (userFilter !== "ALL" && c.userName !== userFilter) continue;
    const dk = getMadridDateParts(c.createdAtMs).dateKey;
    if (isCoffeeDrink(c.drinkId)) {
      coffeeByDay.set(dk, (coffeeByDay.get(dk) ?? 0) + c.value);
    } else {
      teaByDay.set(dk, (teaByDay.get(dk) ?? 0) + c.value);
    }
  }

  let startMs: number;
  let endMs: number;
  if (options.mode === "recent90") {
    const todayKey = getMadridDateParts(options.nowMs).dateKey;
    endMs = parseDateKeyUtcMs(todayKey);
    startMs = endMs - 89 * 86_400_000;
  } else {
    startMs = Date.UTC(options.year, 0, 1);
    endMs = Date.UTC(options.year, 11, 31);
  }

  const toLevel = (count: number): 0 | 1 | 2 | 3 | 4 =>
    count <= 0 ? 0 : count === 1 ? 1 : count === 2 ? 2 : count === 3 ? 3 : 4;

  const cells: BlanketDayCell[] = [];
  for (let ms = startMs; ms <= endMs; ms += 86_400_000) {
    const dk = toUtcDateKey(ms);
    const coffeeCount = coffeeByDay.get(dk) ?? 0;
    const teaCount = teaByDay.get(dk) ?? 0;
    cells.push({
      dateKey: dk,
      coffeeCount,
      teaCount,
      coffeeLevel: toLevel(coffeeCount),
      teaLevel: toLevel(teaCount),
    });
  }

  return cells;
}

export function computeForecast(
  clicks: readonly ClickRecord[],
  drinkFilter: DrinkFilter,
  horizon: ForecastHorizon,
  nowMs: number
): ForecastResult {
  const todayParts = getMadridDateParts(nowMs);
  const todayMs = parseDateKeyUtcMs(todayParts.dateKey);
  const year = Number(todayParts.dateKey.slice(0, 4));
  const month = Number(todayParts.dateKey.slice(5, 7)) - 1;

  let startMs = todayMs;
  let endMs = todayMs;
  if (horizon === "week") {
    startMs = todayMs - todayParts.weekdayIndex * 86_400_000;
    endMs = startMs + 6 * 86_400_000;
  } else if (horizon === "month") {
    startMs = Date.UTC(year, month, 1);
    endMs = Date.UTC(year, month + 1, 0);
  } else {
    startMs = Date.UTC(year, 0, 1);
    endMs = Date.UTC(year, 11, 31);
  }

  const totalDays = Math.max(1, Math.round((endMs - startMs) / 86_400_000) + 1);
  const elapsedDays = Math.max(
    1,
    Math.min(totalDays, Math.round((todayMs - startMs) / 86_400_000) + 1)
  );

  const byDay = new Map<string, Record<UserId, number>>();
  for (const c of clicks) {
    const coffee = isCoffeeDrink(c.drinkId);
    if (drinkFilter === "coffee" && !coffee) continue;
    if (drinkFilter === "tea" && coffee) continue;
    const dk = getMadridDateParts(c.createdAtMs).dateKey;
    const dMs = parseDateKeyUtcMs(dk);
    if (dMs < startMs || dMs > todayMs) continue;
    let row = byDay.get(dk);
    if (!row) {
      row = { Cris: 0, Bea: 0, Fer: 0 };
      byDay.set(dk, row);
    }
    row[c.userName] += c.value;
  }

  const running: Record<UserId, number> = { Cris: 0, Bea: 0, Fer: 0 };
  const dailyActual: Record<UserId, number>[] = [];

  for (let d = 0; d < elapsedDays; d++) {
    const dk = toUtcDateKey(startMs + d * 86_400_000);
    const r = byDay.get(dk);
    if (r) {
      running.Cris += r.Cris;
      running.Bea += r.Bea;
      running.Fer += r.Fer;
    }
    dailyActual.push({ Cris: running.Cris, Bea: running.Bea, Fer: running.Fer });
  }

  const currentTotals: Record<UserId, number> = { ...running };
  const dailyRate: Record<UserId, number> = {
    Cris: currentTotals.Cris / elapsedDays,
    Bea: currentTotals.Bea / elapsedDays,
    Fer: currentTotals.Fer / elapsedDays,
  };
  const predictedTotals: Record<UserId, number> = {
    Cris: Math.round(dailyRate.Cris * totalDays),
    Bea: Math.round(dailyRate.Bea * totalDays),
    Fer: Math.round(dailyRate.Fer * totalDays),
  };

  const stepDays = totalDays > 120 ? 10 : totalDays > 40 ? 2 : 1;
  const points: ProjectionPoint[] = [];

  for (let d = 0; d < totalDays; d++) {
    const isToday = d === elapsedDays - 1;
    const isEnd = d === totalDays - 1;
    if (d % stepDays !== 0 && !isToday && !isEnd) continue;

    const dk = toUtcDateKey(startMs + d * 86_400_000);
    const mIdx = Number(dk.slice(5, 7)) - 1;
    const dayNum = Number(dk.slice(8, 10));
    const label = `${MONTH_LABELS[mIdx]} ${dayNum}`;

    if (d < elapsedDays) {
      const act = dailyActual[d]!;
      points.push({
        label,
        CrisActual: act.Cris,
        BeaActual: act.Bea,
        FerActual: act.Fer,
        CrisProj: isToday ? act.Cris : null,
        BeaProj: isToday ? act.Bea : null,
        FerProj: isToday ? act.Fer : null,
      });
    } else {
      const daysAhead = d - (elapsedDays - 1);
      points.push({
        label,
        CrisActual: null,
        BeaActual: null,
        FerActual: null,
        CrisProj: Math.round(currentTotals.Cris + dailyRate.Cris * daysAhead),
        BeaProj: Math.round(currentTotals.Bea + dailyRate.Bea * daysAhead),
        FerProj: Math.round(currentTotals.Fer + dailyRate.Fer * daysAhead),
      });
    }
  }

  return {
    horizon,
    points,
    predictedTotals,
    currentTotals,
  };
}
