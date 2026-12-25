import { useEffect, useMemo, useState } from "react";
import { Loader2, MapPin, Search, Star, Store, Tag, X, Zap } from "lucide-react";
import { searchOsmCafes } from "../api/cafeSearchApi";
import { CAFFEINE_PRESETS } from "../domain/caffeine";
import { searchCrewCafes } from "../domain/social";
import { getCountryInfo } from "../domain/world";
import type { CafeGuideEntry, CafePlaceSuggestion } from "../types/models";

export interface SelectedCafeDraft {
  readonly cafeName: string;
  readonly cafeLat?: number;
  readonly cafeLon?: number;
  readonly countryCode?: string;
  readonly cityName?: string;
  readonly rating: number; // 0 = unrated, 1..5
  readonly note: string;
  readonly caffeineMg?: number; // undefined = use USDA drink default
}

interface CafeReviewDrawerProps {
  readonly cafeGuide: readonly CafeGuideEntry[];
  readonly draft: SelectedCafeDraft;
  readonly onChange: (next: SelectedCafeDraft) => void;
  readonly onClear: () => void;
}

export function CafeReviewDrawer({
  cafeGuide,
  draft,
  onChange,
  onClear,
}: CafeReviewDrawerProps) {
  const [query, setQuery] = useState(draft.cafeName);
  const [osmResults, setOsmResults] = useState<readonly CafePlaceSuggestion[]>([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  useEffect(() => {
    setQuery(draft.cafeName);
  }, [draft.cafeName]);

  const crewMatches = useMemo(
    () => searchCrewCafes(cafeGuide, query),
    [cafeGuide, query]
  );

  useEffect(() => {
    const clean = query.trim();
    if (clean.length < 2 || !dropdownOpen) {
      setOsmResults([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await searchOsmCafes(clean, controller.signal);
        setOsmResults(res);
      } catch {
        // aborted or network offline — crew memory still works
      } finally {
        setSearching(false);
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, dropdownOpen]);

  const combinedSuggestions = useMemo(() => {
    const crewNames = new Set(crewMatches.map((c) => c.name.toLowerCase()));
    const filteredOsm = osmResults.filter((o) => !crewNames.has(o.name.toLowerCase()));
    return [...crewMatches, ...filteredOsm];
  }, [crewMatches, osmResults]);

  const handlePick = (place: CafePlaceSuggestion) => {
    setQuery(place.name);
    setDropdownOpen(false);
    onChange({
      ...draft,
      cafeName: place.name,
      cafeLat: place.lat,
      cafeLon: place.lon,
      countryCode: place.countryCode || draft.countryCode,
      cityName: place.city || draft.cityName,
    });
  };

  return (
    <div
      className="rounded-2xl p-3.5 border space-y-3"
      style={{
        borderColor: "var(--border-color)",
        background: "var(--accent-soft)",
      }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold flex items-center gap-1.5">
          <Store className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
          Tag Coffee Shop &amp; Rate (Optional)
        </span>
        {(draft.cafeName || draft.rating > 0 || draft.note || draft.caffeineMg !== undefined) && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setDropdownOpen(false);
              onClear();
            }}
            className="text-[11px] font-bold opacity-70 hover:opacity-100 flex items-center gap-0.5 cursor-pointer"
          >
            <X className="w-3 h-3" /> Clear
          </button>
        )}
      </div>

      {/* Café Autocomplete Search */}
      <div className="relative">
        <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-55" />
        <input
          type="text"
          value={query}
          onFocus={() => setDropdownOpen(true)}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            setDropdownOpen(true);
            onChange({
              ...draft,
              cafeName: val,
              cafeLat: undefined,
              cafeLon: undefined,
            });
          }}
          placeholder="Search any café worldwide (e.g. Nomad Barcelona, KB Paris)..."
          className="w-full rounded-xl pl-8 pr-8 py-2 text-xs font-semibold border"
          style={{
            background: "var(--input-bg)",
            borderColor: "var(--border-color)",
            color: "var(--text-primary)",
          }}
        />
        {searching && (
          <Loader2 className="w-3.5 h-3.5 animate-spin absolute right-3 top-1/2 -translate-y-1/2 opacity-60" />
        )}

        {/* Dropdown Suggestions */}
        {dropdownOpen && combinedSuggestions.length > 0 && (
          <div
            className="absolute left-0 right-0 top-10 z-40 rounded-2xl border shadow-2xl p-1.5 max-h-56 overflow-y-auto space-y-0.5"
            style={{
              background: "var(--surface-elevated)",
              borderColor: "var(--border-color)",
            }}
          >
            {combinedSuggestions.map((place) => {
              const cInfo = place.countryCode ? getCountryInfo(place.countryCode) : null;
              return (
                <button
                  key={place.id}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handlePick(place);
                  }}
                  className="w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between gap-2 hover:opacity-100 cursor-pointer transition-colors"
                  style={{ background: "transparent" }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "var(--accent-soft)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "transparent";
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate flex items-center gap-1.5">
                      <MapPin className="w-3 h-3 shrink-0" style={{ color: "var(--accent)" }} />
                      <span className="truncate">{place.name}</span>
                    </div>
                    <div className="text-[11px] truncate pl-4" style={{ color: "var(--text-muted)" }}>
                      {cInfo ? `${cInfo.flag} ` : ""}
                      {place.city || cInfo?.name || "Cafe"}
                    </div>
                  </div>
                  <span
                    className="text-[10px] font-mono-num font-bold px-2 py-0.5 rounded-full shrink-0"
                    style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
                  >
                    {place.source === "crew"
                      ? `★ ${place.crewAvgRating || "—"} (${place.crewVisits})`
                      : "OSM Map"}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Star Picker + Tasting Note Row */}
      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
        <div className="flex items-center gap-1 shrink-0">
          {[1, 2, 3, 4, 5].map((star) => {
            const filled = star <= draft.rating;
            return (
              <button
                key={star}
                type="button"
                aria-label={`Rate ${star} stars`}
                onClick={() =>
                  onChange({ ...draft, rating: draft.rating === star ? 0 : star })
                }
                className="p-1 cursor-pointer transition-transform hover:scale-110"
              >
                <Star
                  className="w-4 h-4"
                  fill={filled ? "#F59E0B" : "none"}
                  stroke={filled ? "#F59E0B" : "var(--text-muted)"}
                />
              </button>
            );
          })}
          {draft.rating > 0 && (
            <span className="font-mono-num text-[11px] font-bold ml-1">
              {draft.rating}/5
            </span>
          )}
        </div>

        <div className="relative flex-1">
          <Tag className="w-3 h-3 absolute left-2.5 top-1/2 -translate-y-1/2 opacity-50" />
          <input
            type="text"
            maxLength={60}
            value={draft.note}
            onChange={(e) => onChange({ ...draft, note: e.target.value })}
            placeholder="Tasting note (e.g. Silky oat cortado, sunny patio...)"
            className="w-full rounded-xl pl-7 pr-3 py-1.5 text-xs font-semibold border"
            style={{
              background: "var(--input-bg)",
              borderColor: "var(--border-color)",
              color: "var(--text-primary)",
            }}
          />
        </div>
      </div>

      {/* Exact Brew Strength Preset */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
        <label
          htmlFor="brew-strength-select"
          className="text-[11px] font-bold flex items-center gap-1 shrink-0"
          style={{ color: "var(--text-muted)" }}
        >
          <Zap className="w-3 h-3" style={{ color: "var(--accent)" }} />
          Brew Strength:
        </label>
        <select
          id="brew-strength-select"
          value={draft.caffeineMg === undefined ? "" : String(draft.caffeineMg)}
          onChange={(e) => {
            const v = e.target.value;
            onChange({
              ...draft,
              caffeineMg: v === "" ? undefined : Number(v),
            });
          }}
          className="flex-1 min-w-0 w-full max-w-full rounded-xl px-2.5 py-1.5 text-xs font-semibold border cursor-pointer"
          style={{
            background: "var(--input-bg)",
            borderColor: "var(--border-color)",
            color: "var(--text-primary)",
          }}
        >
          <option value="">Brewed (Default)</option>
          {CAFFEINE_PRESETS.map((p) => (
            <option key={p.id} value={p.mg}>
              {p.label} · {p.mg} mg ({p.detail})
            </option>
          ))}
        </select>
      </div>

      {draft.cafeLat !== undefined && draft.cafeLon !== undefined && (
        <div className="text-[11px] font-semibold flex items-center gap-1" style={{ color: "var(--accent)" }}>
          <MapPin className="w-3 h-3" />
          Exact street pin locked for World Explorer map!
        </div>
      )}
    </div>
  );
}
