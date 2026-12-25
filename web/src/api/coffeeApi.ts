import type { SupabaseClient } from "@supabase/supabase-js";
import type { ClickRecord, CoinTransaction, DrinkId, UserId, UserPreferences } from "../types/models";
import { loadDemoStore, saveDemoStore } from "./demoData";
import {
  normalizeClickRow,
  normalizeTransactionRow,
  resolveAllUserPreferences,
} from "./normalizers";
import { getSupabaseClient } from "./supabaseClient";

export interface LoadedAppData {
  readonly clicks: readonly ClickRecord[];
  readonly transactions: readonly CoinTransaction[];
  readonly preferences: Readonly<Record<UserId, UserPreferences>>;
  readonly mode: "supabase" | "demo";
}

async function fetchAllRows(
  client: SupabaseClient,
  table: string
): Promise<Record<string, unknown>[]> {
  const rows: Record<string, unknown>[] = [];
  const pageSize = 1000;
  let offset = 0;

  while (true) {
    const { data, error } = await client
      .from(table)
      .select("*")
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(`Failed reading ${table}: ${error.message}`);
    }
    if (!data || data.length === 0) break;
    rows.push(...(data as Record<string, unknown>[]));
    if (data.length < pageSize) break;
    offset += pageSize;
  }
  return rows;
}

export async function fetchAllAppData(): Promise<LoadedAppData> {
  const client = getSupabaseClient();
  if (!client) {
    const demo = loadDemoStore();
    return {
      clicks: demo.clicks,
      transactions: demo.transactions,
      preferences: demo.preferences,
      mode: "demo",
    };
  }

  const [rawClicks, rawTxs, rawPrefs] = await Promise.all([
    fetchAllRows(client, "clicks"),
    fetchAllRows(client, "coin_transactions"),
    client
      .from("user_preferences")
      .select("*")
      .then((res) => (res.data ?? []) as Record<string, unknown>[]),
  ]);

  const clicks: ClickRecord[] = [];
  for (let i = 0; i < rawClicks.length; i++) {
    const normalized = normalizeClickRow(rawClicks[i]!, i);
    if (normalized) clicks.push(normalized);
  }

  const transactions: CoinTransaction[] = [];
  for (let i = 0; i < rawTxs.length; i++) {
    const normalized = normalizeTransactionRow(rawTxs[i]!, i);
    if (normalized) transactions.push(normalized);
  }

  // Attach optional barista notes, café details, star ratings, and brew strength
  // Exact 1-to-1 match by metadata.click_id first; 15s timestamp fallback for legacy rows
  const richTxs = transactions.filter(
    (t) =>
      t.transactionType === "drink_log" &&
      (typeof t.metadata["note"] === "string" ||
        typeof t.metadata["cafe_name"] === "string" ||
        typeof t.metadata["rating"] === "number" ||
        typeof t.metadata["caffeine_mg"] === "number")
  );
  const richByClickId = new Map<string, CoinTransaction>();
  for (const t of richTxs) {
    const cid = t.metadata["click_id"];
    if (typeof cid === "string" && cid) {
      richByClickId.set(cid, t);
    }
  }

  const enrichedClicks: ClickRecord[] =
    richTxs.length === 0
      ? clicks
      : clicks.map((c) => {
          const match =
            richByClickId.get(c.id) ??
            richTxs.find(
              (t) =>
                !t.metadata["click_id"] &&
                t.userName === c.userName &&
                Math.abs(t.createdAtMs - c.createdAtMs) <= 15_000
            );
          if (!match) return c;
          const m = match.metadata;
          const note =
            typeof m["note"] === "string" && m["note"].trim() ? m["note"].trim() : c.note;
          const cafeName =
            typeof m["cafe_name"] === "string" && m["cafe_name"].trim()
              ? m["cafe_name"].trim()
              : c.cafeName;
          const cafeLat =
            typeof m["cafe_lat"] === "number" && Number.isFinite(m["cafe_lat"])
              ? m["cafe_lat"]
              : c.cafeLat;
          const cafeLon =
            typeof m["cafe_lon"] === "number" && Number.isFinite(m["cafe_lon"])
              ? m["cafe_lon"]
              : c.cafeLon;
          const rating =
            typeof m["rating"] === "number" && m["rating"] >= 1 && m["rating"] <= 5
              ? Math.round(m["rating"])
              : c.rating;
          const caffeineMg =
            typeof m["caffeine_mg"] === "number" &&
            Number.isFinite(m["caffeine_mg"]) &&
            m["caffeine_mg"] >= 0
              ? Math.round(m["caffeine_mg"])
              : c.caffeineMg;

          return {
            ...c,
            ...(note ? { note } : {}),
            ...(cafeName ? { cafeName } : {}),
            ...(cafeLat !== undefined ? { cafeLat } : {}),
            ...(cafeLon !== undefined ? { cafeLon } : {}),
            ...(rating !== undefined ? { rating } : {}),
            ...(caffeineMg !== undefined ? { caffeineMg } : {}),
          };
        });

  const preferences = resolveAllUserPreferences(transactions, rawPrefs);

  return {
    clicks: enrichedClicks,
    transactions,
    preferences,
    mode: "supabase",
  };
}

