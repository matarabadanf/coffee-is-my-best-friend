import type { ClickRecord, DrinkCategory, DrinkId, DrinkTemp, UserId } from "../types/models";

/**
 * Scientifically grounded defaults based on USDA FoodData Central & Mayo Clinic guidelines:
 * - Hot Coffee (240 ml brewed / standard café cup): 95 mg
 * - Iced Coffee (350 ml iced latte / iced brew):    120 mg
 * - Hot Tea (240 ml brewed black tea):              47 mg
 * - Iced Tea (240–330 ml over ice):                 30 mg
 */
export const HOT_COFFEE_CAFFEINE_MG = 95;
export const ICED_COFFEE_CAFFEINE_MG = 120;
export const HOT_TEA_CAFFEINE_MG = 47;
export const ICED_TEA_CAFFEINE_MG = 30;

export const COFFEE_COST_EUR = 2.5;
export const TEA_COST_EUR = 1.5;
export const COOLDOWN_SECONDS = 60;
/** FDA & EFSA recommended daily upper limit for healthy adults (mg). */
export const DAILY_CAFFEINE_LIMIT_MG = 400;

export interface CaffeinePreset {
  readonly id: string;
  readonly label: string;
  readonly mg: number;
  readonly detail: string;
}

export const CAFFEINE_PRESETS: readonly CaffeinePreset[] = [
  { id: "espresso_single", label: "Single Espresso", mg: 63, detail: "30 ml shot" },
  { id: "brewed_coffee", label: "Brewed Coffee", mg: 95, detail: "240 ml filter / Americano" },
  { id: "double_shot", label: "Double / Flat White", mg: 126, detail: "2 espresso shots" },
  { id: "cold_brew", label: "Cold Brew", mg: 180, detail: "350 ml steep" },
  { id: "matcha", label: "Matcha Latte", mg: 65, detail: "2 g matcha" },
  { id: "black_tea", label: "Black Tea", mg: 47, detail: "240 ml brewed" },
  { id: "green_tea", label: "Green Tea", mg: 29, detail: "240 ml brewed" },
  { id: "decaf", label: "Decaf", mg: 5, detail: "240 ml decaf" },
];

export interface DrinkDescriptor {
  readonly id: DrinkId;
  readonly name: string;
  readonly shortName: string;
  readonly category: DrinkCategory;
  readonly temp: DrinkTemp;
  readonly caffeineMg: number;
  readonly costEur: number;
  readonly emoji: string;
}

export const DRINKS: readonly DrinkDescriptor[] = [
  { id: 1, name: "Hot Coffee", shortName: "Hot Coffee", category: "coffee", temp: "hot", caffeineMg: HOT_COFFEE_CAFFEINE_MG, costEur: COFFEE_COST_EUR, emoji: "☕" },
  { id: 3, name: "Iced Coffee", shortName: "Iced Coffee", category: "coffee", temp: "iced", caffeineMg: ICED_COFFEE_CAFFEINE_MG, costEur: COFFEE_COST_EUR, emoji: "🧊" },
  { id: 2, name: "Hot Tea", shortName: "Hot Tea", category: "tea", temp: "hot", caffeineMg: HOT_TEA_CAFFEINE_MG, costEur: TEA_COST_EUR, emoji: "🍵" },
  { id: 4, name: "Iced Tea", shortName: "Iced Tea", category: "tea", temp: "iced", caffeineMg: ICED_TEA_CAFFEINE_MG, costEur: TEA_COST_EUR, emoji: "🧋" },
];

export function getDrinkDescriptor(id: DrinkId): DrinkDescriptor {
  return DRINKS.find((d) => d.id === id) ?? DRINKS[0]!;
}

export function getDrinkDefaultCaffeineMg(id: DrinkId): number {
  if (id === 1) return HOT_COFFEE_CAFFEINE_MG;
  if (id === 3) return ICED_COFFEE_CAFFEINE_MG;
  if (id === 2) return HOT_TEA_CAFFEINE_MG;
  return ICED_TEA_CAFFEINE_MG;
}

