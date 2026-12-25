import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import confetti from "canvas-confetti";
import {
  deletePersistedDrinkLog,
  fetchAllAppData,
  persistClick,
  persistTransaction,
  persistUserPreferences,
  syncDemoMirror,
} from "../api/coffeeApi";
import { buildDefaultPreferences } from "../api/normalizers";
import { computeDailySummary, getDrinkDescriptor, type DailyCrewSummary } from "../domain/caffeine";
import {
  computeActivePerks,
  computeCoinBalances,
  computeUnlockedThemes,
  isValidUser,
} from "../domain/economy";
import {
  computeGamificationMetrics,
  diffUnlockedCelebrations,
  resolveUserTitle,
} from "../domain/gamification";
import { buildCrewCafeGuide, computeClickReactions } from "../domain/social";
import { getThemeMetadata } from "../domain/themes";
import type {
  CafeGuideEntry,
  CelebrationUnlock,
  ClickRecord,
  CoinTransaction,
  DrinkId,
  GamificationMetrics,
  LogDrinkExtras,
  ReactionEmoji,
  ReactionSummary,
  ThemeId,
  UiStyleId,
  UserId,
  UserPreferences,
} from "../types/models";

const USER_STORAGE_KEY = "coffee_bff_selected_user";

export interface UndoDrinkPayload {
  readonly localClickId: string;
  readonly localTxId: string;
}

export interface ToastMessage {
  readonly id: number;
  readonly kind: "success" | "error" | "info";
  readonly text: string;
  readonly undo?: UndoDrinkPayload;
}

