import {
  ALL_THEMES,
  USERS,
  type ClickRecord,
  type CoinTransaction,
  type ThemeId,
  type UserId,
} from "../types/models";
import { BASE_THEMES } from "./themes";

export function computeCoinBalances(
  clicks: readonly ClickRecord[],
  transactions: readonly CoinTransaction[]
): Readonly<Record<UserId, number>> {
  const balances: Record<UserId, number> = { Cris: 0, Bea: 0, Fer: 0 };

  for (const click of clicks) {
    balances[click.userName] += 10;
  }

  for (const tx of transactions) {
    balances[tx.userName] += tx.amount;
  }

  return balances;
}

export function computeUnlockedThemes(
  transactions: readonly CoinTransaction[],
  user: UserId
): readonly ThemeId[] {
  const unlocked = new Set<ThemeId>(BASE_THEMES);

  for (const tx of transactions) {
    if (tx.userName !== user || tx.transactionType !== "shop") continue;
    const raw =
      (tx.metadata["theme_unlock"] as string | undefined) ??
      (tx.metadata["unlocked_theme"] as string | undefined);
    if (raw && (ALL_THEMES as readonly string[]).includes(raw)) {
      unlocked.add(raw as ThemeId);
    }
  }

  return ALL_THEMES.filter((t) => unlocked.has(t));
}

export function computeActivePerks(
  transactions: readonly CoinTransaction[]
): Readonly<Record<UserId, readonly string[]>> {
  const perks: Record<UserId, string[]> = { Cris: [], Bea: [], Fer: [] };

  for (const tx of transactions) {
    if (tx.transactionType !== "perk") continue;
    const perk = tx.metadata["perk"];
    if (typeof perk === "string" && perk.length > 0) {
      perks[tx.userName].push(perk);
    }
  }

  return perks;
}

export const DAILY_COFFEE_QUOTES: readonly string[] = [
  "Coffee is a hug in a mug.",
  "Behind every successful person is a substantial amount of coffee.",
  "Espresso yourself — life is too short for bad brews.",
  "Tea is liquid wisdom; coffee is liquid ambition.",
  "Science may never come up with a better office communication system than the coffee break.",
  "May your coffee be strong and your Monday be short.",
  "A yawn is a silent scream for caffeine.",
  "Adventure in life is good; consistency in coffee even better.",
  "Good ideas start with brainstorming. Great ideas start with coffee.",
  "First I drink the coffee. Then I do the things.",
];

export function getDailyQuote(nowMs: number): string {
  const dayIndex = Math.floor(nowMs / 86_400_000);
  return DAILY_COFFEE_QUOTES[dayIndex % DAILY_COFFEE_QUOTES.length]!;
}

export function isValidUser(value: unknown): value is UserId {
  return typeof value === "string" && (USERS as readonly string[]).includes(value);
}
