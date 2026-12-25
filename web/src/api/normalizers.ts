import {
  USERS,
  type AmbientIntensity,
  type ClickRecord,
  type CoinTransaction,
  type DrinkId,
  type UserId,
  type UserPreferences,
} from "../types/models";
import { computeUnlockedThemes, isValidUser } from "../domain/economy";
import { sanitizeTheme, sanitizeUiStyle } from "../domain/themes";
import { USER_DEFAULT_CITIES, USER_DEFAULT_COUNTRIES } from "../domain/world";

function sanitizeDrinkId(raw: unknown): DrinkId {
  const n = Number(raw);
  if (n === 1 || n === 2 || n === 3 || n === 4) return n;
  return 1;
}

function parseTimestampMs(raw: unknown): number {
  if (typeof raw === "number" && Number.isFinite(raw)) return raw;
  if (typeof raw === "string") {
    const ms = Date.parse(raw);
    if (Number.isFinite(ms)) return ms;
  }
  return Date.now();
}

export function normalizeClickRow(row: Record<string, unknown>, fallbackIdx: number): ClickRecord | null {
  const userName = row["user_name"];
  if (!isValidUser(userName)) return null;

  let countryCode = typeof row["country"] === "string" ? row["country"] : "";
  let cityName = typeof row["city"] === "string" ? row["city"] : "";

  const loc = row["location"];
  if (loc && typeof loc === "object" && !Array.isArray(loc)) {
    const locObj = loc as Record<string, unknown>;
    if (!countryCode && typeof locObj["country"] === "string") {
      countryCode = locObj["country"];
    }
    if (!cityName && typeof locObj["city"] === "string") {
      cityName = locObj["city"];
    }
  }

  return {
    id: String(row["id"] ?? `click-${fallbackIdx}`),
    createdAtMs: parseTimestampMs(row["created_at"]),
    userName,
    value: Math.max(1, Number(row["value"] ?? 1) || 1),
    drinkId: sanitizeDrinkId(row["drink_id"]),
    countryCode: countryCode.trim().toUpperCase(),
    cityName: cityName.trim(),
  };
}

export function normalizeTransactionRow(
  row: Record<string, unknown>,
  fallbackIdx: number
): CoinTransaction | null {
  const userName = row["user_name"];
  if (!isValidUser(userName)) return null;

  const rawMeta = row["metadata"];
  const metadata: Record<string, unknown> =
    rawMeta && typeof rawMeta === "object" && !Array.isArray(rawMeta)
      ? (rawMeta as Record<string, unknown>)
      : {};

  return {
    id: String(row["id"] ?? `tx-${fallbackIdx}`),
    createdAtMs: parseTimestampMs(row["created_at"]),
    userName,
    amount: Number(row["amount"] ?? 0) || 0,
    transactionType: String(row["transaction_type"] ?? ""),
    metadata,
  };
}

function sanitizeAmbient(val: unknown): AmbientIntensity {
  if (val === "off" || val === "subtle" || val === "vibrant") return val;
  return "subtle";
}

function sanitizeNumberInRange(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (Number.isFinite(n) && n >= min && n <= max) return Math.round(n);
  return fallback;
}

export function buildDefaultPreferences(): Record<UserId, UserPreferences> {
  return {
    Cris: {
      userName: "Cris",
      theme: "Latte (Light)",
      uiStyle: "Modern Flat",
      emoji: "☕",
      title: "",
      defaultCountry: USER_DEFAULT_COUNTRIES.Cris,
      defaultCity: USER_DEFAULT_CITIES.Cris,
      shareLiveLocation: true,
      hasSeenWelcome: false,
      dailyCaffeineLimitMg: 400,
      sleepThresholdMg: 50,
      ambientIntensity: "subtle",
    },
    Bea: {
      userName: "Bea",
      theme: "Latte (Light)",
      uiStyle: "Modern Flat",
      emoji: "🍵",
      title: "",
      defaultCountry: USER_DEFAULT_COUNTRIES.Bea,
      defaultCity: USER_DEFAULT_CITIES.Bea,
      shareLiveLocation: true,
      hasSeenWelcome: false,
      dailyCaffeineLimitMg: 400,
      sleepThresholdMg: 50,
      ambientIntensity: "subtle",
    },
    Fer: {
      userName: "Fer",
      theme: "Latte (Light)",
      uiStyle: "Modern Flat",
      emoji: "⚡",
      title: "",
      defaultCountry: USER_DEFAULT_COUNTRIES.Fer,
      defaultCity: USER_DEFAULT_CITIES.Fer,
      shareLiveLocation: true,
      hasSeenWelcome: false,
      dailyCaffeineLimitMg: 400,
      sleepThresholdMg: 50,
      ambientIntensity: "subtle",
    },
  };
}

