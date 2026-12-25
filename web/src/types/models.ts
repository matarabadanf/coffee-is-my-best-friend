export const USERS = ["Cris", "Bea", "Fer"] as const;
export type UserId = (typeof USERS)[number];

/** 1: Hot Coffee, 2: Hot Tea, 3: Iced Coffee, 4: Iced Tea */
export type DrinkId = 1 | 2 | 3 | 4;
export type DrinkCategory = "coffee" | "tea";
export type DrinkTemp = "hot" | "iced";

export const ALL_THEMES = [
  "Latte (Light)",
  "Espresso (Dark)",
  "Matcha (Green)",
  "Caramel Macchiato (Amber)",
  "Strawberry Frappé (Pink)",
  "Taro Boba (Purple)",
  "Midnight Cyber Brew (Dark Neon)",
  "Velvet Mocha (Cocoa)",
] as const;
export type ThemeId = (typeof ALL_THEMES)[number];

export const ALL_STYLES = [
  "Modern Flat",
  "Glassmorphism",
  "Neumorphism",
] as const;
export type UiStyleId = (typeof ALL_STYLES)[number];

export type AmbientIntensity = "off" | "subtle" | "vibrant";

export interface ThemeMetadata {
  readonly id: ThemeId;
  readonly shortName: string;
  readonly price: number;
  readonly desc: string;
  readonly icon: string;
  readonly isDark: boolean;
  readonly swatch: readonly [string, string, string];
}

export interface ClickRecord {
  readonly id: string;
  readonly createdAtMs: number;
  readonly userName: UserId;
  readonly value: number;
  readonly drinkId: DrinkId;
  readonly countryCode: string; // "" if not recorded
  readonly cityName: string;    // "" if not recorded
  readonly note?: string;       // optional barista note (e.g. "Oat flat white")
  readonly cafeName?: string;   // optional tagged café name
  readonly cafeLat?: number;    // exact café latitude
  readonly cafeLon?: number;    // exact café longitude
  readonly rating?: number;     // optional 1..5 stars
  readonly caffeineMg?: number; // optional exact override (e.g. 63mg espresso, 180mg cold brew)
}

export const REACTION_EMOJIS = ["☕", "🔥", "💀", "👏"] as const;
export type ReactionEmoji = (typeof REACTION_EMOJIS)[number];

export interface ReactionSummary {
  readonly emoji: ReactionEmoji;
  readonly count: number;
  readonly users: readonly UserId[];
  readonly reactedByMe: boolean;
}

export interface CafePlaceSuggestion {
  readonly id: string;
  readonly name: string;
  readonly city: string;
  readonly countryCode: string;
  readonly lat: number;
  readonly lon: number;
  readonly source: "crew" | "osm";
  readonly crewAvgRating?: number;
  readonly crewVisits?: number;
}

export interface CafeReviewSnippet {
  readonly userName: UserId;
  readonly note: string;
  readonly rating: number;
  readonly createdAtMs: number;
}

export interface CafeGuideEntry {
  readonly key: string;
  readonly cafeName: string;
  readonly cityName: string;
  readonly countryCode: string;
  readonly flag: string;
  readonly lat: number;
  readonly lon: number;
  readonly avgRating: number;
  readonly ratedCount: number;
  readonly visitCount: number;
  readonly visitors: readonly UserId[];
  readonly reviews: readonly CafeReviewSnippet[];
}

export interface CrewGoalsSnapshot {
  readonly monthLabel: string;
  readonly monthCups: number;
  readonly monthTarget: number;
  readonly monthPct: number;
  readonly yearLabel: number;
  readonly yearCountries: number;
  readonly yearCountriesTarget: number;
  readonly yearCountriesPct: number;
}

export interface LogDrinkExtras {
  readonly customCreatedAtMs?: number;
  readonly note?: string;
  readonly cafeName?: string;
  readonly cafeLat?: number;
  readonly cafeLon?: number;
  readonly rating?: number;
  readonly caffeineMg?: number;
}

export interface CoinTransaction {
  readonly id: string;
  readonly createdAtMs: number;
  readonly userName: UserId;
  readonly amount: number;
  readonly transactionType: string;
  readonly metadata: Readonly<Record<string, unknown>>;
}

