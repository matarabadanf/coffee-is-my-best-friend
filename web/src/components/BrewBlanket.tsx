import { useState } from "react";
import type { BlanketDayCell } from "../domain/analytics";

/** Thematic Coffee Blanket scale: pale oat foam -> latte -> caramel -> espresso -> dark roast */
export const COFFEE_BLANKET_COLORS: readonly [string, string, string, string, string] = [
  "rgba(165, 135, 105, 0.16)", // 0 cups
  "#E8CBA5",                   // 1 cup  (Oat Latte)
  "#C68B59",                   // 2 cups (Caramel Roast)
  "#8A4B24",                   // 3 cups (Rich Espresso)
  "#3B1C0A",                   // 4+ cups (Dark Italian Roast)
];

/** Thematic Tea Blanket scale: pale steam -> jasmine -> ceremonial matcha -> jade -> deep sencha */
export const TEA_BLANKET_COLORS: readonly [string, string, string, string, string] = [
  "rgba(105, 145, 110, 0.16)", // 0 cups
  "#C7E8CA",                   // 1 cup  (Jasmine Mist)
  "#78BA80",                   // 2 cups (Ceremonial Matcha)
  "#347A46",                   // 3 cups (Jade Oolong)
  "#123D22",                   // 4+ cups (Deep Sencha Forest)
];

const MONTH_TICKS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

interface BrewBlanketProps {
  readonly cells: readonly BlanketDayCell[];
  readonly variant: "compact" | "full";
  readonly titleSuffix?: string;
}

function BlanketStrip({
  label,
  emoji,
  cells,
  colors,
  kind,
  heightClass,
  hoveredDate,
  onHoverDate,
}: {
  readonly label: string;
  readonly emoji: string;
  readonly cells: readonly BlanketDayCell[];
  readonly colors: readonly [string, string, string, string, string];
  readonly kind: "coffee" | "tea";
  readonly heightClass: string;
  readonly hoveredDate: string | null;
  readonly onHoverDate: (dk: string | null) => void;
}) {
  const totalCups = cells.reduce(
    (sum, c) => sum + (kind === "coffee" ? c.coffeeCount : c.teaCount),
    0
  );

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
        <span className="flex items-center gap-1">
          <span>{emoji}</span>
          <span>{label}</span>
          <span className="font-mono-num opacity-65">({totalCups})</span>
        </span>
        <div className="flex items-center gap-1" aria-label={`${label} intensity legend`}>
          <span className="text-[10px] opacity-60 mr-0.5">0</span>
          {colors.map((hex, i) => (
            <span
              key={i}
              className="w-2.5 h-2.5 rounded-[2px] border border-black/10"
              style={{ background: hex }}
              title={i === 4 ? "4+ cups" : `${i} ${i === 1 ? "cup" : "cups"}`}
            />
          ))}
          <span className="text-[10px] opacity-60 ml-0.5">4+</span>
        </div>
      </div>

      {/* Vertical Barcode Blanket */}
      <div
        className={`w-full ${heightClass} rounded-xl overflow-hidden flex border`}
        style={{ borderColor: "var(--border-color)" }}
        onMouseLeave={() => onHoverDate(null)}
      >
        {cells.map((cell) => {
          const level = kind === "coffee" ? cell.coffeeLevel : cell.teaLevel;
          const count = kind === "coffee" ? cell.coffeeCount : cell.teaCount;
          const isHovered = hoveredDate === cell.dateKey;
          return (
            <div
              key={cell.dateKey}
              onMouseEnter={() => onHoverDate(cell.dateKey)}
              title={`${cell.dateKey} · ${count} ${kind} ${count === 1 ? "cup" : "cups"}`}
              className="flex-1 h-full transition-transform duration-100"
              style={{
                background: colors[level],
                transform: isHovered ? "scaleY(1.06)" : undefined,
                boxShadow: isHovered ? "inset 0 0 0 1px rgba(255,255,255,0.85)" : undefined,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

export function BrewBlanket({ cells, variant, titleSuffix }: BrewBlanketProps) {
  const [hoveredDate, setHoveredDate] = useState<string | null>(null);
  const hoveredCell = hoveredDate
    ? cells.find((c) => c.dateKey === hoveredDate) ?? null
    : null;

  const heightClass = variant === "compact" ? "h-8" : "h-14 sm:h-16";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
        <span style={{ color: "var(--text-muted)" }}>
          {variant === "compact"
            ? "90-Day Brew Blankets"
            : `Brew Blankets${titleSuffix ? ` · ${titleSuffix}` : ""}`}
        </span>
        <span className="font-mono-num" style={{ color: "var(--accent)" }}>
          {hoveredCell
            ? `${hoveredCell.dateKey}: ${hoveredCell.coffeeCount}☕ · ${hoveredCell.teaCount}🍵`
            : "Hover stripes to inspect"}
        </span>
      </div>

      <BlanketStrip
        label="Coffee Blanket"
        emoji="☕"
        cells={cells}
        colors={COFFEE_BLANKET_COLORS}
        kind="coffee"
        heightClass={heightClass}
        hoveredDate={hoveredDate}
        onHoverDate={setHoveredDate}
      />

      <BlanketStrip
        label="Tea Blanket"
        emoji="🍵"
        cells={cells}
        colors={TEA_BLANKET_COLORS}
        kind="tea"
        heightClass={heightClass}
        hoveredDate={hoveredDate}
        onHoverDate={setHoveredDate}
      />

      {variant === "full" && (
        <div
          className="grid grid-cols-12 text-[10px] font-mono-num font-bold opacity-65 pt-0.5"
          aria-hidden="true"
        >
          {MONTH_TICKS.map((m) => (
            <span key={m} className="text-center">
              {m}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
