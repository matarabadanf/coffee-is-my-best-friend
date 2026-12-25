import type { ComponentType } from "react";
import type { UserId } from "./models";

export interface GameContext {
  readonly currentUser: UserId;
  readonly coinBalance: number;
  readonly todayCaffeineMg: number;
  readonly todayDrinksCount: number;
  readonly currentStreakDays: number;
  readonly awardCoins: (
    amount: number,
    txType: string,
    metadata: Record<string, unknown>
  ) => Promise<void>;
  readonly spendCoins: (
    amount: number,
    txType: string,
    metadata: Record<string, unknown>
  ) => Promise<boolean>;
}

export type GameCategory = "rpg" | "gacha" | "casino" | "coop" | "minigame";
export type GameStatus = "playable" | "coming_soon";

export interface GameDefinition {
  readonly id: string;
  readonly title: string;
  readonly tagline: string;
  readonly category: GameCategory;
  readonly status: GameStatus;
  readonly minCoins: number;
  readonly accentColor: string;
  readonly iconName: "swords" | "sparkles" | "dice" | "trending" | "flame";
  readonly loadComponent?: () => Promise<{
    default: ComponentType<{ ctx: GameContext }>;
  }>;
}
