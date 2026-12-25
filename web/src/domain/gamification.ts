import {
  ALL_THEMES,
  USERS,
  type AchievementTrackDef,
  type CelebrationUnlock,
  type ClickRecord,
  type CoinTransaction,
  type GamificationMetrics,
  type MonarchHolding,
  type MonthlyCrownRecord,
  type SecretFeatDef,
  type TrackProgress,
  type UserId,
  type UserPreferences,
} from "../types/models";
import {
  DAILY_CAFFEINE_LIMIT_MG,
  getClickCaffeineMg,
  getMadridDateParts,
  isCoffeeDrink,
  isIcedDrink,
} from "./caffeine";
import { computeUnlockedThemes } from "./economy";
import { getCountryInfo, isCapitalCity } from "./world";

export const ACHIEVEMENT_TRACKS: readonly AchievementTrackDef[] = [
  {
    id: "total",
    title: "Universal Dedication",
    icon: "🏆",
    desc: "Overall drinks logged (Coffee + Tea, Hot + Iced).",
    tiers: [
      { level: "Bronze", name: "Daily Sipper", target: 100 },
      { level: "Silver", name: "Café Regular", target: 350 },
      { level: "Gold", name: "Beverage Devotee", target: 750 },
      { level: "Diamond", name: "Beverage Titan", target: 1500 },
    ],
  },
  {
    id: "coffee",
    title: "Espresso Mastery",
    icon: "☕",
    desc: "Total coffee cups consumed.",
    tiers: [
      { level: "Bronze", name: "Bean Novice", target: 150 },
      { level: "Silver", name: "Barista Artisan", target: 400 },
      { level: "Gold", name: "Espresso Virtuoso", target: 750 },
      { level: "Diamond", name: "Coffee Monarch", target: 1500 },
    ],
  },
  {
    id: "tea",
    title: "Zen Tea Garden",
    icon: "🍵",
    desc: "Total tea brews consumed.",
    tiers: [
      { level: "Bronze", name: "Leaf Initiate", target: 50 },
      { level: "Silver", name: "Herbal Sage", target: 125 },
      { level: "Gold", name: "Matcha Alchemist", target: 250 },
      { level: "Diamond", name: "Zen Monarch", target: 500 },
    ],
  },
  {
    id: "iced",
    title: "Sub-Zero Frost Realm",
    icon: "🧊",
    desc: "Total iced beverages consumed.",
    tiers: [
      { level: "Bronze", name: "Chilled Sipper", target: 15 },
      { level: "Silver", name: "Ice Sculptor", target: 50 },
      { level: "Gold", name: "Frost Titan", target: 120 },
      { level: "Diamond", name: "Sub-Zero Monarch", target: 250 },
    ],
  },
  {
    id: "streak",
    title: "Streak Sovereign",
    icon: "🔥",
    desc: "Unbroken consecutive daily logging streak.",
    tiers: [
      { level: "Bronze", name: "Spark", target: 7 },
      { level: "Silver", name: "Iron Flame", target: 21 },
      { level: "Gold", name: "Unstoppable Blaze", target: 45 },
      { level: "Diamond", name: "Eternal Inferno", target: 90 },
    ],
  },
  {
    id: "active_days",
    title: "Calendar Dedication",
    icon: "🗓️",
    desc: "Total unique days with at least one logged drink.",
    tiers: [
      { level: "Bronze", name: "Habit Initiate", target: 75 },
      { level: "Silver", name: "Steadfast Brewer", target: 220 },
      { level: "Gold", name: "Centurion", target: 350 },
      { level: "Diamond", name: "Bicentennial Legend", target: 500 },
    ],
  },
  {
    id: "early",
    title: "Dawn Patrol",
    icon: "🌅",
    desc: "Early morning drinks logged before 09:00 AM.",
    tiers: [
      { level: "Bronze", name: "Sunrise Sipper", target: 25 },
      { level: "Silver", name: "Early Rooster", target: 60 },
      { level: "Gold", name: "Dawn Monarch", target: 125 },
      { level: "Diamond", name: "Master of the Dawn", target: 250 },
    ],
  },
  {
    id: "night",
    title: "Midnight Society",
    icon: "🦉",
    desc: "Evening & late-night drinks logged after 19:00 PM.",
    tiers: [
      { level: "Bronze", name: "Dusk Drinker", target: 30 },
      { level: "Silver", name: "Twilight Scholar", target: 75 },
      { level: "Gold", name: "Midnight Monarch", target: 150 },
      { level: "Diamond", name: "Creature of the Night", target: 300 },
    ],
  },
  {
    id: "surge",
    title: "Velocity Overdrive",
    icon: "⚡",
    desc: "Days where 3 or more drinks were logged in 24 hours.",
    tiers: [
      { level: "Bronze", name: "Turbo Day", target: 35 },
      { level: "Silver", name: "Overdrive", target: 90 },
      { level: "Gold", name: "Hyper-Drive", target: 175 },
      { level: "Diamond", name: "Supersonic Monarch", target: 300 },
    ],
  },
  {
    id: "weekend",
    title: "Weekend Wanderer",
    icon: "🏖️",
    desc: "Total drinks logged on Saturdays and Sundays.",
    tiers: [
      { level: "Bronze", name: "Saturday Starter", target: 50 },
      { level: "Silver", name: "Sunday Brewer", target: 110 },
      { level: "Gold", name: "Weekend Warrior", target: 200 },
      { level: "Diamond", name: "Weekend Monarch", target: 350 },
    ],
  },
  {
    id: "combustion",
    title: "Combustion Overclock",
    icon: "💥",
    desc: "Days where daily caffeine reached >= 400 mg (On-Fire state).",
    tiers: [
      { level: "Bronze", name: "Ignition Spark", target: 1 },
      { level: "Silver", name: "Flamethrower", target: 5 },
      { level: "Gold", name: "Inferno Beast", target: 15 },
      { level: "Diamond", name: "Combustion Monarch", target: 35 },
    ],
  },
  {
    id: "world_explorer",
    title: "World Explorer",
    icon: "🌍",
    desc: "Visit different countries and expand your passport.",
    tiers: [
      { level: "Bronze", name: "First Stamp", target: 1 },
      { level: "Silver", name: "Frequent Flyer", target: 3 },
      { level: "Gold", name: "Globe Trotter", target: 8 },
      { level: "Diamond", name: "World Traveler", target: 15 },
      { level: "Master", name: "Nomad Supreme", target: 25 },
    ],
  },
  {
    id: "metropolis_explorer",
    title: "Metropolis Explorer",
    icon: "🏙️",
    desc: "Visit different cities across your coffee journeys.",
    tiers: [
      { level: "Bronze", name: "Urban Roamer", target: 3 },
      { level: "Silver", name: "City Hopper", target: 8 },
      { level: "Gold", name: "Metropolitan", target: 18 },
      { level: "Diamond", name: "Cosmopolitan", target: 35 },
      { level: "Master", name: "Global Citizen", target: 60 },
    ],
  },
];

