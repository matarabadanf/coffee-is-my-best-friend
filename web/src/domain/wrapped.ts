import { USERS, type ClickRecord, type UserId, type UserPreferences } from "../types/models";
import {
  getClickCaffeineMg,
  getMadridDateParts,
  isCoffeeDrink,
  isIcedDrink,
} from "./caffeine";
import { computeBrewDna } from "./insights";
import { computePassportStats, getCityCoordinates, getCountryInfo, haversineKm } from "./world";

export interface CoffeeTwinPair {
  readonly userA: UserId;
  readonly userB: UserId;
  readonly syncCount: number;
  readonly lastSyncMs: number;
}

export interface CrewChemistrySummary {
  readonly totalSyncedPours: number;
  readonly pairs: readonly CoffeeTwinPair[];
  readonly topPair: CoffeeTwinPair | null;
}

export interface WrappedArchetype {
  readonly name: string;
  readonly tagline: string;
  readonly diagnosis: string;
  readonly emoji: string;
  readonly gradient: string;
}

export interface CrewSuperlative {
  readonly id: string;
  readonly emoji: string;
  readonly title: string;
  readonly winner: UserId | "";
  readonly statLabel: string;
}

export interface NoteRankItem {
  readonly note: string;
  readonly count: number;
}

export interface RivalSummary {
  readonly rivalUser: UserId | "";
  readonly cupDelta: number; // positive = user leads rival, negative = user trails rival
  readonly summaryText: string;
}

export interface CoffeeWrappedReport {
  readonly userName: UserId;
  readonly scopeLabel: string;
  readonly totalDrinks: number;
  readonly coffees: number;
  readonly teas: number;
  readonly hotCoffees: number;
  readonly icedCoffees: number;
  readonly hotTeas: number;
  readonly icedTeas: number;
  readonly iced: number;
  readonly litersBrewed: number;
  readonly bathtubsFilled: number;
  readonly stackedMeters: number;
  readonly heightComparison: string;
  readonly beansSacrificed: number;
  readonly squirrelsOrbited: number;
  readonly caffeineGrams: number;
  readonly estimatedSpendEur: number;
  readonly croissantsEquivalent: number;
  readonly budgetFlightsEquivalent: number;
  readonly pizzasEquivalent: number;
  readonly avocadoToastsEquivalent: number;
  readonly activeDays: number;
  readonly longestStreakDays: number;
  readonly longestDroughtDays: number;
  readonly recordDayCount: number;
  readonly recordDayMg: number;
  readonly recordDayDate: string;
  readonly peakHourLabel: string;
  readonly favoriteWeekday: string;
  readonly weekendPct: number;
  readonly earliestPourTime: string;
  readonly earliestPourDate: string;
  readonly latestPourTime: string;
  readonly latestPourDate: string;
  readonly fastestGapMinutes: number | null;
  readonly signatureDrinkName: string;
  readonly signatureDrinkEmoji: string;
  readonly loyaltyLabel: string;
  readonly archetype: WrappedArchetype;
  readonly uniqueCountries: number;
  readonly uniqueCities: number;
  readonly uniqueContinents: number;
  readonly totalDistanceKm: number;
  readonly earthCircumferencePct: number;
  readonly furthestCityLabel: string;
  readonly furthestCityKm: number;
  readonly longestHopLabel: string;
  readonly longestHopKm: number;
  readonly coffeeTwinUser: UserId | "";
  readonly coffeeTwinCount: number;
  readonly crewRank: number;
  readonly crewSharePct: number;
  readonly rival: RivalSummary;
  readonly superlatives: readonly CrewSuperlative[];
  readonly mySuperlatives: readonly CrewSuperlative[];
  readonly topNotes: readonly NoteRankItem[];
}

export interface SmartInsight {
  readonly emoji: string;
  readonly headline: string;
  readonly detail: string;
}

export interface WrappedReminderWindow {
  readonly active: boolean;
  readonly year: number;
  readonly daysRemaining: number;
}

/**
 * Active for 7 days during the final week of every year (Dec 25 00:00 -> Jan 1 00:00 Madrid time).
 */
