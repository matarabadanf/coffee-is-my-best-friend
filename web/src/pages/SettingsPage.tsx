import { useEffect, useMemo, useState } from "react";
import { Activity, MapPin, Palette, Save, Settings, Shield, User } from "lucide-react";
import { LocationPicker } from "../components/LocationPicker";
import { getEarnedTitles } from "../domain/gamification";
import { getCountryInfo } from "../domain/world";
import { useAppData } from "../store/AppDataContext";
import {
  ALL_STYLES,
  type AmbientIntensity,
  type ThemeId,
  type UiStyleId,
} from "../types/models";

export function SettingsPage() {
  const {
    selectedUser,
    preferences,
    gamification,
    userUnlockedThemes,
    updatePreferences,
  } = useAppData();

  const activeUser = selectedUser ?? "Fer";
  const pref = preferences[activeUser];

  const [emoji, setEmoji] = useState(pref.emoji);
  const [title, setTitle] = useState(pref.title);
  const [theme, setTheme] = useState<ThemeId>(pref.theme);
  const [uiStyle, setUiStyle] = useState<UiStyleId>(pref.uiStyle);
  const [ambientIntensity, setAmbientIntensity] = useState<AmbientIntensity>(pref.ambientIntensity);
  const [defaultCountry, setDefaultCountry] = useState(pref.defaultCountry);
  const [defaultCity, setDefaultCity] = useState(pref.defaultCity);
  const [shareLiveLocation, setShareLiveLocation] = useState(pref.shareLiveLocation);
  const [dailyCaffeineLimitMg, setDailyCaffeineLimitMg] = useState(pref.dailyCaffeineLimitMg);
  const [sleepThresholdMg, setSleepThresholdMg] = useState(pref.sleepThresholdMg);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setEmoji(pref.emoji);
    setTitle(pref.title);
    setTheme(pref.theme);
    setUiStyle(pref.uiStyle);
    setAmbientIntensity(pref.ambientIntensity);
    setDefaultCountry(pref.defaultCountry);
    setDefaultCity(pref.defaultCity);
    setShareLiveLocation(pref.shareLiveLocation);
    setDailyCaffeineLimitMg(pref.dailyCaffeineLimitMg);
    setSleepThresholdMg(pref.sleepThresholdMg);
  }, [pref]);

  const earnedTitles = useMemo(
    () => getEarnedTitles(activeUser, gamification),
    [activeUser, gamification]
  );

  const countryInfo = useMemo(() => getCountryInfo(defaultCountry), [defaultCountry]);

  const handleSave = async () => {
    await updatePreferences({
      emoji: emoji.trim() || "☕",
      title,
      theme,
      uiStyle,
      ambientIntensity,
      defaultCountry,
      defaultCity: defaultCity.trim() || countryInfo.capital || "Madrid",
      shareLiveLocation,
      dailyCaffeineLimitMg,
      sleepThresholdMg,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <Settings className="w-7 h-7" style={{ color: "var(--accent)" }} />
          Profile & Preferences
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
          Tune your identity, caffeine thresholds, home base, privacy, and theme aesthetic.
        </p>
      </div>

      {/* Appearance */}
      <section className="surface-card p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2">
          <Palette className="w-4 h-4" style={{ color: "var(--accent)" }} />
          Appearance
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1" style={{ color: "var(--text-muted)" }}>
              Equipped Theme
            </label>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value as ThemeId)}
              className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold border cursor-pointer"
              style={{
                background: "var(--input-bg)",
                borderColor: "var(--border-color)",
                color: "var(--text-primary)",
              }}
            >
              {userUnlockedThemes.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1" style={{ color: "var(--text-muted)" }}>
              Morphism Style
            </label>
            <select
              value={uiStyle}
              onChange={(e) => setUiStyle(e.target.value as UiStyleId)}
              className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold border cursor-pointer"
              style={{
                background: "var(--input-bg)",
                borderColor: "var(--border-color)",
                color: "var(--text-primary)",
              }}
            >
              {ALL_STYLES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1" style={{ color: "var(--text-muted)" }}>
              Ambient Glow
            </label>
            <select
              value={ambientIntensity}
              onChange={(e) => setAmbientIntensity(e.target.value as AmbientIntensity)}
              className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold border cursor-pointer"
              style={{
                background: "var(--input-bg)",
                borderColor: "var(--border-color)",
                color: "var(--text-primary)",
              }}
            >
              <option value="off">Off</option>
              <option value="subtle">Subtle</option>
              <option value="vibrant">Vibrant</option>
            </select>
          </div>
        </div>
      </section>

      {/* Personal Caffeine Calibration */}
      <section className="surface-card p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2">
          <Activity className="w-4 h-4" style={{ color: "var(--accent)" }} />
          Caffeine Calibration
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <div className="flex justify-between text-xs font-bold mb-1.5">
              <span style={{ color: "var(--text-muted)" }}>Daily Fuel Target</span>
              <span className="font-mono-num" style={{ color: "var(--accent)" }}>
                {dailyCaffeineLimitMg} mg
              </span>
            </div>
            <input
              type="range"
              min={150}
              max={600}
              step={25}
              value={dailyCaffeineLimitMg}
              onChange={(e) => setDailyCaffeineLimitMg(Number(e.target.value))}
              className="w-full accent-current cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono-num opacity-60 mt-0.5">
              <span>150mg (Light)</span>
              <span>400mg (FDA)</span>
              <span>600mg (Beast)</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-bold mb-1.5">
              <span style={{ color: "var(--text-muted)" }}>Sleep-Ready Cutoff</span>
              <span className="font-mono-num" style={{ color: "var(--accent)" }}>
                &lt; {sleepThresholdMg} mg
              </span>
            </div>
            <input
              type="range"
              min={25}
              max={100}
              step={5}
              value={sleepThresholdMg}
              onChange={(e) => setSleepThresholdMg(Number(e.target.value))}
              className="w-full accent-current cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono-num opacity-60 mt-0.5">
              <span>25mg (Sensitive)</span>
              <span>50mg (Standard)</span>
              <span>100mg (Iron Sleeper)</span>
            </div>
          </div>
        </div>
      </section>

      {/* Profile & Badges */}
      <section className="surface-card p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2">
          <User className="w-4 h-4" style={{ color: "var(--accent)" }} />
          Profile & Title
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold mb-1" style={{ color: "var(--text-muted)" }}>
              Avatar Emoji
            </label>
            <input
              type="text"
              maxLength={4}
              value={emoji}
              onChange={(e) => setEmoji(e.target.value)}
              className="w-full rounded-xl px-3 py-2.5 text-lg text-center border"
              style={{
                background: "var(--input-bg)",
                borderColor: "var(--border-color)",
                color: "var(--text-primary)",
              }}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-bold mb-1" style={{ color: "var(--text-muted)" }}>
              Displayed Title
            </label>
            <select
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl px-3 py-2.5 text-sm font-semibold border cursor-pointer"
              style={{
                background: "var(--input-bg)",
                borderColor: "var(--border-color)",
                color: "var(--text-primary)",
              }}
            >
              <option value="">Auto (Highest Earned Title)</option>
              {earnedTitles.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Home Base & Privacy */}
      <section className="surface-card p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold flex items-center gap-2">
          <MapPin className="w-4 h-4" style={{ color: "var(--accent)" }} />
          Home Base &amp; Privacy
        </h2>
        <LocationPicker
          countryCode={defaultCountry}
          cityName={defaultCity}
          allowPlane={false}
          onChange={(nextCc, nextCity) => {
            setDefaultCountry(nextCc);
            setDefaultCity(nextCity);
          }}
        />

        <label className="flex items-center gap-3 pt-2 cursor-pointer">
          <input
            type="checkbox"
            checked={shareLiveLocation}
            onChange={(e) => setShareLiveLocation(e.target.checked)}
            className="w-4 h-4 accent-current cursor-pointer"
          />
          <span className="text-sm font-semibold flex items-center gap-1.5">
            <Shield className="w-4 h-4" style={{ color: "var(--accent)" }} />
            Show my city & country in the live crew activity feed
          </span>
        </label>
      </section>

      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => void handleSave()}
          className="btn-primary px-6 py-3 text-sm flex items-center gap-2"
        >
          <Save className="w-4 h-4" />
          Save Preferences
        </button>
        {savedNotice && (
          <span className="text-sm font-bold" style={{ color: "var(--accent)" }}>
            Saved!
          </span>
        )}
      </div>
    </div>
  );
}
