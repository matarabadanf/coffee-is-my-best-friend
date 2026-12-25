import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  BarChart3,
  Calendar,
  Clock,
  Coffee,
  Download,
  Euro,
  Flame,
  Globe2,
  Heart,
  Scale,
  Thermometer,
  TrendingUp,
  Zap,
} from "lucide-react";
import { BrewBlanket } from "../components/BrewBlanket";
import {
  computeAnalytics,
  computeBrewBlankets,
  computeForecast,
  filterClicks,
  type AverageMode,
  type DrinkFilter,
  type ForecastHorizon,
  type TimescaleFilter,
} from "../domain/analytics";
import { getDrinkDescriptor } from "../domain/caffeine";
import { computeBrewDna, computeHeadToHead } from "../domain/insights";
import { computePassportStats, USER_MAP_COLORS } from "../domain/world";
import { computeCrewChemistry } from "../domain/wrapped";
import { useAppData } from "../store/AppDataContext";
import { USERS, type UserId } from "../types/models";

type GraphTab = "overview" | "rhythm" | "projections" | "duel" | "temperature" | "geography";

const DRINK_FILTERS: readonly { id: DrinkFilter; label: string }[] = [
  { id: "all", label: "All Drinks" },
  { id: "coffee", label: "Coffee Only" },
  { id: "tea", label: "Tea Only" },
];

const GRAPH_TABS: readonly { id: GraphTab; label: string; icon: typeof BarChart3 }[] = [
  { id: "overview", label: "Overview & Race", icon: BarChart3 },
  { id: "rhythm", label: "Blankets & Rhythm", icon: Flame },
  { id: "projections", label: "Projections", icon: TrendingUp },
  { id: "duel", label: "Brew DNA & Duel", icon: Scale },
  { id: "temperature", label: "Hot vs Iced", icon: Thermometer },
  { id: "geography", label: "Geography", icon: Globe2 },
];

const TOOLTIP_STYLE = {
  background: "var(--surface-elevated)",
  border: "1px solid var(--border-color)",
  borderRadius: "12px",
  color: "var(--text-primary)",
  fontSize: "12px",
};