interface AppDataContextValue {
  readonly loading: boolean;
  readonly dataMode: "supabase" | "demo";
  readonly selectedUser: UserId | null;
  readonly setSelectedUser: (user: UserId | null) => void;
  readonly clicks: readonly ClickRecord[];
  readonly transactions: readonly CoinTransaction[];
  readonly preferences: Readonly<Record<UserId, UserPreferences>>;
  readonly gamification: GamificationMetrics;
  readonly coinBalances: Readonly<Record<UserId, number>>;
  readonly activePerks: Readonly<Record<UserId, readonly string[]>>;
  readonly dailySummary: DailyCrewSummary;
  readonly activeTheme: ThemeId;
  readonly activeStyle: UiStyleId;
  readonly userUnlockedThemes: readonly ThemeId[];
  readonly userTitle: string;
  readonly reactionsByClick: ReadonlyMap<string, readonly ReactionSummary[]>;
  readonly cafeGuide: readonly CafeGuideEntry[];
  readonly pendingCelebrations: readonly CelebrationUnlock[];
  readonly dismissCelebrations: () => void;
  readonly setLivePreview: (theme: ThemeId | null, style: UiStyleId | null) => void;
  readonly toast: ToastMessage | null;
  readonly dismissToast: () => void;
  readonly logDrink: (
    drinkId: DrinkId,
    countryCode: string,
    cityName: string,
    extras?: LogDrinkExtras
  ) => Promise<boolean>;
  readonly toggleReaction: (clickId: string, emoji: ReactionEmoji) => Promise<void>;
  readonly undoDrinkLog: (payload: UndoDrinkPayload) => Promise<void>;
  readonly equipTheme: (theme: ThemeId, style: UiStyleId) => Promise<void>;
  readonly purchaseTheme: (theme: ThemeId, style: UiStyleId) => Promise<boolean>;
  readonly updatePreferences: (updates: Partial<UserPreferences>) => Promise<void>;
  readonly awardCoins: (amount: number, txType: string, meta: Record<string, unknown>) => Promise<void>;
  readonly spendCoins: (amount: number, txType: string, meta: Record<string, unknown>) => Promise<boolean>;
  readonly refreshData: () => Promise<void>;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

function readInitialUser(): UserId | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const qp = params.get("user");
    if (isValidUser(qp)) {
      localStorage.setItem(USER_STORAGE_KEY, qp);
      return qp;
    }
    const stored = localStorage.getItem(USER_STORAGE_KEY);
    return isValidUser(stored) ? stored : null;
  } catch {
    return null;
  }
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [dataMode, setDataMode] = useState<"supabase" | "demo">("demo");
  const [selectedUser, setSelectedUserState] = useState<UserId | null>(readInitialUser);
  const [clicks, setClicks] = useState<readonly ClickRecord[]>([]);
  const [transactions, setTransactions] = useState<readonly CoinTransaction[]>([]);
  const [preferences, setPreferences] = useState<Readonly<Record<UserId, UserPreferences>>>(
    buildDefaultPreferences
  );
  const [previewOverride, setPreviewOverride] = useState<{
    theme: ThemeId | null;
    style: UiStyleId | null;
  }>({ theme: null, style: null });
  const [pendingCelebrations, setPendingCelebrations] = useState<readonly CelebrationUnlock[]>([]);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [nowTickMs, setNowTickMs] = useState<number>(() => Date.now());

  // Maps optimistic local IDs -> confirmed remote DB IDs so Undo works even after async insert completes
  const remoteIdMapRef = useRef<Map<string, string>>(new Map());
  // Tracks local IDs cancelled by Undo while their remote insert is still in flight
  const cancelledLocalIdsRef = useRef<Set<string>>(new Set());
  const toastTimerRef = useRef<number | null>(null);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (kind: ToastMessage["kind"], text: string, undo?: UndoDrinkPayload) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      const id = Date.now();
      setToast({ id, kind, text, undo });
      const durationMs = undo ? 8000 : 3400;
      toastTimerRef.current = window.setTimeout(() => {
        setToast((cur) => (cur && cur.id === id ? null : cur));
      }, durationMs);
    },
    []
  );

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const loaded = await fetchAllAppData();
      setClicks(loaded.clicks);
      setTransactions(loaded.transactions);
      setPreferences(loaded.preferences);
      setDataMode(loaded.mode);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  useEffect(() => {
    const interval = window.setInterval(() => setNowTickMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const setSelectedUser = useCallback((user: UserId | null) => {
    setSelectedUserState(user);
    setPreviewOverride({ theme: null, style: null });
    try {
      const url = new URL(window.location.href);
      if (user) {
        localStorage.setItem(USER_STORAGE_KEY, user);
        url.searchParams.set("user", user);
      } else {
        localStorage.removeItem(USER_STORAGE_KEY);
        url.searchParams.delete("user");
      }
      window.history.replaceState({}, "", url.toString());
    } catch {
      // ignore storage/history errors
    }
  }, []);

  const currentUserPref = selectedUser ? preferences[selectedUser] : preferences.Fer;
  const activeTheme: ThemeId = previewOverride.theme ?? currentUserPref.theme;
  const activeStyle: UiStyleId = previewOverride.style ?? currentUserPref.uiStyle;

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", activeTheme);
    document.documentElement.setAttribute("data-style", activeStyle);
    document.documentElement.setAttribute("data-ambient", currentUserPref.ambientIntensity);
    const meta = getThemeMetadata(activeTheme);
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", meta.swatch[0]);
    }
  }, [activeTheme, activeStyle, currentUserPref.ambientIntensity]);

  const gamification = useMemo(
    () => computeGamificationMetrics(clicks, transactions, preferences, nowTickMs),
    [clicks, transactions, preferences, Math.floor(nowTickMs / 60_000)]
  );

  const coinBalances = useMemo(
    () => computeCoinBalances(clicks, transactions),
    [clicks, transactions]
  );

  const activePerks = useMemo(() => computeActivePerks(transactions), [transactions]);

  const dailySummary = useMemo(
    () => computeDailySummary(clicks, selectedUser ?? "Fer", nowTickMs),
    [clicks, selectedUser, nowTickMs]
  );

  const userUnlockedThemes = useMemo(
    () => computeUnlockedThemes(transactions, selectedUser ?? "Fer"),
    [transactions, selectedUser]
  );

  const userTitle = useMemo(
    () =>
      selectedUser
        ? resolveUserTitle(selectedUser, preferences[selectedUser], gamification)
        : "☕ Caffeine Explorer",
    [selectedUser, preferences, gamification]
  );

  const reactionsByClick = useMemo(
    () => computeClickReactions(transactions, selectedUser ?? "Fer"),
    [transactions, selectedUser]
  );

  const cafeGuide = useMemo(
    () => buildCrewCafeGuide(clicks, preferences),
    [clicks, preferences]
  );

  const setLivePreview = useCallback((theme: ThemeId | null, style: UiStyleId | null) => {
    setPreviewOverride({ theme, style });
  }, []);

  const dismissCelebrations = useCallback(() => setPendingCelebrations([]), []);

  const logDrink = useCallback(
    async (
      drinkId: DrinkId,
      countryCode: string,
      cityName: string,
      extras?: LogDrinkExtras
    ): Promise<boolean> => {
      if (!selectedUser) return false;
      const now = Date.now();
      const customCreatedAtMs = extras?.customCreatedAtMs;
      const isBackdated = customCreatedAtMs !== undefined && customCreatedAtMs < now - 60_000;
      if (!isBackdated) {
        const summary = computeDailySummary(clicks, selectedUser, now);
        if (summary.cooldownRemainingSec > 0) {
          showToast("info", `Wait ${summary.cooldownRemainingSec}s before logging again!`);
          return false;
        }
      }

      const eventMs = customCreatedAtMs ?? now;
      const cleanNote = extras?.note?.trim() ?? "";
      const cleanCafe = extras?.cafeName?.trim() ?? "";
      const rating =
        extras?.rating && extras.rating >= 1 && extras.rating <= 5
          ? Math.round(extras.rating)
          : undefined;
      const caffeineMg =
        extras?.caffeineMg !== undefined &&
        Number.isFinite(extras.caffeineMg) &&
        extras.caffeineMg >= 0
          ? Math.round(extras.caffeineMg)
          : undefined;
      const desc = getDrinkDescriptor(drinkId);
      const localClickId = `local-click-${now}`;
      const localTxId = `local-tx-${now}`;

      const optimisticClick: ClickRecord = {
        id: localClickId,
        createdAtMs: eventMs,
        userName: selectedUser,
        value: 1,
        drinkId,
        countryCode,
        cityName,
        ...(cleanNote ? { note: cleanNote } : {}),
        ...(cleanCafe ? { cafeName: cleanCafe } : {}),
        ...(extras?.cafeLat !== undefined ? { cafeLat: extras.cafeLat } : {}),
        ...(extras?.cafeLon !== undefined ? { cafeLon: extras.cafeLon } : {}),
        ...(rating !== undefined ? { rating } : {}),
        ...(caffeineMg !== undefined ? { caffeineMg } : {}),
      };
      const optimisticTx: CoinTransaction = {
        id: localTxId,
        createdAtMs: eventMs,
        userName: selectedUser,
        amount: 10,
        transactionType: "drink_log",
        metadata: {
          drink: desc.category,
          temperature: desc.temp,
          drink_id: drinkId,
          country: countryCode,
          city: cityName,
          ...(isBackdated ? { backdated: true } : {}),
          ...(cleanNote ? { note: cleanNote } : {}),
          ...(cleanCafe ? { cafe_name: cleanCafe } : {}),
          ...(extras?.cafeLat !== undefined ? { cafe_lat: extras.cafeLat } : {}),
          ...(extras?.cafeLon !== undefined ? { cafe_lon: extras.cafeLon } : {}),
          ...(rating !== undefined ? { rating } : {}),
          ...(caffeineMg !== undefined ? { caffeine_mg: caffeineMg } : {}),
        },
      };

      const nextClicks = [...clicks, optimisticClick];
      const nextTxs = [...transactions, optimisticTx];

      const beforeMetrics = computeGamificationMetrics(clicks, transactions, preferences, now);
      const afterMetrics = computeGamificationMetrics(nextClicks, nextTxs, preferences, now);
      const unlocks = diffUnlockedCelebrations(beforeMetrics, afterMetrics, selectedUser);

      setClicks(nextClicks);
      setTransactions(nextTxs);
      setNowTickMs(now);
      syncDemoMirror(nextClicks, nextTxs, preferences);

      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reducedMotion && !isBackdated) {
        void confetti({
          particleCount: 42,
          spread: 58,
          origin: { y: 0.72 },
          colors:
            desc.category === "tea"
              ? ["#356830", "#86EFAC", "#FEF3C7"]
              : ["#92400E", "#F59E0B", "#FEF3C7"],
        });
      }

      if (unlocks.length > 0) {
        setPendingCelebrations(unlocks);
      }

      const placeLabel = cleanCafe
        ? ` at ${cleanCafe}${rating ? ` (${rating}★)` : ""}`
        : cityName
        ? ` in ${cityName}`
        : "";
      showToast(
        "success",
        `${desc.emoji} ${desc.name} ${isBackdated ? "backdated" : "logged"}${placeLabel}! (+10 coins)`,
        { localClickId, localTxId }
      );

      let remoteClickId: string | null = null;
      try {
        // 1. Persist click first to get its authoritative Supabase UUID
        remoteClickId = await persistClick(
          selectedUser,
          drinkId,
          countryCode,
          cityName,
          customCreatedAtMs
        );

        // If user clicked Undo while persistClick was in flight, delete immediately & abort
        if (cancelledLocalIdsRef.current.has(localClickId)) {
          cancelledLocalIdsRef.current.delete(localClickId);
          cancelledLocalIdsRef.current.delete(localTxId);
          if (remoteClickId) {
            void deletePersistedDrinkLog(remoteClickId, null);
          }
          return false;
        }

        if (remoteClickId) {
          remoteIdMapRef.current.set(localClickId, remoteClickId);
          setClicks((prev) =>
            prev.map((c) => (c.id === localClickId ? { ...c, id: remoteClickId as string } : c))
          );
        }

        // 2. Persist coin transaction linked 1-to-1 via metadata.click_id + exact timestamp
        const txMetadata: Record<string, unknown> = {
          ...(optimisticTx.metadata as Record<string, unknown>),
          ...(remoteClickId ? { click_id: remoteClickId } : {}),
        };
        const remoteTxId = await persistTransaction(
          selectedUser,
          10,
          "drink_log",
          txMetadata,
          customCreatedAtMs
        );

        // If user clicked Undo while persistTransaction was in flight, delete both remote rows
        if (cancelledLocalIdsRef.current.has(localTxId)) {
          cancelledLocalIdsRef.current.delete(localClickId);
          cancelledLocalIdsRef.current.delete(localTxId);
          void deletePersistedDrinkLog(remoteClickId, remoteTxId);
          return false;
        }

        if (remoteTxId) {
          remoteIdMapRef.current.set(localTxId, remoteTxId);
          setTransactions((prev) =>
            prev.map((t) =>
              t.id === localTxId ? { ...t, id: remoteTxId, metadata: txMetadata } : t
            )
          );
        }
        return true;
      } catch (err) {
        if (remoteClickId) {
          void deletePersistedDrinkLog(remoteClickId, null);
        }
        setClicks((prev) =>
          prev.filter((c) => c.id !== localClickId && c.id !== remoteClickId)
        );
        setTransactions((prev) => prev.filter((t) => t.id !== localTxId));
        showToast(
          "error",
          `Could not save drink: ${err instanceof Error ? err.message : "Network error"}`
        );
        return false;
      }
    },
    [selectedUser, clicks, transactions, preferences, showToast]
  );

  const toggleReaction = useCallback(
    async (clickId: string, emoji: ReactionEmoji): Promise<void> => {
      if (!selectedUser) return;
      const targetClickId = remoteIdMapRef.current.get(clickId) ?? clickId;
      const existingList = reactionsByClick.get(targetClickId) ?? reactionsByClick.get(clickId) ?? [];
      const alreadyReacted = existingList.some((r) => r.emoji === emoji && r.reactedByMe);
      const nextActive = !alreadyReacted;

      const now = Date.now();
      const tx: CoinTransaction = {
        id: `local-rx-${now}-${Math.random().toString(36).slice(2, 6)}`,
        createdAtMs: now,
        userName: selectedUser,
        amount: 0,
        transactionType: "reaction",
        metadata: { click_id: targetClickId, emoji, active: nextActive },
      };

      const nextTxs = [...transactions, tx];
      setTransactions(nextTxs);
      syncDemoMirror(clicks, nextTxs, preferences);

      try {
        await persistTransaction(selectedUser, 0, "reaction", {
          click_id: targetClickId,
          emoji,
          active: nextActive,
        });
      } catch {
        setTransactions(transactions);
      }
    },
    [selectedUser, reactionsByClick, transactions, clicks, preferences]
  );

  const undoDrinkLog = useCallback(
    async (payload: UndoDrinkPayload): Promise<void> => {
      dismissToast();
      cancelledLocalIdsRef.current.add(payload.localClickId);
      cancelledLocalIdsRef.current.add(payload.localTxId);
      const remoteClickId = remoteIdMapRef.current.get(payload.localClickId) ?? null;
      const remoteTxId = remoteIdMapRef.current.get(payload.localTxId) ?? null;

      setClicks((prev) => {
        const next = prev.filter(
          (c) => c.id !== payload.localClickId && c.id !== remoteClickId
        );
        setTransactions((prevTx) => {
          const nextTx = prevTx.filter(
            (t) => t.id !== payload.localTxId && t.id !== remoteTxId
          );
          syncDemoMirror(next, nextTx, preferences);
          return nextTx;
        });
        return next;
      });
      setNowTickMs(Date.now());
      showToast("info", "Last drink log undone.");

      try {
        await deletePersistedDrinkLog(remoteClickId, remoteTxId);
      } catch {
        // best-effort remote cleanup
      }
    },
    [dismissToast, preferences, showToast]
  );

  const updatePreferences = useCallback(
    async (updates: Partial<UserPreferences>): Promise<void> => {
      if (!selectedUser) return;
      const prev = preferences;
      const next: Record<UserId, UserPreferences> = {
        ...preferences,
        [selectedUser]: { ...preferences[selectedUser], ...updates },
      };
      setPreferences(next);
      syncDemoMirror(clicks, transactions, next);

      try {
        await persistUserPreferences(selectedUser, updates);
      } catch (err) {
        setPreferences(prev);
        showToast(
          "error",
          `Failed saving preferences: ${err instanceof Error ? err.message : "Error"}`
        );
      }
    },
    [selectedUser, preferences, clicks, transactions, showToast]
  );

  const equipTheme = useCallback(
    async (theme: ThemeId, style: UiStyleId): Promise<void> => {
      setPreviewOverride({ theme: null, style: null });
      await updatePreferences({ theme, uiStyle: style });
      showToast("success", `Equipped ${theme} (${style})!`);
    },
    [updatePreferences, showToast]
  );

  const purchaseTheme = useCallback(
    async (theme: ThemeId, style: UiStyleId): Promise<boolean> => {
      if (!selectedUser) return false;
      const meta = getThemeMetadata(theme);
      const balance = coinBalances[selectedUser];
      if (balance < meta.price) {
        showToast("error", `Need ${meta.price - balance} more coins to unlock ${meta.shortName}.`);
        return false;
      }

      const now = Date.now();
      const tx: CoinTransaction = {
        id: `local-shop-${now}`,
        createdAtMs: now,
        userName: selectedUser,
        amount: -meta.price,
        transactionType: "shop",
        metadata: { theme_unlock: theme, item: `theme_${meta.shortName.toLowerCase()}` },
      };
      const nextTxs = [...transactions, tx];
      const nextPrefs: Record<UserId, UserPreferences> = {
        ...preferences,
        [selectedUser]: { ...preferences[selectedUser], theme, uiStyle: style },
      };

      setTransactions(nextTxs);
      setPreferences(nextPrefs);
      setPreviewOverride({ theme: null, style: null });
      syncDemoMirror(clicks, nextTxs, nextPrefs);

      showToast("success", `Unlocked & equipped ${meta.shortName}! (-${meta.price} coins)`);

      try {
        await Promise.all([
          persistTransaction(
            selectedUser,
            -meta.price,
            "shop",
            tx.metadata as Record<string, unknown>
          ),
          persistUserPreferences(selectedUser, { theme, uiStyle: style }),
        ]);
        return true;
      } catch (err) {
        setTransactions(transactions);
        setPreferences(preferences);
        showToast("error", `Purchase failed: ${err instanceof Error ? err.message : "Error"}`);
        return false;
      }
    },
    [selectedUser, coinBalances, transactions, preferences, clicks, showToast]
  );

  const awardCoins = useCallback(
    async (amount: number, txType: string, meta: Record<string, unknown>): Promise<void> => {
      if (!selectedUser || amount <= 0) return;
      const tx: CoinTransaction = {
        id: `local-award-${Date.now()}`,
        createdAtMs: Date.now(),
        userName: selectedUser,
        amount,
        transactionType: txType,
        metadata: meta,
      };
      const nextTxs = [...transactions, tx];
      setTransactions(nextTxs);
      syncDemoMirror(clicks, nextTxs, preferences);
      await persistTransaction(selectedUser, amount, txType, meta);
    },
    [selectedUser, transactions, clicks, preferences]
  );

  const spendCoins = useCallback(
    async (amount: number, txType: string, meta: Record<string, unknown>): Promise<boolean> => {
      if (!selectedUser || amount <= 0) return false;
      if (coinBalances[selectedUser] < amount) return false;
      const tx: CoinTransaction = {
        id: `local-spend-${Date.now()}`,
        createdAtMs: Date.now(),
        userName: selectedUser,
        amount: -amount,
        transactionType: txType,
        metadata: meta,
      };
      const nextTxs = [...transactions, tx];
      setTransactions(nextTxs);
      syncDemoMirror(clicks, nextTxs, preferences);
      await persistTransaction(selectedUser, -amount, txType, meta);
      return true;
    },
    [selectedUser, coinBalances, transactions, clicks, preferences]
  );

  const value: AppDataContextValue = {
    loading,
    dataMode,
    selectedUser,
    setSelectedUser,
    clicks,
    transactions,
    preferences,
    gamification,
    coinBalances,
    activePerks,
    dailySummary,
    activeTheme,
    activeStyle,
    userUnlockedThemes,
    userTitle,
    reactionsByClick,
    cafeGuide,
    pendingCelebrations,
    dismissCelebrations,
    setLivePreview,
    toast,
    dismissToast,
    logDrink,
    toggleReaction,
    undoDrinkLog,
    equipTheme,
    purchaseTheme,
    updatePreferences,
    awardCoins,
    spendCoins,
    refreshData,
  };

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error("useAppData must be used inside AppDataProvider");
  return ctx;
}
