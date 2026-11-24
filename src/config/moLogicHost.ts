import type { MoLogicGameId } from "../utils/gameThemeRegistry";

export const APP_MODE: "hub" | "standalone" =
  import.meta.env.VITE_APP_MODE === "standalone" ? "standalone" : "hub";

const RAW_HOST_GAME_ID = import.meta.env.VITE_HOST_GAME_ID;

export const HOST_GAME_ID: MoLogicGameId =
  RAW_HOST_GAME_ID === "blocks" ||
  RAW_HOST_GAME_ID === "memory" ||
  RAW_HOST_GAME_ID === "sudoku"
    ? RAW_HOST_GAME_ID
    : "sudoku";

export interface MoLogicShelfGameEntry {
  id: MoLogicGameId;
  brand: "Mo Logic";
  titlePrimary: string;
  titleAccent: string;
  displayName: string;
  standalonePlayStoreUrl?: string;
}

export const MO_LOGIC_SHELF_GAMES: readonly MoLogicShelfGameEntry[] = [
  {
    id: "sudoku",
    brand: "Mo Logic",
    titlePrimary: "SUDOKU",
    titleAccent: "SYNC",
    displayName: "Sudoku Sync",
    standalonePlayStoreUrl:
      "https://play.google.com/store/apps/details?id=com.mologic.sudokusync",
  },
  {
    id: "blocks",
    brand: "Mo Logic",
    titlePrimary: "BLOCK",
    titleAccent: "SYNC",
    displayName: "Block Sync",
    standalonePlayStoreUrl: undefined,
  },
  {
    id: "memory",
    brand: "Mo Logic",
    titlePrimary: "MEMORY",
    titleAccent: "SYNC",
    displayName: "Memory Sync",
    standalonePlayStoreUrl: undefined,
  },
] as const;

/**
 * Returns ordered sibling games for the "MORE FROM MO LOGIC" shelf:
 * 1. Filters out the currently active game.
 * 2. Pins HOST_GAME_ID strictly at index 0 (Position #1) when it is not the active game.
 */
export function getOrderedShelfGames(
  currentGameId: MoLogicGameId
): MoLogicShelfGameEntry[] {
  const siblings = MO_LOGIC_SHELF_GAMES.filter(
    (entry) => entry.id !== currentGameId
  );
  if (HOST_GAME_ID === currentGameId) {
    return siblings;
  }
  const hostEntry = siblings.find((entry) => entry.id === HOST_GAME_ID);
  if (!hostEntry) {
    return siblings;
  }
  return [hostEntry, ...siblings.filter((entry) => entry.id !== HOST_GAME_ID)];
}
