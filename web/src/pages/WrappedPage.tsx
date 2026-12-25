import { useEffect, useMemo, useState } from "react";
import confetti from "canvas-confetti";
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Copy,
  Download,
  Flame,
  Gift,
  Globe2,
  Heart,
  Receipt,
  Sparkles,
  Tag,
  Trophy,
} from "lucide-react";
import {
  BrewBlanket,
  COFFEE_BLANKET_COLORS,
  TEA_BLANKET_COLORS,
} from "../components/BrewBlanket";
import {
  computeBrewBlankets,
  getAvailableYears,
  type BlanketDayCell,
} from "../domain/analytics";
import {
  buildWhatsAppRecapText,
  computeWrappedReport,
  type CoffeeWrappedReport,
} from "../domain/wrapped";
import { useAppData } from "../store/AppDataContext";
import { USERS, type UserId } from "../types/models";

const SLIDE_META = [
  { label: "The Big Pour", bg: "linear-gradient(135deg, #431407 0%, #9A3412 52%, #D97706 100%)" },
  { label: "Archetype", bg: "" }, // uses dynamic archetype gradient
  { label: "Unhinged Clock", bg: "linear-gradient(135deg, #0F172A 0%, #312E81 55%, #6D28D9 100%)" },
  { label: "Chaos & Survival", bg: "linear-gradient(135deg, #450A0A 0%, #991B1B 55%, #EA580C 100%)" },
  { label: "Wallet Roast", bg: "linear-gradient(135deg, #052E16 0%, #166534 55%, #0D9488 100%)" },
  { label: "World Passport", bg: "linear-gradient(135deg, #082F49 0%, #0369A1 55%, #2563EB 100%)" },
  { label: "Crew Oscars", bg: "linear-gradient(135deg, #451A03 0%, #B45309 52%, #CA8A04 100%)" },
  { label: "Crew Chemistry", bg: "linear-gradient(135deg, #500724 0%, #9D174D 55%, #DB2777 100%)" },
  { label: "Barista DNA", bg: "linear-gradient(135deg, #2E1065 0%, #6B21A8 55%, #9333EA 100%)" },
  { label: "Brew Blankets", bg: "linear-gradient(135deg, #1C130D 0%, #3A2518 52%, #1B3322 100%)" },
  { label: "Poster Finale", bg: "linear-gradient(135deg, #100A06 0%, #2B1810 55%, #160D08 100%)" },
] as const;

const SLIDE_COUNT = SLIDE_META.length;

