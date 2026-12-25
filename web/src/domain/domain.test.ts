import { describe, expect, it } from "vitest";
import { buildDefaultPreferences } from "../api/normalizers";
import type { ClickRecord, CoinTransaction } from "../types/models";
import { computeAnalytics, computeBrewBlankets, computeForecast } from "./analytics";
import { computeDailySummary } from "./caffeine";
import { computeCoinBalances, computeUnlockedThemes } from "./economy";
import { computeGamificationMetrics, diffUnlockedCelebrations } from "./gamification";
import { computeBrewDna, computeHeadToHead } from "./insights";
import { computeCaffeineMetabolism } from "./pharmacokinetics";
import {
  buildCrewCafeGuide,
  computeClickReactions,
  computeCrewGoals,
  searchCrewCafes,
} from "./social";
import { computePassportStats, haversineKm } from "./world";
import {
  buildWhatsAppRecapText,
  computeCrewChemistry,
  computeWrappedReport,
  getWrappedReminderWindow,
} from "./wrapped";

const NOW_MS = Date.parse("2026-08-20T12:02:00Z");

const SAMPLE_CLICKS: readonly ClickRecord[] = [
  { id: "1", createdAtMs: NOW_MS - 30 * 1000, userName: "Fer", value: 1, drinkId: 1, countryCode: "FR", cityName: "Paris" },
  { id: "2", createdAtMs: NOW_MS - 2 * 3600 * 1000, userName: "Fer", value: 1, drinkId: 3, countryCode: "FR", cityName: "Lyon" },
  { id: "3", createdAtMs: NOW_MS - 86_400_000, userName: "Fer", value: 1, drinkId: 2, countryCode: "ES", cityName: "Madrid" },
  { id: "4", createdAtMs: NOW_MS - 86_400_000 - 1000, userName: "Fer", value: 1, drinkId: 4, countryCode: "JP", cityName: "Tokyo" },
  { id: "5", createdAtMs: NOW_MS - 4 * 3600 * 1000, userName: "Bea", value: 1, drinkId: 2, countryCode: "NL", cityName: "Amsterdam" },
];

const SAMPLE_TXS: readonly CoinTransaction[] = [
  {
    id: "tx-1",
    createdAtMs: NOW_MS - 10_000,
    userName: "Fer",
    amount: -20,
    transactionType: "shop",
    metadata: { theme_unlock: "Espresso (Dark)" },
  },
];

