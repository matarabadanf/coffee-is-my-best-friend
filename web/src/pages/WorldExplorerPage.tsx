import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CircleMarker, MapContainer, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import { Compass, Globe2, MapPin, Plane, Search, Star, Store, Trophy } from "lucide-react";
import { getThemeMetadata } from "../domain/themes";
import {
  computePassportStats,
  computeTravelLeaderboard,
  USER_MAP_COLORS,
} from "../domain/world";
import { useAppData } from "../store/AppDataContext";
import { USERS, type CafeGuideEntry, type CityVisitStat, type UserId } from "../types/models";

type ExplorerMode = "cities" | "cafes";

function MapController({
  points,
  focusedPoint,
  focusedZoom,
}: {
  readonly points: readonly (readonly [number, number])[];
  readonly focusedPoint: readonly [number, number] | null;
  readonly focusedZoom: number;
}) {
  const map = useMap();

  useEffect(() => {
    if (focusedPoint) {
      map.flyTo([focusedPoint[0], focusedPoint[1]], focusedZoom, { duration: 0.9 });
      return;
    }
    if (points.length === 1) {
      map.setView([points[0]![0], points[0]![1]], 6);
    } else if (points.length > 1) {
      const bounds = points.map((p) => [p[0], p[1]] as [number, number]);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 7 });
    }
  }, [map, points, focusedPoint, focusedZoom]);

  return null;
}