export function getWrappedReminderWindow(nowMs: number): WrappedReminderWindow {
  const parts = getMadridDateParts(nowMs);
  const year = Number(parts.dateKey.slice(0, 4));
  const month = Number(parts.dateKey.slice(5, 7));
  const day = Number(parts.dateKey.slice(8, 10));

  const active = month === 12 && day >= 25 && day <= 31;
  const daysRemaining = active ? 32 - day : 0;

  return {
    active,
    year,
    daysRemaining,
  };
}

const WEEKDAY_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

function formatTimeHM(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function getHeightComparison(meters: number): string {
  if (meters <= 0) return "Still waiting for cup #1!";
  if (meters < 2) return `About the height of a very caffeinated penguin (${meters}m)`;
  if (meters < 6) return `Roughly ${(meters / 1.75).toFixed(1)} humans stacked on top of each other`;
  if (meters < 18) return `As tall as ${(meters / 5.2).toFixed(1)} adult giraffes`;
  if (meters < 60) return `Towering over a ${Math.max(2, Math.round(meters / 3.2))}-story apartment building`;
  return `${Math.round((meters / 330) * 100)}% of the Eiffel Tower's height`;
}

/**
 * Counts how many times two distinct crew members logged a drink within 30 minutes of each other.
 */
export function computeCrewChemistry(clicks: readonly ClickRecord[]): CrewChemistrySummary {
  const sorted = [...clicks].sort((a, b) => a.createdAtMs - b.createdAtMs);
  const windowMs = 30 * 60_000;

  const pairCounts = new Map<string, { userA: UserId; userB: UserId; count: number; lastMs: number }>();
  const usedClickForPair = new Set<string>();
  let totalSyncedPours = 0;

  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i]!;
    for (let j = i + 1; j < sorted.length; j++) {
      const b = sorted[j]!;
      if (b.createdAtMs - a.createdAtMs > windowMs) break;
      if (a.userName === b.userName) continue;

      const [u1, u2] = a.userName < b.userName ? [a.userName, b.userName] : [b.userName, a.userName];
      const pairKey = `${u1}:${u2}`;
      const dedupeKey = `${pairKey}:${a.id}`;
      if (usedClickForPair.has(dedupeKey)) continue;
      usedClickForPair.add(dedupeKey);

      totalSyncedPours += 1;
      const prev = pairCounts.get(pairKey);
      if (prev) {
        prev.count += 1;
        prev.lastMs = Math.max(prev.lastMs, b.createdAtMs);
      } else {
        pairCounts.set(pairKey, { userA: u1, userB: u2, count: 1, lastMs: b.createdAtMs });
      }
    }
  }

  const pairs: CoffeeTwinPair[] = Array.from(pairCounts.values())
    .map((p) => ({
      userA: p.userA,
      userB: p.userB,
      syncCount: p.count,
      lastSyncMs: p.lastMs,
    }))
    .sort((a, b) => b.syncCount - a.syncCount);

  return {
    totalSyncedPours,
    pairs,
    topPair: pairs[0] ?? null,
  };
}

