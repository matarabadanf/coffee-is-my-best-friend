import { Coffee, Flame, Coins } from "lucide-react";
import { useAppData } from "../store/AppDataContext";
import { USERS } from "../types/models";
import { getCountryInfo } from "../domain/world";

export function UserSelectPage() {
  const { setSelectedUser, preferences, coinBalances, gamification, loading } = useAppData();

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div className="max-w-2xl w-full">
        <div className="text-center mb-10">
          <div
            className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4 shadow-md"
            style={{ background: "var(--button-bg)", color: "var(--button-text)" }}
          >
            <Coffee className="w-8 h-8" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">Coffee is my best friend</h1>
          <p className="text-sm sm:text-base" style={{ color: "var(--text-muted)" }}>
            Choose your explorer profile to enter the caffeine sanctuary.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {USERS.map((user) => {
            const pref = preferences[user];
            const home = getCountryInfo(pref.defaultCountry);
            const coins = coinBalances[user];
            const streak = gamification.streaks[user];

            return (
              <button
                key={user}
                type="button"
                disabled={loading}
                onClick={() => setSelectedUser(user)}
                className="surface-card p-6 text-left hover:-translate-y-1 cursor-pointer flex flex-col items-center text-center group"
              >
                <div className="text-4xl mb-3 group-hover:scale-110 transition-transform">
                  {pref.emoji}
                </div>
                <h2 className="text-xl font-bold">{user}</h2>
                <p className="text-xs mt-1 mb-4" style={{ color: "var(--text-muted)" }}>
                  {home.flag} {pref.defaultCity}
                </p>
                <div className="flex items-center gap-3 text-xs font-mono-num font-bold">
                  <span className="flex items-center gap-1" style={{ color: "var(--accent)" }}>
                    <Coins className="w-3.5 h-3.5" />
                    {coins}
                  </span>
                  <span className="flex items-center gap-1" style={{ color: "var(--accent)" }}>
                    <Flame className="w-3.5 h-3.5" />
                    {streak}d
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