export interface UserPreferences {
  readonly userName: UserId;
  readonly theme: ThemeId;
  readonly uiStyle: UiStyleId;
  readonly emoji: string;
  readonly title: string; // "" means automatic/random
  readonly defaultCountry: string;
  readonly defaultCity: string;
  readonly shareLiveLocation: boolean;
  readonly hasSeenWelcome: boolean;
  readonly dailyCaffeineLimitMg: number;
  readonly sleepThresholdMg: number;
  readonly ambientIntensity: AmbientIntensity;
}

export interface CountryInfo {
  readonly code: string;
  readonly name: string;
  readonly flag: string;
  readonly continent: string;
  readonly lat: number;
  readonly lon: number;
  readonly capital: string;
  readonly cities: readonly string[];
}

export interface AchievementTierDef {
  readonly level: "Bronze" | "Silver" | "Gold" | "Diamond" | "Master";
  readonly name: string;
  readonly target: number;
}

export interface AchievementTrackDef {
  readonly id: string;
  readonly title: string;
  readonly icon: string;
  readonly desc: string;
  readonly tiers: readonly AchievementTierDef[];
}

export interface SecretFeatDef {
  readonly id: string;
  readonly title: string;
  readonly desc: string;
  readonly hint: string;
}

export interface TrackProgress {
  readonly trackId: string;
  readonly currentValue: number;
  readonly unlockedTierIndex: number; // -1 if none
  readonly nextTarget: number;        // 0 if maxed
  readonly progressRatio: number;     // 0..1
}

export interface MonarchHolding {
  readonly userName: UserId;
  readonly weeksWon: number;
  readonly isCurrent: boolean;
  readonly lastHeldLabel: string;
}

export interface MonthlyCrownRecord {
  readonly monthKey: string;   // "2026-08"
  readonly monthLabel: string; // "Aug 2026"
  readonly coffeeWinner: UserId | "";
  readonly coffeeCount: number;
  readonly teaWinner: UserId | "";
  readonly teaCount: number;
  readonly totalWinner: UserId | "";
  readonly totalCount: number;
}

export interface GamificationMetrics {
  readonly streaks: Readonly<Record<UserId, number>>;
  readonly caffeineMonarch: UserId | "";
  readonly teaSovereign: UserId | "";
  readonly frostMonarch: UserId | "";
  readonly totalMonarch: UserId | "";
  readonly monarchHallOfFame: Readonly<Record<string, readonly MonarchHolding[]>>;
  readonly userTracks: Readonly<Record<UserId, readonly TrackProgress[]>>;
  readonly userSecretFeats: Readonly<Record<UserId, readonly string[]>>;
  readonly monthlyHallOfFame: readonly MonthlyCrownRecord[];
}

export interface CelebrationUnlock {
  readonly type: "tier" | "secret";
  readonly title: string;
  readonly subtitle: string;
  readonly rewardCoins: number;
}

export interface CityVisitStat {
  readonly key: string;
  readonly countryCode: string;
  readonly countryName: string;
  readonly flag: string;
  readonly cityName: string;
  readonly lat: number;
  readonly lon: number;
  readonly totalDrinks: number;
  readonly coffeeCount: number;
  readonly teaCount: number;
  readonly firstVisitedMs: number;
  readonly lastVisitedMs: number;
  readonly byUser: Readonly<Record<UserId, number>>;
}

export interface FlightHop {
  readonly id: string;
  readonly userName: UserId;
  readonly fromCity: string;
  readonly toCity: string;
  readonly fromCoords: readonly [number, number];
  readonly toCoords: readonly [number, number];
  readonly distanceKm: number;
  readonly timestampMs: number;
}

export interface PassportStats {
  readonly totalDrinks: number;
  readonly uniqueCountries: number;
  readonly uniqueCities: number;
  readonly uniqueContinents: number;
  readonly totalDistanceKm: number;
  readonly cities: readonly CityVisitStat[];
  readonly flightHops: readonly FlightHop[];
  readonly countryCounts: Readonly<Record<string, number>>;
}