function classifyArchetype(
  totalDrinks: number,
  coffees: number,
  teas: number,
  iced: number,
  uniqueCountries: number,
  peakHour: number
): WrappedArchetype {
  if (totalDrinks === 0) {
    return {
      name: "The Freshly Ground",
      tagline: "Your first legendary pour is waiting right around the corner.",
      diagnosis: "Status: Suspiciously well-rested. Rectify immediately.",
      emoji: "🌱",
      gradient: "linear-gradient(135deg, #4A3B32 0%, #92400E 100%)",
    };
  }
  const teaRatio = teas / totalDrinks;
  const icedRatio = iced / totalDrinks;
  if (uniqueCountries >= 4) {
    return {
      name: "The Globe-Trotting Roaster",
      tagline: "Passport full of ink, cup always warm across borders.",
      diagnosis: "Will happily sprint through Terminal 2 for a decent flat white.",
      emoji: "🌍",
      gradient: "linear-gradient(135deg, #0369A1 0%, #7C3AED 100%)",
    };
  }
  if (teaRatio >= 0.48) {
    return {
      name: "The Zen Leaf Architect",
      tagline: "Calm precision, botanical clarity, zero jitters.",
      diagnosis: "Politely judging espresso addicts while radiating inner peace.",
      emoji: "🍵",
      gradient: "linear-gradient(135deg, #166534 0%, #0D9488 100%)",
    };
  }
  if (icedRatio >= 0.38) {
    return {
      name: "The Sub-Zero Barista",
      tagline: "Ice clinking in every season — cold brew runs in your veins.",
      diagnosis: "Orders iced drinks in December. Unbothered. Iconic.",
      emoji: "🧊",
      gradient: "linear-gradient(135deg, #0284C7 0%, #06B6D4 100%)",
    };
  }
  if (peakHour >= 18 || peakHour < 5) {
    return {
      name: "The Midnight Alchemist",
      tagline: "When the city slows down, your caffeine symphony begins.",
      diagnosis: "Circadian rhythm? Never met her.",
      emoji: "🦉",
      gradient: "linear-gradient(135deg, #312E81 0%, #9333EA 100%)",
    };
  }
  if (peakHour <= 9) {
    return {
      name: "The Dawn Catalyst",
      tagline: "First cup before sunrise — setting the crew pace every morning.",
      diagnosis: "Functional human being unlock condition: 1 espresso minimum.",
      emoji: "🌅",
      gradient: "linear-gradient(135deg, #C2410C 0%, #F59E0B 100%)",
    };
  }
  return {
    name: coffees >= teas ? "The Espresso Sovereign" : "The Brew Virtuoso",
    tagline: "Unstoppable daily rhythm forged in crema and ambition.",
    diagnosis: "Blood type has officially tested positive for Arabica.",
    emoji: "👑",
    gradient: "linear-gradient(135deg, #7C2D12 0%, #D97706 100%)",
  };
}

function computeCrewSuperlatives(
  scopedClicks: readonly ClickRecord[],
  preferences: Readonly<Record<UserId, UserPreferences>>
): readonly CrewSuperlative[] {
  const stats = USERS.map((u) => {
    const uc = scopedClicks.filter((c) => c.userName === u);
    const total = uc.reduce((s, c) => s + c.value, 0);
    let mg = 0;
    let iced = 0;
    let tea = 0;
    let early = 0;
    let late = 0;

    for (const c of uc) {
      const coffee = isCoffeeDrink(c.drinkId);
      mg += getClickCaffeineMg(c);
      if (isIcedDrink(c.drinkId)) iced += c.value;
      if (!coffee) tea += c.value;
      const h = getMadridDateParts(c.createdAtMs).hour;
      if (h < 9) early += c.value;
      if (h >= 19) late += c.value;
    }

    const passport = computePassportStats(scopedClicks, preferences, u, "all");
    return {
      user: u,
      total,
      mg,
      icedPct: total > 0 ? Math.round((iced / total) * 100) : 0,
      teaPct: total > 0 ? Math.round((tea / total) * 100) : 0,
      early,
      late,
      km: passport.totalDistanceKm,
      cities: passport.uniqueCities,
    };
  });

  const bestBy = (fn: (s: (typeof stats)[number]) => number) => {
    const sorted = [...stats].sort((a, b) => fn(b) - fn(a));
    const top = sorted[0];
    return top && fn(top) > 0 ? top : null;
  };

  const menace = bestBy((s) => s.mg);
  const frost = bestBy((s) => s.icedPct);
  const zen = bestBy((s) => s.teaPct);
  const vampire = bestBy((s) => s.late);
  const dawn = bestBy((s) => s.early);
  const flyer = bestBy((s) => s.km || s.cities);

  return [
    {
      id: "menace",
      emoji: "⚡",
      title: "Chief Caffeine Menace",
      winner: menace?.user ?? "",
      statLabel: menace ? `${(menace.mg / 1000).toFixed(1)}g pure caffeine` : "Unclaimed",
    },
    {
      id: "frost",
      emoji: "🧊",
      title: "Sub-Zero Monarch",
      winner: frost?.user ?? "",
      statLabel: frost ? `${frost.icedPct}% iced drinks` : "Unclaimed",
    },
    {
      id: "zen",
      emoji: "🍵",
      title: "Most Zen Human",
      winner: zen?.user ?? "",
      statLabel: zen ? `${zen.teaPct}% tea pours` : "Unclaimed",
    },
    {
      id: "vampire",
      emoji: "🦉",
      title: "Certified Night Owl",
      winner: vampire?.user ?? "",
      statLabel: vampire ? `${vampire.late} pours after 19:00` : "Unclaimed",
    },
    {
      id: "dawn",
      emoji: "🌅",
      title: "First Alarm Survivor",
      winner: dawn?.user ?? "",
      statLabel: dawn ? `${dawn.early} pours before 09:00` : "Unclaimed",
    },
    {
      id: "flyer",
      emoji: "✈️",
      title: "Frequent Flyer Barista",
      winner: flyer?.user ?? "",
      statLabel: flyer
        ? flyer.km > 0
          ? `${flyer.km.toLocaleString()} km logged`
          : `${flyer.cities} cities stamped`
        : "Unclaimed",
    },
  ];
}