/** Single source of truth for caffeine mg of any logged click (respects custom preset overrides). */
export function getClickCaffeineMg(click: ClickRecord): number {
  const perUnit =
    click.caffeineMg !== undefined && Number.isFinite(click.caffeineMg) && click.caffeineMg >= 0
      ? click.caffeineMg
      : getDrinkDefaultCaffeineMg(click.drinkId);
  return click.value * perUnit;
}

export function isCoffeeDrink(id: DrinkId): boolean {
  return id === 1 || id === 3;
}

export function isIcedDrink(id: DrinkId): boolean {
  return id === 3 || id === 4;
}

const madridPartsFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Madrid",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  weekday: "short",
});

export interface MadridDateParts {
  readonly dateKey: string; // "YYYY-MM-DD"
  readonly monthKey: string; // "YYYY-MM"
  readonly hour: number;     // 0..23
  readonly minute: number;   // 0..59
  readonly weekdayIndex: number; // 0=Mon .. 6=Sun
}

const WEEKDAY_MAP: Readonly<Record<string, number>> = {
  Mon: 0,
  Tue: 1,
  Wed: 2,
  Thu: 3,
  Fri: 4,
  Sat: 5,
  Sun: 6,
};

export function getMadridDateParts(timestampMs: number): MadridDateParts {
  const parts = madridPartsFormatter.formatToParts(new Date(timestampMs));
  let year = "2026";
  let month = "01";
  let day = "01";
  let hour = 0;
  let minute = 0;
  let weekday = "Mon";

  for (const p of parts) {
    if (p.type === "year") year = p.value;
    else if (p.type === "month") month = p.value;
    else if (p.type === "day") day = p.value;
    else if (p.type === "hour") hour = Number(p.value) % 24;
    else if (p.type === "minute") minute = Number(p.value);
    else if (p.type === "weekday") weekday = p.value;
  }

  return {
    dateKey: `${year}-${month}-${day}`,
    monthKey: `${year}-${month}`,
    hour,
    minute,
    weekdayIndex: WEEKDAY_MAP[weekday] ?? 0,
  };
}

export interface DailyCrewSummary {
  readonly todayCoffees: number;
  readonly todayTeas: number;
  readonly todayHotCoffees: number;
  readonly todayIcedCoffees: number;
  readonly todayHotTeas: number;
  readonly todayIcedTeas: number;
  readonly userCaffeineMg: number;
  readonly userDrinksToday: number;
  readonly cooldownRemainingSec: number;
}

export function computeDailySummary(
  clicks: readonly ClickRecord[],
  selectedUser: UserId,
  nowMs: number
): DailyCrewSummary {
  const todayKey = getMadridDateParts(nowMs).dateKey;
  let todayHotCoffees = 0;
  let todayIcedCoffees = 0;
  let todayHotTeas = 0;
  let todayIcedTeas = 0;
  let userCaffeineMg = 0;
  let userDrinksToday = 0;
  let lastUserClickMs = 0;

  for (const click of clicks) {
    if (click.userName === selectedUser && click.createdAtMs > lastUserClickMs) {
      lastUserClickMs = click.createdAtMs;
    }
    if (getMadridDateParts(click.createdAtMs).dateKey !== todayKey) continue;

    if (click.drinkId === 1) todayHotCoffees += click.value;
    else if (click.drinkId === 3) todayIcedCoffees += click.value;
    else if (click.drinkId === 2) todayHotTeas += click.value;
    else if (click.drinkId === 4) todayIcedTeas += click.value;

    if (click.userName === selectedUser) {
      userDrinksToday += click.value;
      userCaffeineMg += getClickCaffeineMg(click);
    }
  }

  const elapsedSec = lastUserClickMs > 0 ? (nowMs - lastUserClickMs) / 1000 : COOLDOWN_SECONDS;
  const cooldownRemainingSec =
    elapsedSec >= 0 && elapsedSec < COOLDOWN_SECONDS
      ? Math.ceil(COOLDOWN_SECONDS - elapsedSec)
      : 0;

  return {
    todayCoffees: todayHotCoffees + todayIcedCoffees,
    todayTeas: todayHotTeas + todayIcedTeas,
    todayHotCoffees,
    todayIcedCoffees,
    todayHotTeas,
    todayIcedTeas,
    userCaffeineMg: Math.round(userCaffeineMg),
    userDrinksToday,
    cooldownRemainingSec,
  };
}