export const SECRET_FEATS: readonly SecretFeatDef[] = [
  { id: "phantom", title: "The Phantom of 03:00", desc: "Logged a brew between 03:00 and 03:59 AM.", hint: "When the third hour tolls and the world sleeps, only the sleepless ghost distills the elixir..." },
  { id: "clockwork", title: "The Atomic Precisionist", desc: "Logged a beverage at the exact :00 minute mark.", hint: "When the gear strikes true north on the zero tick, drink without hesitation..." },
  { id: "power_nap", title: "Power Nap Protocol", desc: "Logged consecutive drinks 18–25 minutes apart.", hint: "Rest for a sparrow's slumber. Awaken and drink before the half-hour expires..." },
  { id: "cursed_fusion", title: "The Cursed Fusion", desc: "Logged a Coffee and a Tea within 90 seconds of each other.", hint: "Pour the essence of the roasted bean and the spirit of the leaf before the steam subsides..." },
  { id: "overclock", title: "Overclock Protocol", desc: "Consumed 4 or more drinks within a 2-hour window.", hint: "A tempest within a heartbeat. Four strikes before the hourglass turns twice..." },
  { id: "monastic", title: "The Monastic Vow", desc: "35+ consecutive identical beverage logs.", hint: "Thirty-five steps along a single path without turning your gaze..." },
  { id: "high_noon", title: "High Noon Apex", desc: "Brewed between 12:00 PM and 12:05 PM.", hint: "Strike when the sun reaches the true apex..." },
  { id: "all_nighter", title: "The All-Nighter", desc: "Logged a drink after 23:00 and another before 06:00 next morning.", hint: "Bridge the abyss of midnight without closing your eyes..." },
  { id: "alchemist", title: "The Grand Alchemist", desc: "Mastered all 4 chalices: Hot Coffee, Iced Coffee, Hot Tea, Iced Tea.", hint: "Four elemental chalices exist: Ember, Steam, Ice, and Mist..." },
  { id: "thermal_sandwich", title: "The Thermal Sandwich", desc: "Logged Iced -> Hot -> Iced in sequence.", hint: "Encase the burning ember between two slabs of frozen crystal..." },
  { id: "chromatic_sovereign", title: "The Chromatic Sovereign", desc: "Unlocked all 8 handcrafted palettes in the Theme Boutique.", hint: "Don every cloak tailored by the masters of bean and leaf..." },
  { id: "continent_hopper", title: "Continent Hopper", desc: "Logged drinks in 3+ different continents.", hint: "One cup per landmass. The equator is just a suggestion." },
  { id: "jet_lagged", title: "Jet Lagged", desc: "Logged drinks in 2 different countries within 24 hours.", hint: "Two flags in 24 hours. Where did you wake up?" },
  { id: "homebody", title: "The Homebody", desc: "Logged 100 consecutive drinks in your home country.", hint: "100 cups and never left the zip code." },
  { id: "capital_tour", title: "Capital Tour", desc: "Logged drinks in 3+ different national capitals.", hint: "Three seats of sovereign power. Three sacred brews." },
  { id: "twin_cities", title: "Twin Cities", desc: "Logged drinks in 2+ different cities within the same country.", hint: "Two metropolises under one flag." },
];

