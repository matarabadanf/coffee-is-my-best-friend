import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Award,
  MapPin,
  Search,
  SlidersHorizontal,
  Star,
  Store,
} from "lucide-react";
import { useAppData } from "../store/AppDataContext";
import { USERS, type UserId } from "../types/models";

type CafeSortMode = "rating" | "visits" | "recent";

export function CafesPage() {
  const { cafeGuide, preferences } = useAppData();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const [userFilter, setUserFilter] = useState<UserId | "ALL">("ALL");
  const [cityFilter, setCityFilter] = useState<string>("ALL");
  const [sortBy, setSortBy] = useState<CafeSortMode>("rating");

  const availableCities = useMemo(() => {
    const set = new Set<string>();
    for (const c of cafeGuide) {
      if (c.cityName) set.add(c.cityName);
    }
    return Array.from(set).sort();
  }, [cafeGuide]);

  const filteredCafes = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = cafeGuide.filter((c) => {
      if (userFilter !== "ALL" && !c.visitors.includes(userFilter)) return false;
      if (cityFilter !== "ALL" && c.cityName !== cityFilter) return false;
      if (!q) return true;
      const matchesMeta =
        c.cafeName.toLowerCase().includes(q) ||
        c.cityName.toLowerCase().includes(q) ||
        c.countryCode.toLowerCase().includes(q);
      const matchesNotes = c.reviews.some((r) => r.note.toLowerCase().includes(q));
      return matchesMeta || matchesNotes;
    });

    const sorted = [...list];
    if (sortBy === "visits") {
      sorted.sort((a, b) => b.visitCount - a.visitCount || b.avgRating - a.avgRating);
    } else if (sortBy === "recent") {
      sorted.sort(
        (a, b) =>
          (b.reviews[0]?.createdAtMs ?? 0) - (a.reviews[0]?.createdAtMs ?? 0)
      );
    } else {
      sorted.sort((a, b) => b.avgRating - a.avgRating || b.visitCount - a.visitCount);
    }
    return sorted;
  }, [cafeGuide, query, userFilter, cityFilter, sortBy]);

  const stats = useMemo(() => {
    const rated = cafeGuide.filter((c) => c.avgRating > 0);
    const avgAll =
      rated.length > 0
        ? Math.round(
            (rated.reduce((sum, c) => sum + c.avgRating, 0) / rated.length) * 10
          ) / 10
        : 0;
    const totalVisits = cafeGuide.reduce((sum, c) => sum + c.visitCount, 0);
    return {
      totalCafes: cafeGuide.length,
      totalCities: availableCities.length,
      avgAll,
      totalVisits,
      topCafe: cafeGuide[0] ?? null,
    };
  }, [cafeGuide, availableCities.length]);

  const openOnMap = (cafeKey: string) => {
    navigate(`/world?mode=cafes&focus=${encodeURIComponent(cafeKey)}`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Store className="w-7 h-7" style={{ color: "var(--accent)" }} />
            Crew Café Guide
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Every coffee shop reviewed by Cris, Bea &amp; Fer — ranked at a glance with tasting notes.
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate("/world?mode=cafes")}
          className="surface-card px-3.5 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <MapPin className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
          View All on Map
          <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
        </button>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="surface-card p-4">
          <div className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
            Reviewed Spots
          </div>
          <div className="font-mono-num text-2xl font-bold mt-1">{stats.totalCafes}</div>
          <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            across {stats.totalCities} {stats.totalCities === 1 ? "city" : "cities"}
          </div>
        </div>

        <div className="surface-card p-4">
          <div className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
            Crew Avg Rating
          </div>
          <div className="font-mono-num text-2xl font-bold mt-1 flex items-center gap-1.5">
            <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
            {stats.avgAll > 0 ? stats.avgAll : "—"}
          </div>
          <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            out of 5.0 stars
          </div>
        </div>

        <div className="surface-card p-4">
          <div className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
            Tagged Visits
          </div>
          <div className="font-mono-num text-2xl font-bold mt-1">{stats.totalVisits}</div>
          <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            logged café check-ins
          </div>
        </div>

        <div className="surface-card p-4">
          <div className="text-xs font-bold flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
            <Award className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
            #1 Top Rated
          </div>
          <div className="text-base font-bold mt-1 truncate">
            {stats.topCafe ? stats.topCafe.cafeName : "None yet"}
          </div>
          <div className="text-xs mt-0.5 truncate" style={{ color: "var(--text-muted)" }}>
            {stats.topCafe
              ? `${stats.topCafe.flag} ${stats.topCafe.cityName} · ★ ${stats.topCafe.avgRating}`
              : "Tag a café on Home"}
          </div>
        </div>
      </div>

      {/* Filter & Sort Controls */}
      <div className="surface-card p-4 flex flex-col lg:flex-row gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search café, city, or tasting note..."
              className="w-full rounded-xl pl-8 pr-3 py-2 text-xs font-semibold border"
              style={{
                background: "var(--input-bg)",
                borderColor: "var(--border-color)",
                color: "var(--text-primary)",
              }}
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(["ALL", ...USERS] as const).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => setUserFilter(u)}
                className="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                style={
                  userFilter === u
                    ? { background: "var(--button-bg)", color: "var(--button-text)" }
                    : { background: "var(--accent-soft)", color: "var(--text-primary)" }
                }
              >
                {u === "ALL" ? "All Crew" : `${preferences[u].emoji} ${u}`}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            aria-label="Filter by city"
            className="rounded-xl px-3 py-2 text-xs font-bold border cursor-pointer"
            style={{
              background: "var(--input-bg)",
              borderColor: "var(--border-color)",
              color: "var(--text-primary)",
            }}
          >
            <option value="ALL">All Cities</option>
            {availableCities.map((ct) => (
              <option key={ct} value={ct}>
                {ct}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 opacity-60" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as CafeSortMode)}
              aria-label="Sort cafés"
              className="rounded-xl px-3 py-2 text-xs font-bold border cursor-pointer"
              style={{
                background: "var(--input-bg)",
                borderColor: "var(--border-color)",
                color: "var(--text-primary)",
              }}
            >
              <option value="rating">Highest Rated ★</option>
              <option value="visits">Most Visited</option>
              <option value="recent">Recently Reviewed</option>
            </select>
          </div>
        </div>
      </div>

      {/* Reviewed Cafés Cards Grid */}
      {filteredCafes.length === 0 ? (
        <div className="surface-card p-10 text-center space-y-2">
          <div className="text-3xl">☕</div>
          <h2 className="text-base font-bold">No reviewed cafés match this filter</h2>
          <p className="text-xs max-w-md mx-auto" style={{ color: "var(--text-muted)" }}>
            Tap <strong>Tag Café ★</strong> on the Home page when logging your next cup to add a coffee spot and star review.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCafes.map((cafe, idx) => {
            const medal =
              sortBy === "rating" && idx === 0
                ? "🥇"
                : sortBy === "rating" && idx === 1
                ? "🥈"
                : sortBy === "rating" && idx === 2
                ? "🥉"
                : null;
            const filledStars = Math.round(cafe.avgRating);

            return (
              <article
                key={cafe.key}
                className="surface-card p-5 flex flex-col justify-between gap-4 hover:-translate-y-0.5"
              >
                <div className="space-y-3">
                  {/* Top Row: Name + Big Rating Pill */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="text-base font-bold leading-snug truncate">
                        {medal ? `${medal} ` : ""}
                        {cafe.cafeName}
                      </h2>
                      <div
                        className="text-xs font-semibold flex items-center gap-1 mt-0.5"
                        style={{ color: "var(--text-muted)" }}
                      >
                        <span>
                          {cafe.flag} {cafe.cityName}
                        </span>
                        <span>·</span>
                        <span className="font-mono-num">
                          {cafe.visitCount} {cafe.visitCount === 1 ? "visit" : "visits"}
                        </span>
                      </div>
                    </div>

                    <div className="px-2.5 py-1 rounded-xl bg-amber-500/15 text-amber-500 font-mono-num text-sm font-extrabold flex items-center gap-1 shrink-0">
                      <Star className="w-3.5 h-3.5 fill-amber-500" />
                      {cafe.avgRating > 0 ? cafe.avgRating.toFixed(1) : "—"}
                    </div>
                  </div>

                  {/* Visual 5-Star Bar */}
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className="w-3.5 h-3.5"
                        fill={s <= filledStars ? "#F59E0B" : "none"}
                        stroke={s <= filledStars ? "#F59E0B" : "var(--border-color)"}
                      />
                    ))}
                    <span className="text-[11px] font-semibold ml-1.5" style={{ color: "var(--text-muted)" }}>
                      ({cafe.ratedCount} {cafe.ratedCount === 1 ? "rating" : "ratings"})
                    </span>
                  </div>

                  {/* Crew Tasting Notes */}
                  {cafe.reviews.length > 0 && (
                    <div
                      className="space-y-2 pt-2.5 border-t"
                      style={{ borderColor: "var(--border-color)" }}
                    >
                      {cafe.reviews.slice(0, 3).map((rev, rIdx) => (
                        <div key={rIdx} className="text-xs leading-relaxed">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold">
                              {preferences[rev.userName].emoji} {rev.userName}
                            </span>
                            <span className="font-mono-num text-[11px] text-amber-500 font-bold">
                              {rev.rating > 0 ? `${"★".repeat(rev.rating)}` : ""}
                            </span>
                          </div>
                          {rev.note && (
                            <p className="italic mt-0.5" style={{ color: "var(--text-muted)" }}>
                              “{rev.note}”
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Footer: Visitors + Map Jump Button */}
                <div
                  className="pt-3 border-t flex items-center justify-between gap-2"
                  style={{ borderColor: "var(--border-color)" }}
                >
                  <div className="flex flex-wrap gap-1">
                    {cafe.visitors.map((u) => (
                      <span
                        key={u}
                        className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                        style={{ background: "var(--accent-soft)" }}
                      >
                        {preferences[u].emoji} {u}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => openOnMap(cafe.key)}
                    className="text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0 hover:underline"
                    style={{ color: "var(--accent)" }}
                  >
                    Map
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
