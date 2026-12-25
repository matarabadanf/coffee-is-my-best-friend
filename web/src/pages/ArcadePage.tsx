import {
  Coins,
  Dices,
  Flame,
  Gamepad2,
  Sparkles,
  Swords,
  TrendingUp,
} from "lucide-react";
import { GAME_REGISTRY } from "../games/registry";
import { useAppData } from "../store/AppDataContext";
import type { GameDefinition } from "../types/games";

function renderGameIcon(name: GameDefinition["iconName"]) {
  if (name === "swords") return <Swords className="w-6 h-6" />;
  if (name === "sparkles") return <Sparkles className="w-6 h-6" />;
  if (name === "dice") return <Dices className="w-6 h-6" />;
  if (name === "trending") return <TrendingUp className="w-6 h-6" />;
  return <Flame className="w-6 h-6" />;
}

export function ArcadePage() {
  const { selectedUser, coinBalances, dailySummary } = useAppData();
  const activeUser = selectedUser ?? "Fer";
  const balance = coinBalances[activeUser];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Gamepad2 className="w-7 h-7" style={{ color: "var(--accent)" }} />
            Coffee Arcade
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Pluggable game hub wired directly into your coin balance and live caffeine velocity.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="surface-card px-3.5 py-2 text-xs font-mono-num font-bold flex items-center gap-1.5">
            <Coins className="w-4 h-4" style={{ color: "var(--accent)" }} />
            {balance} Coins
          </div>
          <div className="surface-card px-3.5 py-2 text-xs font-mono-num font-bold">
            ⚡ {dailySummary.userCaffeineMg} mg Boost
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {GAME_REGISTRY.map((game) => (
          <div
            key={game.id}
            className="surface-card p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between mb-3">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-white shadow-sm"
                  style={{ background: game.accentColor }}
                >
                  {renderGameIcon(game.iconName)}
                </div>
                <span
                  className="text-[10px] uppercase tracking-wider font-bold px-2.5 py-1 rounded-full"
                  style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
                >
                  {game.status === "playable" ? "Playable" : "Coming Soon"}
                </span>
              </div>

              <h2 className="text-lg font-bold">{game.title}</h2>
              <p className="text-xs mt-1 leading-relaxed" style={{ color: "var(--text-muted)" }}>
                {game.tagline}
              </p>
            </div>

            <div className="flex items-center justify-between pt-3 border-t text-xs" style={{ borderColor: "var(--border-color)" }}>
              <span className="font-mono-num font-semibold" style={{ color: "var(--text-muted)" }}>
                {game.minCoins > 0 ? `Entry: ${game.minCoins} 🪙` : "Free to Play"}
              </span>
              <span className="font-bold opacity-60">Plugin Ready</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