function computeActiveStreak(dateKeys: ReadonlySet<string>, nowMs: number): number {
  if (dateKeys.size === 0) return 0;
  const todayKey = getMadridDateParts(nowMs).dateKey;
  const yesterdayKey = getMadridDateParts(nowMs - 86_400_000).dateKey;

  let cursorMs = dateKeys.has(todayKey)
    ? nowMs
    : dateKeys.has(yesterdayKey)
    ? nowMs - 86_400_000
    : 0;
  if (cursorMs === 0) return 0;

  let streak = 0;
  while (dateKeys.has(getMadridDateParts(cursorMs).dateKey)) {
    streak += 1;
    cursorMs -= 86_400_000;
  }
  return streak;
}

function getIsoWeekKey(ms: number): string {
  const d = new Date(ms);
  const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

function buildTrackProgress(track: AchievementTrackDef, value: number): TrackProgress {
  let unlockedTierIndex = -1;
  for (let i = 0; i < track.tiers.length; i++) {
    if (value >= track.tiers[i]!.target) {
      unlockedTierIndex = i;
    }
  }
  const nextTier = track.tiers[unlockedTierIndex + 1];
  const nextTarget = nextTier ? nextTier.target : 0;
  const progressRatio = nextTarget > 0 ? Math.min(1, value / nextTarget) : 1;

  return {
    trackId: track.id,
    currentValue: value,
    unlockedTierIndex,
    nextTarget,
    progressRatio,
  };
}

function pickLeader(scores: Readonly<Record<UserId, number>>): UserId | "" {
  let bestUser: UserId | "" = "";
  let bestVal = 0;
  for (const u of USERS) {
    if (scores[u] > bestVal) {
      bestVal = scores[u];
      bestUser = u;
    }
  }
  return bestUser;
}

export function computeGamificationMetrics(
  clicks: readonly ClickRecord[],
  transactions: readonly CoinTransaction[],
  preferences: Readonly<Record<UserId, UserPreferences>>,
  nowMs: number
): GamificationMetrics {
  const sorted = [...clicks].sort((a, b) => a.createdAtMs - b.createdAtMs);
  const sevenDaysAgoMs = nowMs - 7 * 86_400_000;

  const streaks: Record<UserId, number> = { Cris: 0, Bea: 0, Fer: 0 };
  const userTracks: Record<UserId, TrackProgress[]> = { Cris: [], Bea: [], Fer: [] };
  const userSecretFeats: Record<UserId, string[]> = { Cris: [], Bea: [], Fer: [] };

  const weeklyCoffee: Record<UserId, number> = { Cris: 0, Bea: 0, Fer: 0 };
  const weeklyTea: Record<UserId, number> = { Cris: 0, Bea: 0, Fer: 0 };
  const weeklyIced: Record<UserId, number> = { Cris: 0, Bea: 0, Fer: 0 };
  const weeklyTotal: Record<UserId, number> = { Cris: 0, Bea: 0, Fer: 0 };

  // Weekly & Monthly buckets
  const weekBuckets = new Map<
    string,
    { coffee: Record<UserId, number>; tea: Record<UserId, number>; iced: Record<UserId, number>; total: Record<UserId, number> }
  >();
  const monthBuckets = new Map<
    string,
    { coffee: Record<UserId, number>; tea: Record<UserId, number>; total: Record<UserId, number> }
  >();

  for (const click of sorted) {
    const u = click.userName;
    const isCoffee = isCoffeeDrink(click.drinkId);
    const isIced = isIcedDrink(click.drinkId);

    if (click.createdAtMs >= sevenDaysAgoMs) {
      weeklyTotal[u] += click.value;
      if (isCoffee) weeklyCoffee[u] += click.value;
      else weeklyTea[u] += click.value;
      if (isIced) weeklyIced[u] += click.value;
    }

    const wk = getIsoWeekKey(click.createdAtMs);
    let wb = weekBuckets.get(wk);
    if (!wb) {
      wb = {
        coffee: { Cris: 0, Bea: 0, Fer: 0 },
        tea: { Cris: 0, Bea: 0, Fer: 0 },
        iced: { Cris: 0, Bea: 0, Fer: 0 },
        total: { Cris: 0, Bea: 0, Fer: 0 },
      };
      weekBuckets.set(wk, wb);
    }
    wb.total[u] += click.value;
    if (isCoffee) wb.coffee[u] += click.value;
    else wb.tea[u] += click.value;
    if (isIced) wb.iced[u] += click.value;

    const mk = getMadridDateParts(click.createdAtMs).monthKey;
    let mb = monthBuckets.get(mk);
    if (!mb) {
      mb = {
        coffee: { Cris: 0, Bea: 0, Fer: 0 },
        tea: { Cris: 0, Bea: 0, Fer: 0 },
        total: { Cris: 0, Bea: 0, Fer: 0 },
      };
      monthBuckets.set(mk, mb);
    }
    mb.total[u] += click.value;
    if (isCoffee) mb.coffee[u] += click.value;
    else mb.tea[u] += click.value;
  }

  // Per-user tracks & secret feats
  for (const u of USERS) {
    const uClicks = sorted.filter((c) => c.userName === u);
    const dateSet = new Set<string>();
    const dayCounts = new Map<string, number>();
    const dayCaffeine = new Map<string, number>();
    const countries = new Set<string>();
    const cities = new Set<string>();
    const continents = new Set<string>();
    const capitals = new Set<string>();
    const countryCities = new Map<string, Set<string>>();
    const drinkIdsSeen = new Set<number>();

    let totalCount = 0;
    let coffeeCount = 0;
    let teaCount = 0;
    let icedCount = 0;
    let earlyCount = 0;
    let nightCount = 0;
    let weekendCount = 0;

    const secrets = new Set<string>();
    let consecutiveSameDrink = 0;
    let prevDrinkId = 0;
    let consecutiveHome = 0;
    const homeCountry = preferences[u].defaultCountry.toUpperCase();

    for (let i = 0; i < uClicks.length; i++) {
      const c = uClicks[i]!;
      const parts = getMadridDateParts(c.createdAtMs);
      const isCoffee = isCoffeeDrink(c.drinkId);
      const isIced = isIcedDrink(c.drinkId);

      totalCount += c.value;
      if (isCoffee) coffeeCount += c.value;
      else teaCount += c.value;
      if (isIced) icedCount += c.value;
      if (parts.hour < 9) earlyCount += c.value;
      if (parts.hour >= 19) nightCount += c.value;
      if (parts.weekdayIndex >= 5) weekendCount += c.value;

      dateSet.add(parts.dateKey);
      dayCounts.set(parts.dateKey, (dayCounts.get(parts.dateKey) ?? 0) + c.value);
      const mg = getClickCaffeineMg(c);
      dayCaffeine.set(parts.dateKey, (dayCaffeine.get(parts.dateKey) ?? 0) + mg);

      drinkIdsSeen.add(c.drinkId);

      const cc = (c.countryCode || homeCountry).toUpperCase();
      const city = (c.cityName || preferences[u].defaultCity).trim();
      if (cc && cc !== "PLANE") {
        countries.add(cc);
        const info = getCountryInfo(cc);
        if (info.continent !== "Unknown" && info.continent !== "Sky") {
          continents.add(info.continent);
        }
        if (city) {
          cities.add(`${cc}:${city}`);
          if (isCapitalCity(cc, city)) capitals.add(`${cc}:${city.toLowerCase()}`);
          let setForCountry = countryCities.get(cc);
          if (!setForCountry) {
            setForCountry = new Set<string>();
            countryCities.set(cc, setForCountry);
          }
          setForCountry.add(city.toLowerCase());
        }
      }

      if (cc === homeCountry) consecutiveHome += 1;
      else consecutiveHome = 0;
      if (consecutiveHome >= 100) secrets.add("homebody");

      if (c.drinkId === prevDrinkId) consecutiveSameDrink += 1;
      else {
        prevDrinkId = c.drinkId;
        consecutiveSameDrink = 1;
      }
      if (consecutiveSameDrink >= 35) secrets.add("monastic");

      if (parts.hour === 3) secrets.add("phantom");
      if (parts.minute === 0) secrets.add("clockwork");
      if (parts.hour === 12 && parts.minute <= 5) secrets.add("high_noon");

      // Pairwise / sliding window secret checks
      if (i > 0) {
        const prev = uClicks[i - 1]!;
        const diffSec = (c.createdAtMs - prev.createdAtMs) / 1000;
        const diffMin = diffSec / 60;
        if (diffMin >= 18 && diffMin <= 25) secrets.add("power_nap");
        if (diffSec <= 90 && isCoffeeDrink(prev.drinkId) !== isCoffee) {
          secrets.add("cursed_fusion");
        }
        const prevParts = getMadridDateParts(prev.createdAtMs);
        if (prevParts.hour >= 23 && parts.hour < 6 && diffSec <= 8 * 3600) {
          secrets.add("all_nighter");
        }
        const prevCc = (prev.countryCode || homeCountry).toUpperCase();
        if (cc && prevCc && cc !== prevCc && cc !== "PLANE" && prevCc !== "PLANE" && diffSec <= 86_400) {
          secrets.add("jet_lagged");
        }
      }

      if (i >= 2) {
        const a = uClicks[i - 2]!;
        const b = uClicks[i - 1]!;
        if (isIcedDrink(a.drinkId) && !isIcedDrink(b.drinkId) && isIced) {
          secrets.add("thermal_sandwich");
        }
      }

      // Overclock: 4 drinks in 2 hours
      let windowCount = 0;
      for (let j = i; j >= 0 && c.createdAtMs - uClicks[j]!.createdAtMs <= 7_200_000; j--) {
        windowCount += uClicks[j]!.value;
      }
      if (windowCount >= 4) secrets.add("overclock");
    }

    if (drinkIdsSeen.size === 4) secrets.add("alchemist");
    if (continents.size >= 3) secrets.add("continent_hopper");
    if (capitals.size >= 3) secrets.add("capital_tour");
    for (const setForCountry of countryCities.values()) {
      if (setForCountry.size >= 2) {
        secrets.add("twin_cities");
        break;
      }
    }
    if (computeUnlockedThemes(transactions, u).length >= ALL_THEMES.length) {
      secrets.add("chromatic_sovereign");
    }

    const streak = computeActiveStreak(dateSet, nowMs);
    streaks[u] = streak;

    let surgeDays = 0;
    for (const cnt of dayCounts.values()) {
      if (cnt >= 3) surgeDays += 1;
    }
    let combustionDays = 0;
    for (const mg of dayCaffeine.values()) {
      if (mg >= DAILY_CAFFEINE_LIMIT_MG) combustionDays += 1;
    }

    const valuesByTrack: Readonly<Record<string, number>> = {
      total: totalCount,
      coffee: coffeeCount,
      tea: teaCount,
      iced: icedCount,
      streak,
      active_days: dateSet.size,
      early: earlyCount,
      night: nightCount,
      surge: surgeDays,
      weekend: weekendCount,
      combustion: combustionDays,
      world_explorer: countries.size,
      metropolis_explorer: cities.size,
    };

    userTracks[u] = ACHIEVEMENT_TRACKS.map((t) =>
      buildTrackProgress(t, valuesByTrack[t.id] ?? 0)
    );
    userSecretFeats[u] = Array.from(secrets);
  }

  // Weekly Monarch Hall of Fame
  const currentWeekKey = getIsoWeekKey(nowMs);
  const monarchKeys = ["coffee", "tea", "iced", "total"] as const;
  const monarchHallOfFame: Record<string, MonarchHolding[]> = {};
  const sortedWeeks = Array.from(weekBuckets.keys()).sort();

  for (const mk of monarchKeys) {
    const wins: Record<UserId, { weeks: number; lastWeek: string }> = {
      Cris: { weeks: 0, lastWeek: "" },
      Bea: { weeks: 0, lastWeek: "" },
      Fer: { weeks: 0, lastWeek: "" },
    };
    for (const wk of sortedWeeks) {
      const winner = pickLeader(weekBuckets.get(wk)![mk]);
      if (winner) {
        wins[winner].weeks += 1;
        wins[winner].lastWeek = wk;
      }
    }
    monarchHallOfFame[mk] = USERS.filter((u) => wins[u].weeks > 0)
      .map((u) => ({
        userName: u,
        weeksWon: wins[u].weeks,
        isCurrent: wins[u].lastWeek === currentWeekKey,
        lastHeldLabel: wins[u].lastWeek,
      }))
      .sort((a, b) => b.weeksWon - a.weeksWon);
  }

  // Monthly Hall of Fame
  const monthlyHallOfFame: MonthlyCrownRecord[] = Array.from(monthBuckets.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([monthKey, bucket]) => {
      const [y, m] = monthKey.split("-");
      const labelDate = new Date(Date.UTC(Number(y), Number(m) - 1, 1));
      const monthLabel = labelDate.toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
        timeZone: "UTC",
      });
      const coffeeWinner = pickLeader(bucket.coffee);
      const teaWinner = pickLeader(bucket.tea);
      const totalWinner = pickLeader(bucket.total);
      return {
        monthKey,
        monthLabel,
        coffeeWinner,
        coffeeCount: coffeeWinner ? bucket.coffee[coffeeWinner] : 0,
        teaWinner,
        teaCount: teaWinner ? bucket.tea[teaWinner] : 0,
        totalWinner,
        totalCount: totalWinner ? bucket.total[totalWinner] : 0,
      };
    });

  return {
    streaks,
    caffeineMonarch: pickLeader(weeklyCoffee),
    teaSovereign: pickLeader(weeklyTea),
    frostMonarch: pickLeader(weeklyIced),
    totalMonarch: pickLeader(weeklyTotal),
    monarchHallOfFame,
    userTracks,
    userSecretFeats,
    monthlyHallOfFame,
  };
}

