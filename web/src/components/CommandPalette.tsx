import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X } from "lucide-react";
import { DRINKS } from "../domain/caffeine";
import { THEME_CATALOG } from "../domain/themes";
import { useAppData } from "../store/AppDataContext";
import { USERS } from "../types/models";

interface CommandItem {
  readonly id: string;
  readonly group: "Navigate" | "Quick Log" | "Switch Theme" | "Switch Explorer";
  readonly label: string;
  readonly hint: string;
  readonly run: () => void;
}

interface CommandPaletteProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

export function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const {
    selectedUser,
    preferences,
    userUnlockedThemes,
    activeStyle,
    logDrink,
    equipTheme,
    setSelectedUser,
  } = useAppData();

  const [query, setQuery] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<readonly CommandItem[]>(() => {
    const activeUser = selectedUser ?? "Fer";
    const pref = preferences[activeUser];
    const list: CommandItem[] = [
      { id: "nav-home", group: "Navigate", label: "Go to Home", hint: "/", run: () => navigate("/") },
      { id: "nav-graphs", group: "Navigate", label: "Go to Analytics Studio", hint: "/graphs", run: () => navigate("/graphs") },
      { id: "nav-trophies", group: "Navigate", label: "Go to Trophy Room", hint: "/trophies", run: () => navigate("/trophies") },
      { id: "nav-cafes", group: "Navigate", label: "Go to Reviewed Cafés Guide", hint: "/cafes", run: () => navigate("/cafes") },
      { id: "nav-world", group: "Navigate", label: "Go to World Explorer Map", hint: "/world", run: () => navigate("/world") },
      { id: "nav-wrapped", group: "Navigate", label: "Open Coffee Wrapped Story", hint: "/wrapped", run: () => navigate("/wrapped") },
      { id: "nav-duel", group: "Navigate", label: "Open Brew DNA & Crew Duel", hint: "/graphs?tab=duel", run: () => navigate("/graphs?tab=duel") },
      { id: "nav-themes", group: "Navigate", label: "Go to Theme Boutique", hint: "/themes", run: () => navigate("/themes") },
      { id: "nav-arcade", group: "Navigate", label: "Go to Coffee Arcade", hint: "/arcade", run: () => navigate("/arcade") },
      { id: "nav-settings", group: "Navigate", label: "Go to Settings", hint: "/settings", run: () => navigate("/settings") },
    ];

    for (const drink of DRINKS) {
      list.push({
        id: `log-${drink.id}`,
        group: "Quick Log",
        label: `Log ${drink.emoji} ${drink.name}`,
        hint: `+${drink.caffeineMg}mg · ${pref.defaultCity}`,
        run: () => void logDrink(drink.id, pref.defaultCountry, pref.defaultCity),
      });
    }

    for (const theme of THEME_CATALOG) {
      if (!userUnlockedThemes.includes(theme.id)) continue;
      list.push({
        id: `theme-${theme.id}`,
        group: "Switch Theme",
        label: `Theme: ${theme.icon} ${theme.shortName}`,
        hint: theme.isDark ? "Dark" : "Light",
        run: () => void equipTheme(theme.id, activeStyle),
      });
    }

    for (const u of USERS) {
      if (u === selectedUser) continue;
      list.push({
        id: `user-${u}`,
        group: "Switch Explorer",
        label: `Switch to ${preferences[u].emoji} ${u}`,
        hint: preferences[u].defaultCity,
        run: () => setSelectedUser(u),
      });
    }

    return list;
  }, [selectedUser, preferences, userUnlockedThemes, activeStyle, navigate, logDrink, equipTheme, setSelectedUser]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        it.group.toLowerCase().includes(q) ||
        it.hint.toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (!open) return null;

  const execute = (item: CommandItem) => {
    onClose();
    item.run();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-black/50 backdrop-blur-sm p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="surface-card w-full max-w-lg overflow-hidden shadow-2xl"
        style={{ background: "var(--surface-elevated)" }}
      >
        <div
          className="flex items-center gap-2.5 px-4 py-3 border-b"
          style={{ borderColor: "var(--border-color)" }}
        >
          <Search className="w-4 h-4 shrink-0 opacity-60" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                onClose();
              } else if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIdx((i) => Math.max(0, i - 1));
              } else if (e.key === "Enter" && filtered[activeIdx]) {
                e.preventDefault();
                execute(filtered[activeIdx]!);
              }
            }}
            placeholder="Jump to page, log a drink, switch theme..."
            className="flex-1 bg-transparent outline-none text-sm font-semibold"
            style={{ color: "var(--text-primary)" }}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="p-1 rounded-lg opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-2 space-y-0.5">
          {filtered.length === 0 ? (
            <div className="py-8 text-center text-xs" style={{ color: "var(--text-muted)" }}>
              No matching commands.
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => execute(item)}
                className="w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-left text-sm font-semibold cursor-pointer transition-colors"
                style={
                  idx === activeIdx
                    ? { background: "var(--button-bg)", color: "var(--button-text)" }
                    : { color: "var(--text-primary)" }
                }
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[10px] uppercase tracking-wider opacity-70 w-24 shrink-0">
                    {item.group}
                  </span>
                  <span className="truncate">{item.label}</span>
                </div>
                <span className="font-mono-num text-[11px] opacity-75 shrink-0 ml-2">
                  {item.hint}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