export function GraphsPage() {
  const { clicks, preferences, selectedUser } = useAppData();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = (searchParams.get("tab") as GraphTab | null) ?? "overview";
  const [drinkFilter, setDrinkFilter] = useState<DrinkFilter>("all");
  const [timescale, setTimescale] = useState<TimescaleFilter>("ytd");
  const [averageMode, setAverageMode] = useState<AverageMode>("normalized");
  const [horizon, setHorizon] = useState<ForecastHorizon>("year");
  const [tab, setTabState] = useState<GraphTab>(
    GRAPH_TABS.some((t) => t.id === initialTab) ? initialTab : "overview"
  );
  const setTab = (next: GraphTab) => {
    setTabState(next);
    setSearchParams({ tab: next }, { replace: true });
  };
  const [duelA, setDuelA] = useState<UserId>(selectedUser ?? "Fer");
  const [duelB, setDuelB] = useState<UserId>(
    (selectedUser ?? "Fer") === "Bea" ? "Cris" : "Bea"
  );
  const [blanketUser, setBlanketUser] = useState<UserId | "ALL">("ALL");

  const nowMs = Date.now();

  const analytics = useMemo(
    () => computeAnalytics(clicks, drinkFilter, timescale, averageMode, nowMs),
    [clicks, drinkFilter, timescale, averageMode, Math.floor(nowMs / 60_000)]
  );

  const forecast = useMemo(
    () => computeForecast(clicks, drinkFilter, horizon, nowMs),
    [clicks, drinkFilter, horizon, Math.floor(nowMs / 60_000)]
  );

  const passport = useMemo(
    () => computePassportStats(clicks, preferences, "ALL", drinkFilter),
    [clicks, preferences, drinkFilter]
  );

  const duelData = useMemo(
    () => computeHeadToHead(clicks, preferences, duelA, duelB),
    [clicks, preferences, duelA, duelB]
  );

  const crewDna = useMemo(
    () => USERS.map((u) => computeBrewDna(clicks, u, preferences[u])),
    [clicks, preferences]
  );

  const chemistry = useMemo(() => computeCrewChemistry(clicks), [clicks]);

  const yearlyBlanketCells = useMemo(
    () =>
      computeBrewBlankets(clicks, blanketUser, {
        mode: "year",
        year: analytics.heatmapYear,
      }),
    [clicks, blanketUser, analytics.heatmapYear]
  );

  const icedPct =
    analytics.totalDrinks > 0
      ? Math.round((analytics.totalIced / analytics.totalDrinks) * 100)
      : 0;

  const handleExportCsv = () => {
    const rows = filterClicks(clicks, drinkFilter, timescale, nowMs);
    const header = "timestamp,user,drink,country,city,value";
    const lines = rows.map((r) => {
      const iso = new Date(r.createdAtMs).toISOString();
      const drinkName = getDrinkDescriptor(r.drinkId).name;
      const safeCity = r.cityName.replace(/"/g, '""');
      return `${iso},${r.userName},"${drinkName}",${r.countryCode},"${safeCity}",${r.value}`;
    });
    const blob = new Blob([[header, ...lines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `coffee-bff-${timescale.replace(":", "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <BarChart3 className="w-7 h-7" style={{ color: "var(--accent)" }} />
            Analytics Studio
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Continuous yearly timelines, 365-day heatmaps, circadian rhythms, and linear forecasts.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="surface-card px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
          Export CSV
        </button>
      </div>

      {/* 6-Tab Bar (Horizontal swipeable pill rail on mobile, wrapped on desktop) */}
      <div className="flex sm:flex-wrap gap-2 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
        {GRAPH_TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition-all shrink-0"
              style={
                active
                  ? { background: "var(--button-bg)", color: "var(--button-text)" }
                  : { background: "var(--accent-soft)", color: "var(--text-primary)" }
              }
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Unified Filter Bar (Drink + Timescale + Dynamic Years) */}
      <div className="surface-card p-4 flex flex-col lg:flex-row gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          <Coffee className="w-4 h-4 mr-1" style={{ color: "var(--accent)" }} />
          {DRINK_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setDrinkFilter(f.id)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all"
              style={
                drinkFilter === f.id
                  ? { background: "var(--button-bg)", color: "var(--button-text)" }
                  : { background: "var(--accent-soft)", color: "var(--text-primary)" }
              }
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Calendar className="w-4 h-4 mr-1" style={{ color: "var(--accent)" }} />
          {(
            [
              { id: "7d", label: "7D" },
              { id: "30d", label: "30D" },
              { id: "ytd", label: "YTD" },
              { id: "all", label: "All Time" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setTimescale(f.id)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all"
              style={
                timescale === f.id
                  ? { background: "var(--button-bg)", color: "var(--button-text)" }
                  : { background: "var(--accent-soft)", color: "var(--text-primary)" }
              }
            >
              {f.label}
            </button>
          ))}
          {analytics.availableYears.map((yr) => {
            const key: TimescaleFilter = `year:${yr}`;
            return (
              <button
                key={yr}
                type="button"
                onClick={() => setTimescale(key)}
                className="font-mono-num px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all"
                style={
                  timescale === key
                    ? { background: "var(--button-bg)", color: "var(--button-text)" }
                    : { background: "var(--accent-soft)", color: "var(--text-primary)" }
                }
              >
                {yr}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Hero KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="surface-card p-4">
          <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--text-muted)" }}>
            <Coffee className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
            Total Drinks
          </div>
          <div className="font-mono-num text-2xl font-bold mt-1">
            {analytics.totalDrinks.toLocaleString()}
          </div>
          <div className="text-xs mt-1 font-semibold" style={{ color: "var(--text-muted)" }}>
            ☕ {analytics.totalCoffees} · 🍵 {analytics.totalTeas}
          </div>
        </div>

        <div className="surface-card p-4">
          <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--text-muted)" }}>
            <Euro className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
            Est. Spend
          </div>
          <div className="font-mono-num text-2xl font-bold mt-1">
            €{analytics.totalCostEur.toFixed(0)}
          </div>
          <div className="text-xs mt-1 font-semibold" style={{ color: "var(--text-muted)" }}>
            €{(analytics.totalCostEur / Math.max(1, analytics.totalDrinks)).toFixed(2)} / cup
          </div>
        </div>

        <div className="surface-card p-4">
          <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--text-muted)" }}>
            <Zap className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
            Caffeine & Volume
          </div>
          <div className="font-mono-num text-2xl font-bold mt-1">
            {(analytics.totalCaffeineMg / 1000).toFixed(1)} g
          </div>
          <div className="text-xs mt-1 font-semibold" style={{ color: "var(--text-muted)" }}>
            ~{analytics.totalLiters} L brewed
          </div>
        </div>

        <div className="surface-card p-4">
          <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: "var(--text-muted)" }}>
            <Clock className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
            Peak Rhythm
          </div>
          <div className="text-xl font-bold mt-1 truncate">{analytics.busiestDay}</div>
          <div className="text-xs mt-1 font-semibold font-mono-num" style={{ color: "var(--text-muted)" }}>
            Peak Hour: {analytics.peakHourLabel}
          </div>
        </div>
      </div>

      {/* TAB 1: OVERVIEW & RACE */}
      {tab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Continuous Cumulative Race */}
          <div className="surface-card p-5 lg:col-span-8">
            <h2 className="text-base font-bold mb-4">Cumulative Pace Trajectory</h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={[...analytics.cumulative]}>
                  <defs>
                    {USERS.map((u) => (
                      <linearGradient key={u} id={`grad-${u}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={USER_MAP_COLORS[u]} stopOpacity={0.28} />
                        <stop offset="95%" stopColor={USER_MAP_COLORS[u]} stopOpacity={0.02} />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={11} minTickGap={24} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                  {USERS.map((u) => (
                    <Area
                      key={u}
                      type="monotone"
                      dataKey={u}
                      stroke={USER_MAP_COLORS[u]}
                      fill={`url(#grad-${u})`}
                      strokeWidth={2.5}
                      dot={false}
                    />
                  ))}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Beverage Share Donut */}
          <div className="surface-card p-5 lg:col-span-4 flex flex-col justify-between">
            <h2 className="text-base font-bold mb-2">Crew Volume Share</h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[...analytics.share]}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={4}
                  >
                    {analytics.share.map((slice) => (
                      <Cell key={slice.name} fill={USER_MAP_COLORS[slice.name]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center pt-2 border-t" style={{ borderColor: "var(--border-color)" }}>
              {analytics.expenses.map((e) => (
                <div key={e.user}>
                  <div className="text-xs font-bold">
                    {preferences[e.user].emoji} {e.user}
                  </div>
                  <div className="font-mono-num text-sm font-bold" style={{ color: USER_MAP_COLORS[e.user] }}>
                    {e.totalDrinks}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Monthly Jan-Dec Bar Breakdown */}
          <div className="surface-card p-5 lg:col-span-12">
            <h2 className="text-base font-bold mb-4">Monthly Volume Breakdown (Jan – Dec)</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[...analytics.monthly]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="month" stroke="var(--text-muted)" fontSize={12} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                  <Bar dataKey="Fer" stackId="m" fill={USER_MAP_COLORS.Fer} />
                  <Bar dataKey="Bea" stackId="m" fill={USER_MAP_COLORS.Bea} />
                  <Bar dataKey="Cris" stackId="m" fill={USER_MAP_COLORS.Cris} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 365-DAY BREW BLANKETS & RHYTHM */}
      {tab === "rhythm" && (
        <div className="space-y-5">
          {/* Thematic 365-Day Coffee & Tea Blankets */}
          <div className="surface-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold">
                  {analytics.heatmapYear} Coffee &amp; Tea Temperature Blankets
                </h2>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                  Every vertical stripe is one day of the year — darker roast or deeper matcha means more cups poured.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(["ALL", ...USERS] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setBlanketUser(u)}
                    className="px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer"
                    style={
                      blanketUser === u
                        ? { background: "var(--button-bg)", color: "var(--button-text)" }
                        : { background: "var(--accent-soft)", color: "var(--text-primary)" }
                    }
                  >
                    {u === "ALL" ? "All Crew" : `${preferences[u].emoji} ${u}`}
                  </button>
                ))}
              </div>
            </div>

            <BrewBlanket
              cells={yearlyBlanketCells}
              variant="full"
              titleSuffix={`${analytics.heatmapYear} · ${blanketUser === "ALL" ? "Crew" : blanketUser}`}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* 24h Circadian Curve */}
            <div className="surface-card p-5">
              <h2 className="text-base font-bold mb-4">24-Hour Circadian Cycle (Madrid)</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[...analytics.hourly]}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                    <XAxis dataKey="hour" stroke="var(--text-muted)" fontSize={11} interval={2} />
                    <YAxis stroke="var(--text-muted)" fontSize={11} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="Fer" stackId="h" fill={USER_MAP_COLORS.Fer} />
                    <Bar dataKey="Bea" stackId="h" fill={USER_MAP_COLORS.Bea} />
                    <Bar dataKey="Cris" stackId="h" fill={USER_MAP_COLORS.Cris} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Weekday Averages with Toggle */}
            <div className="surface-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                <h2 className="text-base font-bold">Average Drinks per Weekday</h2>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setAverageMode("normalized")}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
                    style={
                      averageMode === "normalized"
                        ? { background: "var(--button-bg)", color: "var(--button-text)" }
                        : { background: "var(--accent-soft)", color: "var(--text-primary)" }
                    }
                  >
                    Calendar Norm.
                  </button>
                  <button
                    type="button"
                    onClick={() => setAverageMode("active")}
                    className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
                    style={
                      averageMode === "active"
                        ? { background: "var(--button-bg)", color: "var(--button-text)" }
                        : { background: "var(--accent-soft)", color: "var(--text-primary)" }
                    }
                  >
                    Active Days
                  </button>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={[...analytics.weekdayAverages]}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                    <XAxis dataKey="day" stroke="var(--text-muted)" fontSize={12} />
                    <YAxis stroke="var(--text-muted)" fontSize={11} />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Legend />
                    <Bar dataKey="Fer" fill={USER_MAP_COLORS.Fer} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Bea" fill={USER_MAP_COLORS.Bea} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Cris" fill={USER_MAP_COLORS.Cris} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PROJECTIONS */}
      {tab === "projections" && (
        <div className="space-y-5">
          <div className="surface-card p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-base font-bold">Linear Trajectory Forecast</h2>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Solid = actual logged pace · Dashed = projected finish at current velocity
                </p>
              </div>
              <div className="flex gap-1.5">
                {(
                  [
                    { id: "week", label: "This Week" },
                    { id: "month", label: "This Month" },
                    { id: "year", label: "This Year" },
                  ] as const
                ).map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => setHorizon(h.id)}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                    style={
                      horizon === h.id
                        ? { background: "var(--button-bg)", color: "var(--button-text)" }
                        : { background: "var(--accent-soft)", color: "var(--text-primary)" }
                    }
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={[...forecast.points]}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={11} minTickGap={24} />
                  <YAxis stroke="var(--text-muted)" fontSize={11} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                  <Line type="monotone" dataKey="FerActual" name="Fer (Actual)" stroke={USER_MAP_COLORS.Fer} strokeWidth={3} dot={false} />
                  <Line type="monotone" dataKey="FerProj" name="Fer (Projected)" stroke={USER_MAP_COLORS.Fer} strokeWidth={2} strokeDasharray="6 4" dot={false} />
                  <Line type="monotone" dataKey="BeaActual" name="Bea (Actual)" stroke={USER_MAP_COLORS.Bea} strokeWidth={3} dot={false} />
                  <Line type="monotone" dataKey="BeaProj" name="Bea (Projected)" stroke={USER_MAP_COLORS.Bea} strokeWidth={2} strokeDasharray="6 4" dot={false} />
                  <Line type="monotone" dataKey="CrisActual" name="Cris (Actual)" stroke={USER_MAP_COLORS.Cris} strokeWidth={3} dot={false} />
                  <Line type="monotone" dataKey="CrisProj" name="Cris (Projected)" stroke={USER_MAP_COLORS.Cris} strokeWidth={2} strokeDasharray="6 4" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {USERS.map((u) => (
              <div key={u} className="surface-card p-5 flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold">
                    {preferences[u].emoji} {u}
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                    Current: {forecast.currentTotals[u]} cups
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono-num text-2xl font-bold" style={{ color: USER_MAP_COLORS[u] }}>
                    {forecast.predictedTotals[u]}
                  </div>
                  <div className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                    Projected
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: BREW DNA & HEAD-TO-HEAD DUEL */}
      {tab === "duel" && (
        <div className="space-y-5">
          {/* Crew Brew DNA Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {crewDna.map((dna) => (
              <div key={dna.userName} className="surface-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="font-bold text-base">
                    {preferences[dna.userName].emoji} {dna.userName}
                  </div>
                  <span
                    className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                    style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
                  >
                    {dna.chronotype}
                  </span>
                </div>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  {dna.chronotypeDesc}
                </p>
                <div
                  className="grid grid-cols-2 gap-2 pt-3 border-t text-xs"
                  style={{ borderColor: "var(--border-color)" }}
                >
                  <div>
                    <div style={{ color: "var(--text-muted)" }}>Signature</div>
                    <div className="font-bold mt-0.5">
                      {dna.signatureDrinkEmoji} {dna.signatureDrinkName}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: "var(--text-muted)" }}>Best Streak</div>
                    <div className="font-mono-num font-bold mt-0.5">
                      {dna.longestStreakDays} days
                    </div>
                  </div>
                  <div>
                    <div style={{ color: "var(--text-muted)" }}>Record Day</div>
                    <div className="font-mono-num font-bold mt-0.5">
                      {dna.recordDayCount} cups
                    </div>
                  </div>
                  <div>
                    <div style={{ color: "var(--text-muted)" }}>Top City</div>
                    <div className="font-bold mt-0.5 truncate">{dna.favoriteCityLabel}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Head-to-Head Comparison */}
          <div className="surface-card p-5 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold">Head-to-Head Crew Comparison</h2>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  All-time personal records side by side
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={duelA}
                  onChange={(e) => setDuelA(e.target.value as UserId)}
                  className="rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer"
                  style={{
                    background: "var(--input-bg)",
                    borderColor: "var(--border-color)",
                    color: "var(--text-primary)",
                  }}
                >
                  {USERS.map((u) => (
                    <option key={u} value={u}>
                      {preferences[u].emoji} {u}
                    </option>
                  ))}
                </select>
                <span className="text-xs font-extrabold opacity-60">VS</span>
                <select
                  value={duelB}
                  onChange={(e) => setDuelB(e.target.value as UserId)}
                  className="rounded-xl px-3 py-1.5 text-xs font-bold border cursor-pointer"
                  style={{
                    background: "var(--input-bg)",
                    borderColor: "var(--border-color)",
                    color: "var(--text-primary)",
                  }}
                >
                  {USERS.map((u) => (
                    <option key={u} value={u}>
                      {preferences[u].emoji} {u}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-center gap-6 py-2">
              <div className="text-center">
                <div className="text-sm font-bold">
                  {preferences[duelA].emoji} {duelA}
                </div>
                <div
                  className="font-mono-num text-3xl font-bold"
                  style={{ color: USER_MAP_COLORS[duelA] }}
                >
                  {duelData.scoreA}
                </div>
              </div>
              <div className="text-xs font-bold uppercase tracking-widest opacity-50">
                Categories Won
              </div>
              <div className="text-center">
                <div className="text-sm font-bold">
                  {preferences[duelB].emoji} {duelB}
                </div>
                <div
                  className="font-mono-num text-3xl font-bold"
                  style={{ color: USER_MAP_COLORS[duelB] }}
                >
                  {duelData.scoreB}
                </div>
              </div>
            </div>

            <div className="space-y-3">
              {duelData.metrics.map((m) => {
                const total = m.valueA + m.valueB;
                const pctA = total > 0 ? Math.round((m.valueA / total) * 100) : 50;
                return (
                  <div key={m.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span
                        className="font-mono-num"
                        style={{ color: m.winner === "A" ? USER_MAP_COLORS[duelA] : "var(--text-primary)" }}
                      >
                        {m.displayA}
                      </span>
                      <span style={{ color: "var(--text-muted)" }}>{m.label}</span>
                      <span
                        className="font-mono-num"
                        style={{ color: m.winner === "B" ? USER_MAP_COLORS[duelB] : "var(--text-primary)" }}
                      >
                        {m.displayB}
                      </span>
                    </div>
                    <div
                      className="h-2.5 rounded-full overflow-hidden flex"
                      style={{ background: "var(--border-color)" }}
                    >
                      <div
                        className="h-full transition-all duration-500"
                        style={{ width: `${pctA}%`, background: USER_MAP_COLORS[duelA] }}
                      />
                      <div
                        className="h-full transition-all duration-500"
                        style={{ width: `${100 - pctA}%`, background: USER_MAP_COLORS[duelB] }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Crew Chemistry — Coffee Twins */}
          <div className="surface-card p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold flex items-center gap-2">
                  <Heart className="w-4 h-4" style={{ color: "var(--accent)" }} />
                  Crew Chemistry — Coffee Twins
                </h2>
                <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                  Synchronized moments when two explorers logged a cup within 30 minutes of each other.
                </p>
              </div>
              <span
                className="font-mono-num text-xs font-bold px-3 py-1.5 rounded-xl self-start sm:self-auto"
                style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
              >
                {chemistry.totalSyncedPours} total synced pours
              </span>
            </div>

            {chemistry.pairs.length === 0 ? (
              <p className="text-xs py-4 text-center" style={{ color: "var(--text-muted)" }}>
                No synchronized 30-minute pours yet — grab a coffee together!
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {chemistry.pairs.map((pair, idx) => (
                  <div
                    key={`${pair.userA}-${pair.userB}`}
                    className="p-4 rounded-2xl border flex items-center justify-between"
                    style={{
                      borderColor: idx === 0 ? "var(--accent)" : "var(--border-color)",
                      background: idx === 0 ? "var(--accent-soft)" : "transparent",
                    }}
                  >
                    <div>
                      <div className="text-sm font-bold">
                        {preferences[pair.userA].emoji} {pair.userA} × {preferences[pair.userB].emoji}{" "}
                        {pair.userB}
                      </div>
                      <div className="text-[11px] mt-0.5" style={{ color: "var(--text-muted)" }}>
                        {idx === 0 ? "Caffeine Soulmates" : "Sync Partners"}
                      </div>
                    </div>
                    <span className="font-mono-num text-xl font-extrabold" style={{ color: "var(--accent)" }}>
                      {pair.syncCount}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: TEMPERATURE DUEL */}
      {tab === "temperature" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="surface-card p-5 lg:col-span-8">
            <h2 className="text-base font-bold mb-4">Hot vs Iced — 4-Way Breakdown</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={[...analytics.tempBreakdown]} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                  <XAxis type="number" stroke="var(--text-muted)" fontSize={12} />
                  <YAxis type="category" dataKey="user" stroke="var(--text-muted)" fontSize={13} width={56} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend />
                  <Bar dataKey="hotCoffee" name="Hot Coffee" stackId="t" fill="#92400E" />
                  <Bar dataKey="icedCoffee" name="Iced Coffee" stackId="t" fill="#0284C7" />
                  <Bar dataKey="hotTea" name="Hot Tea" stackId="t" fill="#356830" />
                  <Bar dataKey="icedTea" name="Iced Tea" stackId="t" fill="#14B8A6" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="surface-card p-5 lg:col-span-4 flex flex-col justify-center gap-4">
            <div>
              <div className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                Total Hot Drinks
              </div>
              <div className="font-mono-num text-3xl font-bold mt-0.5">
                {analytics.totalHot} <span className="text-base">☕</span>
              </div>
              <div className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                {100 - icedPct}% of selected window
              </div>
            </div>
            <div className="pt-4 border-t" style={{ borderColor: "var(--border-color)" }}>
              <div className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                Total Iced Drinks
              </div>
              <div className="font-mono-num text-3xl font-bold mt-0.5">
                {analytics.totalIced} <span className="text-base">🧊</span>
              </div>
              <div className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                {icedPct}% of selected window
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: GEOGRAPHY */}
      {tab === "geography" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="surface-card p-5">
            <h2 className="text-base font-bold mb-4">Top Stamped Cities</h2>
            <div className="space-y-2.5">
              {passport.cities.slice(0, 8).map((c) => {
                const maxVal = Math.max(1, passport.cities[0]?.totalDrinks ?? 1);
                const pct = Math.max(8, Math.round((c.totalDrinks / maxVal) * 100));
                return (
                  <div key={c.key} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span>
                        {c.flag} {c.cityName}
                      </span>
                      <span className="font-mono-num">{c.totalDrinks}</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--border-color)" }}>
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "var(--accent)" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="surface-card p-5">
            <h2 className="text-base font-bold mb-4">Top Countries</h2>
            <div className="space-y-2.5">
              {Object.entries(passport.countryCounts)
                .sort((a, b) => b[1] - a[1])
                .slice(0, 8)
                .map(([cc, count], _, arr) => {
                  const maxVal = Math.max(1, arr[0]?.[1] ?? 1);
                  const pct = Math.max(8, Math.round((count / maxVal) * 100));
                  return (
                    <div key={cc} className="space-y-1">
                      <div className="flex justify-between text-xs font-bold">
                        <span>{cc}</span>
                        <span className="font-mono-num">{count}</span>
                      </div>
                      <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--border-color)" }}>
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: "var(--button-bg)" }} />
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
