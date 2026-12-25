import type { GameDefinition } from "../types/games";

/**
 * Central pluggable Arcade registry.
 * Adding a new game later only requires creating a module under `src/games/<id>/`
 * and registering one entry here—no changes to routing, navigation, or core economy.
 */
export const GAME_REGISTRY: readonly GameDefinition[] = [
  {
    id: "rpg-quests",
    title: "Caffeine Quest Board",
    tagline: "Embark on timed quests powered by your real-time caffeine velocity.",
    category: "rpg",
    status: "coming_soon",
    minCoins: 0,
    accentColor: "#D97706",
    iconName: "swords",
  },
  {
    id: "gacha-forge",
    title: "Beans of Fortune Gacha",
    tagline: "Roll for rare barista relics, gear, and legendary titles with pity tracking.",
    category: "gacha",
    status: "coming_soon",
    minCoins: 50,
    accentColor: "#9333EA",
    iconName: "sparkles",
  },
  {
    id: "boss-raids",
    title: "Co-op Espresso Boss Raids",
    tagline: "Team up with Cris, Bea & Fer to take down 48-hour caffeine titans.",
    category: "coop",
    status: "coming_soon",
    minCoins: 0,
    accentColor: "#E11D48",
    iconName: "flame",
  },
  {
    id: "not-casino",
    title: "Definitely Not a Casino",
    tagline: "High-stakes coffee coin mini-games with zero real money.",
    category: "casino",
    status: "coming_soon",
    minCoins: 20,
    accentColor: "#0891B2",
    iconName: "dice",
  },
  {
    id: "not-stocks",
    title: "Bean Exchange Market",
    tagline: "Speculate on simulated espresso futures and crew consumption trends.",
    category: "minigame",
    status: "coming_soon",
    minCoins: 50,
    accentColor: "#16A34A",
    iconName: "trending",
  },
];

export function findGameById(id: string): GameDefinition | undefined {
  return GAME_REGISTRY.find((g) => g.id === id);
}