function downloadWrappedPosterPng(
  report: CoffeeWrappedReport,
  emoji: string,
  blanketCells: readonly BlanketDayCell[]
): void {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
  grad.addColorStop(0, "#120A06");
  grad.addColorStop(0.5, "#2C180E");
  grad.addColorStop(1, "#0B0604");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1350);

  const glow = ctx.createRadialGradient(840, 210, 40, 840, 210, 440);
  glow.addColorStop(0, "rgba(245, 158, 11, 0.34)");
  glow.addColorStop(1, "rgba(245, 158, 11, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1350);

  ctx.fillStyle = "#FDE68A";
  ctx.font = "700 26px sans-serif";
  ctx.fillText(`COFFEE WRAPPED · ${report.scopeLabel.toUpperCase()}`, 76, 98);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 66px sans-serif";
  ctx.fillText(`${emoji} ${report.userName}`, 76, 182);

  ctx.fillStyle = "#FFA87D";
  ctx.font = "700 36px sans-serif";
  ctx.fillText(`${report.archetype.emoji} ${report.archetype.name}`, 76, 246);

  ctx.fillStyle = "rgba(255,255,255,0.74)";
  ctx.font = "italic 500 24px sans-serif";
  ctx.fillText(`"${report.archetype.diagnosis}"`, 76, 294);

  const cards: readonly [string, string, string][] = [
    ["TOTAL POURS", `${report.totalDrinks} cups`, `${report.litersBrewed} L · ${report.beansSacrificed.toLocaleString()} beans`],
    ["WALLET ROAST", `€${report.estimatedSpendEur.toFixed(0)}`, `= ${report.croissantsEquivalent} croissants 🥐`],
    ["CHAOS ENERGY", `${report.caffeineGrams}g caff.`, `Launches ${report.squirrelsOrbited.toLocaleString()} squirrels`],
    ["UNHINGED CLOCK", `${report.earliestPourTime} – ${report.latestPourTime}`, `Peak: ${report.peakHourLabel} · ${report.favoriteWeekday}s`],
    ["ENDURANCE", `${report.longestStreakDays}d streak`, `Record day: ${report.recordDayCount} cups (${report.recordDayMg}mg)`],
    ["WORLD PASSPORT", `${report.totalDistanceKm.toLocaleString()} km`, `${report.uniqueCountries} countries · ${report.uniqueCities} cities`],
  ];

  cards.forEach(([label, val, sub], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 76 + col * 484;
    const y = 350 + row * 245;
    const w = 444;
    const h = 212;

    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 26);
    ctx.fill();

    ctx.strokeStyle = "rgba(255, 210, 180, 0.22)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = "#FDE68A";
    ctx.font = "700 21px sans-serif";
    ctx.fillText(label, x + 30, y + 50);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 44px sans-serif";
    ctx.fillText(val, x + 30, y + 120);

    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.font = "600 21px sans-serif";
    ctx.fillText(sub, x + 30, y + 170);
  });

  // Woven Yearly Coffee & Tea Blanket Ribbons on the Poster!
  if (blanketCells.length > 0) {
    const stripX = 76;
    const stripW = 928;
    const cellW = stripW / blanketCells.length;
    blanketCells.forEach((cell, i) => {
      ctx.fillStyle =
        cell.coffeeLevel === 0 ? "rgba(255,255,255,0.08)" : COFFEE_BLANKET_COLORS[cell.coffeeLevel];
      ctx.fillRect(stripX + i * cellW, 1086, Math.ceil(cellW), 18);

      ctx.fillStyle =
        cell.teaLevel === 0 ? "rgba(255,255,255,0.08)" : TEA_BLANKET_COLORS[cell.teaLevel];
      ctx.fillRect(stripX + i * cellW, 1108, Math.ceil(cellW), 14);
    });
  }

  // Awards strip
  const awardsText =
    report.mySuperlatives.length > 0
      ? `AWARDS WON: ${report.mySuperlatives.map((a) => `${a.emoji} ${a.title}`).join("  ·  ")}`
      : `CREW RANK #${report.crewRank} OF 3 · ${report.crewSharePct}% OF CREW CAFFEINE`;
  ctx.fillStyle = "#FDE68A";
  ctx.font = "700 22px sans-serif";
  ctx.fillText(awardsText.slice(0, 74), 76, 1166);

  ctx.fillStyle = "rgba(255,255,255,0.62)";
  ctx.font = "600 23px sans-serif";
  const twinLine = report.coffeeTwinUser
    ? `Coffee Twin: ${report.coffeeTwinUser} (${report.coffeeTwinCount} synced pours)  ·  ${report.loyaltyLabel}`
    : report.loyaltyLabel;
  ctx.fillText(twinLine, 76, 1218);

  ctx.fillStyle = "#FFA87D";
  ctx.font = "700 24px sans-serif";
  ctx.fillText("coffee-is-my-best-friend · Crafted with ☕", 76, 1278);

  const link = document.createElement("a");
  link.download = `coffee-wrapped-${report.userName.toLowerCase()}-${report.scopeLabel.toLowerCase().replace(/\s+/g, "-")}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}

export function WrappedPage() {
  const { selectedUser, clicks, preferences } = useAppData();
  const [targetUser, setTargetUser] = useState<UserId>(selectedUser ?? "Fer");
  const availableYears = useMemo(() => getAvailableYears(clicks, Date.now()), [clicks]);
  const [scope, setScope] = useState<number | "all">(availableYears[0] ?? "all");
  const [slide, setSlide] = useState(0);
  const [copied, setCopied] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);

  useEffect(() => {
    if (selectedUser) setTargetUser(selectedUser);
  }, [selectedUser]);

  const report = useMemo(
    () => computeWrappedReport(clicks, preferences, targetUser, scope),
    [clicks, preferences, targetUser, scope]
  );

  const blanketYear = scope === "all" ? availableYears[0] ?? new Date().getFullYear() : scope;
  const yearlyBlanketCells = useMemo(
    () => computeBrewBlankets(clicks, targetUser, { mode: "year", year: blanketYear }),
    [clicks, targetUser, blanketYear]
  );

  // Keyboard arrow navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") setSlide((s) => Math.min(SLIDE_COUNT - 1, s + 1));
      else if (e.key === "ArrowLeft") setSlide((s) => Math.max(0, s - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Subtle celebratory confetti on the Poster Finale slide
  useEffect(() => {
    if (slide !== SLIDE_COUNT - 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    void confetti({
      particleCount: 55,
      spread: 75,
      origin: { y: 0.65 },
      colors: ["#FDE047", "#FFA87D", "#38BDF8", "#A855F7"],
    });
  }, [slide]);

  const userPref = preferences[targetUser];
  const slideBg = slide === 1 ? report.archetype.gradient : SLIDE_META[slide]!.bg;

  const handleCopyRecap = async () => {
    const text = buildWhatsAppRecapText(report, userPref.emoji);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      // fallback ignored
    }
  };

  const elementalBreakdown = [
    { label: "Hot Coffee ☕", count: report.hotCoffees, color: "#F59E0B" },
    { label: "Iced Coffee 🧊", count: report.icedCoffees, color: "#38BDF8" },
    { label: "Hot Tea 🍵", count: report.hotTeas, color: "#4ADE80" },
    { label: "Iced Tea 🧋", count: report.icedTeas, color: "#2DD4BF" },
  ];
  const maxElem = Math.max(1, ...elementalBreakdown.map((e) => e.count));

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Header + Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
            <Gift className="w-7 h-7" style={{ color: "var(--accent)" }} />
            Coffee Wrapped
          </h1>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            11 slides of unhinged stats, wallet roasts, yearly brew blankets, crew Oscars &amp; shareable posters.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1">
            {USERS.map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => {
                  setTargetUser(u);
                  setSlide(0);
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                style={
                  targetUser === u
                    ? { background: "var(--button-bg)", color: "var(--button-text)" }
                    : { background: "var(--accent-soft)", color: "var(--text-primary)" }
                }
              >
                {preferences[u].emoji} {u}
              </button>
            ))}
          </div>

          <select
            value={String(scope)}
            onChange={(e) => {
              const v = e.target.value;
              setScope(v === "all" ? "all" : Number(v));
              setSlide(0);
            }}
            className="rounded-xl px-3 py-1.5 text-xs font-mono-num font-bold border cursor-pointer"
            style={{
              background: "var(--input-bg)",
              borderColor: "var(--border-color)",
              color: "var(--text-primary)",
            }}
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
            <option value="all">All Time</option>
          </select>

          {slide !== SLIDE_COUNT - 1 && (
            <button
              type="button"
              onClick={() => setSlide(SLIDE_COUNT - 1)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
              style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
            >
              Skip to Poster
            </button>
          )}
        </div>
      </div>

      {/* Main 10-Slide Story Deck (supports touch swipe left/right on phones!) */}
      <div
        onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          if (touchStartX === null) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX;
          const dx = endX - touchStartX;
          setTouchStartX(null);
          if (dx < -45) setSlide((s) => Math.min(SLIDE_COUNT - 1, s + 1));
          else if (dx > 45) setSlide((s) => Math.max(0, s - 1));
        }}
        className="rounded-3xl p-5 sm:p-10 text-white shadow-2xl relative overflow-hidden min-h-[470px] sm:min-h-[520px] flex flex-col justify-between transition-all duration-500 touch-pan-y"
        style={{ background: slideBg }}
      >
        {/* Top 11 Progress Bars */}
        <div className="space-y-2 relative z-10">
          <div className="grid grid-cols-11 gap-1">
            {SLIDE_META.map((meta, i) => (
              <button
                key={meta.label}
                type="button"
                onClick={() => setSlide(i)}
                title={`${i + 1}. ${meta.label}`}
                aria-label={`Slide ${i + 1}: ${meta.label}`}
                className="h-1.5 rounded-full cursor-pointer transition-all"
                style={{
                  background: i <= slide ? "rgba(255,255,255,0.96)" : "rgba(255,255,255,0.26)",
                }}
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest opacity-80">
            <span>
              {userPref.emoji} {report.userName} · {report.scopeLabel}
            </span>
            <span>{SLIDE_META[slide]!.label}</span>
          </div>
        </div>

        {/* Animated Slide Body */}
        <div key={`${targetUser}-${scope}-${slide}`} className="animate-wrapped-slide my-auto py-7 relative z-10">
          {/* SLIDE 1: THE BIG POUR */}
          {slide === 0 && (
            <div className="text-center space-y-4">
              <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-extrabold bg-white/15 px-3.5 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5" />
                The Big Pour
              </div>
              <div className="text-6xl sm:text-7xl font-mono-num font-extrabold tracking-tight">
                {report.totalDrinks}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold">
                cups poured ({report.litersBrewed} liters of liquid ambition)
              </h2>
              <p className="text-sm sm:text-base text-white/90 max-w-xl mx-auto">
                Stacked cup-on-cup, your mugs reach <strong>{report.stackedMeters}m</strong> —{" "}
                {report.heightComparison}.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 max-w-2xl mx-auto pt-2">
                <div className="bg-black/25 backdrop-blur-sm rounded-2xl p-4">
                  <div className="font-mono-num text-2xl font-extrabold">
                    {report.beansSacrificed.toLocaleString()}
                  </div>
                  <div className="text-xs opacity-85 font-semibold mt-0.5">
                    ☕ Coffee beans sacrificed
                  </div>
                </div>
                <div className="bg-black/25 backdrop-blur-sm rounded-2xl p-4">
                  <div className="font-mono-num text-2xl font-extrabold">
                    {report.bathtubsFilled}
                  </div>
                  <div className="text-xs opacity-85 font-semibold mt-0.5">
                    🛁 Full bathtubs of brew
                  </div>
                </div>
                <div className="bg-black/25 backdrop-blur-sm rounded-2xl p-4">
                  <div className="font-mono-num text-2xl font-extrabold">
                    {report.activeDays}
                  </div>
                  <div className="text-xs opacity-85 font-semibold mt-0.5">
                    📅 Caffeinated days
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 2: BREW ARCHETYPE & DIAGNOSIS */}
          {slide === 1 && (
            <div className="text-center space-y-4">
              <div className="text-xs uppercase tracking-widest font-extrabold opacity-80">
                Official Barista Diagnosis
              </div>
              <div className="text-7xl">{report.archetype.emoji}</div>
              <h2 className="text-3xl sm:text-4xl font-extrabold">{report.archetype.name}</h2>
              <p className="text-base text-white/90 max-w-md mx-auto">
                {report.archetype.tagline}
              </p>
              <div className="max-w-lg mx-auto bg-black/25 backdrop-blur-sm rounded-2xl p-4 text-sm italic font-semibold">
                “{report.archetype.diagnosis}”
              </div>
              <div className="flex flex-wrap justify-center gap-2 text-xs font-bold pt-1">
                <span className="bg-white/15 px-3.5 py-1.5 rounded-full">
                  Signature: {report.signatureDrinkEmoji} {report.signatureDrinkName}
                </span>
                <span className="bg-white/15 px-3.5 py-1.5 rounded-full">
                  {report.loyaltyLabel}
                </span>
              </div>
            </div>
          )}

          {/* SLIDE 3: THE UNHINGED CLOCK */}
          {slide === 2 && (
            <div className="text-center space-y-5">
              <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-extrabold opacity-85">
                <Clock className="w-4 h-4" /> Circadian Confessions
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                Peak power hits at <span className="font-mono-num underline">{report.peakHourLabel}</span> on{" "}
                <span>{report.favoriteWeekday}s</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-2xl mx-auto">
                <div className="bg-black/25 rounded-2xl p-4">
                  <div className="text-[11px] uppercase tracking-wider opacity-75 font-bold">
                    🌅 Earliest Pour
                  </div>
                  <div className="font-mono-num text-3xl font-extrabold mt-1">
                    {report.earliestPourTime}
                  </div>
                  <div className="text-xs opacity-80 mt-1">
                    {report.earliestPourDate || "No morning record"}
                  </div>
                </div>
                <div className="bg-black/25 rounded-2xl p-4">
                  <div className="text-[11px] uppercase tracking-wider opacity-75 font-bold">
                    🦉 Latest Pour
                  </div>
                  <div className="font-mono-num text-3xl font-extrabold mt-1">
                    {report.latestPourTime}
                  </div>
                  <div className="text-xs opacity-80 mt-1">
                    {report.latestPourDate ? "Sleep is optional." : "No late record"}
                  </div>
                </div>
                <div className="bg-black/25 rounded-2xl p-4">
                  <div className="text-[11px] uppercase tracking-wider opacity-75 font-bold">
                    ⚡ Fastest Double-Tap
                  </div>
                  <div className="font-mono-num text-3xl font-extrabold mt-1">
                    {report.fastestGapMinutes !== null ? `${report.fastestGapMinutes}m` : "—"}
                  </div>
                  <div className="text-xs opacity-80 mt-1">
                    {report.fastestGapMinutes !== null
                      ? "Shortest gap between cups"
                      : "Need 2+ pours"}
                  </div>
                </div>
              </div>

              <div className="inline-block bg-white/15 px-4 py-1.5 rounded-full text-xs font-bold">
                {report.weekendPct}% weekend pours ·{" "}
                {report.weekendPct >= 35
                  ? "Certified Weekend Café Wanderer"
                  : "Pure Weekday Productivity Fueler"}
              </div>
            </div>
          )}

          {/* SLIDE 4: CHAOS & SURVIVAL */}
          {slide === 3 && (
            <div className="text-center space-y-5">
              <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-extrabold opacity-85">
                <Flame className="w-4 h-4" /> Endurance & Pure Chaos
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold">
                Enough caffeine to launch{" "}
                <span className="font-mono-num text-amber-300">
                  {report.squirrelsOrbited.toLocaleString()} squirrels
                </span>{" "}
                into orbit 🐿️🚀
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 max-w-2xl mx-auto">
                <div className="bg-black/25 rounded-2xl p-4">
                  <div className="text-[11px] uppercase font-bold opacity-75">🔥 Best Streak</div>
                  <div className="font-mono-num text-3xl font-extrabold mt-1">
                    {report.longestStreakDays}d
                  </div>
                  <div className="text-xs opacity-80 mt-1">Unbroken daily devotion</div>
                </div>
                <div className="bg-black/25 rounded-2xl p-4">
                  <div className="text-[11px] uppercase font-bold opacity-75">💥 Record Day</div>
                  <div className="font-mono-num text-3xl font-extrabold mt-1">
                    {report.recordDayCount} cups
                  </div>
                  <div className="text-xs opacity-80 mt-1">
                    {report.recordDayMg}mg on {report.recordDayDate}
                  </div>
                </div>
                <div className="bg-black/25 rounded-2xl p-4">
                  <div className="text-[11px] uppercase font-bold opacity-75">🏜️ Longest Drought</div>
                  <div className="font-mono-num text-3xl font-extrabold mt-1">
                    {report.longestDroughtDays}d
                  </div>
                  <div className="text-xs opacity-80 mt-1">
                    {report.longestDroughtDays === 0
                      ? "Zero dry days. Legend."
                      : "How did you even survive?"}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 5: THE FINANCIAL CRIME SCENE */}
          {slide === 4 && (
            <div className="text-center space-y-5">
              <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-extrabold opacity-85">
                <Receipt className="w-4 h-4" /> The Wallet Roast
              </div>
              <div className="font-mono-num text-6xl font-extrabold">
                €{report.estimatedSpendEur.toFixed(0)}
              </div>
              <p className="text-sm sm:text-base text-white/90">
                Estimated café damage in {report.scopeLabel}. Instead of caffeine, you could have
                bought:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 max-w-2xl mx-auto">
                <div className="bg-black/25 rounded-2xl p-4">
                  <div className="text-2xl">🥐</div>
                  <div className="font-mono-num text-2xl font-extrabold mt-1">
                    {report.croissantsEquivalent}
                  </div>
                  <div className="text-[11px] opacity-80 font-bold">Butter Croissants</div>
                </div>
                <div className="bg-black/25 rounded-2xl p-4">
                  <div className="text-2xl">✈️</div>
                  <div className="font-mono-num text-2xl font-extrabold mt-1">
                    {report.budgetFlightsEquivalent}
                  </div>
                  <div className="text-[11px] opacity-80 font-bold">Budget Euro Flights</div>
                </div>
                <div className="bg-black/25 rounded-2xl p-4">
                  <div className="text-2xl">🍕</div>
                  <div className="font-mono-num text-2xl font-extrabold mt-1">
                    {report.pizzasEquivalent}
                  </div>
                  <div className="text-[11px] opacity-80 font-bold">Neapolitan Pizzas</div>
                </div>
                <div className="bg-black/25 rounded-2xl p-4">
                  <div className="text-2xl">🥑</div>
                  <div className="font-mono-num text-2xl font-extrabold mt-1">
                    {report.avocadoToastsEquivalent}
                  </div>
                  <div className="text-[11px] opacity-80 font-bold">Avocado Toasts</div>
                </div>
              </div>
              <p className="text-xs italic opacity-80">
                (Just call it a “productivity investment” and move on.)
              </p>
            </div>
          )}

          {/* SLIDE 6: WORLD PASSPORT & JET-LAG */}
          {slide === 5 && (
            <div className="text-center space-y-5">
              <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-extrabold opacity-85">
                <Globe2 className="w-4 h-4" /> Global Jet-Lag Telemetry
              </div>
              <div className="font-mono-num text-5xl sm:text-6xl font-extrabold">
                {report.totalDistanceKm.toLocaleString()} km
              </div>
              <p className="text-sm sm:text-base text-white/90 max-w-lg mx-auto">
                That's <strong>{report.earthCircumferencePct}%</strong> of a full lap around Earth
                across <strong>{report.uniqueCountries} countries</strong> &{" "}
                <strong>{report.uniqueCities} cities</strong>!
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto">
                <div className="bg-black/25 rounded-2xl p-4">
                  <div className="text-[11px] uppercase font-bold opacity-75">
                    🧭 Furthest Cup From Home
                  </div>
                  <div className="text-lg font-extrabold mt-1">{report.furthestCityLabel}</div>
                  <div className="font-mono-num text-xs opacity-80">
                    {report.furthestCityKm.toLocaleString()} km away
                  </div>
                </div>
                <div className="bg-black/25 rounded-2xl p-4">
                  <div className="text-[11px] uppercase font-bold opacity-75">
                    🛫 Longest Single Hop
                  </div>
                  <div className="text-lg font-extrabold mt-1 truncate">
                    {report.longestHopLabel}
                  </div>
                  <div className="font-mono-num text-xs opacity-80">
                    {report.longestHopKm.toLocaleString()} km flight jump
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 7: CREW OSCARS / SUPERLATIVES */}
          {slide === 6 && (
            <div className="space-y-4">
              <div className="text-center">
                <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-extrabold opacity-85">
                  <Award className="w-4 h-4" /> The {report.scopeLabel} Crew Oscars
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">
                  You won {report.mySuperlatives.length} of {report.superlatives.length} crew awards!
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-w-3xl mx-auto">
                {report.superlatives.map((award) => {
                  const isMine = award.winner === targetUser;
                  return (
                    <div
                      key={award.id}
                      className="rounded-2xl p-3.5 border transition-all"
                      style={{
                        background: isMine ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.22)",
                        borderColor: isMine ? "rgba(253,224,71,0.85)" : "rgba(255,255,255,0.12)",
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xl">{award.emoji}</span>
                        {isMine && (
                          <span className="text-[10px] font-extrabold uppercase bg-amber-300 text-black px-2 py-0.5 rounded-full">
                            Yours!
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-extrabold mt-1.5">{award.title}</div>
                      <div className="text-xs font-bold mt-1">
                        {award.winner
                          ? `${preferences[award.winner].emoji} ${award.winner}`
                          : "Unclaimed"}
                      </div>
                      <div className="text-[11px] opacity-80 font-mono-num">{award.statLabel}</div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* SLIDE 8: CREW CHEMISTRY & RIVALRY */}
          {slide === 7 && (
            <div className="text-center space-y-5">
              <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-extrabold opacity-85">
                <Heart className="w-4 h-4" /> Crew Chemistry & Friendly Beef
              </div>
              {report.coffeeTwinUser ? (
                <>
                  <div className="text-5xl">
                    {userPref.emoji} × {preferences[report.coffeeTwinUser].emoji}
                  </div>
                  <h2 className="text-3xl font-extrabold">
                    Coffee Twin: {report.coffeeTwinUser}
                  </h2>
                  <p className="text-sm sm:text-base text-white/90 max-w-md mx-auto">
                    Telepathic brew syncs (within 30 min):{" "}
                    <strong>{report.coffeeTwinCount} shared moments</strong>!
                  </p>
                </>
              ) : (
                <h2 className="text-2xl font-extrabold">Solo Caffeine Maverick</h2>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl mx-auto">
                <div className="bg-black/25 rounded-2xl p-4">
                  <div className="text-[11px] uppercase font-bold opacity-75">🥊 Closest Rival</div>
                  <div className="text-sm font-extrabold mt-1">{report.rival.summaryText}</div>
                </div>
                <div className="bg-black/25 rounded-2xl p-4">
                  <div className="text-[11px] uppercase font-bold opacity-75">
                    🏆 Crew Dominance
                  </div>
                  <div className="font-mono-num text-2xl font-extrabold mt-0.5">
                    #{report.crewRank} of 3 · {report.crewSharePct}%
                  </div>
                  <div className="text-[11px] opacity-80">of total crew pours</div>
                </div>
              </div>
            </div>
          )}

          {/* SLIDE 9: BARISTA NOTES & 4-ELEMENTAL SPLIT */}
          {slide === 8 && (
            <div className="space-y-5 max-w-2xl mx-auto">
              <div className="text-center">
                <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-extrabold opacity-85">
                  <Coffee className="w-4 h-4" /> Your 4-Element Brew DNA
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">
                  {report.loyaltyLabel}
                </h2>
              </div>

              <div className="space-y-2.5 bg-black/25 rounded-2xl p-4">
                {elementalBreakdown.map((el) => (
                  <div key={el.label} className="space-y-1">
                    <div className="flex justify-between text-xs font-bold">
                      <span>{el.label}</span>
                      <span className="font-mono-num">{el.count}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.max(el.count > 0 ? 6 : 0, Math.round((el.count / maxElem) * 100))}%`,
                          background: el.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {report.topNotes.length > 0 && (
                <div className="text-center space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider opacity-80 flex items-center justify-center gap-1.5">
                    <Tag className="w-3.5 h-3.5" /> Most Logged Barista Orders
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    {report.topNotes.map((n) => (
                      <span
                        key={n.note}
                        className="bg-white/15 px-3 py-1 rounded-full text-xs font-bold"
                      >
                        “{n.note}” × {n.count}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* SLIDE 10: YEARLY COFFEE & TEA BREW BLANKETS */}
          {slide === 9 && (
            <div className="space-y-5 max-w-2xl mx-auto">
              <div className="text-center">
                <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-extrabold opacity-85">
                  <Sparkles className="w-4 h-4 text-amber-300" /> Woven Year Tapestry
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">
                  Your {blanketYear} Coffee &amp; Tea Blankets
                </h2>
                <p className="text-xs sm:text-sm text-white/80 mt-1">
                  365 vertical threads — each stripe is one day, woven from light oat latte to dark Italian roast &amp; deep sencha.
                </p>
              </div>

              <div className="bg-black/30 backdrop-blur-sm rounded-2xl p-4 sm:p-5 border border-white/15">
                <BrewBlanket
                  cells={yearlyBlanketCells}
                  variant="full"
                  titleSuffix={`${blanketYear} · ${report.userName}`}
                />
              </div>
            </div>
          )}

          {/* SLIDE 11: COLLECTIBLE POSTER & SHARE FINALE */}
          {slide === 10 && (
            <div className="space-y-5">
              <div className="text-center">
                <div className="inline-flex items-center gap-1.5 text-xs uppercase tracking-widest font-extrabold text-amber-300">
                  <Trophy className="w-4 h-4" /> Collectible Summary Poster
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold mt-1">
                  {userPref.emoji} {report.userName}'s {report.scopeLabel} Wrapped
                </h2>
                <p className="text-xs italic opacity-80 mt-0.5">
                  {report.archetype.emoji} {report.archetype.name} — “{report.archetype.diagnosis}”
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-2xl mx-auto">
                <div className="bg-white/10 rounded-2xl p-3.5">
                  <div className="text-[10px] opacity-75 font-bold">TOTAL POURS</div>
                  <div className="font-mono-num text-2xl font-extrabold">{report.totalDrinks}</div>
                  <div className="text-[11px] opacity-75">
                    {report.beansSacrificed.toLocaleString()} beans
                  </div>
                </div>
                <div className="bg-white/10 rounded-2xl p-3.5">
                  <div className="text-[10px] opacity-75 font-bold">WALLET ROAST</div>
                  <div className="font-mono-num text-2xl font-extrabold">
                    €{report.estimatedSpendEur.toFixed(0)}
                  </div>
                  <div className="text-[11px] opacity-75">
                    {report.croissantsEquivalent} croissants 🥐
                  </div>
                </div>
                <div className="bg-white/10 rounded-2xl p-3.5">
                  <div className="text-[10px] opacity-75 font-bold">SQUIRRELS ORBITED</div>
                  <div className="font-mono-num text-2xl font-extrabold">
                    {report.squirrelsOrbited.toLocaleString()}
                  </div>
                  <div className="text-[11px] opacity-75">{report.caffeineGrams}g caffeine</div>
                </div>
                <div className="bg-white/10 rounded-2xl p-3.5">
                  <div className="text-[10px] opacity-75 font-bold">UNHINGED CLOCK</div>
                  <div className="font-mono-num text-lg font-extrabold mt-0.5">
                    {report.earliestPourTime}–{report.latestPourTime}
                  </div>
                  <div className="text-[11px] opacity-75">Peak {report.peakHourLabel}</div>
                </div>
                <div className="bg-white/10 rounded-2xl p-3.5">
                  <div className="text-[10px] opacity-75 font-bold">DISTANCE</div>
                  <div className="font-mono-num text-2xl font-extrabold">
                    {report.totalDistanceKm.toLocaleString()} km
                  </div>
                  <div className="text-[11px] opacity-75">
                    {report.uniqueCountries} countries
                  </div>
                </div>
                <div className="bg-white/10 rounded-2xl p-3.5">
                  <div className="text-[10px] opacity-75 font-bold">CREW OSCARS</div>
                  <div className="font-mono-num text-2xl font-extrabold">
                    {report.mySuperlatives.length} 🏆
                  </div>
                  <div className="text-[11px] opacity-75 truncate">
                    Twin: {report.coffeeTwinUser || "—"}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadWrappedPosterPng(report, userPref.emoji, yearlyBlanketCells)
                  }
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white text-black font-extrabold text-xs sm:text-sm cursor-pointer shadow-xl hover:scale-105 transition-transform"
                >
                  <Download className="w-4 h-4" />
                  Download PNG Poster
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyRecap()}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-white font-extrabold text-xs sm:text-sm cursor-pointer border border-white/25 transition-colors"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                  {copied ? "Copied for Group Chat!" : "Copy WhatsApp Recap"}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Prev / Next Controls */}
        <div className="flex items-center justify-between relative z-10 pt-4 border-t border-white/15">
          <button
            type="button"
            disabled={slide === 0}
            onClick={() => setSlide((s) => Math.max(0, s - 1))}
            className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-35 text-xs font-bold cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          <span className="font-mono-num text-xs font-bold opacity-85">
            {slide + 1} / {SLIDE_COUNT}
          </span>

          <button
            type="button"
            disabled={slide === SLIDE_COUNT - 1}
            onClick={() => setSlide((s) => Math.min(SLIDE_COUNT - 1, s + 1))}
            className="flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-35 text-xs font-bold cursor-pointer"
          >
            Next
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
