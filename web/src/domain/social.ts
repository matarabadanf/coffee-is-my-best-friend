import {
  REACTION_EMOJIS,
  type CafeGuideEntry,
  type CafePlaceSuggestion,
  type CafeReviewSnippet,
  type ClickRecord,
  type CoinTransaction,
  type CrewGoalsSnapshot,
  type ReactionEmoji,
  type ReactionSummary,
  type UserId,
  type UserPreferences,
} from "../types/models";
import { getMadridDateParts } from "./caffeine";
import { getCityCoordinates, getCountryInfo } from "./world";

export const DEFAULT_MONTHLY_CREW_TARGET = 120;
export const DEFAULT_ANNUAL_COUNTRIES_TARGET = 8;

function isReactionEmoji(value: unknown): value is ReactionEmoji {
  return typeof value === "string" && (REACTION_EMOJIS as readonly string[]).includes(value);
}

/**
 * Aggregates live stream reactions per clickId using toggle semantics
 * (each user's latest reaction transaction for a given clickId + emoji determines active state).
 */
export function computeClickReactions(
  transactions: readonly CoinTransaction[],
  currentUser: UserId
): ReadonlyMap<string, readonly ReactionSummary[]> {
  const sorted = [...transactions]
    .filter((t) => t.transactionType === "reaction")
    .sort((a, b) => a.createdAtMs - b.createdAtMs);

  // clickId -> emoji -> Map<UserId, boolean>
  const state = new Map<string, Map<ReactionEmoji, Map<UserId, boolean>>>();

  for (const tx of sorted) {
    const clickId = tx.metadata["click_id"];
    const emoji = tx.metadata["emoji"];
    if (typeof clickId !== "string" || !clickId || !isReactionEmoji(emoji)) continue;
    const active = tx.metadata["active"] !== false;

    let byEmoji = state.get(clickId);
    if (!byEmoji) {
      byEmoji = new Map();
      state.set(clickId, byEmoji);
    }
    let byUser = byEmoji.get(emoji);
    if (!byUser) {
      byUser = new Map();
      byEmoji.set(emoji, byUser);
    }
    byUser.set(tx.userName, active);
  }

  const result = new Map<string, ReactionSummary[]>();
  for (const [clickId, byEmoji] of state.entries()) {
    const summaries: ReactionSummary[] = [];
    for (const emoji of REACTION_EMOJIS) {
      const byUser = byEmoji.get(emoji);
      if (!byUser) continue;
      const activeUsers: UserId[] = [];
      for (const [u, isActive] of byUser.entries()) {
        if (isActive) activeUsers.push(u);
      }
      if (activeUsers.length > 0) {
        summaries.push({
          emoji,
          count: activeUsers.length,
          users: activeUsers,
          reactedByMe: activeUsers.includes(currentUser),
        });
      }
    }
    if (summaries.length > 0) {
      result.set(clickId, summaries);
    }
  }

  return result;
}

/**
 * Builds the ranked "Crew's Best Cafés" guide from all clicks tagged with a cafeName.
 */
