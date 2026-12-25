import { useMemo, useState } from "react";
import {
  Area,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Activity, FlaskConical, Moon } from "lucide-react";
import {
  HOT_COFFEE_CAFFEINE_MG,
  HOT_TEA_CAFFEINE_MG,
  ICED_COFFEE_CAFFEINE_MG,
} from "../domain/caffeine";
import { computeCaffeineMetabolism } from "../domain/pharmacokinetics";
import type { ClickRecord, UserId } from "../types/models";

interface CaffeineDecayCardProps {
  readonly clicks: readonly ClickRecord[];
  readonly user: UserId;
  readonly sleepThresholdMg: number;
}

type SimMode = "none" | "espresso" | "coffee" | "iced" | "tea";

export function CaffeineDecayCard({
  clicks,
  user,
  sleepThresholdMg,
}: CaffeineDecayCardProps) {
  const [simMode, setSimMode] = useState<SimMode>("none");

  const extraMg =
    simMode === "espresso"
      ? 63
      : simMode === "coffee"
      ? HOT_COFFEE_CAFFEINE_MG
      : simMode === "iced"
      ? ICED_COFFEE_CAFFEINE_MG
      : simMode === "tea"
      ? HOT_TEA_CAFFEINE_MG
      : 0;

  const metabolism = useMemo(
    () =>
      computeCaffeineMetabolism(clicks, user, Date.now(), {
        sleepThresholdMg,
        simulatedExtraMg: extraMg,
      }),
    [clicks, user, sleepThresholdMg, extraMg]
  );

  return (
    <section className="surface-card p-5 space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold flex items-center gap-2">
            <Activity className="w-4 h-4" style={{ color: "var(--accent)" }} />
            Active Caffeine & What-If Simulator
          </h2>
          <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
            5-hour biological half-life curve · test how one more cup shifts your sleep window.
          </p>
        </div>

        {/* Interactive What-If Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className="text-[11px] font-bold flex items-center gap-1 mr-1"
            style={{ color: "var(--text-muted)" }}
          >
            <FlaskConical className="w-3.5 h-3.5" /> What if:
          </span>
          {(
            [
              { id: "none", label: "Current" },
              { id: "espresso", label: "+1 Espresso (63mg)" },
              { id: "coffee", label: "+1 ☕ (95mg)" },
              { id: "iced", label: "+1 🧊 (120mg)" },
              { id: "tea", label: "+1 🍵 (47mg)" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSimMode(opt.id)}
              className="px-2.5 py-1 rounded-xl text-[11px] font-bold cursor-pointer transition-all"
              style={
                simMode === opt.id
                  ? { background: "var(--button-bg)", color: "var(--button-text)" }
                  : { background: "var(--accent-soft)", color: "var(--text-primary)" }
              }
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Status Strip */}
      <div className="flex flex-wrap items-center gap-2">
        <div
          className="px-3 py-1.5 rounded-xl text-xs font-mono-num font-bold"
          style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
        >
          {metabolism.activeMgNow} mg active now
          {metabolism.simulatedMgNow !== null && ` → ${metabolism.simulatedMgNow} mg`}
        </div>

        <div
          className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border"
          style={{
            borderColor: "var(--border-color)",
            background: metabolism.sleepReadyNow ? "rgba(22, 163, 74, 0.14)" : "transparent",
            color: metabolism.sleepReadyNow ? "#16A34A" : "var(--text-primary)",
          }}
        >
          <Moon className="w-3.5 h-3.5" />
          {metabolism.sleepReadyNow
            ? `Sleep-ready now (<${metabolism.sleepThresholdMg}mg)`
            : `Sleep-ready ~${metabolism.sleepReadyTimeLabel} (${metabolism.hoursUntilSleepReady}h)`}
        </div>

        {metabolism.simSleepReadyTimeLabel && (
          <div
            className="px-3 py-1.5 rounded-xl text-xs font-bold border"
            style={{
              borderColor: "#F59E0B",
              background: "rgba(245, 158, 11, 0.12)",
              color: "var(--text-primary)",
            }}
          >
            Simulated sleep-ready: <strong>{metabolism.simSleepReadyTimeLabel}</strong>
            {metabolism.simHoursDelta > 0 ? ` (+${metabolism.simHoursDelta}h later)` : ""}
          </div>
        )}
      </div>

      <div className="h-44 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={[...metabolism.curve]}>
            <defs>
              <linearGradient id="caffDecayGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.38} />
                <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="timeLabel"
              stroke="var(--text-muted)"
              fontSize={11}
              interval={2}
            />
            <YAxis
              stroke="var(--text-muted)"
              fontSize={11}
              width={36}
              domain={[0, Math.max(110, metabolism.peakNext18hMg + 20)]}
            />
            <Tooltip
              formatter={(value: number, name: string) => [
                `${value} mg`,
                name === "simulatedMg" ? "Simulated (+1)" : "Active Caffeine",
              ]}
              contentStyle={{
                background: "var(--surface-elevated)",
                border: "1px solid var(--border-color)",
                borderRadius: "12px",
                color: "var(--text-primary)",
                fontSize: "12px",
              }}
            />
            <ReferenceLine
              y={metabolism.sleepThresholdMg}
              stroke="#16A34A"
              strokeDasharray="4 4"
              label={{
                value: `Sleep <${metabolism.sleepThresholdMg}mg`,
                position: "insideTopRight",
                fill: "#16A34A",
                fontSize: 10,
              }}
            />
            <Area
              type="monotone"
              dataKey="activeMg"
              stroke="var(--accent)"
              strokeWidth={2.5}
              fill="url(#caffDecayGrad)"
            />
            {simMode !== "none" && (
              <Line
                type="monotone"
                dataKey="simulatedMg"
                stroke="#F59E0B"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                dot={false}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}