export function resolveAllUserPreferences(
  transactions: readonly CoinTransaction[],
  dbRows: readonly Record<string, unknown>[]
): Readonly<Record<UserId, UserPreferences>> {
  const result = buildDefaultPreferences();

  // 1. Legacy preference transactions
  for (const tx of transactions) {
    if (tx.transactionType !== "preference") continue;
    const u = tx.userName;
    const cur = result[u];
    const m = tx.metadata;
    const unlocked = computeUnlockedThemes(transactions, u);

    const nextTheme =
      typeof m["theme"] === "string"
        ? (() => {
            const candidate = sanitizeTheme(m["theme"]);
            return unlocked.includes(candidate) ? candidate : cur.theme;
          })()
        : cur.theme;

    result[u] = {
      ...cur,
      theme: nextTheme,
      uiStyle: typeof m["ui_style"] === "string" ? sanitizeUiStyle(m["ui_style"]) : cur.uiStyle,
      emoji: typeof m["emoji"] === "string" && m["emoji"].trim() ? m["emoji"] : cur.emoji,
      title: typeof m["title"] === "string" ? m["title"] : cur.title,
      defaultCountry:
        typeof m["default_country"] === "string" && m["default_country"]
          ? m["default_country"].toUpperCase()
          : cur.defaultCountry,
      defaultCity:
        typeof m["default_city"] === "string" && m["default_city"]
          ? m["default_city"]
          : cur.defaultCity,
      shareLiveLocation:
        typeof m["share_live_location"] === "boolean"
          ? m["share_live_location"]
          : cur.shareLiveLocation,
    };
  }

  // 2. Primary user_preferences table
  for (const row of dbRows) {
    const rawUser = row["user_name"];
    if (!isValidUser(rawUser)) continue;
    const u = rawUser;
    const cur = result[u];
    const unlocked = computeUnlockedThemes(transactions, u);
    const meta =
      row["metadata"] && typeof row["metadata"] === "object" && !Array.isArray(row["metadata"])
        ? (row["metadata"] as Record<string, unknown>)
        : {};

    const nextTheme =
      typeof row["theme"] === "string"
        ? (() => {
            const candidate = sanitizeTheme(row["theme"]);
            return unlocked.includes(candidate) ? candidate : "Latte (Light)";
          })()
        : cur.theme;

    result[u] = {
      ...cur,
      theme: nextTheme,
      uiStyle: typeof row["ui_style"] === "string" ? sanitizeUiStyle(row["ui_style"]) : cur.uiStyle,
      emoji: typeof row["emoji"] === "string" && row["emoji"].trim() ? row["emoji"] : cur.emoji,
      title: typeof row["title"] === "string" ? row["title"] : cur.title,
      defaultCountry:
        typeof row["default_country"] === "string" && row["default_country"]
          ? row["default_country"].toUpperCase()
          : cur.defaultCountry,
      defaultCity:
        typeof row["default_city"] === "string" && row["default_city"]
          ? row["default_city"]
          : cur.defaultCity,
      shareLiveLocation:
        typeof row["share_live_location"] === "boolean"
          ? row["share_live_location"]
          : cur.shareLiveLocation,
      hasSeenWelcome: Boolean(meta["has_seen_ui_2_0"] ?? cur.hasSeenWelcome),
      dailyCaffeineLimitMg: sanitizeNumberInRange(
        meta["daily_caffeine_limit_mg"],
        150,
        800,
        cur.dailyCaffeineLimitMg
      ),
      sleepThresholdMg: sanitizeNumberInRange(
        meta["sleep_threshold_mg"],
        20,
        120,
        cur.sleepThresholdMg
      ),
      ambientIntensity: sanitizeAmbient(meta["ambient_intensity"] ?? cur.ambientIntensity),
    };
  }

  // Ensure every user exists
  for (const u of USERS) {
    if (!result[u]) result[u] = buildDefaultPreferences()[u];
  }

  return result;
}