export function computeWrappedReport(
  allClicks: readonly ClickRecord[],
  preferences: Readonly<Record<UserId, UserPreferences>>,
  user: UserId,
  yearFilter: number | "all"
): CoffeeWrappedReport {
  const scopedClicks =
    yearFilter === "all"
      ? allClicks
      : allClicks.filter(
          (c) => Number(getMadridDateParts(c.createdAtMs).dateKey.slice(0, 4)) === yearFilter
        );

  const uClicks = scopedClicks
    .filter((c) => c.userName === user)
    .sort((a, b) => a.createdAtMs - b.createdAtMs);
  const dna = computeBrewDna(scopedClicks, user, preferences[user]);
  const passport = computePassportStats(scopedClicks, preferences, user, "all");
  const chemistry = computeCrewChemistry(scopedClicks);
  const superlatives = computeCrewSuperlatives(scopedClicks, preferences);

  let hotCoffees = 0;
  let icedCoffees = 0;
  let hotTeas = 0;
  let icedTeas = 0;
  let weekendCount = 0;
  const hourCounts = Array.from({ length: 24 }, () => 0);
  const weekdayCounts = [0, 0, 0, 0, 0, 0, 0];
  const dayMgMap = new Map<string, number>();
  const noteCounts = new Map<string, number>();

  // Earliest & latest clock times of day (treating 04:00..23:59 as normal day, 00:00..03:59 as ultra-late night!)
  let earliestMin = 24 * 60;
  let earliestPourTime = "—";
  let earliestPourDate = "";
  let latestScore = -1;
  let latestPourTime = "—";
  let latestPourDate = "";

  let fastestGapMinutes: number | null = null;
  let longestDroughtDays = 0;

  let totalCaffeineMg = 0;

  for (let i = 0; i < uClicks.length; i++) {
    const c = uClicks[i]!;
    const parts = getMadridDateParts(c.createdAtMs);

    if (c.drinkId === 1) hotCoffees += c.value;
    else if (c.drinkId === 3) icedCoffees += c.value;
    else if (c.drinkId === 2) hotTeas += c.value;
    else icedTeas += c.value;

    hourCounts[parts.hour]! += c.value;
    weekdayCounts[parts.weekdayIndex]! += c.value;
    if (parts.weekdayIndex >= 5) weekendCount += c.value;

    const mg = getClickCaffeineMg(c);
    totalCaffeineMg += mg;
    dayMgMap.set(parts.dateKey, (dayMgMap.get(parts.dateKey) ?? 0) + mg);

    if (c.note && c.note.trim()) {
      const clean = c.note.trim();
      noteCounts.set(clean, (noteCounts.get(clean) ?? 0) + 1);
    }

    // Earliest morning pour (>= 04:00)
    const minuteOfDay = parts.hour * 60 + parts.minute;
    if (parts.hour >= 4 && minuteOfDay < earliestMin) {
      earliestMin = minuteOfDay;
      earliestPourTime = formatTimeHM(parts.hour, parts.minute);
      earliestPourDate = parts.dateKey;
    }

    // Latest night pour (00:00..03:59 counts as 24:00..27:59!)
    const lateScore = parts.hour < 4 ? (parts.hour + 24) * 60 + parts.minute : minuteOfDay;
    if (lateScore > latestScore) {
      latestScore = lateScore;
      latestPourTime = formatTimeHM(parts.hour, parts.minute);
      latestPourDate = parts.dateKey;
    }

    if (i > 0) {
      const prev = uClicks[i - 1]!;
      const diffMs = c.createdAtMs - prev.createdAtMs;
      const diffMin = Math.round(diffMs / 60_000);
      if (diffMin >= 2 && (fastestGapMinutes === null || diffMin < fastestGapMinutes)) {
        fastestGapMinutes = diffMin;
      }
      const gapDays = Math.floor(diffMs / 86_400_000) - 1;
      if (gapDays > longestDroughtDays) {
        longestDroughtDays = gapDays;
      }
    }
  }

  const coffees = hotCoffees + icedCoffees;
  const teas = hotTeas + icedTeas;
  const iced = icedCoffees + icedTeas;

  let peakHour = 9;
  for (let h = 0; h < 24; h++) {
    if (hourCounts[h]! > hourCounts[peakHour]!) peakHour = h;
  }
  let favDayIdx = 0;
  for (let d = 1; d < 7; d++) {
    if (weekdayCounts[d]! > weekdayCounts[favDayIdx]!) favDayIdx = d;
  }

  const recordDayMg = dna.recordDayDate !== "—" ? dayMgMap.get(dna.recordDayDate) ?? 0 : 0;

  // Furthest city from home base + longest single hop
  const homeCoords = getCityCoordinates(
    preferences[user].defaultCountry,
    preferences[user].defaultCity
  );
  let furthestCityLabel = `${getCountryInfo(preferences[user].defaultCountry).flag} ${preferences[user].defaultCity}`;
  let furthestCityKm = 0;
  for (const city of passport.cities) {
    if (city.countryCode === "PLANE") continue;
    const dist = haversineKm(homeCoords, [city.lat, city.lon]);
    if (dist > furthestCityKm) {
      furthestCityKm = dist;
      furthestCityLabel = `${city.flag} ${city.cityName}`;
    }
  }

  let longestHopLabel = "Home turf defender";
  let longestHopKm = 0;
  for (const hop of passport.flightHops) {
    if (hop.distanceKm > longestHopKm) {
      longestHopKm = hop.distanceKm;
      longestHopLabel = `${hop.fromCity} → ${hop.toCity}`;
    }
  }

  // Coffee Twin
  let coffeeTwinUser: UserId | "" = "";
  let coffeeTwinCount = 0;
  for (const pair of chemistry.pairs) {
    if (pair.userA === user && pair.syncCount > coffeeTwinCount) {
      coffeeTwinUser = pair.userB;
      coffeeTwinCount = pair.syncCount;
    } else if (pair.userB === user && pair.syncCount > coffeeTwinCount) {
      coffeeTwinUser = pair.userA;
      coffeeTwinCount = pair.syncCount;
    }
  }

  // Crew Rank, Share & Closest Rival
  const crewTotals = USERS.map((u) => ({
    u,
    total: scopedClicks.filter((c) => c.userName === u).reduce((s, c) => s + c.value, 0),
  })).sort((a, b) => b.total - a.total);
  const grandCrewTotal = crewTotals.reduce((s, r) => s + r.total, 0);
  const crewRank = Math.max(1, crewTotals.findIndex((r) => r.u === user) + 1);
  const crewSharePct =
    grandCrewTotal > 0 ? Math.round((dna.totalDrinks / grandCrewTotal) * 100) : 0;

  const others = crewTotals.filter((r) => r.u !== user);
  others.sort((a, b) => Math.abs(a.total - dna.totalDrinks) - Math.abs(b.total - dna.totalDrinks));
  const nearest = others[0];
  let rival: RivalSummary = { rivalUser: "", cupDelta: 0, summaryText: "No rival data yet." };
  if (nearest) {
    const delta = dna.totalDrinks - nearest.total;
    rival = {
      rivalUser: nearest.u,
      cupDelta: delta,
      summaryText:
        delta > 0
          ? `You edged out ${nearest.u} by ${delta} ${delta === 1 ? "cup" : "cups"}!`
          : delta < 0
          ? `${nearest.u} snuck ahead by ${Math.abs(delta)} ${Math.abs(delta) === 1 ? "cup" : "cups"} — rematch time.`
          : `Dead heat with ${nearest.u} (${dna.totalDrinks} cups each)!`,
    };
  }

  const litersBrewed = Math.round(dna.totalDrinks * 0.24 * 10) / 10;
  const stackedMeters = Math.round(dna.totalDrinks * 0.11 * 10) / 10;
  const beansSacrificed = coffees * 140; // ~18g espresso/filter ≈ 140 roasted beans
  const squirrelsOrbited = Math.round(totalCaffeineMg / 12);

  const coffeeRatio = dna.totalDrinks > 0 ? coffees / dna.totalDrinks : 0;
  const loyaltyLabel =
    dna.totalDrinks === 0
      ? "Unassigned"
      : coffeeRatio >= 0.85
      ? `${Math.round(coffeeRatio * 100)}% Bean Purist`
      : coffeeRatio <= 0.25
      ? `${Math.round((1 - coffeeRatio) * 100)}% Leaf Royalty`
      : `Dual-Wielder (${Math.round(coffeeRatio * 100)}% Coffee / ${Math.round(
          (1 - coffeeRatio) * 100
        )}% Tea)`;

  const topNotes: NoteRankItem[] = Array.from(noteCounts.entries())
    .map(([note, count]) => ({ note, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const archetype = classifyArchetype(
    dna.totalDrinks,
    coffees,
    teas,
    iced,
    passport.uniqueCountries,
    peakHour
  );

  return {
    userName: user,
    scopeLabel: yearFilter === "all" ? "All Time" : String(yearFilter),
    totalDrinks: dna.totalDrinks,
    coffees,
    teas,
    hotCoffees,
    icedCoffees,
    hotTeas,
    icedTeas,
    iced,
    litersBrewed,
    bathtubsFilled: Math.round((litersBrewed / 150) * 100) / 100,
    stackedMeters,
    heightComparison: getHeightComparison(stackedMeters),
    beansSacrificed,
    squirrelsOrbited,
    caffeineGrams: dna.totalCaffeineGrams,
    estimatedSpendEur: dna.totalCostEur,
    croissantsEquivalent: Math.round(dna.totalCostEur / 2.2),
    budgetFlightsEquivalent: Math.round((dna.totalCostEur / 49) * 10) / 10,
    pizzasEquivalent: Math.round(dna.totalCostEur / 12),
    avocadoToastsEquivalent: Math.round(dna.totalCostEur / 9.5),
    activeDays: dna.activeDays,
    longestStreakDays: dna.longestStreakDays,
    longestDroughtDays,
    recordDayCount: dna.recordDayCount,
    recordDayMg,
    recordDayDate: dna.recordDayDate,
    peakHourLabel: dna.totalDrinks > 0 ? `${String(peakHour).padStart(2, "0")}:00` : "—",
    favoriteWeekday: dna.totalDrinks > 0 ? WEEKDAY_NAMES[favDayIdx]! : "—",
    weekendPct: dna.totalDrinks > 0 ? Math.round((weekendCount / dna.totalDrinks) * 100) : 0,
    earliestPourTime,
    earliestPourDate,
    latestPourTime,
    latestPourDate,
    fastestGapMinutes,
    signatureDrinkName: dna.signatureDrinkName,
    signatureDrinkEmoji: dna.signatureDrinkEmoji,
    loyaltyLabel,
    archetype,
    uniqueCountries: passport.uniqueCountries,
    uniqueCities: passport.uniqueCities,
    uniqueContinents: passport.uniqueContinents,
    totalDistanceKm: passport.totalDistanceKm,
    earthCircumferencePct: Math.round((passport.totalDistanceKm / 40_075) * 1000) / 10,
    furthestCityLabel,
    furthestCityKm,
    longestHopLabel,
    longestHopKm,
    coffeeTwinUser,
    coffeeTwinCount,
    crewRank,
    crewSharePct,
    rival,
    superlatives,
    mySuperlatives: superlatives.filter((s) => s.winner === user),
    topNotes,
  };
}

export function buildWhatsAppRecapText(report: CoffeeWrappedReport, emoji: string): string {
  const awardsLine =
    report.mySuperlatives.length > 0
      ? `🏆 Crew Awards: ${report.mySuperlatives.map((a) => `${a.emoji} ${a.title}`).join(", ")}`
      : `🏆 Crew Rank: #${report.crewRank} of 3`;

  return [
    `☕✨ *COFFEE WRAPPED · ${report.scopeLabel.toUpperCase()}* ✨☕`,
    `${emoji} *${report.userName}* — ${report.archetype.emoji} *${report.archetype.name}*`,
    `_"${report.archetype.diagnosis}"_`,
    ``,
    `🥤 *${report.totalDrinks} cups* (${report.litersBrewed}L · ${report.beansSacrificed.toLocaleString()} beans sacrificed)`,
    `⚡ *${report.caffeineGrams}g caffeine* (enough to launch ${report.squirrelsOrbited.toLocaleString()} squirrels into orbit)`,
    `💸 *€${report.estimatedSpendEur.toFixed(0)} spent* (= ${report.croissantsEquivalent} croissants 🥐 or ${report.budgetFlightsEquivalent} budget flights ✈️)`,
    `🔥 Best streak: *${report.longestStreakDays}d* · Record day: *${report.recordDayCount} cups*`,
    `⏰ Earliest pour: *${report.earliestPourTime}* · Latest pour: *${report.latestPourTime}*`,
    `🌍 Passport: *${report.uniqueCountries} countries*, *${report.uniqueCities} cities* (*${report.totalDistanceKm.toLocaleString()} km*)`,
    report.coffeeTwinUser
      ? `👯 Coffee Twin: *${report.coffeeTwinUser}* (${report.coffeeTwinCount} synced pours)`
      : ``,
    awardsLine,
  ]
    .filter(Boolean)
    .join("\n");
}

export function computeSmartHomeInsight(
  clicks: readonly ClickRecord[],
  preferences: Readonly<Record<UserId, UserPreferences>>,
  user: UserId,
  nowMs: number
): SmartInsight {
  const cutoff7d = nowMs - 7 * 86_400_000;
  const totals7d: Record<UserId, number> = { Cris: 0, Bea: 0, Fer: 0 };
  for (const c of clicks) {
    if (c.createdAtMs >= cutoff7d) {
      totals7d[c.userName] += c.value;
    }
  }

  const ranked = USERS.map((u) => ({ u, count: totals7d[u] })).sort(
    (a, b) => b.count - a.count
  );
  const leader = ranked[0]!;
  const myCount = totals7d[user];

  if (leader.u === user && myCount > 0) {
    const second = ranked[1]!;
    const lead = myCount - second.count;
    return {
      emoji: "👑",
      headline:
        lead === 0
          ? `Tied with ${second.u} for #1 this week!`
          : `Leading the crew by ${lead} ${lead === 1 ? "cup" : "cups"} this week!`,
      detail: `You've logged ${myCount} pours in the last 7 days. Keep your streak alive.`,
    };
  }

  const gap = leader.count - myCount;
  if (gap > 0 && gap <= 3) {
    return {
      emoji: "🔥",
      headline: `Only ${gap} ${gap === 1 ? "cup" : "cups"} behind ${leader.u} for the weekly crown!`,
      detail: `${preferences[leader.u].emoji} ${leader.u} is at ${leader.count} cups over the past 7 days.`,
    };
  }

  const hour = getMadridDateParts(nowMs).hour;
  if (hour >= 16) {
    return {
      emoji: "🍵",
      headline: "Late afternoon sweet spot — Tea keeps your sleep window clean.",
      detail: "Brewed tea (~47 mg) or green tea (~29 mg) cuts overnight caffeine in half vs coffee (95–120 mg).",
    };
  }

  return {
    emoji: "✨",
    headline: "Your caffeine rhythm is dialed in.",
    detail: "Try simulating +1 cup below to preview your exact sleep-ready time.",
  };
}
