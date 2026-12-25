import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarClock,
  ChevronDown,
  Clock,
  Coffee,
  Crown,
  Download,
  Gift,
  MapPin,
  Quote,
  Sparkles,
  Star,
  Store,
  Target,
  Zap,
} from "lucide-react";
import { BackdateModal } from "../components/BackdateModal";
import { BrewBlanket } from "../components/BrewBlanket";
import { CaffeineDecayCard } from "../components/CaffeineDecayCard";
import { CaffeineGauge } from "../components/CaffeineGauge";
import { CafeReviewDrawer, type SelectedCafeDraft } from "../components/CafeReviewDrawer";
import { LocationPicker } from "../components/LocationPicker";
import { computeBrewBlankets } from "../domain/analytics";
import { DRINKS, getDrinkDescriptor, isCoffeeDrink } from "../domain/caffeine";
import { getDailyQuote } from "../domain/economy";
import { downloadSundayPodiumPng } from "../domain/podiumPoster";
import { computeCrewGoals } from "../domain/social";
import { getCountryInfo, USER_MAP_COLORS } from "../domain/world";
import { computeSmartHomeInsight } from "../domain/wrapped";
import { useAppData } from "../store/AppDataContext";
import { REACTION_EMOJIS, USERS, type DrinkId, type UserId } from "../types/models";

const DRINK_ACCENTS: Readonly<Record<DrinkId, string>> = {
  1: "linear-gradient(135deg, #7C2D12 0%, #B45309 100%)",
  3: "linear-gradient(135deg, #0369A1 0%, #0EA5E9 100%)",
  2: "linear-gradient(135deg, #166534 0%, #4D7C0F 100%)",
  4: "linear-gradient(135deg, #0F766E 0%, #14B8A6 100%)",
};

type FeedFilter = "ALL" | UserId | "coffee" | "tea";

const EMPTY_CAFE_DRAFT: SelectedCafeDraft = {
  cafeName: "",
  rating: 0,
  note: "",
};

function formatRelativeTime(timestampMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - timestampMs) / 1000));
  if (diffSec < 45) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(timestampMs).toLocaleDateString("en-GB", {
    month: "short",
    day: "numeric",
  });
}

