import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BarChart3,
  Coffee,
  Coins,
  Command,
  Flame,
  Gift,
  Globe2,
  LayoutGrid,
  Palette,
  RefreshCw,
  RotateCcw,
  Settings,
  Store,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { THEME_CATALOG } from "../domain/themes";
import { useAppData } from "../store/AppDataContext";
import { ALL_STYLES } from "../types/models";
import { CommandPalette } from "./CommandPalette";
import { WrappedReminderModal } from "./WrappedReminderModal";

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: Coffee },
  { to: "/wrapped", label: "Wrapped", icon: Gift },
  { to: "/graphs", label: "Analytics", icon: BarChart3 },
  { to: "/cafes", label: "Cafés", icon: Store },
  { to: "/trophies", label: "Trophies", icon: Trophy },
  { to: "/world", label: "World", icon: Globe2 },
  { to: "/themes", label: "Themes", icon: Palette },
] as const;

export function Layout() {
  const {
    selectedUser,
    setSelectedUser,
    preferences,
    coinBalances,
    gamification,
    userTitle,
    userUnlockedThemes,
    activeTheme,
    activeStyle,
    equipTheme,
    dataMode,
    loading,
    refreshData,
    toast,
    dismissToast,
    undoDrinkLog,
    pendingCelebrations,
    dismissCelebrations,
  } = useAppData();

  const [quickThemeOpen, setQuickThemeOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const location = useLocation();

  useEffect(() => {
    setMobileMoreOpen(false);
  }, [location.pathname]);

  // Global Cmd+K / Ctrl+K + Escape dismissal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((v) => !v);
        setQuickThemeOpen(false);
        setMobileMoreOpen(false);
      } else if (e.key === "Escape") {
        setQuickThemeOpen(false);
        setMobileMoreOpen(false);
        setCmdOpen(false);
        dismissCelebrations();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dismissCelebrations]);

  // Click-outside closes Quick Theme popover
  useEffect(() => {
    if (!quickThemeOpen) return;
    const onClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setQuickThemeOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [quickThemeOpen]);

  if (!selectedUser) return null;

  const userPref = preferences[selectedUser];
  const coins = coinBalances[selectedUser];
  const streak = gamification.streaks[selectedUser];

  return (
    <div className="ambient-canvas min-h-screen flex flex-col">
      {/* Floating Top Command Bar */}
      <header className="sticky top-0 z-30 px-3 sm:px-6 pt-3 pb-2">
        <div className="floating-dock max-w-6xl mx-auto rounded-2xl px-3 sm:px-4 py-2.5 flex items-center justify-between gap-2">
          {/* Left: Explorer Identity */}
          <button
            type="button"
            onClick={() => setSelectedUser(null)}
            className="flex items-center gap-2.5 cursor-pointer group text-left min-w-0"
            title="Switch Explorer"
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-lg shadow-sm shrink-0 group-hover:scale-105 transition-transform"
              style={{ background: "var(--button-bg)", color: "var(--button-text)" }}
            >
              {userPref.emoji}
            </div>
            <div className="min-w-0 hidden sm:block">
              <div className="text-sm font-bold leading-tight truncate flex items-center gap-1.5">
                {selectedUser}
                <Users className="w-3 h-3 opacity-50" />
              </div>
              <div className="text-[11px] truncate max-w-[150px]" style={{ color: "var(--text-muted)" }}>
                {userTitle}
              </div>
            </div>
          </button>

          {/* Center: Desktop Pill Navigation */}
          <nav
            className="hidden lg:flex items-center gap-1 p-1 rounded-xl"
            style={{ background: "var(--accent-soft)" }}
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
                  style={({ isActive }) =>
                    isActive
                      ? { background: "var(--button-bg)", color: "var(--button-text)" }
                      : { color: "var(--text-primary)" }
                  }
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          {/* Right: Live Pills + Cmd+K + Quick Theme + Settings */}
          <div className="flex items-center gap-1.5 sm:gap-2 relative" ref={popoverRef}>
            <span
              className="font-mono-num text-xs font-bold px-2.5 py-1.5 rounded-xl flex items-center gap-1"
              style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <Coins className="w-3.5 h-3.5" />
              {coins}
            </span>
            <span
              className="font-mono-num text-xs font-bold px-2.5 py-1.5 rounded-xl flex items-center gap-1"
              style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <Flame className="w-3.5 h-3.5" />
              {streak}d
            </span>

            {/* Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              aria-label="Open Command Palette"
              title="Command Palette (⌘K)"
              className="hidden sm:flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-mono-num font-bold cursor-pointer transition-colors"
              style={{ background: "var(--accent-soft)", color: "var(--text-primary)" }}
            >
              <Command className="w-3 h-3" />K
            </button>

            {/* Instant Theme Switcher */}
            <button
              type="button"
              onClick={() => setQuickThemeOpen((v) => !v)}
              aria-label="Quick Theme Switcher"
              className="p-2 rounded-xl cursor-pointer transition-colors"
              style={{
                background: quickThemeOpen ? "var(--button-bg)" : "var(--accent-soft)",
                color: quickThemeOpen ? "var(--button-text)" : "var(--text-primary)",
              }}
            >
              <Palette className="w-4 h-4" />
            </button>

            <NavLink
              to="/settings"
              aria-label="Settings"
              className="p-2 rounded-xl transition-colors"
              style={({ isActive }) =>
                isActive
                  ? { background: "var(--button-bg)", color: "var(--button-text)" }
                  : { background: "var(--accent-soft)", color: "var(--text-primary)" }
              }
            >
              <Settings className="w-4 h-4" />
            </NavLink>

            <button
              type="button"
              onClick={() => void refreshData()}
              disabled={loading}
              aria-label="Sync Data"
              title={dataMode === "supabase" ? "Sync Supabase" : "Demo Mode"}
              className="hidden sm:flex p-2 rounded-xl cursor-pointer opacity-75 hover:opacity-100"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>

            {/* Quick Theme Popover */}
            {quickThemeOpen && (
              <div
                className="surface-card absolute right-0 top-12 w-72 max-w-[calc(100vw-2rem)] p-4 z-50 shadow-2xl space-y-3"
                style={{ background: "var(--surface-elevated)" }}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: "var(--text-muted)" }}
                  >
                    Quick Theme Switch
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuickThemeOpen(false)}
                    className="p-1 rounded-lg opacity-60 hover:opacity-100 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  {THEME_CATALOG.filter((t) => userUnlockedThemes.includes(t.id)).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => void equipTheme(t.id, activeStyle)}
                      className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-bold cursor-pointer border text-left"
                      style={{
                        borderColor: activeTheme === t.id ? "var(--accent)" : "var(--border-color)",
                        background: activeTheme === t.id ? "var(--accent-soft)" : "transparent",
                      }}
                    >
                      <span>{t.icon}</span>
                      <span className="truncate">{t.shortName}</span>
                    </button>
                  ))}
                </div>

                <div
                  className="pt-2 border-t space-y-1.5"
                  style={{ borderColor: "var(--border-color)" }}
                >
                  <span className="text-[11px] font-bold" style={{ color: "var(--text-muted)" }}>
                    Morphism Style
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {ALL_STYLES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => void equipTheme(activeTheme, st)}
                        className="px-2 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer"
                        style={
                          activeStyle === st
                            ? { background: "var(--button-bg)", color: "var(--button-text)" }
                            : { background: "var(--accent-soft)", color: "var(--text-primary)" }
                        }
                      >
                        {st.replace("Modern ", "").replace("morphism", "")}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Demo Mode Pill */}
      {dataMode === "demo" && (
        <div className="relative z-10 px-4 pt-1">
          <div
            className="max-w-6xl mx-auto rounded-xl px-4 py-1.5 text-[11px] text-center font-semibold border"
            style={{
              background: "var(--accent-soft)",
              borderColor: "var(--border-color)",
            }}
          >
            Local Demo Mode — add <code>VITE_SUPABASE_URL</code> &{" "}
            <code>VITE_SUPABASE_ANON_KEY</code> in <code>web/.env.local</code> for live Supabase sync.
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-3 sm:px-6 py-5 pb-28 lg:pb-12">
        <Outlet />
      </main>

      {/* Mobile More Sheet (World, Trophies, Themes, Settings, Switch Explorer) */}
      {mobileMoreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-30 bg-black/40 backdrop-blur-xs flex items-end p-3 pb-24"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMoreOpen(false);
          }}
        >
          <div
            className="surface-card w-full p-4 space-y-2 shadow-2xl"
            style={{ background: "var(--surface-elevated)" }}
          >
            <div className="flex items-center justify-between px-1 pb-1">
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
                More Views
              </span>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                className="p-1 rounded-lg opacity-70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { to: "/world", label: "World Map", icon: Globe2 },
                  { to: "/trophies", label: "Trophies", icon: Trophy },
                  { to: "/themes", label: "Theme Shop", icon: Palette },
                  { to: "/settings", label: "Settings", icon: Settings },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMoreOpen(false)}
                    className="flex items-center gap-2.5 px-3.5 py-3 rounded-xl text-sm font-bold border"
                    style={({ isActive }) =>
                      isActive
                        ? {
                            background: "var(--button-bg)",
                            color: "var(--button-text)",
                            borderColor: "transparent",
                          }
                        : {
                            background: "var(--accent-soft)",
                            color: "var(--text-primary)",
                            borderColor: "var(--border-color)",
                          }
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Floating Glass Bottom Dock (5 roomy thumb-friendly tabs) */}
      <nav
        className="lg:hidden fixed inset-x-3 z-30"
        style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <div className="floating-dock rounded-2xl px-1.5 py-1.5 grid grid-cols-5 gap-1">
          {NAV_ITEMS.slice(0, 4).map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className="flex flex-col items-center justify-center py-2 rounded-xl text-[11px] font-bold transition-colors min-h-[48px]"
                style={({ isActive }) =>
                  isActive
                    ? { background: "var(--button-bg)", color: "var(--button-text)" }
                    : { color: "var(--text-muted)" }
                }
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMoreOpen((v) => !v)}
            className="flex flex-col items-center justify-center py-2 rounded-xl text-[11px] font-bold transition-colors min-h-[48px] cursor-pointer"
            style={
              mobileMoreOpen ||
              ["/world", "/trophies", "/themes", "/settings"].includes(location.pathname)
                ? { background: "var(--button-bg)", color: "var(--button-text)" }
                : { color: "var(--text-muted)" }
            }
          >
            <LayoutGrid className="w-4 h-4 mb-0.5" />
            <span>More</span>
          </button>
        </div>
      </nav>

      {/* Command Palette */}
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

      {/* 1-Week Coffee Wrapped Reminder Popup */}
      <WrappedReminderModal />

      {/* Floating Toast with 1-Click Undo */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-24 lg:bottom-6 right-4 z-50 px-4 py-3 rounded-2xl shadow-xl text-sm font-bold max-w-md border flex items-center gap-3"
          style={{
            background: "var(--surface-elevated)",
            borderColor: toast.kind === "error" ? "#DC2626" : "var(--accent)",
            color: "var(--text-primary)",
          }}
        >
          <span className="flex-1">{toast.text}</span>
          {toast.undo && (
            <button
              type="button"
              onClick={() => void undoDrinkLog(toast.undo!)}
              className="px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
              style={{ background: "var(--button-bg)", color: "var(--button-text)" }}
            >
              <RotateCcw className="w-3 h-3" />
              Undo
            </button>
          )}
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Celebration Modal */}
      {pendingCelebrations.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) dismissCelebrations();
          }}
        >
          <div className="surface-card max-w-md w-full p-6 relative">
            <button
              type="button"
              onClick={dismissCelebrations}
              aria-label="Close celebration"
              className="absolute top-4 right-4 p-1.5 rounded-lg opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="text-center mb-4">
              <div className="text-4xl mb-2">🎉</div>
              <h2 className="text-xl font-bold">New Milestone Unlocked!</h2>
            </div>
            <div className="space-y-2.5 mb-5">
              {pendingCelebrations.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border"
                  style={{
                    background: "var(--accent-soft)",
                    borderColor: "var(--border-color)",
                  }}
                >
                  <div className="font-bold text-sm">{item.title}</div>
                  <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                    {item.subtitle}
                  </div>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={dismissCelebrations}
              className="btn-primary w-full py-2.5 text-sm"
            >
              Awesome!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
