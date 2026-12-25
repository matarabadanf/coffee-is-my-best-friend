import type { ClickRecord, DrinkId, UserId, UserPreferences } from "../types/models";
import {
  COFFEE_COST_EUR,
  getClickCaffeineMg,
  getDrinkDescriptor,
  getMadridDateParts,
  isCoffeeDrink,
  isIcedDrink,
  TEA_COST_EUR,
} from "./caffeine";
import { getCountryInfo } from "./world";

export interface BrewDnaProfile {
  readonly userName: UserId;
  readonly totalDrinks: number;
  readonly activeDays: number;
  readonly avgPerActiveDay: number;
  readonly longestStreakDays: number;
  readonly recordDayCount: number;
  readonly recordDayDate: string;
  readonly chronotype: string;
  readonly chronotypeDesc: string;
  readonly signatureDrinkName: string;
  readonly signatureDrinkEmoji: string;
  readonly icedPct: number;
  readonly coffeePct: number;
  readonly favoriteCityLabel: string;
  readonly totalCaffeineGrams: number;
  readonly totalCostEur: number;
  readonly uniqueCountries: number;
}

export interface HeadToHeadMetric {
  readonly label: string;
  readonly valueA: number;
  readonly valueB: number;
  readonly displayA: string;
  readonly displayB: string;
  readonly winner: "A" | "B" | "tie";
}

export interface HeadToHeadComparison {
  readonly profileA: BrewDnaProfile;
  readonly profileB: BrewDnaProfile;
  readonly metrics: readonly HeadToHeadMetric[];
  readonly scoreA: number;
  readonly scoreB: number;
}

function computeLongestStreak(sortedDateKeys: readonly string[]): number {
  if (sortedDateKeys.length === 0) return 0;
  let longest = 1;
  let current = 1;

  for (let i = 1; i < sortedDateKeys.length; i++) {
    const prevMs = Date.parse(`${sortedDateKeys[i - 1]}T00:00:00Z`);
    const curMs = Date.parse(`${sortedDateKeys[i]}T00:00:00Z`);
    const diffDays = Math.round((curMs - prevMs) / 86_400_000);
    if (diffDays === 1) {
      current += 1;
      if (current > longest) longest = current;
    } else if (diffDays > 1) {
      current = 1;
    }
  }
  return longest;
}