export function WorldExplorerPage() {
  const { clicks, preferences, activeTheme, cafeGuide } = useAppData();
  const [searchParams] = useSearchParams();
  const initialMode: ExplorerMode =
    searchParams.get("mode") === "cafes" ? "cafes" : "cities";
  const initialFocus = searchParams.get("focus");
  const [mode, setMode] = useState<ExplorerMode>(initialMode);
  const [userFilter, setUserFilter] = useState<UserId | "ALL">("ALL");
  const [drinkFilter, setDrinkFilter] = useState<"all" | "coffee" | "tea">("all");
  const [focusedKey, setFocusedKey] = useState<string | null>(initialFocus);
  const [showRoutes, setShowRoutes] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const m = searchParams.get("mode");
    const f = searchParams.get("focus");
    if (m === "cafes" || m === "cities") setMode(m);
    if (f) setFocusedKey(f);
  }, [searchParams]);

  const passport = useMemo(
    () => computePassportStats(clicks, preferences, userFilter, drinkFilter),
    [clicks, preferences, userFilter, drinkFilter]
  );

  const leaderboard = useMemo(
    () => computeTravelLeaderboard(clicks, preferences, drinkFilter),
    [clicks, preferences, drinkFilter]
  );

  const filteredCities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return passport.cities;
    return passport.cities.filter(
      (c) =>
        c.cityName.toLowerCase().includes(q) ||
        c.countryName.toLowerCase().includes(q) ||
        c.countryCode.toLowerCase().includes(q)
    );
  }, [passport.cities, searchQuery]);

  const filteredCafes = useMemo(() => {
    const byUser =
      userFilter === "ALL"
        ? cafeGuide
        : cafeGuide.filter((c) => c.visitors.includes(userFilter));
    const q = searchQuery.trim().toLowerCase();
    if (!q) return byUser;
    return byUser.filter(
      (c) =>
        c.cafeName.toLowerCase().includes(q) ||
        c.cityName.toLowerCase().includes(q) ||
        c.countryCode.toLowerCase().includes(q)
    );
  }, [cafeGuide, userFilter, searchQuery]);

  const focusedCity: CityVisitStat | null = useMemo(
    () => (mode === "cities" ? passport.cities.find((c) => c.key === focusedKey) ?? null : null),
    [mode, passport.cities, focusedKey]
  );

  const focusedCafe: CafeGuideEntry | null = useMemo(
    () => (mode === "cafes" ? filteredCafes.find((c) => c.key === focusedKey) ?? null : null),
    [mode, filteredCafes, focusedKey]
  );

  const mapPoints = useMemo<readonly (readonly [number, number])[]>(() => {
    if (mode === "cafes") {
      return filteredCafes.map((c) => [c.lat, c.lon] as const);
    }
    return passport.cities.map((c) => [c.lat, c.lon] as const);
  }, [mode, filteredCafes, passport.cities]);

  const focusedCoords: readonly [number, number] | null = focusedCafe
    ? [focusedCafe.lat, focusedCafe.lon]
    : focusedCity
    ? [focusedCity.lat, focusedCity.lon]
    : null;

  const isDarkTheme = getThemeMetadata(activeTheme).isDark;
  const tileUrl = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

  const markerColor = (byUser: Readonly<Record<UserId, number>>): string => {
    if (userFilter !== "ALL") return USER_MAP_COLORS[userFilter];
    let topUser: UserId = "Fer";
    let best = -1;
    for (const u of USERS) {
      if (byUser[u] > best) {
        best = byUser[u];
        topUser = u;
      }
    }
    return USER_MAP_COLORS[topUser];
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Globe2 className="w-7 h-7" style={{ color: "var(--accent)" }} />
            World Explorer
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Switch between vintage city passport stamps and street-level reviewed coffee shops.
          </p>
        </div>

        {/* Mode Switcher: City Stamps vs Reviewed Cafés */}
        <div className="flex gap-1.5 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => {
              setMode("cities");
              setFocusedKey(null);
            }}
            className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            style={
              mode === "cities"
                ? { background: "var(--button-bg)", color: "var(--button-text)" }
                : { background: "var(--accent-soft)", color: "var(--text-primary)" }
            }
          >
            <MapPin className="w-3.5 h-3.5" />
            City Stamps ({passport.uniqueCities})
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("cafes");
              setFocusedKey(null);
            }}
            className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            style={
              mode === "cafes"
                ? { background: "var(--button-bg)", color: "var(--button-text)" }
                : { background: "var(--accent-soft)", color: "var(--text-primary)" }
            }
          >
            <Store className="w-3.5 h-3.5" />
            Reviewed Cafés ({cafeGuide.length})
          </button>
        </div>
      </div>

      {/* Filters + Flight Route Toggle */}
      <div className="surface-card p-4 flex flex-col lg:flex-row gap-3 justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(["ALL", ...USERS] as const).map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => {
                setUserFilter(u);
                setFocusedKey(null);
              }}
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

        <div className="flex flex-wrap items-center gap-1.5">
          {mode === "cities" &&
            (
              [
                { id: "all", label: "All Beverages" },
                { id: "coffee", label: "Coffee Only" },
                { id: "tea", label: "Tea Only" },
              ] as const
            ).map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setDrinkFilter(b.id);
                  setFocusedKey(null);
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                style={
                  drinkFilter === b.id
                    ? { background: "var(--button-bg)", color: "var(--button-text)" }
                    : { background: "var(--accent-soft)", color: "var(--text-primary)" }
                }
              >
                {b.label}
              </button>
            ))}

          {mode === "cities" && (
            <button
              type="button"
              onClick={() => setShowRoutes((v) => !v)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer border"
              style={{
                borderColor: showRoutes ? "var(--accent)" : "var(--border-color)",
                background: showRoutes ? "var(--accent-soft)" : "transparent",
                color: showRoutes ? "var(--accent)" : "var(--text-muted)",
              }}
            >
              <Plane className="w-3.5 h-3.5" />
              Routes {showRoutes ? "On" : "Off"}
            </button>
          )}
        </div>
      </div>

      {/* 5 Passport KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="surface-card p-4 text-center">
          <div className="font-mono-num text-2xl font-bold">{passport.uniqueCountries}</div>
          <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            Countries
          </div>
        </div>
        <div className="surface-card p-4 text-center">
          <div className="font-mono-num text-2xl font-bold">{passport.uniqueCities}</div>
          <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            Cities Stamped
          </div>
        </div>
        <div className="surface-card p-4 text-center">
          <div className="font-mono-num text-2xl font-bold">{cafeGuide.length}</div>
          <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            Cafés Reviewed
          </div>
        </div>
        <div className="surface-card p-4 text-center">
          <div className="font-mono-num text-2xl font-bold">{passport.totalDrinks}</div>
          <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            Mapped Cups
          </div>
        </div>
        <div className="surface-card p-4 text-center col-span-2 sm:col-span-1">
          <div className="font-mono-num text-2xl font-bold" style={{ color: "var(--accent)" }}>
            {passport.totalDistanceKm.toLocaleString()}
          </div>
          <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            km Traveled
          </div>
        </div>
      </div>

      {/* Interactive Leaflet Map */}
      <div className="surface-card p-3 sm:p-4">
        <div
          className={`h-[320px] sm:h-[440px] w-full rounded-2xl overflow-hidden ${
            isDarkTheme ? "leaflet-dark-tiles" : ""
          }`}
        >
          <MapContainer
            center={[47.5, 6.0]}
            zoom={4}
            minZoom={2}
            scrollWheelZoom={true}
            style={{ height: "100%", width: "100%" }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url={tileUrl}
            />
            <MapController
              points={mapPoints}
              focusedPoint={focusedCoords}
              focusedZoom={mode === "cafes" ? 14 : 7}
            />

            {mode === "cities" &&
              showRoutes &&
              passport.flightHops.slice(-60).map((hop) => (
                <Polyline
                  key={hop.id}
                  positions={[
                    [hop.fromCoords[0], hop.fromCoords[1]],
                    [hop.toCoords[0], hop.toCoords[1]],
                  ]}
                  pathOptions={{
                    color: USER_MAP_COLORS[hop.userName],
                    weight: 2,
                    opacity: 0.45,
                    dashArray: "6 8",
                  }}
                />
              ))}

            {mode === "cities"
              ? passport.cities.map((city) => {
                  const color = markerColor(city.byUser);
                  const isFocused = city.key === focusedKey;
                  const radius = Math.min(
                    24,
                    Math.max(8, 6 + Math.sqrt(city.totalDrinks) * 3.5) + (isFocused ? 4 : 0)
                  );
                  return (
                    <CircleMarker
                      key={city.key}
                      center={[city.lat, city.lon]}
                      radius={radius}
                      pathOptions={{
                        color: isFocused ? "#FFFFFF" : color,
                        fillColor: color,
                        fillOpacity: 0.8,
                        weight: isFocused ? 3 : 2,
                      }}
                    >
                      <Popup>
                        <div className="text-xs space-y-1 min-w-[160px]">
                          <div className="font-bold text-sm">
                            {city.flag} {city.cityName}
                          </div>
                          <div className="opacity-75">{city.countryName}</div>
                          <div className="pt-1 border-t border-gray-200 font-semibold">
                            Total: {city.totalDrinks} ({city.coffeeCount} ☕ · {city.teaCount} 🍵)
                          </div>
                          <div className="space-y-0.5">
                            {USERS.filter((u) => city.byUser[u] > 0).map((u) => (
                              <div key={u}>
                                {preferences[u].emoji} {u}: <strong>{city.byUser[u]}</strong>
                              </div>
                            ))}
                          </div>
                        </div>
                      </Popup>
                    </CircleMarker>
                  );
                })
              : filteredCafes.map((cafe) => {
                  const isFocused = cafe.key === focusedKey;
                  return (
                    <CircleMarker
                      key={cafe.key}
                      center={[cafe.lat, cafe.lon]}
                      radius={isFocused ? 14 : 10}
                      pathOptions={{
                        color: "#FFFFFF",
                        fillColor: "#F59E0B",
                        fillOpacity: 0.92,
                        weight: 2.5,
                      }}
                    >
                      <Popup>
                        <div className="text-xs space-y-1 min-w-[180px]">
                          <div className="font-bold text-sm">☕ {cafe.cafeName}</div>
                          <div className="opacity-75">
                            {cafe.flag} {cafe.cityName}
                          </div>
                          <div className="font-bold text-amber-600">
                            {cafe.avgRating > 0
                              ? `★ ${cafe.avgRating} / 5 (${cafe.ratedCount} rated)`
                              : `${cafe.visitCount} crew visits`}
                          </div>
                          <div className="opacity-80">
                            Visited by:{" "}
                            {cafe.visitors.map((u) => `${preferences[u].emoji} ${u}`).join(", ")}
                          </div>
                          {cafe.reviews[0]?.note && (
                            <div className="pt-1 border-t border-gray-200 italic">
                              “{cafe.reviews[0].note}” — {cafe.reviews[0].userName}
                            </div>
                          )}
                        </div>
                      </Popup>
                    </CircleMarker>
                  );
                })}
          </MapContainer>
        </div>

        {/* Map Legend + Reset View */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-2 pt-3 text-xs font-semibold">
          <div className="flex flex-wrap items-center gap-4">
            {mode === "cafes" ? (
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full inline-block bg-amber-500" />
                Golden Pins = Street-Level Crew Reviewed Cafés
              </span>
            ) : (
              <>
                <span style={{ color: "var(--text-muted)" }}>Explorer Colors:</span>
                {USERS.map((u) => (
                  <span key={u} className="flex items-center gap-1.5">
                    <span
                      className="w-3 h-3 rounded-full inline-block"
                      style={{ background: USER_MAP_COLORS[u] }}
                    />
                    {preferences[u].emoji} {u}
                  </span>
                ))}
              </>
            )}
          </div>
          {focusedKey && (
            <button
              type="button"
              onClick={() => setFocusedKey(null)}
              className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
              style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
            >
              Reset Map Bounds
            </button>
          )}
        </div>
      </div>

      {/* Bottom Split: Vintage Passport Stamps OR Crew Café Guide + Travel Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="surface-card p-5 lg:col-span-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-bold flex items-center gap-2">
              {mode === "cafes" ? (
                <>
                  <Store className="w-4 h-4" style={{ color: "var(--accent)" }} />
                  Crew's Best Cafés Guide
                </>
              ) : (
                <>
                  <MapPin className="w-4 h-4" style={{ color: "var(--accent)" }} />
                  Vintage Passport Stamps
                </>
              )}
            </h2>
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-50" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  mode === "cafes" ? "Search café or city..." : "Filter city or country..."
                }
                className="rounded-xl pl-8 pr-3 py-1.5 text-xs font-semibold border w-full sm:w-56"
                style={{
                  background: "var(--input-bg)",
                  borderColor: "var(--border-color)",
                  color: "var(--text-primary)",
                }}
              />
            </div>
          </div>

          {mode === "cafes" ? (
            filteredCafes.length === 0 ? (
              <p className="text-sm py-8 text-center" style={{ color: "var(--text-muted)" }}>
                No reviewed cafés yet — tap <strong>Tag Café ★</strong> on Home when logging your next cup!
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {filteredCafes.map((cafe) => {
                  const selected = cafe.key === focusedKey;
                  const topNote = cafe.reviews.find((r) => r.note)?.note;
                  return (
                    <button
                      key={cafe.key}
                      type="button"
                      onClick={() => setFocusedKey(selected ? null : cafe.key)}
                      className="p-4 rounded-2xl border text-left flex flex-col justify-between gap-2 cursor-pointer transition-all hover:-translate-y-0.5"
                      style={{
                        borderColor: selected ? "var(--accent)" : "var(--border-color)",
                        background: selected ? "var(--accent-soft)" : "transparent",
                      }}
                    >
                      <div className="flex items-start justify-between gap-2 w-full">
                        <div className="min-w-0">
                          <div className="font-bold text-sm truncate">{cafe.cafeName}</div>
                          <div className="text-xs truncate" style={{ color: "var(--text-muted)" }}>
                            {cafe.flag} {cafe.cityName} · {cafe.visitCount}{" "}
                            {cafe.visitCount === 1 ? "visit" : "visits"}
                          </div>
                        </div>
                        {cafe.avgRating > 0 && (
                          <span className="font-mono-num text-xs font-extrabold px-2 py-0.5 rounded-lg bg-amber-500/15 text-amber-500 flex items-center gap-1 shrink-0">
                            <Star className="w-3 h-3 fill-amber-500" />
                            {cafe.avgRating}
                          </span>
                        )}
                      </div>

                      {topNote && (
                        <div className="text-[11px] italic truncate" style={{ color: "var(--text-muted)" }}>
                          “{topNote}”
                        </div>
                      )}

                      <div className="text-[11px] font-semibold flex items-center gap-1.5">
                        {cafe.visitors.map((u) => (
                          <span
                            key={u}
                            className="px-2 py-0.5 rounded-full"
                            style={{ background: "var(--accent-soft)" }}
                          >
                            {preferences[u].emoji} {u}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            )
          ) : filteredCities.length === 0 ? (
            <p className="text-sm py-6 text-center" style={{ color: "var(--text-muted)" }}>
              No matching city stamps found.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredCities.map((c) => {
                const selected = c.key === focusedKey;
                const firstDate = new Date(c.firstVisitedMs).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                });
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setFocusedKey(selected ? null : c.key)}
                    className="passport-stamp p-3.5 rounded-2xl text-left flex items-center justify-between gap-2 cursor-pointer"
                    style={{
                      borderColor: selected ? "var(--accent)" : "var(--border-color)",
                      background: selected ? "var(--accent-soft)" : "transparent",
                    }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-lg">{c.flag}</span>
                        <span className="font-bold text-sm truncate">{c.cityName}</span>
                        <span
                          className="font-mono-num text-[10px] font-bold px-1.5 py-0.5 rounded uppercase"
                          style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
                        >
                          {c.countryCode}
                        </span>
                      </div>
                      <div
                        className="text-[11px] font-mono-num mt-1"
                        style={{ color: "var(--text-muted)" }}
                      >
                        1ST STAMP: {firstDate} · {c.coffeeCount}☕ {c.teaCount}🍵
                      </div>
                    </div>
                    <span
                      className="font-mono-num text-sm font-extrabold px-2.5 py-1 rounded-xl shrink-0"
                      style={{ background: "var(--button-bg)", color: "var(--button-text)" }}
                    >
                      {c.totalDrinks}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="surface-card p-5 lg:col-span-4">
          <h2 className="text-base font-bold flex items-center gap-2 mb-4">
            <Trophy className="w-4 h-4" style={{ color: "var(--accent)" }} />
            Travel Leaderboard
          </h2>
          <div className="space-y-3">
            {leaderboard.map((row, idx) => (
              <div
                key={row.userName}
                className="p-3.5 rounded-xl border flex items-center justify-between"
                style={{ borderColor: "var(--border-color)" }}
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-mono-num text-sm font-bold opacity-60">#{idx + 1}</span>
                  <div>
                    <div className="font-bold text-sm">
                      {preferences[row.userName].emoji} {row.userName}
                    </div>
                    <div className="text-xs" style={{ color: "var(--text-muted)" }}>
                      {row.cities} cities · {row.continents} continents
                    </div>
                  </div>
                </div>
                <span
                  className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1"
                  style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
                >
                  <Compass className="w-3 h-3" />
                  {row.countries}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
