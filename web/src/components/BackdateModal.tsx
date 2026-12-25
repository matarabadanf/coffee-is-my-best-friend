import { useState } from "react";
import { CalendarClock, X } from "lucide-react";
import { DRINKS } from "../domain/caffeine";
import { getCountryInfo } from "../domain/world";
import type { DrinkId } from "../types/models";
import { LocationPicker } from "./LocationPicker";

interface BackdateModalProps {
  readonly open: boolean;
  readonly defaultCountry: string;
  readonly defaultCity: string;
  readonly onClose: () => void;
  readonly onSubmit: (
    drinkId: DrinkId,
    countryCode: string,
    cityName: string,
    timestampMs: number,
    note: string
  ) => Promise<void>;
}

function toLocalDateTimeInput(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export function BackdateModal({
  open,
  defaultCountry,
  defaultCity,
  onClose,
  onSubmit,
}: BackdateModalProps) {
  const [drinkId, setDrinkId] = useState<DrinkId>(1);
  const [dateTimeValue, setDateTimeValue] = useState(() =>
    toLocalDateTimeInput(Date.now() - 3_600_000)
  );
  const [countryCode, setCountryCode] = useState(defaultCountry);
  const [cityName, setCityName] = useState(defaultCity);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const country = getCountryInfo(countryCode);
  const maxStr = toLocalDateTimeInput(Date.now());
  const minStr = toLocalDateTimeInput(Date.now() - 7 * 86_400_000);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedMs = Date.parse(dateTimeValue);
    if (!Number.isFinite(parsedMs) || parsedMs > Date.now()) return;
    setSubmitting(true);
    try {
      await onSubmit(drinkId, countryCode, cityName || country.capital, parsedMs, note.trim());
      setNote("");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="surface-card max-w-md w-full p-6 space-y-4 relative"
        style={{ background: "var(--surface-elevated)" }}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg opacity-60 hover:opacity-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div>
          <h2 className="text-lg font-bold flex items-center gap-2">
            <CalendarClock className="w-5 h-5" style={{ color: "var(--accent)" }} />
            Log a Past Drink
          </h2>
          <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            Forgot to tap earlier? Backdate any pour within the last 7 days.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {DRINKS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setDrinkId(d.id)}
              className="px-3 py-2.5 rounded-xl text-xs font-bold border text-left flex items-center gap-2 cursor-pointer"
              style={{
                borderColor: drinkId === d.id ? "var(--accent)" : "var(--border-color)",
                background: drinkId === d.id ? "var(--accent-soft)" : "transparent",
              }}
            >
              <span className="text-lg">{d.emoji}</span>
              <span>{d.name}</span>
            </button>
          ))}
        </div>

        <div>
          <label className="block text-xs font-bold mb-1" style={{ color: "var(--text-muted)" }}>
            Date & Time
          </label>
          <input
            type="datetime-local"
            required
            min={minStr}
            max={maxStr}
            value={dateTimeValue}
            onChange={(e) => setDateTimeValue(e.target.value)}
            className="w-full rounded-xl px-3 py-2 text-sm font-mono-num border"
            style={{
              background: "var(--input-bg)",
              borderColor: "var(--border-color)",
              color: "var(--text-primary)",
            }}
          />
        </div>

        <LocationPicker
          countryCode={countryCode}
          cityName={cityName}
          onChange={(nextCc, nextCity) => {
            setCountryCode(nextCc);
            setCityName(nextCity);
          }}
        />

        <div>
          <label className="block text-xs font-bold mb-1" style={{ color: "var(--text-muted)" }}>
            Barista Note (Optional)
          </label>
          <input
            type="text"
            maxLength={60}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Oat flat white, Airport espresso..."
            className="w-full rounded-xl px-3 py-2 text-xs font-semibold border"
            style={{
              background: "var(--input-bg)",
              borderColor: "var(--border-color)",
              color: "var(--text-primary)",
            }}
          />
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full py-2.5 text-sm">
          {submitting ? "Saving..." : "Save Past Pour (+10 coins)"}
        </button>
      </form>
    </div>
  );
}
