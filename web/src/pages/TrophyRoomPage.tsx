import { useEffect, useState } from "react";
import { Award, Crown, EyeOff, Flame, History, Lock, Trophy } from "lucide-react";
import { ACHIEVEMENT_TRACKS, SECRET_FEATS } from "../domain/gamification";
import { useAppData } from "../store/AppDataContext";
import { USERS, type UserId } from "../types/models";

type TrophyTab = "monarchs" | "tracks" | "secrets" | "monthly";

const TABS: readonly { id: TrophyTab; label: string; icon: typeof Crown }[] = [
  { id: "monarchs", label: "Reigning Monarchs", icon: Crown },
  { id: "tracks", label: "Mastery Tracks", icon: Award },
  { id: "secrets", label: "Secret Feats", icon: EyeOff },
  { id: "monthly", label: "Monthly Hall of Fame", icon: History },
];

export function TrophyRoomPage() {
  const { selectedUser, gamification, preferences } = useAppData();
  const [tab, setTab] = useState<TrophyTab>("monarchs");
  const [inspectUser, setInspectUser] = useState<UserId>(selectedUser ?? "Fer");

  useEffect(() => {
    if (selectedUser) setInspectUser(selectedUser);
  }, [selectedUser]);

  const userTracks = gamification.userTracks[inspectUser];
  const userSecrets = new Set(gamification.userSecretFeats[inspectUser]);

  const totalTiers = ACHIEVEMENT_TRACKS.reduce((acc, t) => acc + t.tiers.length, 0);
  const unlockedTiers = userTracks.reduce((acc, p) => acc + (p.unlockedTierIndex + 1), 0);
  const completionPct = Math.round(
    ((unlockedTiers + userSecrets.size) / (totalTiers + SECRET_FEATS.length)) * 100
  );

  const monarchs = [
    { key: "coffee", title: "Caffeine Monarch", subtitle: "Most coffees (7d)", holder: gamification.caffeineMonarch, icon: "☕" },
    { key: "tea", title: "Tea Sovereign", subtitle: "Most teas (7d)", holder: gamification.teaSovereign, icon: "🍵" },
    { key: "iced", title: "Frost Monarch", subtitle: "Most iced drinks (7d)", holder: gamification.frostMonarch, icon: "🧊" },
    { key: "total", title: "Supreme Sipper", subtitle: "Most total drinks (7d)", holder: gamification.totalMonarch, icon: "🏆" },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Trophy className="w-7 h-7" style={{ color: "var(--accent)" }} />
            Trophy Room & Hall of Fame
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Reigning weekly monarchs, 13 progressive mastery tracks, secret feats, and monthly crowns.
          </p>
        </div>

        {/* Explorer Inspector Pills */}
        <div className="flex items-center gap-1.5">
          {USERS.map((u) => (
            <button
              key={u}
              type="button"
              onClick={() => setInspectUser(u)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all"
              style={
                inspectUser === u
                  ? { background: "var(--button-bg)", color: "var(--button-text)" }
                  : { background: "var(--accent-soft)", color: "var(--text-primary)" }
              }
            >
              {preferences[u].emoji} {u}
            </button>
          ))}
        </div>
      </div>

      {/* Completion Bar for Inspected Explorer */}
      <div className="surface-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs font-bold">
          {preferences[inspectUser].emoji} {inspectUser}'s Completion:{" "}
          <span className="font-mono-num" style={{ color: "var(--accent)" }}>
            {unlockedTiers}/{totalTiers} Tiers
          </span>{" "}
          ·{" "}
          <span className="font-mono-num" style={{ color: "var(--accent)" }}>
            {userSecrets.size}/{SECRET_FEATS.length} Secrets
          </span>
        </div>
        <div className="flex items-center gap-3 sm:w-64">
          <div
            className="flex-1 h-2.5 rounded-full overflow-hidden"
            style={{ background: "var(--border-color)" }}
          >
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${completionPct}%`, background: "var(--accent)" }}
            />
          </div>
          <span className="font-mono-num text-xs font-bold w-9 text-right">{completionPct}%</span>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition-all"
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

      {/* TAB 1: MONARCHS */}
      {tab === "monarchs" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {USERS.map((u) => {
              const s = gamification.streaks[u];
              return (
                <div key={u} className="surface-card p-5 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold">
                      {preferences[u].emoji} {u}'s Streak
                    </div>
                    <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                      {s > 0 ? "Active daily streak" : "Idle today"}
                    </div>
                  </div>
                  <div
                    className="font-mono-num text-2xl font-bold flex items-center gap-1"
                    style={{ color: "var(--accent)" }}
                  >
                    <Flame className="w-5 h-5" />
                    {s}d
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {monarchs.map((m) => {
              const hof = gamification.monarchHallOfFame[m.key] ?? [];
              return (
                <div key={m.key} className="surface-card p-5">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-bold">
                      {m.icon} {m.title}
                    </h3>
                    <span className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                      {m.subtitle}
                    </span>
                  </div>
                  {m.holder ? (
                    <div
                      className="px-3 py-2 rounded-xl text-sm font-bold mb-3"
                      style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
                    >
                      👑 {preferences[m.holder].emoji} {m.holder} reigns supreme!
                    </div>
                  ) : (
                    <p className="text-sm mb-3" style={{ color: "var(--text-muted)" }}>
                      Throne currently unclaimed this week.
                    </p>
                  )}

                  {hof.length > 0 && (
                    <div
                      className="pt-3 border-t space-y-1 text-xs"
                      style={{ borderColor: "var(--border-color)" }}
                    >
                      <div className="font-bold opacity-75 mb-1">Weekly Dynasty</div>
                      {hof.map((entry) => (
                        <div key={entry.userName} className="flex items-center justify-between">
                          <span>
                            {entry.isCurrent ? "👑" : "📜"} {preferences[entry.userName].emoji}{" "}
                            <strong>{entry.userName}</strong>
                          </span>
                          <span className="font-mono-num" style={{ color: "var(--text-muted)" }}>
                            {entry.weeksWon}w ({entry.lastHeldLabel})
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: MASTERY TRACKS */}
      {tab === "tracks" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ACHIEVEMENT_TRACKS.map((track, idx) => {
            const prog = userTracks[idx]!;
            const unlockedTier =
              prog.unlockedTierIndex >= 0 ? track.tiers[prog.unlockedTierIndex] : null;
            const nextTier = track.tiers[prog.unlockedTierIndex + 1] ?? null;

            return (
              <div key={track.id} className="surface-card p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-1">
                    <h3 className="text-base font-bold">
                      {track.icon} {track.title}
                    </h3>
                    <span
                      className="text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0"
                      style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
                    >
                      {unlockedTier ? unlockedTier.level : "Unranked"}
                    </span>
                  </div>
                  <p className="text-xs mb-4" style={{ color: "var(--text-muted)" }}>
                    {track.desc}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-mono-num font-bold mb-1.5">
                    <span>{prog.currentValue}</span>
                    <span style={{ color: "var(--text-muted)" }}>
                      {nextTier ? `Next: ${nextTier.name} (${nextTier.target})` : "MAXED"}
                    </span>
                  </div>
                  <div
                    className="h-2.5 rounded-full overflow-hidden"
                    style={{ background: "var(--border-color)" }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.round(prog.progressRatio * 100)}%`,
                        background: "var(--accent)",
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 3: SECRET FEATS */}
      {tab === "secrets" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SECRET_FEATS.map((feat) => {
            const unlocked = userSecrets.has(feat.id);
            return (
              <div
                key={feat.id}
                className="surface-card p-5 flex items-start gap-3"
                style={{ opacity: unlocked ? 1 : 0.78 }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    background: unlocked ? "var(--accent-soft)" : "var(--border-color)",
                    color: unlocked ? "var(--accent)" : "var(--text-muted)",
                  }}
                >
                  {unlocked ? <Award className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-sm font-bold">
                    {unlocked ? feat.title : "??? Mystery Feat"}
                  </h3>
                  <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                    {unlocked ? feat.desc : feat.hint}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 4: MONTHLY HALL OF FAME */}
      {tab === "monthly" && (
        <div className="surface-card overflow-hidden">
          {gamification.monthlyHallOfFame.length === 0 ? (
            <p className="p-8 text-center text-sm" style={{ color: "var(--text-muted)" }}>
              No monthly records yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b" style={{ borderColor: "var(--border-color)" }}>
                    <th className="px-5 py-3 font-bold">Month</th>
                    <th className="px-5 py-3 font-bold">☕ Coffee Crown</th>
                    <th className="px-5 py-3 font-bold">🍵 Tea Crown</th>
                    <th className="px-5 py-3 font-bold">🏆 Overall Crown</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--border-color)" }}>
                  {gamification.monthlyHallOfFame.map((row) => (
                    <tr key={row.monthKey}>
                      <td className="px-5 py-3 font-bold">{row.monthLabel}</td>
                      <td className="px-5 py-3 font-mono-num">
                        {row.coffeeWinner
                          ? `${preferences[row.coffeeWinner].emoji} ${row.coffeeWinner} (${row.coffeeCount})`
                          : "—"}
                      </td>
                      <td className="px-5 py-3 font-mono-num">
                        {row.teaWinner
                          ? `${preferences[row.teaWinner].emoji} ${row.teaWinner} (${row.teaCount})`
                          : "—"}
                      </td>
                      <td className="px-5 py-3 font-mono-num font-bold">
                        {row.totalWinner
                          ? `${preferences[row.totalWinner].emoji} ${row.totalWinner} (${row.totalCount})`
                          : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