export function diffUnlockedCelebrations(
  before: GamificationMetrics,
  after: GamificationMetrics,
  user: UserId
): readonly CelebrationUnlock[] {
  const unlocks: CelebrationUnlock[] = [];
  const beforeTracks = before.userTracks[user];
  const afterTracks = after.userTracks[user];

  for (let i = 0; i < afterTracks.length; i++) {
    const prev = beforeTracks[i];
    const next = afterTracks[i]!;
    if (prev && next.unlockedTierIndex > prev.unlockedTierIndex) {
      const trackDef = ACHIEVEMENT_TRACKS[i]!;
      const tierDef = trackDef.tiers[next.unlockedTierIndex]!;
      unlocks.push({
        type: "tier",
        title: `${trackDef.icon} ${tierDef.name}`,
        subtitle: `Unlocked ${tierDef.level} in ${trackDef.title}!`,
        rewardCoins: (next.unlockedTierIndex + 1) * 50,
      });
    }
  }

  const prevSecrets = new Set(before.userSecretFeats[user]);
  for (const featId of after.userSecretFeats[user]) {
    if (!prevSecrets.has(featId)) {
      const feat = SECRET_FEATS.find((f) => f.id === featId);
      if (feat) {
        unlocks.push({
          type: "secret",
          title: `🕵️ ${feat.title}`,
          subtitle: feat.desc,
          rewardCoins: 100,
        });
      }
    }
  }

  return unlocks;
}

