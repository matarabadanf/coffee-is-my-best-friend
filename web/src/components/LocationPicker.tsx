import { useEffect, useMemo, useRef, useState } from "react";
import { Check, MapPin, Search, X } from "lucide-react";
import { COUNTRIES, getCountryInfo } from "../domain/world";

interface LocationPickerProps {
  readonly countryCode: string;
  readonly cityName: string;
  readonly allowPlane?: boolean;
  readonly onChange: (nextCountryCode: string, nextCityName: string) => void;
}

export function LocationPicker({
  countryCode,
  cityName,
  allowPlane = true,
  onChange,
}: LocationPickerProps) {
  const countryInfo = useMemo(() => getCountryInfo(countryCode), [countryCode]);

  const [countryQuery, setCountryQuery] = useState(countryInfo.name);
  const [countryOpen, setCountryOpen] = useState(false);
  const [countryActiveIdx, setCountryActiveIdx] = useState(0);

  const [cityQuery, setCityQuery] = useState(cityName);
  const [cityOpen, setCityOpen] = useState(false);
  const [cityActiveIdx, setCityActiveIdx] = useState(0);

  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCountryQuery(countryInfo.name);
  }, [countryInfo.name]);

  useEffect(() => {
    setCityQuery(cityName);
  }, [cityName]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setCountryOpen(false);
        setCityOpen(false);
        setCountryQuery(countryInfo.name);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [countryInfo.name]);

  const availableCountries = useMemo(
    () => (allowPlane ? COUNTRIES : COUNTRIES.filter((c) => c.code !== "PLANE")),
    [allowPlane]
  );

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q || q === countryInfo.name.toLowerCase()) {
      return availableCountries.slice(0, 12);
    }
    return availableCountries
      .filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase() === q ||
          c.code.toLowerCase().startsWith(q) ||
          c.continent.toLowerCase().includes(q)
      )
      .sort((a, b) => {
        const aStarts = a.name.toLowerCase().startsWith(q) || a.code.toLowerCase() === q ? 0 : 1;
        const bStarts = b.name.toLowerCase().startsWith(q) || b.code.toLowerCase() === q ? 0 : 1;
        return aStarts - bStarts || a.name.localeCompare(b.name);
      })
      .slice(0, 10);
  }, [availableCountries, countryQuery, countryInfo.name]);

  const filteredCities = useMemo(() => {
    const q = cityQuery.trim().toLowerCase();
    const list = countryInfo.cities;
    if (!q) return list.slice(0, 10);
    return list
      .filter((ct) => ct.toLowerCase().includes(q))
      .sort((a, b) => {
        const aStarts = a.toLowerCase().startsWith(q) ? 0 : 1;
        const bStarts = b.toLowerCase().startsWith(q) ? 0 : 1;
        return aStarts - bStarts || a.localeCompare(b);
      })
      .slice(0, 10);
  }, [countryInfo.cities, cityQuery]);

  const selectCountry = (code: string) => {
    const info = getCountryInfo(code);
    const defaultCity = info.cities[0] ?? info.capital ?? "";
    setCountryQuery(info.name);
    setCityQuery(defaultCity);
    setCountryOpen(false);
    onChange(info.code, defaultCity);
  };

  const selectCity = (city: string) => {
    const clean = city.trim();
    setCityQuery(clean);
    setCityOpen(false);
    onChange(countryCode, clean);
  };

  return (
    <div ref={rootRef} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {/* Searchable Country Autofill (No emoji inside input text!) */}
      <div className="relative">
        <label className="block text-xs font-bold mb-1" style={{ color: "var(--text-muted)" }}>
          Country (Type to search)
        </label>
        <div className="relative flex items-center">
          <span
            aria-hidden="true"
            className="absolute left-3 text-base pointer-events-none select-none"
          >
            {countryInfo.flag}
          </span>
          <input
            type="text"
            autoComplete="off"
            value={countryQuery}
            onFocus={(e) => {
              setCountryOpen(true);
              setCountryActiveIdx(0);
              e.currentTarget.select();
            }}
            onChange={(e) => {
              setCountryQuery(e.target.value);
              setCountryOpen(true);
              setCountryActiveIdx(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setCountryActiveIdx((i) => Math.min(filteredCountries.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setCountryActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter" && filteredCountries[countryActiveIdx]) {
                e.preventDefault();
                selectCountry(filteredCountries[countryActiveIdx]!.code);
              } else if (e.key === "Escape") {
                setCountryOpen(false);
                setCountryQuery(countryInfo.name);
              }
            }}
            placeholder="Type Spain, France, JP..."
            className="w-full rounded-xl pl-10 pr-8 py-2 text-sm font-semibold border"
            style={{
              background: "var(--input-bg)",
              borderColor: countryOpen ? "var(--accent)" : "var(--border-color)",
              color: "var(--text-primary)",
            }}
          />
          {countryOpen && countryQuery ? (
            <button
              type="button"
              aria-label="Clear country search"
              onMouseDown={(e) => {
                e.preventDefault();
                setCountryQuery("");
                setCountryActiveIdx(0);
              }}
              className="absolute right-2.5 p-1 opacity-60 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <Search className="w-3.5 h-3.5 absolute right-3 opacity-45 pointer-events-none" />
          )}
        </div>

        {countryOpen && (
          <div
            className="absolute left-0 right-0 top-[68px] z-40 rounded-2xl border shadow-2xl p-1.5 max-h-56 overflow-y-auto space-y-0.5"
            style={{
              background: "var(--surface-elevated)",
              borderColor: "var(--border-color)",
            }}
          >
            {filteredCountries.length === 0 ? (
              <div className="px-3 py-2 text-xs" style={{ color: "var(--text-muted)" }}>
                No countries matching “{countryQuery}”
              </div>
            ) : (
              filteredCountries.map((c, idx) => (
                <button
                  key={c.code}
                  type="button"
                  onMouseEnter={() => setCountryActiveIdx(idx)}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    selectCountry(c.code);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold flex items-center justify-between gap-2 cursor-pointer"
                  style={
                    idx === countryActiveIdx
                      ? { background: "var(--button-bg)", color: "var(--button-text)" }
                      : { color: "var(--text-primary)" }
                  }
                >
                  <span className="flex items-center gap-2 truncate">
                    <span className="text-base">{c.flag}</span>
                    <span className="truncate">{c.name}</span>
                  </span>
                  <span className="font-mono-num text-[10px] opacity-70 shrink-0 flex items-center gap-1">
                    {c.code}
                    {c.code === countryCode && <Check className="w-3 h-3" />}
                  </span>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Searchable City Autofill (Instant suggestions + custom city inline!) */}
      <div className="relative">
        <label className="block text-xs font-bold mb-1" style={{ color: "var(--text-muted)" }}>
          {countryCode === "PLANE" ? "Flight / Route" : "City (Pick or type any)"}
        </label>
        <div className="relative flex items-center">
          <MapPin
            className="w-3.5 h-3.5 absolute left-3 pointer-events-none"
            style={{ color: "var(--accent)" }}
          />
          <input
            type="text"
            autoComplete="off"
            value={cityQuery}
            onFocus={(e) => {
              setCityOpen(true);
              setCityActiveIdx(0);
              e.currentTarget.select();
            }}
            onChange={(e) => {
              const val = e.target.value;
              setCityQuery(val);
              setCityOpen(true);
              setCityActiveIdx(0);
              onChange(countryCode, val);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setCityActiveIdx((i) => Math.min(filteredCities.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setCityActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter") {
                e.preventDefault();
                if (filteredCities[cityActiveIdx]) {
                  selectCity(filteredCities[cityActiveIdx]!);
                } else {
                  setCityOpen(false);
                }
              } else if (e.key === "Escape") {
                setCityOpen(false);
              }
            }}
            placeholder={countryInfo.capital || "Type city name..."}
            className="w-full rounded-xl pl-8 pr-8 py-2 text-sm font-semibold border"
            style={{
              background: "var(--input-bg)",
              borderColor: cityOpen ? "var(--accent)" : "var(--border-color)",
              color: "var(--text-primary)",
            }}
          />
          {cityQuery && (
            <button
              type="button"
              aria-label="Clear city"
              onMouseDown={(e) => {
                e.preventDefault();
                setCityQuery("");
                onChange(countryCode, "");
                setCityOpen(true);
              }}
              className="absolute right-2.5 p-1 opacity-55 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {cityOpen && filteredCities.length > 0 && (
          <div
            className="absolute left-0 right-0 top-[68px] z-40 rounded-2xl border shadow-2xl p-1.5 max-h-52 overflow-y-auto space-y-0.5"
            style={{
              background: "var(--surface-elevated)",
              borderColor: "var(--border-color)",
            }}
          >
            {filteredCities.map((ct, idx) => (
              <button
                key={ct}
                type="button"
                onMouseEnter={() => setCityActiveIdx(idx)}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectCity(ct);
                }}
                className="w-full px-3 py-2 rounded-xl text-left text-xs font-bold flex items-center justify-between cursor-pointer"
                style={
                  idx === cityActiveIdx
                    ? { background: "var(--button-bg)", color: "var(--button-text)" }
                    : { color: "var(--text-primary)" }
                }
              >
                <span>{ct}</span>
                {ct.toLowerCase() === cityQuery.trim().toLowerCase() && (
                  <Check className="w-3 h-3" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