describe("Pure Domain Engine", () => {
  it("computes daily caffeine, drink counts, and 60s cooldown accurately", () => {
    const summary = computeDailySummary(SAMPLE_CLICKS, "Fer", NOW_MS);
    expect(summary.todayCoffees).toBe(2);
    expect(summary.todayTeas).toBe(1);
    // Hot Coffee (95 mg) + Iced Coffee (120 mg) = 215 mg (USDA/Mayo Clinic defaults)
    expect(summary.userCaffeineMg).toBe(215);
    expect(summary.cooldownRemainingSec).toBe(30);

    // Custom brew strength override (e.g. Single Espresso = 63mg)
    const customSummary = computeDailySummary(
      [{ ...SAMPLE_CLICKS[0]!, caffeineMg: 63 }],
      "Fer",
      NOW_MS
    );
    expect(customSummary.userCaffeineMg).toBe(63);
  });

  it("aggregates coin balances and unlocked themes", () => {
    const balances = computeCoinBalances(SAMPLE_CLICKS, SAMPLE_TXS);
    expect(balances.Fer).toBe(20);
    expect(balances.Bea).toBe(10);

    const unlocked = computeUnlockedThemes(SAMPLE_TXS, "Fer");
    expect(unlocked).toContain("Latte (Light)");
    expect(unlocked).toContain("Espresso (Dark)");
    expect(unlocked).not.toContain("Matcha (Green)");
  });

  it("computes streaks, monarchs, secret feats, and celebration diffs", () => {
    const prefs = buildDefaultPreferences();
    const metrics = computeGamificationMetrics(SAMPLE_CLICKS, SAMPLE_TXS, prefs, NOW_MS);
    expect(metrics.streaks.Fer).toBe(2);
    expect(metrics.caffeineMonarch).toBe("Fer");
    expect(metrics.userSecretFeats.Fer).toContain("alchemist");
    expect(metrics.userSecretFeats.Fer).toContain("twin_cities");

    const prevMetrics = computeGamificationMetrics(SAMPLE_CLICKS.slice(1), SAMPLE_TXS, prefs, NOW_MS);
    const unlocks = diffUnlockedCelebrations(prevMetrics, metrics, "Fer");
    expect(unlocks.some((u) => u.title.includes("Grand Alchemist"))).toBe(true);
  });

  it("computes continuous yearly analytics, 365-day heatmap, and projections", () => {
    const prefs = buildDefaultPreferences();
    const passport = computePassportStats(SAMPLE_CLICKS, prefs, "Fer", "all");
    expect(passport.uniqueCountries).toBe(3);
    expect(passport.uniqueCities).toBe(4);
    expect(passport.uniqueContinents).toBe(2);

    const analytics = computeAnalytics(SAMPLE_CLICKS, "all", "ytd", "normalized", NOW_MS);
    expect(analytics.filteredCount).toBe(5);
    expect(analytics.monthly.length).toBe(12);
    expect(analytics.heatmap.length).toBe(365);
    expect(analytics.cumulative.length).toBeGreaterThan(20);

    const forecast = computeForecast(SAMPLE_CLICKS, "all", "year", NOW_MS);
    expect(forecast.currentTotals.Fer).toBe(4);
    expect(forecast.predictedTotals.Fer).toBeGreaterThanOrEqual(4);

    // Coffee & Tea vertical barcode blankets (90d & full 365d year)
    const blanket90 = computeBrewBlankets(SAMPLE_CLICKS, "ALL", { mode: "recent90", nowMs: NOW_MS });
    expect(blanket90.length).toBe(90);
    const todayCell = blanket90[blanket90.length - 1]!;
    expect(todayCell.coffeeCount).toBe(2);
    expect(todayCell.coffeeLevel).toBe(2);
    expect(todayCell.teaCount).toBe(1);
    expect(todayCell.teaLevel).toBe(1);

    const blanketYear = computeBrewBlankets(SAMPLE_CLICKS, "Fer", { mode: "year", year: 2026 });
    expect(blanketYear.length).toBe(365);
  });

  it("computes pharmacokinetics caffeine half-life decay and sleep readiness", () => {
    const meta = computeCaffeineMetabolism(SAMPLE_CLICKS, "Fer", NOW_MS);
    // 95mg (30s ago) + ~72mg (2h ago, 95 * 0.5^(2/5)) + small residual from yesterday
    expect(meta.activeMgNow).toBeGreaterThan(150);
    expect(meta.sleepReadyNow).toBe(false);
    expect(meta.hoursUntilSleepReady).toBeGreaterThan(5);
    expect(meta.curve.length).toBe(19);
    expect(meta.curve[18]!.activeMg).toBeLessThan(meta.activeMgNow);
  });

  it("computes Brew DNA profiles and Head-to-Head crew comparison", () => {
    const prefs = buildDefaultPreferences();
    const dna = computeBrewDna(SAMPLE_CLICKS, "Fer", prefs.Fer);
    expect(dna.totalDrinks).toBe(4);
    expect(dna.longestStreakDays).toBe(2);
    expect(dna.recordDayCount).toBe(2);

    const h2h = computeHeadToHead(SAMPLE_CLICKS, prefs, "Fer", "Bea");
    expect(h2h.scoreA).toBeGreaterThan(h2h.scoreB);
    expect(h2h.metrics.length).toBe(7);
  });

  it("computes What-If caffeine simulation, Haversine flight hops, Coffee Twins & Wrapped report", () => {
    const prefs = buildDefaultPreferences();
    const sim = computeCaffeineMetabolism(SAMPLE_CLICKS, "Fer", NOW_MS, {
      sleepThresholdMg: 50,
      simulatedExtraMg: 95,
    });
    expect(sim.simulatedMgNow).toBe(sim.activeMgNow + 95);
    expect(sim.simHoursDelta).toBeGreaterThan(0);

    // Paris -> Tokyo distance sanity check (~9700 km)
    const parisToTokyo = haversineKm([48.8566, 2.3522], [35.6762, 139.6503]);
    expect(parisToTokyo).toBeGreaterThan(9000);
    expect(parisToTokyo).toBeLessThan(10500);

    const passport = computePassportStats(SAMPLE_CLICKS, prefs, "Fer", "all");
    expect(passport.flightHops.length).toBeGreaterThanOrEqual(2);
    expect(passport.totalDistanceKm).toBeGreaterThan(10000);

    // Add a synchronized pour within 10 min of Fer's click
    const syncedClicks: readonly ClickRecord[] = [
      ...SAMPLE_CLICKS,
      {
        id: "sync-bea",
        createdAtMs: NOW_MS - 120 * 1000,
        userName: "Bea",
        value: 1,
        drinkId: 1,
        countryCode: "NL",
        cityName: "Amsterdam",
      },
    ];
    const chem = computeCrewChemistry(syncedClicks);
    expect(chem.totalSyncedPours).toBeGreaterThanOrEqual(1);
    expect(chem.topPair?.syncCount).toBeGreaterThanOrEqual(1);

    const wrapped = computeWrappedReport(syncedClicks, prefs, "Fer", 2026);
    expect(wrapped.totalDrinks).toBe(4);
    expect(wrapped.totalDistanceKm).toBeGreaterThan(10000);
    expect(wrapped.coffeeTwinUser).toBe("Bea");
    expect(wrapped.beansSacrificed).toBe(280); // 2 coffees * 140
    expect(wrapped.squirrelsOrbited).toBeGreaterThan(15);
    expect(wrapped.croissantsEquivalent).toBeGreaterThan(0);
    expect(wrapped.superlatives.length).toBe(6);
    expect(wrapped.earliestPourTime).not.toBe("—");
    expect(wrapped.latestPourTime).not.toBe("—");
    expect(wrapped.fastestGapMinutes).toBe(120); // 2h between click 2 and click 1
    expect(wrapped.rival.rivalUser).toBe("Bea");

    const recap = buildWhatsAppRecapText(wrapped, "⚡");
    expect(recap).toContain("COFFEE WRAPPED");
    expect(recap).toContain("squirrels");
    expect(recap).toContain("croissants");

    // 7-day Wrapped Reminder window (Dec 25 - Dec 31 active, Jan 1 inactive)
    const dec25 = getWrappedReminderWindow(Date.parse("2026-12-25T14:00:00Z"));
    expect(dec25.active).toBe(true);
    expect(dec25.daysRemaining).toBe(7);
    const dec31 = getWrappedReminderWindow(Date.parse("2026-12-31T14:00:00Z"));
    expect(dec31.active).toBe(true);
    expect(dec31.daysRemaining).toBe(1);
    const jan1 = getWrappedReminderWindow(Date.parse("2027-01-01T14:00:00Z"));
    expect(jan1.active).toBe(false);
  });

  it("computes toggleable reactions, Crew Cafe Guide rankings, and Shared Crew Goals", () => {
    const prefs = buildDefaultPreferences();
    const rxTxs: readonly CoinTransaction[] = [
      { id: "r1", createdAtMs: NOW_MS - 5000, userName: "Bea", amount: 0, transactionType: "reaction", metadata: { click_id: "1", emoji: "🔥", active: true } },
      { id: "r2", createdAtMs: NOW_MS - 4000, userName: "Fer", amount: 0, transactionType: "reaction", metadata: { click_id: "1", emoji: "🔥", active: true } },
      // Fer toggles off 🔥
      { id: "r3", createdAtMs: NOW_MS - 3000, userName: "Fer", amount: 0, transactionType: "reaction", metadata: { click_id: "1", emoji: "🔥", active: false } },
      { id: "r4", createdAtMs: NOW_MS - 2000, userName: "Cris", amount: 0, transactionType: "reaction", metadata: { click_id: "1", emoji: "💀", active: true } },
    ];
    const rxMap = computeClickReactions(rxTxs, "Fer");
    const c1 = rxMap.get("1") ?? [];
    expect(c1.find((r) => r.emoji === "🔥")?.count).toBe(1);
    expect(c1.find((r) => r.emoji === "🔥")?.reactedByMe).toBe(false);
    expect(c1.find((r) => r.emoji === "💀")?.count).toBe(1);

    const cafeClicks: readonly ClickRecord[] = [
      ...SAMPLE_CLICKS,
      { id: "c-kb-1", createdAtMs: NOW_MS - 1000, userName: "Fer", value: 1, drinkId: 1, countryCode: "FR", cityName: "Paris", cafeName: "KB Coffee Roasters", cafeLat: 48.8794, cafeLon: 2.3396, rating: 5, note: "Best flat white" },
      { id: "c-kb-2", createdAtMs: NOW_MS - 500, userName: "Bea", value: 1, drinkId: 1, countryCode: "FR", cityName: "Paris", cafeName: "KB Coffee Roasters", cafeLat: 48.8794, cafeLon: 2.3396, rating: 4, note: "Sunny terrace" },
    ];
    const guide = buildCrewCafeGuide(cafeClicks, prefs);
    expect(guide.length).toBe(1);
    expect(guide[0]!.avgRating).toBe(4.5);
    expect(guide[0]!.visitCount).toBe(2);
    expect(searchCrewCafes(guide, "kb").length).toBe(1);

    const goals = computeCrewGoals(cafeClicks, prefs, NOW_MS, 120, 8);
    expect(goals.monthCups).toBe(7);
    expect(goals.yearCountries).toBe(4); // FR, ES, JP, NL
  });
});
