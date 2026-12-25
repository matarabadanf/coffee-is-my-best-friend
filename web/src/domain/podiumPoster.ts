import type { CrewGoalsSnapshot, UserId, UserPreferences } from "../types/models";
import { USER_MAP_COLORS } from "./world";

export interface PodiumEntry {
  readonly user: UserId;
  readonly count: number;
  readonly streak: number;
}

/**
 * Generates and downloads a crisp square 1080x1080 Sunday Podium PNG card
 * ready to share in the Cris/Bea/Fer group chat.
 */
export function downloadSundayPodiumPng(
  podium: readonly PodiumEntry[],
  preferences: Readonly<Record<UserId, UserPreferences>>,
  goals: CrewGoalsSnapshot
): void {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const grad = ctx.createLinearGradient(0, 0, 1080, 1080);
  grad.addColorStop(0, "#140C07");
  grad.addColorStop(0.55, "#2A160D");
  grad.addColorStop(1, "#0F0805");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1080);

  const glow = ctx.createRadialGradient(540, 260, 40, 540, 260, 420);
  glow.addColorStop(0, "rgba(245, 158, 11, 0.28)");
  glow.addColorStop(1, "rgba(245, 158, 11, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 1080, 1080);

  // Header
  ctx.fillStyle = "#FDE68A";
  ctx.font = "700 26px sans-serif";
  ctx.fillText("WEEKLY CAFFEINE PODIUM · 7-DAY RACE", 84, 96);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 56px sans-serif";
  ctx.fillText("☕ Coffee is My Best Friend", 84, 168);

  const dateLabel = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.font = "600 24px sans-serif";
  ctx.fillText(`Week ending ${dateLabel}`, 84, 212);

  // Podium columns arranged: 2nd (left), 1st (center), 3rd (right)
  const ordered = [podium[1], podium[0], podium[2]].filter(Boolean) as PodiumEntry[];
  const medals = ["🥈 #2", "🥇 #1", "🥉 #3"];
  const heights = [270, 360, 210];
  const baseY = 760;

  ordered.forEach((entry, i) => {
    const colW = 270;
    const x = 96 + i * 310;
    const h = heights[i]!;
    const y = baseY - h;
    const color = USER_MAP_COLORS[entry.user];

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, colW, h, [28, 28, 12, 12]);
    ctx.fill();

    // Subtle dark overlay for legibility
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.roundRect(x, y, colW, h, [28, 28, 12, 12]);
    ctx.fill();

    ctx.textAlign = "center";
    const cx = x + colW / 2;

    // Name & Emoji above pillar
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 36px sans-serif";
    ctx.fillText(`${preferences[entry.user].emoji} ${entry.user}`, cx, y - 24);

    // Medal & Count inside pillar
    ctx.fillStyle = "#FDE68A";
    ctx.font = "800 28px sans-serif";
    ctx.fillText(medals[i]!, cx, y + 54);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "800 64px sans-serif";
    ctx.fillText(String(entry.count), cx, y + 132);

    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.font = "700 22px sans-serif";
    ctx.fillText(`cups · 🔥 ${entry.streak}d`, cx, y + 174);
  });

  // Footer Crew Goal Bar
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.08)";
  ctx.beginPath();
  ctx.roundRect(84, 820, 912, 160, 26);
  ctx.fill();

  ctx.fillStyle = "#FDE68A";
  ctx.font = "700 22px sans-serif";
  ctx.fillText(
    `CREW GOAL · ${goals.monthLabel.toUpperCase()} (${goals.monthCups} / ${goals.monthTarget} CUPS — ${goals.monthPct}%)`,
    120,
    872
  );

  // Progress bar background
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.beginPath();
  ctx.roundRect(120, 898, 840, 26, 13);
  ctx.fill();

  // Progress bar fill
  ctx.fillStyle = "#F59E0B";
  ctx.beginPath();
  ctx.roundRect(120, 898, Math.max(26, Math.round((840 * goals.monthPct) / 100)), 26, 13);
  ctx.fill();

  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.font = "600 22px sans-serif";
  ctx.fillText(
    `🌍 ${goals.yearLabel} Crew Passport: ${goals.yearCountries} / ${goals.yearCountriesTarget} countries stamped`,
    120,
    956
  );

  const link = document.createElement("a");
  link.download = `coffee-sunday-podium-${new Date().toISOString().slice(0, 10)}.png`;
  link.href = canvas.toDataURL("image/png");
  link.click();
}