export function buildCrewCafeGuide(
  clicks: readonly ClickRecord[],
  preferences: Readonly<Record<UserId, UserPreferences>>
): readonly CafeGuideEntry[] {
  const map = new Map<
    string,
    {
      cafeName: string;
      cityName: string;
      countryCode: string;
      flag: string;
      lat: number;
      lon: number;
      ratingSum: number;
      ratedCount: number;
      visitCount: number;
      visitors: Set<UserId>;
      reviews: CafeReviewSnippet[];
    }
  >();

  for (const c of clicks) {
    const rawCafe = c.cafeName?.trim();
    if (!rawCafe) continue;

    const pref = preferences[c.userName];
    const cc = (c.countryCode || pref.defaultCountry).toUpperCase();
    const city = (c.cityName || pref.defaultCity).trim();
    const info = getCountryInfo(cc);
    const key = `${rawCafe.toLowerCase()}|${city.toLowerCase()}|${cc}`;

    let entry = map.get(key);
    if (!entry) {
      const [fallbackLat, fallbackLon] = getCityCoordinates(cc, city);
      entry = {
        cafeName: rawCafe,
        cityName: city,
        countryCode: cc,
        flag: info.flag,
        lat: c.cafeLat ?? fallbackLat,
        lon: c.cafeLon ?? fallbackLon,
        ratingSum: 0,
        ratedCount: 0,
        visitCount: 0,
        visitors: new Set(),
        reviews: [],
      };
      map.set(key, entry);
    } else if (c.cafeLat !== undefined && c.cafeLon !== undefined) {
      entry.lat = c.cafeLat;
      entry.lon = c.cafeLon;
    }

    entry.visitCount += c.value;
    entry.visitors.add(c.userName);

    const rating = c.rating && c.rating >= 1 && c.rating <= 5 ? c.rating : 0;
    if (rating > 0) {
      entry.ratingSum += rating;
      entry.ratedCount += 1;
    }
    if (rating > 0 || (c.note && c.note.trim())) {
      entry.reviews.push({
        userName: c.userName,
        note: c.note?.trim() ?? "",
        rating,
        createdAtMs: c.createdAtMs,
      });
    }
  }

  return Array.from(map.entries())
    .map(([key, val]) => ({
      key,
      cafeName: val.cafeName,
      cityName: val.cityName,
      countryCode: val.countryCode,
      flag: val.flag,
      lat: val.lat,
      lon: val.lon,
      avgRating:
        val.ratedCount > 0 ? Math.round((val.ratingSum / val.ratedCount) * 10) / 10 : 0,
      ratedCount: val.ratedCount,
      visitCount: val.visitCount,
      visitors: Array.from(val.visitors),
      reviews: [...val.reviews].sort((a, b) => b.createdAtMs - a.createdAtMs),
    }))
    .sort((a, b) => b.avgRating - a.avgRating || b.visitCount - a.visitCount);
}

/**
 * Instant 0ms local search against previously visited crew cafés.
 */
export function searchCrewCafes(
  guide: readonly CafeGuideEntry[],
  query: string
): readonly CafePlaceSuggestion[] {
  const q = query.trim().toLowerCase();
  const matches = q
    ? guide.filter(
        (g) =>
          g.cafeName.toLowerCase().includes(q) ||
          g.cityName.toLowerCase().includes(q) ||
          g.countryCode.toLowerCase().includes(q)
      )
    : guide.slice(0, 4);

  return matches.slice(0, 4).map((g) => ({
    id: `crew-${g.key}`,
    name: g.cafeName,
    city: g.cityName,
    countryCode: g.countryCode,
    lat: g.lat,
    lon: g.lon,
    source: "crew" as const,
    crewAvgRating: g.avgRating,
    crewVisits: g.visitCount,
  }));
}

export function computeCrewGoals(
  clicks: readonly ClickRecord[],
  preferences: Readonly<Record<UserId, UserPreferences>>,
  nowMs: number,
  monthTarget = DEFAULT_MONTHLY_CREW_TARGET,
  yearCountriesTarget = DEFAULT_ANNUAL_COUNTRIES_TARGET
): CrewGoalsSnapshot {
  const nowParts = getMadridDateParts(nowMs);
  const currentMonthKey = nowParts.monthKey;
  const currentYear = Number(nowParts.dateKey.slice(0, 4));
  const monthLabel = new Date(nowMs).toLocaleDateString("en-US", {
    month: "long",
    timeZone: "Europe/Madrid",
  });

  let monthCups = 0;
  const yearCountries = new Set<string>();

  for (const c of clicks) {
    const parts = getMadridDateParts(c.createdAtMs);
    if (parts.monthKey === currentMonthKey) {
      monthCups += c.value;
    }
    if (Number(parts.dateKey.slice(0, 4)) === currentYear) {
      const cc = (c.countryCode || preferences[c.userName].defaultCountry).toUpperCase();
      if (cc && cc !== "PLANE") yearCountries.add(cc);
    }
  }

  return {
    monthLabel,
    monthCups,
    monthTarget,
    monthPct: Math.min(100, Math.round((monthCups / Math.max(1, monthTarget)) * 100)),
    yearLabel: currentYear,
    yearCountries: yearCountries.size,
    yearCountriesTarget,
    yearCountriesPct: Math.min(
      100,
      Math.round((yearCountries.size / Math.max(1, yearCountriesTarget)) * 100)
    ),
  };
}