export function computeBrewDna(
  clicks: readonly ClickRecord[],
  user: UserId,
  pref: UserPreferences
): BrewDnaProfile {
  const uClicks = clicks.filter((c) => c.userName === user);
  const dayCounts = new Map<string, number>();
  const drinkCounts: Record<DrinkId, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
  const cityCounts = new Map<string, number>();
  const countries = new Set<string>();

  let totalDrinks = 0;
  let coffeeCount = 0;
  let teaCount = 0;
  let icedCount = 0;
  let totalCaffeineMg = 0;
  let morningCount = 0; // < 11
  let afternoonCount = 0; // 11..17
  let eveningCount = 0; // >= 18

  for (const c of uClicks) {
    const parts = getMadridDateParts(c.createdAtMs);
    totalDrinks += c.value;
    totalCaffeineMg += getClickCaffeineMg(c);
    drinkCounts[c.drinkId] += c.value;
    dayCounts.set(parts.dateKey, (dayCounts.get(parts.dateKey) ?? 0) + c.value);

    if (isCoffeeDrink(c.drinkId)) coffeeCount += c.value;
    else teaCount += c.value;
    if (isIcedDrink(c.drinkId)) icedCount += c.value;

    if (parts.hour < 11) morningCount += c.value;
    else if (parts.hour < 18) afternoonCount += c.value;
    else eveningCount += c.value;

    const cc = (c.countryCode || pref.defaultCountry).toUpperCase();
    const city = (c.cityName || pref.defaultCity).trim();
    if (cc && cc !== "PLANE") {
      countries.add(cc);
      const key = `${cc}:${city}`;
      cityCounts.set(key, (cityCounts.get(key) ?? 0) + c.value);
    }
  }

  const sortedDays = Array.from(dayCounts.keys()).sort();
  const longestStreakDays = computeLongestStreak(sortedDays);

  let recordDayCount = 0;
  let recordDayDate = "—";
  for (const [dk, cnt] of dayCounts.entries()) {
    if (cnt > recordDayCount) {
      recordDayCount = cnt;
      recordDayDate = dk;
    }
  }

  // Signature drink
  let sigId: DrinkId = 1;
  let sigMax = -1;
  for (const id of [1, 2, 3, 4] as const) {
    if (drinkCounts[id] > sigMax) {
      sigMax = drinkCounts[id];
      sigId = id;
    }
  }
  const sigDesc = getDrinkDescriptor(sigId);

  // Chronotype
  let chronotype = "Balanced Sipper";
  let chronotypeDesc = "Steady caffeine rhythm across the day.";
  if (totalDrinks > 0) {
    if (morningCount >= afternoonCount && morningCount >= eveningCount) {
      chronotype = "Dawn Roaster";
      chronotypeDesc = "Most pours happen before 11:00 AM.";
    } else if (eveningCount >= morningCount && eveningCount >= afternoonCount) {
      chronotype = "Midnight Alchemist";
      chronotypeDesc = "Thrives on evening & late-night brews.";
    } else {
      chronotype = "Afternoon Engine";
      chronotypeDesc = "Peak velocity hits between 11:00 and 18:00.";
    }
  }

  // Favorite city
  let favoriteCityLabel = `${getCountryInfo(pref.defaultCountry).flag} ${pref.defaultCity}`;
  let topCityCount = 0;
  for (const [key, cnt] of cityCounts.entries()) {
    if (cnt > topCityCount) {
      topCityCount = cnt;
      const [cc, city] = key.split(":");
      favoriteCityLabel = `${getCountryInfo(cc ?? "").flag} ${city ?? ""}`;
    }
  }

  const activeDays = dayCounts.size;
  const totalCostEur = coffeeCount * COFFEE_COST_EUR + teaCount * TEA_COST_EUR;

  return {
    userName: user,
    totalDrinks,
    activeDays,
    avgPerActiveDay: activeDays > 0 ? Math.round((totalDrinks / activeDays) * 100) / 100 : 0,
    longestStreakDays,
    recordDayCount,
    recordDayDate,
    chronotype,
    chronotypeDesc,
    signatureDrinkName: sigDesc.name,
    signatureDrinkEmoji: sigDesc.emoji,
    icedPct: totalDrinks > 0 ? Math.round((icedCount / totalDrinks) * 100) : 0,
    coffeePct: totalDrinks > 0 ? Math.round((coffeeCount / totalDrinks) * 100) : 0,
    favoriteCityLabel,
    totalCaffeineGrams: Math.round((totalCaffeineMg / 1000) * 10) / 10,
    totalCostEur: Math.round(totalCostEur * 100) / 100,
    uniqueCountries: countries.size,
  };
}

export function computeHeadToHead(
  clicks: readonly ClickRecord[],
  preferences: Readonly<Record<UserId, UserPreferences>>,
  userA: UserId,
  userB: UserId
): HeadToHeadComparison {
  const profileA = computeBrewDna(clicks, userA, preferences[userA]);
  const profileB = computeBrewDna(clicks, userB, preferences[userB]);

  const makeRow = (
    label: string,
    valueA: number,
    valueB: number,
    displayA: string,
    displayB: string
  ): HeadToHeadMetric => ({
    label,
    valueA,
    valueB,
    displayA,
    displayB,
    winner: valueA > valueB ? "A" : valueB > valueA ? "B" : "tie",
  });

  const metrics: HeadToHeadMetric[] = [
    makeRow("Total Cups", profileA.totalDrinks, profileB.totalDrinks, `${profileA.totalDrinks}`, `${profileB.totalDrinks}`),
    makeRow("Longest Streak", profileA.longestStreakDays, profileB.longestStreakDays, `${profileA.longestStreakDays}d`, `${profileB.longestStreakDays}d`),
    makeRow("Record Single Day", profileA.recordDayCount, profileB.recordDayCount, `${profileA.recordDayCount} cups`, `${profileB.recordDayCount} cups`),
    makeRow("Avg / Active Day", profileA.avgPerActiveDay, profileB.avgPerActiveDay, `${profileA.avgPerActiveDay}`, `${profileB.avgPerActiveDay}`),
    makeRow("Total Caffeine", profileA.totalCaffeineGrams, profileB.totalCaffeineGrams, `${profileA.totalCaffeineGrams}g`, `${profileB.totalCaffeineGrams}g`),
    makeRow("Iced Ratio", profileA.icedPct, profileB.icedPct, `${profileA.icedPct}%`, `${profileB.icedPct}%`),
    makeRow("Countries Visited", profileA.uniqueCountries, profileB.uniqueCountries, `${profileA.uniqueCountries}`, `${profileB.uniqueCountries}`),
  ];

  let scoreA = 0;
  let scoreB = 0;
  for (const m of metrics) {
    if (m.winner === "A") scoreA += 1;
    else if (m.winner === "B") scoreB += 1;
  }

  return { profileA, profileB, metrics, scoreA, scoreB };
}
