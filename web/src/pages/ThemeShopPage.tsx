import { useEffect, useState } from "react";
import {
  Check,
  Coins,
  Flame,
  Lock,
  Palette,
  Shuffle,
  Sparkles,
  SunMedium,
  Wand2,
} from "lucide-react";
import { THEME_CATALOG, getThemeMetadata } from "../domain/themes";
import { useAppData } from "../store/AppDataContext";
import {
  ALL_STYLES,
  type AmbientIntensity,
  type ThemeId,
  type UiStyleId,
} from "../types/models";

const AMBIENT_OPTIONS: readonly { id: AmbientIntensity; label: string }[] = [
  { id: "off", label: "Off" },
  { id: "subtle", label: "Subtle" },
  { id: "vibrant", label: "Vibrant" },
];

export function ThemeShopPage() {
  const {
    selectedUser,
    preferences,
    coinBalances,
    userUnlockedThemes,
    setLivePreview,
    equipTheme,
    purchaseTheme,
    updatePreferences,
  } = useAppData();

  const activeUser = selectedUser ?? "Fer";
  const savedPref = preferences[activeUser];
  const balance = coinBalances[activeUser];

  const [previewTheme, setPreviewTheme] = useState<ThemeId>(savedPref.theme);
  const [previewStyle, setPreviewStyle] = useState<UiStyleId>(savedPref.uiStyle);

  useEffect(() => {
    setLivePreview(previewTheme, previewStyle);
  }, [previewTheme, previewStyle, setLivePreview]);

  useEffect(() => {
    return () => setLivePreview(null, null);
  }, [setLivePreview]);

  const selectedMeta = getThemeMetadata(previewTheme);
  const isOwned = userUnlockedThemes.includes(previewTheme);
  const isEquipped =
    savedPref.theme === previewTheme && savedPref.uiStyle === previewStyle;
  const canAfford = balance >= selectedMeta.price;

  const handleSurpriseMe = () => {
    const others = THEME_CATALOG.filter((t) => t.id !== previewTheme);
    const nextTheme = others[Math.floor(Math.random() * others.length)] ?? THEME_CATALOG[0]!;
    const nextStyle = ALL_STYLES[Math.floor(Math.random() * ALL_STYLES.length)]!;
    setPreviewTheme(nextTheme.id);
    setPreviewStyle(nextStyle);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Palette className="w-7 h-7" style={{ color: "var(--accent)" }} />
            Theme Boutique & Studio
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            Test any of the 8 palettes × 3 morphism styles live across real components before equipping.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleSurpriseMe}
            className="surface-card px-3.5 py-2.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" style={{ color: "var(--accent)" }} />
            Surprise Me
          </button>
          <div className="surface-card px-4 py-2.5 flex items-center gap-2">
            <Coins className="w-4 h-4" style={{ color: "var(--accent)" }} />
            <span className="font-mono-num text-sm font-bold">{balance} Coins</span>
          </div>
        </div>
      </div>

      {/* Studio Control Deck + Live Component Playground */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="surface-card p-5 sm:p-6 lg:col-span-7 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="text-4xl">{selectedMeta.icon}</span>
              <div>
                <h2 className="text-xl font-bold leading-tight">{selectedMeta.id}</h2>
                <p className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                  {selectedMeta.desc}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <span className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>
                Morphism:
              </span>
              {ALL_STYLES.map((style) => (
                <button
                  key={style}
                  type="button"
                  onClick={() => setPreviewStyle(style)}
                  className="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all"
                  style={
                    previewStyle === style
                      ? { background: "var(--button-bg)", color: "var(--button-text)" }
                      : { background: "var(--accent-soft)", color: "var(--text-primary)" }
                  }
                >
                  {style}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className="text-xs font-bold flex items-center gap-1"
                style={{ color: "var(--text-muted)" }}
              >
                <SunMedium className="w-3.5 h-3.5" /> Ambient Glow:
              </span>
              {AMBIENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => void updatePreferences({ ambientIntensity: opt.id })}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer"
                  style={
                    savedPref.ambientIntensity === opt.id
                      ? { background: "var(--button-bg)", color: "var(--button-text)" }
                      : { background: "var(--accent-soft)", color: "var(--text-primary)" }
                  }
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 pt-3 border-t" style={{ borderColor: "var(--border-color)" }}>
            {isEquipped ? (
              <div
                className="px-4 py-2.5 rounded-xl text-sm font-bold flex items-center gap-2"
                style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
              >
                <Check className="w-4 h-4" />
                Currently Equipped
              </div>
            ) : isOwned ? (
              <button
                type="button"
                onClick={() => void equipTheme(previewTheme, previewStyle)}
                className="btn-primary px-5 py-2.5 text-sm flex items-center gap-2"
              >
                <Wand2 className="w-4 h-4" />
                Equip {selectedMeta.shortName} ({previewStyle})
              </button>
            ) : (
              <button
                type="button"
                disabled={!canAfford}
                onClick={() => void purchaseTheme(previewTheme, previewStyle)}
                className="btn-primary px-5 py-2.5 text-sm flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Unlock for {selectedMeta.price} 🪙
              </button>
            )}
          </div>
        </div>

        {/* Live Mini-App Preview Showcase */}
        <div className="surface-card p-5 lg:col-span-5 space-y-3.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span style={{ color: "var(--text-muted)" }}>LIVE COMPONENT SPECIMEN</span>
            <span
              className="px-2 py-0.5 rounded-full font-mono-num"
              style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
            >
              {previewStyle}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="surface-card p-3.5">
              <div className="text-[11px] font-bold" style={{ color: "var(--text-muted)" }}>
                Active Streak
              </div>
              <div
                className="font-mono-num text-xl font-extrabold flex items-center gap-1 mt-1"
                style={{ color: "var(--accent)" }}
              >
                <Flame className="w-4 h-4" /> 14d
              </div>
            </div>
            <div className="surface-card p-3.5">
              <div className="text-[11px] font-bold" style={{ color: "var(--text-muted)" }}>
                Daily Fuel
              </div>
              <div className="font-mono-num text-xl font-extrabold mt-1">285 mg</div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-[11px] font-bold">
              <span>Espresso Mastery</span>
              <span className="font-mono-num" style={{ color: "var(--accent)" }}>
                72%
              </span>
            </div>
            <div className="h-2.5 rounded-full overflow-hidden" style={{ background: "var(--border-color)" }}>
              <div className="h-full rounded-full w-[72%]" style={{ background: "var(--accent)" }} />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="passport-stamp px-3 py-1.5 rounded-xl text-xs font-bold" style={{ borderColor: "var(--border-color)" }}>
              🇫🇷 Paris · 42 ☕
            </div>
            <span className="btn-primary px-3.5 py-1.5 text-xs pointer-events-none">
              Primary CTA
            </span>
          </div>
        </div>
      </div>

      {/* 8-Theme Interactive Palette Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {THEME_CATALOG.map((theme) => {
          const owned = userUnlockedThemes.includes(theme.id);
          const selected = previewTheme === theme.id;
          const equipped = savedPref.theme === theme.id;

          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => setPreviewTheme(theme.id)}
              className="surface-card p-5 text-left cursor-pointer flex flex-col justify-between hover:-translate-y-0.5"
              style={{
                outline: selected ? "2.5px solid var(--accent)" : "none",
                outlineOffset: "2px",
              }}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-2xl">{theme.icon}</span>
                  {equipped ? (
                    <span
                      className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full"
                      style={{ background: "var(--button-bg)", color: "var(--button-text)" }}
                    >
                      Active
                    </span>
                  ) : owned ? (
                    <span
                      className="text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full"
                      style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
                    >
                      Owned
                    </span>
                  ) : (
                    <span
                      className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1"
                      style={{ background: "var(--accent-soft)", color: "var(--text-primary)" }}
                    >
                      <Lock className="w-3 h-3" />
                      {theme.price}
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold leading-snug">{theme.shortName}</h3>
                <p className="text-xs mt-1 line-clamp-2" style={{ color: "var(--text-muted)" }}>
                  {theme.desc}
                </p>
              </div>

              <div
                className="flex items-center gap-2 mt-4 pt-3 border-t"
                style={{ borderColor: "var(--border-color)" }}
              >
                {theme.swatch.map((hex, i) => (
                  <span
                    key={i}
                    className="w-6 h-6 rounded-full border border-black/15 shadow-inner"
                    style={{ background: hex }}
                  />
                ))}
                <span className="ml-auto text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
                  {theme.isDark ? "Dark" : "Light"}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
