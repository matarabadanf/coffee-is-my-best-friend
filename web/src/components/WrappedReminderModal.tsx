import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Gift, Sparkles, X } from "lucide-react";
import { getWrappedReminderWindow } from "../domain/wrapped";
import { useAppData } from "../store/AppDataContext";

function dismissedKey(user: string, year: number): string {
  return `coffee_bff_wrapped_dismissed_${user}_${year}`;
}

export function WrappedReminderModal() {
  const { selectedUser, clicks, preferences } = useAppData();
  const location = useLocation();
  const navigate = useNavigate();

  const windowInfo = useMemo(() => getWrappedReminderWindow(Date.now()), []);
  const [sessionClosed, setSessionClosed] = useState(false);
  const [permanentlyDismissed, setPermanentlyDismissed] = useState(false);

  useEffect(() => {
    if (!selectedUser) return;
    setSessionClosed(false);
    try {
      setPermanentlyDismissed(
        localStorage.getItem(dismissedKey(selectedUser, windowInfo.year)) === "1"
      );
    } catch {
      setPermanentlyDismissed(false);
    }
  }, [selectedUser, windowInfo.year]);

  // Escape closes for this session
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSessionClosed(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (
    !selectedUser ||
    !windowInfo.active ||
    sessionClosed ||
    permanentlyDismissed ||
    location.pathname === "/wrapped"
  ) {
    return null;
  }

  const userPref = preferences[selectedUser];
  const userCupCount = clicks.filter((c) => c.userName === selectedUser).length;

  const markDismissed = () => {
    setPermanentlyDismissed(true);
    try {
      localStorage.setItem(dismissedKey(selectedUser, windowInfo.year), "1");
    } catch {
      // ignore storage errors
    }
  };

  const handleOpenWrapped = () => {
    markDismissed();
    navigate("/wrapped");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setSessionClosed(true);
      }}
    >
      <div
        className="animate-wrapped-slide max-w-md w-full rounded-3xl p-6 sm:p-7 text-white shadow-2xl relative overflow-hidden border border-white/20"
        style={{
          background:
            "linear-gradient(135deg, #2E1065 0%, #7C2D12 55%, #D97706 100%)",
        }}
      >
        <button
          type="button"
          onClick={() => setSessionClosed(true)}
          aria-label="Close reminder"
          className="absolute top-4 right-4 p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest font-extrabold bg-white/15 px-3 py-1 rounded-full mb-4">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          Wrapped Week · {windowInfo.daysRemaining}{" "}
          {windowInfo.daysRemaining === 1 ? "day" : "days"} left
        </div>

        <div className="flex items-center gap-3 mb-3">
          <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center text-2xl shrink-0">
            <Gift className="w-6 h-6 text-amber-300" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold leading-tight">
              Your {windowInfo.year} Coffee Wrapped is Ready!
            </h2>
          </div>
        </div>

        <p className="text-sm text-white/90 leading-relaxed mb-5">
          Hey {userPref.emoji} <strong>{selectedUser}</strong> — we crunched all{" "}
          <strong className="font-mono-num">{userCupCount}</strong> of your pours into 10
          unhinged slides: your barista diagnosis, wallet roast, squirrels orbited, crew
          Oscars &amp; shareable poster!
        </p>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleOpenWrapped}
            className="w-full py-3 px-5 rounded-2xl bg-white text-black font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-xl hover:scale-[1.02] transition-transform"
          >
            Unwrap My {windowInfo.year}
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setSessionClosed(true)}
              className="flex-1 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
            >
              Remind me later
            </button>
            <button
              type="button"
              onClick={markDismissed}
              className="flex-1 py-2 rounded-xl bg-transparent hover:bg-white/10 text-xs font-semibold opacity-80 cursor-pointer"
            >
              Don't show again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
