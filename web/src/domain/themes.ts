import { ALL_STYLES, ALL_THEMES, type ThemeId, type ThemeMetadata, type UiStyleId } from "../types/models";

export const BASE_THEMES: readonly ThemeId[] = ["Latte (Light)"];

export const THEME_CATALOG: readonly ThemeMetadata[] = [
  {
    id: "Latte (Light)",
    shortName: "Latte",
    price: 0,
    desc: "Classic warm pastel coffee & creamy milk palette.",
    icon: "☕",
    isDark: false,
    swatch: ["#F9F3E3", "#4A3B32", "#C2410C"],
  },
  {
    id: "Espresso (Dark)",
    shortName: "Espresso",
    price: 20,
    desc: "Deep roasted espresso bean with rich warm dark contrast.",
    icon: "🌙",
    isDark: true,
    swatch: ["#100A06", "#2B1B12", "#FFA87D"],
  },
  {
    id: "Matcha (Green)",
    shortName: "Matcha",
    price: 600,
    desc: "Fresh ceremonial Japanese green tea & clean spring vibes.",
    icon: "🍵",
    isDark: false,
    swatch: ["#F2F8F0", "#356830", "#65A30D"],
  },
  {
    id: "Caramel Macchiato (Amber)",
    shortName: "Caramel",
    price: 600,
    desc: "Buttery golden caramel drizzle over sweet vanilla foam.",
    icon: "🍯",
    isDark: false,
    swatch: ["#FDF8EE", "#B45309", "#F59E0B"],
  },
  {
    id: "Strawberry Frappé (Pink)",
    shortName: "Strawberry",
    price: 750,
    desc: "Sweet strawberry puree blended with fresh pastel cream.",
    icon: "🌸",
    isDark: false,
    swatch: ["#FFF2F5", "#BE185D", "#F472B6"],
  },
  {
    id: "Taro Boba (Purple)",
    shortName: "Taro Boba",
    price: 750,
    desc: "Creamy purple taro milk tea with royal violet accents.",
    icon: "🧋",
    isDark: false,
    swatch: ["#FAF5FF", "#7E22CE", "#A855F7"],
  },
  {
    id: "Velvet Mocha (Cocoa)",
    shortName: "Velvet Mocha",
    price: 900,
    desc: "Velvety dark Swiss chocolate & toasted hazelnut warmth.",
    icon: "🍫",
    isDark: true,
    swatch: ["#18100B", "#302118", "#E09F67"],
  },
  {
    id: "Midnight Cyber Brew (Dark Neon)",
    shortName: "Cyber Brew",
    price: 1050,
    desc: "Obsidian cold brew electrified with glowing neon cyan.",
    icon: "⚡",
    isDark: true,
    swatch: ["#0B1120", "#17233D", "#22D3EE"],
  },
];

export function getThemeMetadata(theme: ThemeId): ThemeMetadata {
  const found = THEME_CATALOG.find((t) => t.id === theme);
  return found ?? THEME_CATALOG[0]!;
}

export function sanitizeTheme(value: unknown): ThemeId {
  if (typeof value === "string" && (ALL_THEMES as readonly string[]).includes(value)) {
    return value as ThemeId;
  }
  return "Latte (Light)";
}

export function sanitizeUiStyle(value: unknown): UiStyleId {
  if (typeof value === "string" && (ALL_STYLES as readonly string[]).includes(value)) {
    return value as UiStyleId;
  }
  return "Modern Flat";
}