export function HomePage() {
  const {
    selectedUser,
    clicks,
    preferences,
    activePerks,
    dailySummary,
    gamification,
    reactionsByClick,
    cafeGuide,
    logDrink,
    toggleReaction,
  } = useAppData();

  const activeUser = selectedUser ?? "Fer";
  const userPref = preferences[activeUser];
  const [countryCode, setCountryCode] = useState(userPref.defaultCountry);
  const [cityName, setCityName] = useState(userPref.defaultCity);
  const [locationOpen, setLocationOpen] = useState(false);
  const [cafeDrawerOpen, setCafeDrawerOpen] = useState(false);
  const [cafeDraft, setCafeDraft] = useState<SelectedCafeDraft>(EMPTY_CAFE_DRAFT);
  const [backdateOpen, setBackdateOpen] = useState(false);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>("ALL");

  useEffect(() => {
    setCountryCode(userPref.defaultCountry);
    setCityName(userPref.defaultCity);
    setCafeDraft(EMPTY_CAFE_DRAFT);
  }, [selectedUser, userPref.defaultCountry, userPref.defaultCity]);

  const selectedCountry = useMemo(() => getCountryInfo(countryCode), [countryCode]);
  const resolvedCity = cityName.trim() || selectedCountry.capital;
  const isOnCoffeeBreak = activePerks[activeUser].includes("coffee_break");

  const submitDrink = (drinkId: DrinkId) => {
    const finalCc = cafeDraft.countryCode || countryCode;
    const finalCity = cafeDraft.cityName || resolvedCity;
    void logDrink(drinkId, finalCc, finalCity, {
      note: cafeDraft.note || undefined,
      cafeName: cafeDraft.cafeName || undefined,
      cafeLat: cafeDraft.cafeLat,
      cafeLon: cafeDraft.cafeLon,
      rating: cafeDraft.rating > 0 ? cafeDraft.rating : undefined,
      caffeineMg: cafeDraft.caffeineMg,
    });
    setCafeDraft(EMPTY_CAFE_DRAFT);
    setCafeDrawerOpen(false);
  };

  // Keyboard shortcuts 1-4 when not typing
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (isOnCoffeeBreak || dailySummary.cooldownRemainingSec > 0) return;

      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < DRINKS.length) {
        submitDrink(DRINKS[idx]!.id);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const recentFeed = useMemo(() => {
    const sorted = [...clicks].sort((a, b) => b.createdAtMs - a.createdAtMs);
    const filtered = sorted.filter((c) => {
      if (feedFilter === "ALL") return true;
      if (feedFilter === "coffee") return isCoffeeDrink(c.drinkId);
      if (feedFilter === "tea") return !isCoffeeDrink(c.drinkId);
      return c.userName === feedFilter;
    });
    return filtered.slice(0, 12);
  }, [clicks, feedFilter]);

  const weeklyPodium = useMemo(() => {
    const cutoff = Date.now() - 7 * 86_400_000;
    const totals: Record<UserId, number> = { Cris: 0, Bea: 0, Fer: 0 };
    for (const c of clicks) {
      if (c.createdAtMs >= cutoff) totals[c.userName] += c.value;
    }
    return USERS.map((u) => ({
      user: u,
      count: totals[u],
      streak: gamification.streaks[u],
    })).sort((a, b) => b.count - a.count);
  }, [clicks, gamification.streaks]);

  const maxPodiumCount = Math.max(1, weeklyPodium[0]?.count ?? 1);

  const nowMs = Date.now();

  const recentBlanketCells = useMemo(
    () => computeBrewBlankets(clicks, "ALL", { mode: "recent90", nowMs }),
    [clicks, Math.floor(nowMs / 60_000)]
  );
  const crewGoals = useMemo(
    () => computeCrewGoals(clicks, preferences, nowMs),
    [clicks, preferences, Math.floor(nowMs / 60_000)]
  );

  const totalToday = dailySummary.todayCoffees + dailySummary.todayTeas;
  const coffeePct =
    totalToday > 0 ? Math.round((dailySummary.todayCoffees / totalToday) * 100) : 50;
  const dailyQuote = useMemo(() => getDailyQuote(Date.now()), []);
  const smartInsight = useMemo(
    () => computeSmartHomeInsight(clicks, preferences, activeUser, nowMs),
    [clicks, preferences, activeUser, Math.floor(nowMs / 60_000)]
  );

  const handleCafeDraftChange = (next: SelectedCafeDraft) => {
    setCafeDraft(next);
    if (next.countryCode && next.countryCode !== countryCode) {
      setCountryCode(next.countryCode);
    }
    if (next.cityName && next.cityName !== cityName) {
      setCityName(next.cityName);
    }
  };

  return (
    <div className="space-y-5">
      {/* Hero Greeting + Log Past + Location Chip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Hey {activeUser} {userPref.emoji}
          </h1>
          <p
            className="text-xs sm:text-sm italic flex items-center gap-1.5 mt-0.5"
            style={{ color: "var(--text-muted)" }}
          >
            <Quote className="w-3.5 h-3.5 shrink-0" style={{ color: "var(--accent)" }} />
            {dailyQuote}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setBackdateOpen(true)}
            className="surface-card px-3 py-2 flex items-center gap-1.5 text-xs font-bold cursor-pointer"
          >
            <CalendarClock className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
            <span>Log Past</span>
          </button>

          <button
            type="button"
            onClick={() => setLocationOpen((v) => !v)}
            className="surface-card px-3.5 py-2 flex items-center gap-2 text-xs font-bold cursor-pointer"
          >
            <MapPin className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
            <span>
              {selectedCountry.flag} {resolvedCity || selectedCountry.name}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 opacity-60 transition-transform ${
                locationOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* Expandable Travel Location Autofill Drawer */}
      {locationOpen && (
        <div className="surface-card p-4">
          <LocationPicker
            countryCode={countryCode}
            cityName={cityName}
            onChange={(nextCc, nextCity) => {
              setCountryCode(nextCc);
              setCityName(nextCity);
            }}
          />
        </div>
      )}

      {/* Smart Contextual Insight + Wrapped Shortcut */}
      <div className="surface-card px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-xl shrink-0">{smartInsight.emoji}</span>
          <div className="min-w-0">
            <div className="text-sm font-bold leading-snug">{smartInsight.headline}</div>
            <div className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
              {smartInsight.detail}
            </div>
          </div>
        </div>
        <Link
          to="/wrapped"
          className="px-3.5 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
          style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
        >
          <Gift className="w-3.5 h-3.5" />
          Open Wrapped
        </Link>
      </div>

      {/* Bento Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Quick-Tap Beverage Deck (5 cols) */}
        <section className="surface-card p-5 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 gap-2">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Zap className="w-4 h-4" style={{ color: "var(--accent)" }} />
                Tap to Log
              </h2>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCafeDrawerOpen((v) => !v)}
                  className="px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  style={
                    cafeDrawerOpen || cafeDraft.cafeName
                      ? { background: "var(--button-bg)", color: "var(--button-text)" }
                      : { background: "var(--accent-soft)", color: "var(--accent)" }
                  }
                >
                  <Store className="w-3 h-3" />
                  {cafeDraft.cafeName
                    ? `${cafeDraft.cafeName.slice(0, 14)}${cafeDraft.rating ? ` ${cafeDraft.rating}★` : ""}`
                    : "Tag Café ★"}
                </button>

                {dailySummary.cooldownRemainingSec > 0 && (
                  <span
                    className="font-mono-num text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1"
                    style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
                  >
                    <Clock className="w-3 h-3" />
                    {dailySummary.cooldownRemainingSec}s
                  </span>
                )}
              </div>
            </div>

            {isOnCoffeeBreak ? (
              <div className="p-4 rounded-xl border border-red-500/40 bg-red-500/10 text-sm font-semibold">
                Mandatory Coffee Break active — logging paused.
              </div>
            ) : (
              <div className="space-y-3">
                {cafeDrawerOpen && (
                  <CafeReviewDrawer
                    cafeGuide={cafeGuide}
                    draft={cafeDraft}
                    onChange={handleCafeDraftChange}
                    onClear={() => setCafeDraft(EMPTY_CAFE_DRAFT)}
                  />
                )}

                <div className="grid grid-cols-2 gap-3">
                  {DRINKS.map((drink, idx) => (
                    <button
                      key={drink.id}
                      type="button"
                      disabled={dailySummary.cooldownRemainingSec > 0}
                      onClick={() => submitDrink(drink.id)}
                      className="rounded-2xl p-4 text-left text-white cursor-pointer transition-all hover:-translate-y-1 hover:shadow-lg active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex flex-col justify-between min-h-[104px] relative"
                      style={{ background: DRINK_ACCENTS[drink.id] }}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-2xl drop-shadow">{drink.emoji}</span>
                        <span className="font-mono-num text-[10px] font-bold bg-black/25 px-2 py-0.5 rounded-full">
                          +{drink.caffeineMg}mg
                        </span>
                      </div>
                      <div className="flex items-end justify-between w-full">
                        <div>
                          <div className="text-sm font-extrabold leading-tight">{drink.name}</div>
                          <div className="text-[11px] opacity-85 font-semibold">+10 coins</div>
                        </div>
                        <kbd className="hidden sm:inline-block font-mono-num text-[10px] bg-white/20 px-1.5 py-0.5 rounded-md font-bold">
                          {idx + 1}
                        </kbd>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 pt-4 border-t" style={{ borderColor: "var(--border-color)" }}>
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span>☕ Coffee Today: {dailySummary.todayCoffees}</span>
              <span>🍵 Tea Today: {dailySummary.todayTeas}</span>
            </div>
            <div
              className="h-2.5 rounded-full overflow-hidden flex"
              style={{ background: "var(--border-color)" }}
            >
              <div
                className="h-full transition-all duration-500"
                style={{ width: `${coffeePct}%`, background: "#B45309" }}
              />
              <div
                className="h-full transition-all duration-500"
                style={{ width: `${100 - coffeePct}%`, background: "#16A34A" }}
              />
            </div>
          </div>
        </section>

        {/* Liquid Caffeine Vessel (3 cols) */}
        <section className="surface-card p-5 lg:col-span-3 flex flex-col items-center justify-between">
          <div className="w-full flex items-center justify-between mb-2">
            <h2 className="text-base font-bold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" style={{ color: "var(--accent)" }} />
              Fuel Tank
            </h2>
          </div>

          <CaffeineGauge
            caffeineMg={dailySummary.userCaffeineMg}
            drinksToday={dailySummary.userDrinksToday}
            dailyLimitMg={userPref.dailyCaffeineLimitMg}
          />

          <div
            className="w-full grid grid-cols-2 gap-2 mt-4 pt-3 border-t text-center"
            style={{ borderColor: "var(--border-color)" }}
          >
            <div>
              <div className="font-mono-num text-sm font-bold">
                {dailySummary.todayHotCoffees + dailySummary.todayHotTeas}
              </div>
              <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                Hot
              </div>
            </div>
            <div>
              <div className="font-mono-num text-sm font-bold">
                {dailySummary.todayIcedCoffees + dailySummary.todayIcedTeas}
              </div>
              <div className="text-[11px]" style={{ color: "var(--text-muted)" }}>
                Iced
              </div>
            </div>
          </div>
        </section>

        {/* Weekly Crew Podium + Shared Crew Goals + Sunday PNG (4 cols) */}
        <section className="surface-card p-5 lg:col-span-4 flex flex-col justify-between gap-4">
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Crown className="w-4 h-4" style={{ color: "var(--accent)" }} />
                7-Day Crew Race
              </h2>
              <button
                type="button"
                onClick={() => downloadSundayPodiumPng(weeklyPodium, preferences, crewGoals)}
                title="Download shareable Sunday Podium PNG"
                className="px-2.5 py-1 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
              >
                <Download className="w-3 h-3" />
                Podium PNG
              </button>
            </div>

            <div className="space-y-3">
              {weeklyPodium.map((entry, idx) => {
                const pct = Math.max(12, Math.round((entry.count / maxPodiumCount) * 100));
                const medal = idx === 0 ? "🥇" : idx === 1 ? "🥈" : "🥉";
                return (
                  <div key={entry.user} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>
                        {medal} {preferences[entry.user].emoji} {entry.user}
                      </span>
                      <span className="font-mono-num">{entry.count} cups</span>
                    </div>
                    <div
                      className="h-2.5 rounded-full overflow-hidden"
                      style={{ background: "var(--border-color)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${pct}%`,
                          background: USER_MAP_COLORS[entry.user],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Shared Crew Cooperative Goals */}
          <div className="pt-3 border-t space-y-2.5" style={{ borderColor: "var(--border-color)" }}>
            <div className="text-[11px] font-bold flex items-center gap-1.5" style={{ color: "var(--text-muted)" }}>
              <Target className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
              Shared Crew Goals
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-bold mb-1">
                <span>{crewGoals.monthLabel} Crew Cups</span>
                <span className="font-mono-num" style={{ color: "var(--accent)" }}>
                  {crewGoals.monthCups} / {crewGoals.monthTarget} ({crewGoals.monthPct}%)
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--border-color)" }}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${crewGoals.monthPct}%`, background: "var(--accent)" }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-bold mb-1">
                <span>{crewGoals.yearLabel} Crew Passport</span>
                <span className="font-mono-num" style={{ color: "var(--accent)" }}>
                  {crewGoals.yearCountries} / {crewGoals.yearCountriesTarget} countries
                </span>
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--border-color)" }}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${crewGoals.yearCountriesPct}%`, background: "var(--button-bg)" }}
                />
              </div>
            </div>
          </div>

          {/* 90-Day Thematic Coffee & Tea Blankets */}
          <div className="pt-3 border-t" style={{ borderColor: "var(--border-color)" }}>
            <BrewBlanket cells={recentBlanketCells} variant="compact" />
          </div>
        </section>
      </div>

      {/* Active Bloodstream Caffeine Decay & What-If Simulator */}
      <CaffeineDecayCard
        clicks={clicks}
        user={activeUser}
        sleepThresholdMg={userPref.sleepThresholdMg}
      />

      {/* Bento Row 2: Filterable Live Crew Stream with 1-Tap Reactions & Café Reviews */}
      <section className="surface-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-bold flex items-center gap-2">
            <Coffee className="w-4 h-4" style={{ color: "var(--accent)" }} />
            Live Crew Stream
          </h2>

          <div className="flex flex-wrap gap-1.5">
            {(["ALL", ...USERS, "coffee", "tea"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFeedFilter(f)}
                className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors"
                style={
                  feedFilter === f
                    ? { background: "var(--button-bg)", color: "var(--button-text)" }
                    : { background: "var(--accent-soft)", color: "var(--text-primary)" }
                }
              >
                {f === "ALL"
                  ? "All"
                  : f === "coffee"
                  ? "☕ Coffee"
                  : f === "tea"
                  ? "🍵 Tea"
                  : `${preferences[f].emoji} ${f}`}
              </button>
            ))}
          </div>
        </div>

        {recentFeed.length === 0 ? (
          <p className="text-sm py-6 text-center" style={{ color: "var(--text-muted)" }}>
            No pours match this filter yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {recentFeed.map((item) => {
              const drink = getDrinkDescriptor(item.drinkId);
              const uPref = preferences[item.userName];
              const showLoc = uPref.shareLiveLocation && (item.countryCode || item.cityName);
              const cInfo = item.countryCode ? getCountryInfo(item.countryCode) : null;
              const relTime = formatRelativeTime(item.createdAtMs, nowMs);
              const exactTime = new Date(item.createdAtMs).toLocaleString("en-GB");
              const itemReactions = reactionsByClick.get(item.id) ?? [];

              return (
                <div
                  key={item.id}
                  className="px-3.5 py-3 rounded-2xl border flex flex-col justify-between gap-2.5"
                  style={{ borderColor: "var(--border-color)" }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="text-xl shrink-0 mt-0.5">{drink.emoji}</span>
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-bold truncate">
                          {uPref.emoji} {item.userName}{" "}
                          <span className="font-normal" style={{ color: "var(--text-muted)" }}>
                            · {drink.name}
                          </span>
                        </div>

                        {(showLoc || item.cafeName) && (
                          <div
                            className="text-xs flex flex-wrap items-center gap-1.5"
                            style={{ color: "var(--text-muted)" }}
                          >
                            {item.cafeName && (
                              <span
                                className="font-bold inline-flex items-center gap-1"
                                style={{ color: "var(--text-primary)" }}
                              >
                                <Store className="w-3 h-3" style={{ color: "var(--accent)" }} />
                                {item.cafeName}
                              </span>
                            )}
                            {item.rating && item.rating > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-amber-500 font-mono-num font-bold">
                                <Star className="w-3 h-3 fill-amber-500" />
                                {item.rating}
                              </span>
                            )}
                            {showLoc && (
                              <span>
                                {cInfo ? `${cInfo.flag} ` : ""}
                                {item.cityName || cInfo?.name}
                              </span>
                            )}
                          </div>
                        )}

                        {item.note && (
                          <div
                            className="inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold mt-0.5"
                            style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
                          >
                            “{item.note}”
                          </div>
                        )}
                      </div>
                    </div>

                    <span
                      title={exactTime}
                      className="font-mono-num text-[11px] shrink-0"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {relTime}
                    </span>
                  </div>

                  {/* 1-Tap Reactions Row */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t" style={{ borderColor: "var(--border-color)" }}>
                    {REACTION_EMOJIS.map((emoji) => {
                      const summary = itemReactions.find((r) => r.emoji === emoji);
                      const count = summary?.count ?? 0;
                      const active = summary?.reactedByMe ?? false;
                      return (
                        <button
                          key={emoji}
                          type="button"
                          onClick={() => void toggleReaction(item.id, emoji)}
                          title={
                            summary
                              ? `${summary.users.join(", ")} reacted ${emoji}`
                              : `React ${emoji}`
                          }
                          className="px-2 py-0.5 rounded-full text-xs font-mono-num font-bold flex items-center gap-1 cursor-pointer transition-transform active:scale-90 border"
                          style={{
                            borderColor: active ? "var(--accent)" : "transparent",
                            background:
                              active || count > 0 ? "var(--accent-soft)" : "transparent",
                            opacity: count > 0 ? 1 : 0.55,
                          }}
                        >
                          <span>{emoji}</span>
                          {count > 0 && <span>{count}</span>}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <BackdateModal
        open={backdateOpen}
        defaultCountry={countryCode}
        defaultCity={resolvedCity}
        onClose={() => setBackdateOpen(false)}
        onSubmit={async (dId, cc, city, tsMs, note) => {
          await logDrink(dId, cc, city, { customCreatedAtMs: tsMs, note });
        }}
      />
    </div>
  );
}
