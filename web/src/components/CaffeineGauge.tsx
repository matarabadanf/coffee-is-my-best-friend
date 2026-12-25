interface CaffeineGaugeProps {
  readonly caffeineMg: number;
  readonly drinksToday: number;
  readonly dailyLimitMg: number;
}

export function CaffeineGauge({
  caffeineMg,
  drinksToday,
  dailyLimitMg,
}: CaffeineGaugeProps) {
  const safeLimit = Math.max(100, dailyLimitMg);
  const ratio = Math.min(1, caffeineMg / safeLimit);
  const fillPercent = Math.round(ratio * 100);
  const isOverclocked = caffeineMg >= safeLimit;

  const statusLabel =
    caffeineMg === 0
      ? "Decaf Mode"
      : ratio < 0.38
      ? "Warming Up"
      : ratio < 0.75
      ? "Optimal Flow"
      : ratio < 1
      ? "High Velocity"
      : "Overclocked!";

  const liquidTopY = 132 - ratio * 112;

  return (
    <div className="flex flex-col items-center justify-center">
      <div
        className="relative w-40 h-40 rounded-full overflow-hidden border-4 shadow-inner"
        style={{
          borderColor: isOverclocked ? "#EF4444" : "var(--accent)",
          background: "var(--accent-soft)",
        }}
      >
        <svg
          className="absolute inset-0 w-full h-full"
          viewBox="0 0 140 140"
          preserveAspectRatio="none"
        >
          <g
            style={{
              transform: `translateY(${liquidTopY}px)`,
              transition: "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            <path
              className="animate-wave"
              d="M0 10 Q 35 0, 70 10 T 140 10 T 210 10 T 280 10 V 160 H 0 Z"
              fill={isOverclocked ? "rgba(239, 68, 68, 0.55)" : "var(--accent)"}
              fillOpacity="0.32"
            />
            <path
              className="animate-wave"
              style={{ animationDuration: "7s" }}
              d="M0 14 Q 35 22, 70 14 T 140 14 T 210 14 T 280 14 V 160 H 0 Z"
              fill={isOverclocked ? "rgba(239, 68, 68, 0.72)" : "var(--button-bg)"}
              fillOpacity="0.45"
            />
          </g>
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center z-10 px-2">
          <span className="font-mono-num text-3xl font-bold leading-none drop-shadow-sm">
            {caffeineMg}
          </span>
          <span className="text-[11px] font-bold mt-1 opacity-80">
            / {safeLimit} mg ({fillPercent}%)
          </span>
        </div>
      </div>

      <div className="mt-3 text-center">
        <span
          className="inline-block text-xs font-bold px-3 py-1 rounded-full"
          style={{
            background: isOverclocked ? "rgba(239, 68, 68, 0.16)" : "var(--accent-soft)",
            color: isOverclocked ? "#EF4444" : "var(--accent)",
          }}
        >
          {statusLabel}
        </span>
        <p className="text-xs mt-1.5 font-semibold" style={{ color: "var(--text-muted)" }}>
          {drinksToday} {drinksToday === 1 ? "cup" : "cups"} logged today
        </p>
      </div>
    </div>
  );
}