export function getEarnedTitles(
  user: UserId,
  metrics: GamificationMetrics
): readonly string[] {
  const titles: string[] = [];
  if (metrics.caffeineMonarch === user) titles.push("👑 Caffeine Monarch");
  if (metrics.teaSovereign === user) titles.push("🍵 Tea Sovereign");
  if (metrics.frostMonarch === user) titles.push("🧊 Frost Monarch");
  if (metrics.totalMonarch === user) titles.push("🏆 Supreme Sipper");

  const tracks = metrics.userTracks[user];
  for (let i = 0; i < tracks.length; i++) {
    const p = tracks[i]!;
    if (p.unlockedTierIndex >= 0) {
      const def = ACHIEVEMENT_TRACKS[i]!;
      titles.push(`${def.icon} ${def.tiers[p.unlockedTierIndex]!.name}`);
    }
  }

  for (const featId of metrics.userSecretFeats[user]) {
    const feat = SECRET_FEATS.find((f) => f.id === featId);
    if (feat) titles.push(`🕵️ ${feat.title}`);
  }

  if (titles.length === 0) {
    titles.push("☕ Caffeine Apprentice");
  }
  return titles;
}

export function resolveUserTitle(
  user: UserId,
  pref: UserPreferences,
  metrics: GamificationMetrics
): string {
  if (pref.title && pref.title !== "RANDOM") {
    return pref.title;
  }
  const earned = getEarnedTitles(user, metrics);
  return earned[0] ?? "☕ Caffeine Apprentice";
}