export async function persistClick(
  userName: UserId,
  drinkId: DrinkId,
  countryCode: string,
  cityName: string,
  customCreatedAtMs?: number
): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const locationPayload =
    countryCode || cityName
      ? { country: countryCode || undefined, city: cityName || undefined }
      : undefined;
  const createdAtIso =
    customCreatedAtMs !== undefined ? new Date(customCreatedAtMs).toISOString() : undefined;

  const res = await client
    .from("clicks")
    .insert({
      user_name: userName,
      value: 1,
      drink_id: drinkId,
      ...(locationPayload ? { location: locationPayload } : {}),
      ...(createdAtIso ? { created_at: createdAtIso } : {}),
    })
    .select("id")
    .single();

  if (!res.error && res.data && "id" in res.data) {
    return String(res.data.id);
  }

  // Fallback without location column if older schema
  const fallback = await client
    .from("clicks")
    .insert({
      user_name: userName,
      value: 1,
      drink_id: drinkId,
      ...(createdAtIso ? { created_at: createdAtIso } : {}),
    })
    .select("id")
    .single();

  if (fallback.error) {
    throw new Error(fallback.error.message);
  }
  return fallback.data && "id" in fallback.data ? String(fallback.data.id) : null;
}

export async function persistTransaction(
  userName: UserId,
  amount: number,
  transactionType: string,
  metadata: Record<string, unknown>,
  customCreatedAtMs?: number
): Promise<string | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const createdAtIso =
    customCreatedAtMs !== undefined ? new Date(customCreatedAtMs).toISOString() : undefined;

  const { data, error } = await client
    .from("coin_transactions")
    .insert({
      user_name: userName,
      amount,
      transaction_type: transactionType,
      metadata,
      ...(createdAtIso ? { created_at: createdAtIso } : {}),
    })
    .select("id")
    .single();

  if (error) {
    throw new Error(error.message);
  }
  return data && "id" in data ? String(data.id) : null;
}

export async function deletePersistedDrinkLog(
  clickId: string | null,
  txId: string | null
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const ops: PromiseLike<unknown>[] = [];
  if (clickId && !clickId.startsWith("local-")) {
    ops.push(client.from("clicks").delete().eq("id", clickId));
  }
  if (txId && !txId.startsWith("local-")) {
    ops.push(client.from("coin_transactions").delete().eq("id", txId));
  }
  if (ops.length > 0) {
    await Promise.all(ops);
  }
}

export async function persistUserPreferences(
  userName: UserId,
  updates: Partial<UserPreferences>
): Promise<void> {
  const client = getSupabaseClient();
  if (!client) return;

  const payload: Record<string, unknown> = { user_name: userName };
  if (updates.theme !== undefined) payload["theme"] = updates.theme;
  if (updates.uiStyle !== undefined) payload["ui_style"] = updates.uiStyle;
  if (updates.emoji !== undefined) payload["emoji"] = updates.emoji;
  if (updates.title !== undefined) payload["title"] = updates.title;
  if (updates.defaultCountry !== undefined) payload["default_country"] = updates.defaultCountry;
  if (updates.defaultCity !== undefined) payload["default_city"] = updates.defaultCity;

  const { data: existing } = await client
    .from("user_preferences")
    .select("user_name, metadata")
    .eq("user_name", userName)
    .limit(1);

  const curMeta =
    existing &&
    existing.length > 0 &&
    existing[0]?.metadata &&
    typeof existing[0].metadata === "object"
      ? ({ ...(existing[0].metadata as Record<string, unknown>) })
      : {};

  let metaDirty = false;
  if (updates.dailyCaffeineLimitMg !== undefined) {
    curMeta["daily_caffeine_limit_mg"] = updates.dailyCaffeineLimitMg;
    metaDirty = true;
  }
  if (updates.sleepThresholdMg !== undefined) {
    curMeta["sleep_threshold_mg"] = updates.sleepThresholdMg;
    metaDirty = true;
  }
  if (updates.ambientIntensity !== undefined) {
    curMeta["ambient_intensity"] = updates.ambientIntensity;
    metaDirty = true;
  }
  if (metaDirty) {
    payload["metadata"] = curMeta;
  }

  if (existing && existing.length > 0) {
    const { error } = await client
      .from("user_preferences")
      .update(payload)
      .eq("user_name", userName);
    if (error) throw new Error(error.message);
  } else {
    const { error } = await client.from("user_preferences").insert(payload);
    if (error) throw new Error(error.message);
  }
}

export function syncDemoMirror(
  clicks: readonly ClickRecord[],
  transactions: readonly CoinTransaction[],
  preferences: Readonly<Record<UserId, UserPreferences>>
): void {
  if (getSupabaseClient()) return;
  saveDemoStore({
    clicks: [...clicks],
    transactions: [...transactions],
    preferences: { ...preferences },
  });
}
