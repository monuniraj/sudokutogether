import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import {
  Clock,
  Crown,
  Hand,
  HelpCircle,
  Sparkles,
  Trophy,
  Undo2,
  Users,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { BlockSyncConfettiRain } from "./BlockSyncConfettiRain";
import {
  ActiveSustainedAudioVoice,
  activeSustainedBlocksVoices,
  getBlocksAudioContext,
  getBlocksAudioOutput,
  playBlocksBoardOpenChime,
  playBlocksRoyalFanfare,
  playBlocksTrayDealTick,
  stopSustainedBlocksAudio,
} from "./blocksAudio";
import { isHapticsEnabled, setGlobalHapticsEnabled } from "../../utils/haptics";
import { trackGameEvent } from "../../utils/analytics";
import { Language } from "../../i18n/translations";
import { useTranslation } from "../../i18n/useTranslation";
import {
  BlocksMatchStandingEntry,
  BlocksSavedSession,
  getBlocksMatchHistory,
  getSettings,
  loadBlocksSavedSession,
  loadBlocksVault,
  recordBlocksMatchHistory,
  saveSettings,
  updateBlocksBestScore,
} from "../../utils/storageEngine";
import {
  BlockSyncEndGameModal,
  BlockSyncRoomStandingEntry,
  BlockSyncSoloRunEntry,
} from "./BlockSyncEndGameModal";
import {
  clearBlocksSoloSessionLocalOnly,
  hasSeenBlocksTutorial,
  markBlocksTutorialSeen,
  notifyBlocksStorageUpdated,
  recordBlocksDailyCompletion,
  saveBlocksSoloSessionLocalOnly,
  type BlockSyncLaunchConfig,
} from "./blocksStorage";
import {
  BLOCK_POLYOMINO_SHAPES,
  clearPendingBlocksRoomSession,
  EARLY_BLOCK_SHAPE_IDS,
  generateSeededBlockTray,
  getMostRecentPendingBlocksRoom,
  getPendingBlocksRoomSession,
  savePendingBlocksRoomSession,
  type BlockShapeId,
  type BlockShapeSpec,
  type BlockSyncPendingRoomSession,
  type BlockSyncPendingRoomTraySlot,
  type BlockSyncRoomConfig,
  type BlockSyncRoomMode,
  type BlockSyncRoomResultPayload,
  type BlockTier,
  type PastelColorKey,
  type PolyominoMatrix,
  type PolyominoPiece,
} from "./blocksRoomEngine";

export type {
  BlockSyncLaunchConfig,
  BlockSyncRoomConfig,
  BlockSyncRoomMode,
  BlockSyncRoomResultPayload,
  PolyominoPiece,
};

type BlockSyncSettingsAudioCue =
  | "open"
  | "close"
  | "toggleOn"
  | "toggleOff"
  | "rowTap"
  | "replayConfirm";

export interface BlockSyncGameProps {
  darkMode: boolean;
  uid?: string | null;
  soundEffects?: boolean;
  vibrations?: boolean;
  language?: Language;
  isSettingsOpen?: boolean;
  hasPendingMultiplayerRoom?: boolean;
  suppressAutoHowToPlay?: boolean;
  launchConfig?: BlockSyncLaunchConfig | null;
  onCloseSettings?: () => void;
  onToggleSoundEffects?: (enabled: boolean) => void;
  onToggleVibrations?: (enabled: boolean) => void;
  onLanguageChange?: (lang: Language) => void;
  onBackHome?: () => void;
  onOpenMoreGames?: () => void;
  onOpenMultiplayer?: () => void;
  onModalOpenChange?: (isOpen: boolean) => void;
  closeModalRef?: React.MutableRefObject<(() => boolean) | null>;
  registerReplayTrigger?: (fn: (() => void) | null) => void;
  // Optional Phase 3A Multiplayer Room props (Solo remains 100% unchanged when omitted)
  multiplayerRoom?: BlockSyncRoomConfig | null;
  roomStandings?: BlockSyncRoomStandingEntry[];
  onSubmitRoomResult?: (payload: BlockSyncRoomResultPayload) => void;
  onLeaveMultiplayerRoom?: () => void;
}

const BOARD_SIZE = 9;
const SUBGRID_SIZE = 3;
const TRAY_SLOT_COUNT = 3;
const TRAY_BASE_CELL_PX = 42;
const TRAY_BASE_GAP_PX = 5;
let lastBlocksStartAnalyticsKey = "";
let lastBlocksStartAnalyticsAt = 0;

const POINTS_PER_PLACED_SQUARE = 10;
const POINTS_PER_CLEARED_GROUP = 100;
const VANISH_DURATION_MS = 300;
const MAX_UNDO_HISTORY = 25;

export interface BoardCell {
  color: PastelColorKey;
  isClearing?: boolean;
  isComboClear?: boolean;
  clearBatchId?: number;
}

type BoardState = (BoardCell | null)[][];

interface GridCoord {
  row: number;
  col: number;
}

interface BoardMetrics {
  cellSize: number;
  gapPx: number;
}

interface TraySlotMetrics {
  slotWidth: number;
  slotHeight: number;
}

interface ActiveDragState {
  slotIndex: number;
  piece: PolyominoPiece;
  pointerId: number;
  pointerType: string;
  clientX: number;
  clientY: number;
  homeCenterX: number;
  homeCenterY: number;
  trayReturnScale: number;
  boardCellPitch: number;
  boardCellSize: number;
  boardGapPx: number;
  isReturning: boolean;
}

interface ClearAnalysis {
  fullRows: number[];
  fullCols: number[];
  fullBoxes: { boxRow: number; boxCol: number }[];
  groupsClearedCount: number;
  clearKeys: Set<string>;
}

interface FallingClearTile {
  id: string;
  batchId: number;
  color: PastelColorKey;
  left: number;
  top: number;
  width: number;
  height: number;
  delayMs: number;
  durationMs: number;
  liftY: number;
  driftApexX: number;
  driftEndX: number;
  fallEndY: number;
  rotApex: number;
  rotEnd: number;
  isCombo: boolean;
}

interface ClearFeedback {
  id: number;
  pointsDelta: number;
  comboMultiplier: number;
  streakCount: number;
}

interface GameOverSummary {
  finalScore: number;
  previousBestScore: number;
  bestScore: number;
  initialSessionBest: number;
  isNewBest: boolean;
  endReason: "out_of_moves" | "time_up";
  roomCode?: string;
  savedRoomBestScore?: number;
  didImproveRoomScore?: boolean;
  soloRuns: BlockSyncSoloRunEntry[];
}

interface MoveSnapshot {
  boardState: BoardState;
  currentBlocks: (PolyominoPiece | null)[];
  score: number;
  clearStreak: number;
  lastTrayShapeIds: BlockShapeId[];
  roomTrayIndex: number;
  linesCleared: number;
  bestCombo: number;
}

const POLYOMINO_SHAPES: readonly BlockShapeSpec[] = BLOCK_POLYOMINO_SHAPES;

// Vibrant saturated Soft-Square finishes (-300 lightest baseline stepping UP to -400/-500)
const PASTEL_TILE_CLASSES_LIGHT: Record<PastelColorKey, string> = {
  yellow:
    "bg-yellow-300 border border-amber-400/70 shadow-[inset_0_2px_3px_rgba(255,255,255,0.82),inset_0_-3px_4px_rgba(180,83,9,0.28),0_4px_14px_rgba(0,0,0,0.16)]",
  emerald:
    "bg-emerald-300 border border-emerald-400/70 shadow-[inset_0_2px_3px_rgba(255,255,255,0.80),inset_0_-3px_4px_rgba(4,120,87,0.26),0_4px_14px_rgba(0,0,0,0.16)]",
  "emerald-mid":
    "bg-emerald-400 border border-emerald-500/75 shadow-[inset_0_2px_3px_rgba(255,255,255,0.72),inset_0_-3px_4px_rgba(6,95,70,0.30),0_4px_14px_rgba(0,0,0,0.16)]",
  teal:
    "bg-teal-400 border border-teal-500/75 shadow-[inset_0_2px_3px_rgba(255,255,255,0.72),inset_0_-3px_4px_rgba(17,94,89,0.30),0_4px_14px_rgba(0,0,0,0.16)]",
  "emerald-rich":
    "bg-emerald-500 border border-emerald-600/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.62),inset_0_-3px_4px_rgba(6,78,59,0.34),0_4px_14px_rgba(0,0,0,0.18)]",
  orange:
    "bg-orange-300 border border-orange-400/70 shadow-[inset_0_2px_3px_rgba(255,255,255,0.80),inset_0_-3px_4px_rgba(194,65,12,0.26),0_4px_14px_rgba(0,0,0,0.16)]",
  amber:
    "bg-amber-400 border border-amber-500/75 shadow-[inset_0_2px_3px_rgba(255,255,255,0.72),inset_0_-3px_4px_rgba(180,83,9,0.30),0_4px_14px_rgba(0,0,0,0.16)]",
  "orange-deep":
    "bg-orange-400 border border-orange-500/75 shadow-[inset_0_2px_3px_rgba(255,255,255,0.72),inset_0_-3px_4px_rgba(154,52,18,0.30),0_4px_14px_rgba(0,0,0,0.16)]",
  sky:
    "bg-sky-300 border border-sky-400/75 shadow-[inset_0_2px_3px_rgba(255,255,255,0.82),inset_0_-3px_4px_rgba(3,105,161,0.28),0_4px_14px_rgba(0,0,0,0.16)]",
  indigo:
    "bg-indigo-400 border border-indigo-500/75 shadow-[inset_0_2px_3px_rgba(255,255,255,0.68),inset_0_-3px_4px_rgba(55,48,163,0.30),0_4px_14px_rgba(0,0,0,0.16)]",
  cyan:
    "bg-cyan-400 border border-cyan-500/75 shadow-[inset_0_2px_3px_rgba(255,255,255,0.74),inset_0_-3px_4px_rgba(14,116,144,0.28),0_4px_14px_rgba(0,0,0,0.16)]",
  violet:
    "bg-violet-400 border border-violet-500/75 shadow-[inset_0_2px_3px_rgba(255,255,255,0.70),inset_0_-3px_4px_rgba(91,33,182,0.30),0_4px_14px_rgba(0,0,0,0.16)]",
  purple:
    "bg-purple-300 border border-purple-400/75 shadow-[inset_0_2px_3px_rgba(255,255,255,0.78),inset_0_-3px_4px_rgba(107,33,168,0.28),0_4px_14px_rgba(0,0,0,0.16)]",
  rose:
    "bg-rose-400 border border-rose-500/75 shadow-[inset_0_2px_3px_rgba(255,255,255,0.70),inset_0_-3px_4px_rgba(159,18,57,0.30),0_4px_14px_rgba(0,0,0,0.16)]",
};

// Night-Safe Matte-Silicone Dark Palette (crisp rgba(255,255,255,0.26) top specular + deeper same-hue bottom bevel)
// Calibrated for #141A21 / #0E141B / #19222C / #283747 dark surfaces: warm gold separated from tangerine orange, rich non-chalky purple
const PASTEL_TILE_CLASSES_DARK: Record<PastelColorKey, string> = {
  yellow:
    "bg-[#E8B417] border border-[#BA860E]/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.26),inset_0_-3px_5px_rgba(128,74,2,0.58),0_5px_14px_rgba(0,0,0,0.45)]",
  emerald:
    "bg-[#20BD7A] border border-[#13945D]/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.26),inset_0_-3px_5px_rgba(4,86,62,0.60),0_5px_14px_rgba(0,0,0,0.45)]",
  "emerald-mid":
    "bg-[#15A86E] border border-[#0E8254]/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.26),inset_0_-3px_5px_rgba(4,72,53,0.62),0_5px_14px_rgba(0,0,0,0.45)]",
  teal:
    "bg-[#149B9E] border border-[#0D777A]/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.26),inset_0_-3px_5px_rgba(12,80,76,0.62),0_5px_14px_rgba(0,0,0,0.45)]",
  "emerald-rich":
    "bg-[#119464] border border-[#0B6E49]/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.26),inset_0_-3px_5px_rgba(3,58,40,0.64),0_5px_14px_rgba(0,0,0,0.46)]",
  orange:
    "bg-[#E66A1C] border border-[#B84D0E]/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.26),inset_0_-3px_5px_rgba(140,45,14,0.60),0_5px_14px_rgba(0,0,0,0.45)]",
  amber:
    "bg-[#DF8616] border border-[#B3630B]/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.26),inset_0_-3px_5px_rgba(132,56,10,0.60),0_5px_14px_rgba(0,0,0,0.45)]",
  "orange-deep":
    "bg-[#DE4B1E] border border-[#AC330F]/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.26),inset_0_-3px_5px_rgba(116,38,14,0.62),0_5px_14px_rgba(0,0,0,0.45)]",
  sky:
    "bg-[#1FA1E8] border border-[#147CB8]/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.26),inset_0_-3px_5px_rgba(6,80,122,0.60),0_5px_14px_rgba(0,0,0,0.45)]",
  indigo:
    "bg-[#4B5AE0] border border-[#3642B5]/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.26),inset_0_-3px_5px_rgba(42,38,116,0.64),0_5px_14px_rgba(0,0,0,0.45)]",
  cyan:
    "bg-[#17B5C9] border border-[#0E8C9C]/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.26),inset_0_-3px_5px_rgba(11,102,128,0.60),0_5px_14px_rgba(0,0,0,0.45)]",
  violet:
    "bg-[#7A42DE] border border-[#5B2BB5]/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.26),inset_0_-3px_5px_rgba(66,24,136,0.64),0_5px_14px_rgba(0,0,0,0.45)]",
  purple:
    "bg-[#9B42D6] border border-[#782AA8]/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.26),inset_0_-3px_5px_rgba(78,22,122,0.62),0_5px_14px_rgba(0,0,0,0.45)]",
  rose:
    "bg-[#E03158] border border-[#B01E40]/80 shadow-[inset_0_2px_3px_rgba(255,255,255,0.26),inset_0_-3px_5px_rgba(122,14,48,0.62),0_5px_14px_rgba(0,0,0,0.45)]",
};

export function getBlockSyncTileClasses(darkMode: boolean): Record<string, string> {
  return darkMode ? PASTEL_TILE_CLASSES_DARK : PASTEL_TILE_CLASSES_LIGHT;
}

const HOVER_PREVIEW_CLASSES_LIGHT: Record<PastelColorKey, string> = {
  yellow:
    "bg-yellow-300/55 border border-amber-400/45 shadow-[inset_0_2px_6px_rgba(255,255,255,0.55)]",
  emerald:
    "bg-emerald-300/55 border border-emerald-400/45 shadow-[inset_0_2px_6px_rgba(255,255,255,0.55)]",
  "emerald-mid":
    "bg-emerald-400/55 border border-emerald-500/45 shadow-[inset_0_2px_6px_rgba(255,255,255,0.5)]",
  teal:
    "bg-teal-400/55 border border-teal-500/45 shadow-[inset_0_2px_6px_rgba(255,255,255,0.5)]",
  "emerald-rich":
    "bg-emerald-500/55 border border-emerald-600/50 shadow-[inset_0_2px_6px_rgba(255,255,255,0.45)]",
  orange:
    "bg-orange-300/55 border border-orange-400/45 shadow-[inset_0_2px_6px_rgba(255,255,255,0.55)]",
  amber:
    "bg-amber-400/55 border border-amber-500/45 shadow-[inset_0_2px_6px_rgba(255,255,255,0.5)]",
  "orange-deep":
    "bg-orange-400/55 border border-orange-500/45 shadow-[inset_0_2px_6px_rgba(255,255,255,0.5)]",
  sky:
    "bg-sky-300/55 border border-sky-400/45 shadow-[inset_0_2px_6px_rgba(255,255,255,0.55)]",
  indigo:
    "bg-indigo-400/55 border border-indigo-500/45 shadow-[inset_0_2px_6px_rgba(255,255,255,0.5)]",
  cyan:
    "bg-cyan-400/55 border border-cyan-500/45 shadow-[inset_0_2px_6px_rgba(255,255,255,0.5)]",
  violet:
    "bg-violet-400/55 border border-violet-500/45 shadow-[inset_0_2px_6px_rgba(255,255,255,0.5)]",
  purple:
    "bg-purple-300/55 border border-purple-400/45 shadow-[inset_0_2px_6px_rgba(255,255,255,0.5)]",
  rose:
    "bg-rose-400/55 border border-rose-500/45 shadow-[inset_0_2px_6px_rgba(255,255,255,0.5)]",
};

const HOVER_PREVIEW_CLASSES_DARK: Record<PastelColorKey, string> = {
  yellow:
    "bg-[#F9CF43]/42 border border-[#F9CF43]/60 shadow-[inset_0_2px_5px_rgba(255,255,255,0.24)]",
  emerald:
    "bg-[#3AD994]/42 border border-[#3AD994]/60 shadow-[inset_0_2px_5px_rgba(255,255,255,0.22)]",
  "emerald-mid":
    "bg-[#1DC484]/42 border border-[#1DC484]/60 shadow-[inset_0_2px_5px_rgba(255,255,255,0.22)]",
  teal:
    "bg-[#1BB2B5]/42 border border-[#1BB2B5]/60 shadow-[inset_0_2px_5px_rgba(255,255,255,0.22)]",
  "emerald-rich":
    "bg-[#17AB75]/45 border border-[#17AB75]/60 shadow-[inset_0_2px_5px_rgba(255,255,255,0.2)]",
  orange:
    "bg-[#F7924A]/42 border border-[#F7924A]/60 shadow-[inset_0_2px_5px_rgba(255,255,255,0.24)]",
  amber:
    "bg-[#F6A831]/42 border border-[#F6A831]/60 shadow-[inset_0_2px_5px_rgba(255,255,255,0.24)]",
  "orange-deep":
    "bg-[#F26831]/42 border border-[#F26831]/60 shadow-[inset_0_2px_5px_rgba(255,255,255,0.22)]",
  sky:
    "bg-[#47BBF5]/42 border border-[#47BBF5]/60 shadow-[inset_0_2px_5px_rgba(255,255,255,0.24)]",
  indigo:
    "bg-[#6774F2]/42 border border-[#6774F2]/60 shadow-[inset_0_2px_5px_rgba(255,255,255,0.22)]",
  cyan:
    "bg-[#26D2E6]/42 border border-[#26D2E6]/60 shadow-[inset_0_2px_5px_rgba(255,255,255,0.24)]",
  violet:
    "bg-[#935DF0]/42 border border-[#935DF0]/60 shadow-[inset_0_2px_5px_rgba(255,255,255,0.22)]",
  purple:
    "bg-[#BA6EEB]/42 border border-[#BA6EEB]/60 shadow-[inset_0_2px_5px_rgba(255,255,255,0.22)]",
  rose:
    "bg-[#F04D70]/42 border border-[#F04D70]/60 shadow-[inset_0_2px_5px_rgba(255,255,255,0.22)]",
};

const EARLY_GAME_SHAPE_IDS: ReadonlySet<BlockShapeId> = EARLY_BLOCK_SHAPE_IDS;

let pieceSequenceCounter = 0;

function createEmptyBoard(): BoardState {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => null)
  );
}

interface BoardGroupCounts {
  rowCounts: number[];
  colCounts: number[];
  boxCounts: number[];
  occupiedTotal: number;
}

interface VariantBoardProfile {
  variantIndex: number;
  fitCount: number;
  clearTriggerCount: number;
  nearClearCount: number;
}

interface SpecBoardProfile {
  canFit: boolean;
  fitVariants: VariantBoardProfile[];
  clearVariants: VariantBoardProfile[];
  nearClearVariants: VariantBoardProfile[];
  maxFitCount: number;
}

function summarizeBoardOccupancy(board: BoardState): BoardGroupCounts {
  const rowCounts = Array.from({ length: BOARD_SIZE }, () => 0);
  const colCounts = Array.from({ length: BOARD_SIZE }, () => 0);
  const boxCounts = Array.from({ length: BOARD_SIZE }, () => 0);
  let occupiedTotal = 0;

  for (let r = 0; r < BOARD_SIZE; r += 1) {
    for (let c = 0; c < BOARD_SIZE; c += 1) {
      if (!isCellOccupied(board[r][c])) continue;
      rowCounts[r] += 1;
      colCounts[c] += 1;
      boxCounts[Math.floor(r / SUBGRID_SIZE) * SUBGRID_SIZE + Math.floor(c / SUBGRID_SIZE)] += 1;
      occupiedTotal += 1;
    }
  }

  return { rowCounts, colCounts, boxCounts, occupiedTotal };
}

function analyzeSpecAgainstBoard(
  spec: BlockShapeSpec,
  board: BoardState,
  counts: BoardGroupCounts
): SpecBoardProfile {
  const fitVariants: VariantBoardProfile[] = [];
  const clearVariants: VariantBoardProfile[] = [];
  const nearClearVariants: VariantBoardProfile[] = [];
  let maxFitCount = 0;

  for (let vIdx = 0; vIdx < spec.variants.length; vIdx += 1) {
    const shape = spec.variants[vIdx].shape;
    const rows = shape.length;
    const cols = shape[0].length;
    const relCoords: GridCoord[] = [];
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        if (shape[r][c] === 1) {
          relCoords.push({ row: r, col: c });
        }
      }
    }

    let fitCount = 0;
    let clearTriggerCount = 0;
    let nearClearCount = 0;

    for (let anchorRow = 0; anchorRow <= BOARD_SIZE - rows; anchorRow += 1) {
      for (let anchorCol = 0; anchorCol <= BOARD_SIZE - cols; anchorCol += 1) {
        let valid = true;
        for (let i = 0; i < relCoords.length; i += 1) {
          if (isCellOccupied(board[anchorRow + relCoords[i].row][anchorCol + relCoords[i].col])) {
            valid = false;
            break;
          }
        }
        if (!valid) continue;

        fitCount += 1;

        // Only compute clear/near-clear dopamine potential when board has existing blocks
        if (counts.occupiedTotal > 0) {
          const rowAdds = new Map<number, number>();
          const colAdds = new Map<number, number>();
          const boxAdds = new Map<number, number>();

          for (let i = 0; i < relCoords.length; i += 1) {
            const tr = anchorRow + relCoords[i].row;
            const tc = anchorCol + relCoords[i].col;
            const tb = Math.floor(tr / SUBGRID_SIZE) * SUBGRID_SIZE + Math.floor(tc / SUBGRID_SIZE);
            rowAdds.set(tr, (rowAdds.get(tr) ?? 0) + 1);
            colAdds.set(tc, (colAdds.get(tc) ?? 0) + 1);
            boxAdds.set(tb, (boxAdds.get(tb) ?? 0) + 1);
          }

          let clearsHere = false;
          let nearHere = false;

          rowAdds.forEach((add, idx) => {
            const after = counts.rowCounts[idx] + add;
            if (after === BOARD_SIZE) clearsHere = true;
            else if (after === BOARD_SIZE - 1) nearHere = true;
          });
          colAdds.forEach((add, idx) => {
            const after = counts.colCounts[idx] + add;
            if (after === BOARD_SIZE) clearsHere = true;
            else if (after === BOARD_SIZE - 1) nearHere = true;
          });
          boxAdds.forEach((add, idx) => {
            const after = counts.boxCounts[idx] + add;
            if (after === BOARD_SIZE) clearsHere = true;
            else if (after === BOARD_SIZE - 1) nearHere = true;
          });

          if (clearsHere) clearTriggerCount += 1;
          else if (nearHere) nearClearCount += 1;
        }
      }
    }

    if (fitCount > 0) {
      const profile: VariantBoardProfile = {
        variantIndex: vIdx,
        fitCount,
        clearTriggerCount,
        nearClearCount,
      };
      fitVariants.push(profile);
      if (clearTriggerCount > 0) clearVariants.push(profile);
      if (nearClearCount > 0) nearClearVariants.push(profile);
      if (fitCount > maxFitCount) maxFitCount = fitCount;
    }
  }

  return {
    canFit: fitVariants.length > 0,
    fitVariants,
    clearVariants,
    nearClearVariants,
    maxFitCount,
  };
}

function getShapeWeightForScore(spec: BlockShapeSpec, score: number): number {
  if (score < 600) {
    if (!EARLY_GAME_SHAPE_IDS.has(spec.id)) return 0;
    return spec.tier === "small" ? 14 : 11;
  }

  // Progressive pacing from 600 -> 4000+: scales in line-4, line-5, big-l, z/s, plus-cross, and 3x3 Boss Block
  const progress = Math.min(1, (score - 600) / 3400);
  if (spec.tier === "small") {
    return 12 - 6 * progress;
  }
  if (spec.tier === "medium") {
    if (spec.id === "z-shape" || spec.id === "s-shape") {
      return 5 + 5 * progress;
    }
    return 10;
  }
  if (spec.id === "plus-cross" || spec.id === "box-3x3") {
    return 1.5 + 7.5 * progress;
  }
  return 2.5 + 7.5 * progress;
}

function getBoardAwareWeight(
  spec: BlockShapeSpec,
  currentScore: number,
  profile: SpecBoardProfile | undefined,
  counts: BoardGroupCounts | undefined
): number {
  let weight = getShapeWeightForScore(spec, currentScore);
  if (weight <= 0 || !profile || !counts) return weight;

  if (!profile.canFit) return 0;

  if (counts.occupiedTotal > 0) {
    if (profile.clearVariants.length > 0) {
      weight *= 1.85;
    } else if (profile.nearClearVariants.length > 0) {
      weight *= 1.3;
    }

    // Gently reduce heavy-tight pieces when a crowded board leaves very few anchor slots
    const occupancyRatio = counts.occupiedTotal / (BOARD_SIZE * BOARD_SIZE);
    if (occupancyRatio >= 0.45 && profile.maxFitCount <= 2) {
      weight *= 0.45;
    }
  }

  return weight;
}

function pickWeightedSpec(
  candidates: readonly BlockShapeSpec[],
  currentScore: number,
  boardProfiles?: ReadonlyMap<BlockShapeId, SpecBoardProfile>,
  counts?: BoardGroupCounts
): BlockShapeSpec {
  const weights = candidates.map((spec) =>
    Math.max(
      0.1,
      getBoardAwareWeight(spec, currentScore, boardProfiles?.get(spec.id), counts)
    )
  );
  let totalWeight = 0;
  for (let i = 0; i < weights.length; i += 1) {
    totalWeight += weights[i];
  }

  let roll = Math.random() * totalWeight;
  for (let i = 0; i < candidates.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) {
      return candidates[i];
    }
  }
  return candidates[0];
}

function spawnThreeBlocks(
  currentScore = 0,
  previousShapeIds: readonly BlockShapeId[] = [],
  lastPlacedShapeId?: BlockShapeId,
  boardState?: BoardState
): (PolyominoPiece | null)[] {
  const eligibleSpecs = POLYOMINO_SHAPES.filter(
    (spec) => getShapeWeightForScore(spec, currentScore) > 0
  );
  const previousTraySet = new Set<BlockShapeId>(previousShapeIds);
  const trayCounts = new Map<BlockShapeId, number>();
  let prevPieceShapeId: BlockShapeId | undefined =
    lastPlacedShapeId ?? previousShapeIds[previousShapeIds.length - 1];

  let boardCounts: BoardGroupCounts | undefined;
  let boardProfiles: Map<BlockShapeId, SpecBoardProfile> | undefined;
  if (boardState) {
    boardCounts = summarizeBoardOccupancy(boardState);
    boardProfiles = new Map<BlockShapeId, SpecBoardProfile>();
    for (const spec of eligibleSpecs) {
      boardProfiles.set(
        spec.id,
        analyzeSpecAgainstBoard(spec, boardState, boardCounts)
      );
    }
  }

  const canFitSpec = (spec: BlockShapeSpec): boolean =>
    !boardProfiles || (boardProfiles.get(spec.id)?.canFit ?? false);
  const hasAnyFittingSpec =
    !boardProfiles || eligibleSpecs.some((spec) => canFitSpec(spec));

  return Array.from({ length: TRAY_SLOT_COUNT }, (_, slotIdx) => {
    // 1. Strict pass: board-solvable, distinct in tray, never back-to-back identical
    let candidates = eligibleSpecs.filter((spec) => {
      if ((trayCounts.get(spec.id) ?? 0) > 0) return false;
      if (prevPieceShapeId && spec.id === prevPieceShapeId) return false;
      if (slotIdx === 0 && previousTraySet.has(spec.id)) return false;
      if (hasAnyFittingSpec && !canFitSpec(spec)) return false;
      return true;
    });

    // 2. Relaxed tray-first pass: allow repeat from previous tray slot 0 if needed while keeping fit & anti-repeat
    if (candidates.length === 0) {
      candidates = eligibleSpecs.filter(
        (spec) =>
          (trayCounts.get(spec.id) ?? 0) < 2 &&
          (!prevPieceShapeId || spec.id !== prevPieceShapeId) &&
          (!hasAnyFittingSpec || canFitSpec(spec))
      );
    }

    // 3. Crowded-endgame pass: once Slot 0 is guaranteed solvable, keep distinct & non-repeating shapes
    if (candidates.length === 0) {
      candidates = eligibleSpecs.filter(
        (spec) =>
          (trayCounts.get(spec.id) ?? 0) === 0 &&
          (!prevPieceShapeId || spec.id !== prevPieceShapeId)
      );
    }

    // 4. Hard safety passes: never emit 3 identical shapes in one tray batch
    if (candidates.length === 0) {
      candidates = eligibleSpecs.filter(
        (spec) =>
          (trayCounts.get(spec.id) ?? 0) < 2 &&
          (!prevPieceShapeId || spec.id !== prevPieceShapeId)
      );
    }
    if (candidates.length === 0) {
      candidates = eligibleSpecs.filter(
        (spec) => (trayCounts.get(spec.id) ?? 0) < 2
      );
    }
    if (candidates.length === 0) {
      candidates = eligibleSpecs;
    }

    const chosenSpec = pickWeightedSpec(
      candidates,
      currentScore,
      boardProfiles,
      boardCounts
    );
    const specProfile = boardProfiles?.get(chosenSpec.id);
    let variant =
      chosenSpec.variants[Math.floor(Math.random() * chosenSpec.variants.length)];

    if (specProfile && specProfile.canFit) {
      if (specProfile.clearVariants.length > 0 && Math.random() < 0.7) {
        const picked =
          specProfile.clearVariants[
          Math.floor(Math.random() * specProfile.clearVariants.length)
          ];
        variant = chosenSpec.variants[picked.variantIndex];
      } else {
        const picked =
          specProfile.fitVariants[
          Math.floor(Math.random() * specProfile.fitVariants.length)
          ];
        variant = chosenSpec.variants[picked.variantIndex];
      }
    }

    trayCounts.set(chosenSpec.id, (trayCounts.get(chosenSpec.id) ?? 0) + 1);
    prevPieceShapeId = chosenSpec.id;
    pieceSequenceCounter += 1;

    return {
      uid: `block-piece-${Date.now()}-${pieceSequenceCounter}`,
      shapeId: chosenSpec.id,
      variantId: variant.id,
      shape: variant.shape,
      color: chosenSpec.color,
    };
  });
}

function isCellOccupied(cell: BoardCell | null): boolean {
  return cell !== null && !cell.isClearing;
}

function canPlacePiece(
  board: BoardState,
  shape: PolyominoMatrix,
  anchorRow: number,
  anchorCol: number
): boolean {
  for (let r = 0; r < shape.length; r += 1) {
    for (let c = 0; c < shape[r].length; c += 1) {
      if (shape[r][c] === 0) continue;
      const targetRow = anchorRow + r;
      const targetCol = anchorCol + c;
      if (
        targetRow < 0 ||
        targetRow >= BOARD_SIZE ||
        targetCol < 0 ||
        targetCol >= BOARD_SIZE
      ) {
        return false;
      }
      if (isCellOccupied(board[targetRow][targetCol])) {
        return false;
      }
    }
  }
  return true;
}

function getPlacedCellCoords(
  shape: PolyominoMatrix,
  anchorRow: number,
  anchorCol: number
): GridCoord[] {
  const coords: GridCoord[] = [];
  for (let r = 0; r < shape.length; r += 1) {
    for (let c = 0; c < shape[r].length; c += 1) {
      if (shape[r][c] === 1) {
        coords.push({ row: anchorRow + r, col: anchorCol + c });
      }
    }
  }
  return coords;
}

/**
 * 3-Way Sudoku Clearing Algorithm:
 * Identifies all completed horizontal rows, vertical columns, and 3x3 sub-grids
 * in a single pass and returns their deduplicated union of coordinates.
 */
function analyzeSudokuClears(board: BoardState): ClearAnalysis {
  const fullRows: number[] = [];
  const fullCols: number[] = [];
  const fullBoxes: { boxRow: number; boxCol: number }[] = [];
  const clearKeys = new Set<string>();

  // 1. Completed Horizontal Rows (9 cells)
  for (let row = 0; row < BOARD_SIZE; row += 1) {
    let rowFull = true;
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (!isCellOccupied(board[row][col])) {
        rowFull = false;
        break;
      }
    }
    if (rowFull) {
      fullRows.push(row);
      for (let col = 0; col < BOARD_SIZE; col += 1) {
        clearKeys.add(`${row},${col}`);
      }
    }
  }

  // 2. Completed Vertical Columns (9 cells)
  for (let col = 0; col < BOARD_SIZE; col += 1) {
    let colFull = true;
    for (let row = 0; row < BOARD_SIZE; row += 1) {
      if (!isCellOccupied(board[row][col])) {
        colFull = false;
        break;
      }
    }
    if (colFull) {
      fullCols.push(col);
      for (let row = 0; row < BOARD_SIZE; row += 1) {
        clearKeys.add(`${row},${col}`);
      }
    }
  }

  // 3. Completed 3x3 Sudoku Sub-Grids (9 cells)
  for (let boxRow = 0; boxRow < SUBGRID_SIZE; boxRow += 1) {
    for (let boxCol = 0; boxCol < SUBGRID_SIZE; boxCol += 1) {
      let boxFull = true;
      const startRow = boxRow * SUBGRID_SIZE;
      const startCol = boxCol * SUBGRID_SIZE;
      for (let dr = 0; dr < SUBGRID_SIZE && boxFull; dr += 1) {
        for (let dc = 0; dc < SUBGRID_SIZE; dc += 1) {
          if (!isCellOccupied(board[startRow + dr][startCol + dc])) {
            boxFull = false;
            break;
          }
        }
      }
      if (boxFull) {
        fullBoxes.push({ boxRow, boxCol });
        for (let dr = 0; dr < SUBGRID_SIZE; dr += 1) {
          for (let dc = 0; dc < SUBGRID_SIZE; dc += 1) {
            clearKeys.add(`${startRow + dr},${startCol + dc}`);
          }
        }
      }
    }
  }

  return {
    fullRows,
    fullCols,
    fullBoxes,
    groupsClearedCount: fullRows.length + fullCols.length + fullBoxes.length,
    clearKeys,
  };
}

/**
 * Pure read-only preview: computes all board coordinates ("row,col") belonging to
 * rows, columns, or 3x3 sub-grids that would complete if `placementCells` drop,
 * mapped to their staggered wave step distance from the placed piece footprint.
 */
function getAnticipatedClearWaves(
  board: BoardState,
  placementCells: readonly GridCoord[]
): Map<string, number> {
  const clearKeys = new Set<string>();
  const clearWaveSteps = new Map<string, number>();
  if (placementCells.length === 0) return clearWaveSteps;

  const hoverKeys = new Set<string>();
  const touchedRows = new Set<number>();
  const touchedCols = new Set<number>();
  const touchedBoxes = new Set<number>();

  for (let i = 0; i < placementCells.length; i += 1) {
    const { row, col } = placementCells[i];
    hoverKeys.add(`${row},${col}`);
    touchedRows.add(row);
    touchedCols.add(col);
    touchedBoxes.add(
      Math.floor(row / SUBGRID_SIZE) * SUBGRID_SIZE +
      Math.floor(col / SUBGRID_SIZE)
    );
  }

  const isFilledAfterHover = (r: number, c: number): boolean =>
    isCellOccupied(board[r][c]) || hoverKeys.has(`${r},${c}`);

  touchedRows.forEach((row) => {
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      if (!isFilledAfterHover(row, col)) return;
    }
    for (let col = 0; col < BOARD_SIZE; col += 1) {
      clearKeys.add(`${row},${col}`);
    }
  });

  touchedCols.forEach((col) => {
    for (let row = 0; row < BOARD_SIZE; row += 1) {
      if (!isFilledAfterHover(row, col)) return;
    }
    for (let row = 0; row < BOARD_SIZE; row += 1) {
      clearKeys.add(`${row},${col}`);
    }
  });

  touchedBoxes.forEach((boxIdx) => {
    const startRow = Math.floor(boxIdx / SUBGRID_SIZE) * SUBGRID_SIZE;
    const startCol = (boxIdx % SUBGRID_SIZE) * SUBGRID_SIZE;
    for (let dr = 0; dr < SUBGRID_SIZE; dr += 1) {
      for (let dc = 0; dc < SUBGRID_SIZE; dc += 1) {
        if (!isFilledAfterHover(startRow + dr, startCol + dc)) return;
      }
    }
    for (let dr = 0; dr < SUBGRID_SIZE; dr += 1) {
      for (let dc = 0; dc < SUBGRID_SIZE; dc += 1) {
        clearKeys.add(`${startRow + dr},${startCol + dc}`);
      }
    }
  });

  if (clearKeys.size === 0) return clearWaveSteps;

  // Assign staggered outward wave step from the hovered piece footprint (Chebyshev distance)
  clearKeys.forEach((key) => {
    const [rStr, cStr] = key.split(",");
    const r = Number(rStr);
    const c = Number(cStr);
    let minStep = BOARD_SIZE;
    for (let i = 0; i < placementCells.length; i += 1) {
      const dist = Math.max(
        Math.abs(r - placementCells[i].row),
        Math.abs(c - placementCells[i].col)
      );
      if (dist < minStep) minStep = dist;
    }
    clearWaveSteps.set(key, minStep);
  });

  return clearWaveSteps;
}

/**
 * Checks if at least one remaining polyomino in the tray can fit
 * anywhere onto empty spaces of the 9x9 board.
 */
function hasAnyValidMove(
  board: BoardState,
  trayBlocks: readonly (PolyominoPiece | null)[]
): boolean {
  for (const piece of trayBlocks) {
    if (!piece) continue;
    const rows = piece.shape.length;
    const cols = piece.shape[0].length;
    for (let anchorRow = 0; anchorRow <= BOARD_SIZE - rows; anchorRow += 1) {
      for (let anchorCol = 0; anchorCol <= BOARD_SIZE - cols; anchorCol += 1) {
        if (canPlacePiece(board, piece.shape, anchorRow, anchorCol)) {
          return true;
        }
      }
    }
  }
  return false;
}

function cloneStableBoard(board: BoardState): BoardState {
  return board.map((row) =>
    row.map((cell) =>
      cell && !cell.isClearing ? { color: cell.color, isClearing: false } : null
    )
  );
}

function cloneTrayBlocks(
  trayBlocks: readonly (PolyominoPiece | null)[]
): (PolyominoPiece | null)[] {
  return trayBlocks.map((piece) =>
    piece
      ? {
        ...piece,
        shape: piece.shape.map((row) => [...row]),
      }
      : null
  );
}

/**
 * Deterministic player percentile curve based on final Block Sync score:
 * - Score < 1,000 => Top 80%+ (higher than ~8-20%)
 * - Score 2,000   => Top 50%  (higher than 50%)
 * - Score 5,000+  => Top 5%-1% (higher than 95%-99%)
 */
function calculateBlockSyncPercentile(score: number): {
  higherThanPercent: number;
  topPercent: number;
} {
  const safe = Math.max(0, score);
  let higherThanPercent: number;

  if (safe === 0) {
    higherThanPercent = 5;
  } else if (safe < 1000) {
    higherThanPercent = Math.round(8 + (safe / 1000) * 12);
  } else if (safe <= 2000) {
    higherThanPercent = Math.round(20 + ((safe - 1000) / 1000) * 30);
  } else if (safe <= 5000) {
    higherThanPercent = Math.round(50 + ((safe - 2000) / 3000) * 45);
  } else {
    higherThanPercent = Math.min(99, Math.round(95 + ((safe - 5000) / 4000) * 4));
  }

  return {
    higherThanPercent,
    topPercent: Math.max(1, 100 - higherThanPercent),
  };
}

function measureBoardMetrics(boardEl: HTMLDivElement): BoardMetrics {
  const rect = boardEl.getBoundingClientRect();
  const computed = window.getComputedStyle(boardEl);
  const parsedGap = parseFloat(computed.columnGap || computed.gap || "4");
  const gapPx = Number.isFinite(parsedGap) ? parsedGap : 4;
  const cellSize = Math.max(
    24,
    (rect.width - (BOARD_SIZE - 1) * gapPx) / BOARD_SIZE
  );
  return { cellSize, gapPx };
}

function measureTraySlotMetrics(trayEl: HTMLElement): TraySlotMetrics {
  const rect = trayEl.getBoundingClientRect();
  const computed = window.getComputedStyle(trayEl);
  const padX =
    (parseFloat(computed.paddingLeft || "0") || 0) +
    (parseFloat(computed.paddingRight || "0") || 0);
  const padY =
    (parseFloat(computed.paddingTop || "0") || 0) +
    (parseFloat(computed.paddingBottom || "0") || 0);
  const flexGap = parseFloat(computed.columnGap || computed.gap || "8") || 8;
  const slotWidth = Math.max(
    64,
    (rect.width - padX - flexGap * (TRAY_SLOT_COUNT - 1)) / TRAY_SLOT_COUNT
  );
  const slotHeight = Math.max(64, rect.height - padY);
  return { slotWidth, slotHeight };
}

function getTrayPieceRawDimensions(
  shape: PolyominoMatrix,
  baseCellPx: number,
  baseGapPx: number
): { rawWidth: number; rawHeight: number } {
  const rows = shape.length;
  const cols = shape[0].length;
  return {
    rawWidth: cols * baseCellPx + Math.max(0, cols - 1) * baseGapPx,
    rawHeight: rows * baseCellPx + Math.max(0, rows - 1) * baseGapPx,
  };
}

/**
 * Dynamically computes scale so every polyomino — including 5-Straight Maha Line
 * and 3x3 Boss Block — fits neatly inside its flex slot without overflow.
 */
function getTrayPieceScale(
  shape: PolyominoMatrix,
  baseCellPx: number,
  baseGapPx: number,
  slotMetrics: TraySlotMetrics
): number {
  const { rawWidth, rawHeight } = getTrayPieceRawDimensions(
    shape,
    baseCellPx,
    baseGapPx
  );
  const availWidth = Math.max(48, slotMetrics.slotWidth - 14);
  const availHeight = Math.max(48, slotMetrics.slotHeight - 12);
  const fitScale = Math.min(
    availWidth / Math.max(1, rawWidth),
    availHeight / Math.max(1, rawHeight)
  );
  return Math.min(0.62, Math.max(0.24, fitScale));
}

function getDragVisualCenter(drag: ActiveDragState): { x: number; y: number } {
  // Lift piece cleanly above thumb on touch devices based on piece height
  let touchLiftOffset = 0;
  if (drag.pointerType === "touch") {
    const pieceRows = Math.max(1, drag.piece.shape.length);
    const pieceHalfHeight = (pieceRows * drag.boardCellPitch) / 2;
    const bottomClearance = Math.max(52, drag.boardCellPitch * 1.35);
    touchLiftOffset = pieceHalfHeight + bottomClearance;
  }
  return {
    x: drag.clientX,
    y: drag.clientY - touchLiftOffset,
  };
}

function resolveGridPlacement(
  drag: ActiveDragState,
  boardRect: DOMRect,
  board: BoardState
): { anchorRow: number; anchorCol: number; cells: GridCoord[] } | null {
  if (boardRect.width <= 0 || boardRect.height <= 0) return null;

  const { shape } = drag.piece;
  const rows = shape.length;
  const cols = shape[0].length;
  const stepX = boardRect.width / BOARD_SIZE;
  const stepY = boardRect.height / BOARD_SIZE;

  const { x: centerX, y: centerY } = getDragVisualCenter(drag);
  const pieceTopLeftX = centerX - (cols * stepX) / 2;
  const pieceTopLeftY = centerY - (rows * stepY) / 2;

  const anchorCol = Math.round((pieceTopLeftX - boardRect.left) / stepX);
  const anchorRow = Math.round((pieceTopLeftY - boardRect.top) / stepY);

  if (!canPlacePiece(board, shape, anchorRow, anchorCol)) {
    return null;
  }

  return {
    anchorRow,
    anchorCol,
    cells: getPlacedCellCoords(shape, anchorRow, anchorCol),
  };
}

/**
 * Generates a subtle, soft matte silicone pickup cue when lifting a piece from the tray.
 */
function playSiliconeLiftSound(soundEnabled = true): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.042);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    osc.connect(gain);
    gain.connect(output);
    osc.start(now);
    osc.stop(now + 0.052);

    const airOsc = ctx.createOscillator();
    const airFilter = ctx.createBiquadFilter();
    const airGain = ctx.createGain();
    airOsc.type = "triangle";
    airOsc.frequency.setValueAtTime(440, now);
    airOsc.frequency.exponentialRampToValueAtTime(580, now + 0.028);

    airFilter.type = "lowpass";
    airFilter.frequency.setValueAtTime(1050, now);

    airGain.gain.setValueAtTime(0.0001, now);
    airGain.gain.linearRampToValueAtTime(0.06, now + 0.004);
    airGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    airOsc.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(output);
    airOsc.start(now);
    airOsc.stop(now + 0.036);
  } catch { }
}

/**
 * Generates a subtle downward silicone cushion settle cue when a piece returns to tray.
 */
function playSiliconeReturnSound(soundEnabled = true): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);

    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(145, now + 0.055);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(520, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(output);
    osc.start(now);
    osc.stop(now + 0.068);
  } catch { }
}

/**
 * Generates a balanced, crisp low-frequency sine/triangle burst for a tactile
 * matte silicone block placement thud.
 */
function playSiliconeThudSound(soundEnabled = true, isDucked = false): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);
    const duckMultiplier = isDucked ? 0.85 : 1;

    // 1. Warm Silicone Body calibrated for small phone speakers
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = "sine";
    bodyOsc.frequency.setValueAtTime(215, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(92, now + 0.095);

    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.56 * duckMultiplier, now + 0.005);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.105);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(output);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.115);

    // 2. Thick Matte Cushion
    const tapOsc = ctx.createOscillator();
    const tapFilter = ctx.createBiquadFilter();
    const tapGain = ctx.createGain();
    tapOsc.type = "triangle";
    tapOsc.frequency.setValueAtTime(310, now);
    tapOsc.frequency.exponentialRampToValueAtTime(135, now + 0.068);

    tapFilter.type = "lowpass";
    tapFilter.frequency.setValueAtTime(780, now);

    tapGain.gain.setValueAtTime(0.0001, now);
    tapGain.gain.linearRampToValueAtTime(0.32 * duckMultiplier, now + 0.004);
    tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.074);

    tapOsc.connect(tapFilter);
    tapFilter.connect(tapGain);
    tapGain.connect(output);
    tapOsc.start(now);
    tapOsc.stop(now + 0.08);

    // 3. Crisp Silicone Contact Transient (tactile weight, zero wood)
    const contactOsc = ctx.createOscillator();
    const contactFilter = ctx.createBiquadFilter();
    const contactGain = ctx.createGain();
    contactOsc.type = "triangle";
    contactOsc.frequency.setValueAtTime(920, now);
    contactOsc.frequency.exponentialRampToValueAtTime(460, now + 0.02);

    contactFilter.type = "bandpass";
    contactFilter.frequency.setValueAtTime(920, now);
    contactFilter.Q.setValueAtTime(1.4, now);

    contactGain.gain.setValueAtTime(0.0001, now);
    contactGain.gain.linearRampToValueAtTime(0.18 * duckMultiplier, now + 0.002);
    contactGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    contactOsc.connect(contactFilter);
    contactFilter.connect(contactGain);
    contactGain.connect(output);
    contactOsc.start(now);
    contactOsc.stop(now + 0.028);
  } catch { }
}

const STREAK_SEMITONES = [0, 2, 4, 7, 9, 12, 14, 16] as const;

/**
 * Generates a unified Silicone Tumble Cascade synchronized with the falling tile wave
 * (35ms post-thud onset, dual-axis streak ladder + combo harmony/gravity/air add-ons, Audio Tail Protection).
 */
function playMarimbaClearSound(
  comboCount = 1,
  streakCount = 1,
  soundEnabled = true
): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const cascadeStart = now + 0.035;
    const output = getBlocksAudioOutput(ctx);
    const effectiveCombo = Math.max(1, comboCount);
    const effectiveStreak = Math.max(1, streakCount);
    const microDrift = 0.98 + Math.random() * 0.04; // ±2% organic variation

    const cushionFilter = ctx.createBiquadFilter();
    cushionFilter.type = "lowpass";
    cushionFilter.frequency.setValueAtTime(1450, cascadeStart);
    cushionFilter.Q.setValueAtTime(0.7, cascadeStart);
    cushionFilter.connect(output);

    // Warm mid-register pentatonic ladder (C4..E5)
    const CASCADE_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

    // Axis 1: 8-step major pentatonic streak ladder
    const semitoneShift =
      STREAK_SEMITONES[
        Math.min(Math.max(effectiveStreak - 1, 0), STREAK_SEMITONES.length - 1)
      ];
    const pitchMultiplier = Math.pow(2, semitoneShift / 12) * microDrift;

    // 1. Core Base — Rhythmic Silicone Tumble Pops ("gadar-gadar-gadar" matching the fall wave)
    const popCount = effectiveCombo === 1 ? 5 : effectiveCombo === 2 ? 6 : 8;
    let offsetSec = 0;

    for (let i = 0; i < popCount; i += 1) {
      const start = cascadeStart + offsetSec;
      const freq = CASCADE_NOTES[i % CASCADE_NOTES.length] * pitchMultiplier;
      const bodyPeak = popCount > 1 ? 0.26 - (0.06 * i) / (popCount - 1) : 0.26;

      // Warm pitched silicone body with quick pitch-drop
      const bodyOsc = ctx.createOscillator();
      const bodyGain = ctx.createGain();
      bodyOsc.type = "sine";
      bodyOsc.frequency.setValueAtTime(freq * 1.14, start);
      bodyOsc.frequency.exponentialRampToValueAtTime(freq, start + 0.02);

      bodyGain.gain.setValueAtTime(0.0001, start);
      bodyGain.gain.linearRampToValueAtTime(bodyPeak, start + 0.005);
      bodyGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.115);

      const bodyVoice: ActiveSustainedAudioVoice = { gain: bodyGain, oscs: [bodyOsc] };
      activeSustainedBlocksVoices.add(bodyVoice);
      bodyOsc.onended = () => {
        activeSustainedBlocksVoices.delete(bodyVoice);
      };

      bodyOsc.connect(bodyGain);
      bodyGain.connect(output);
      bodyOsc.start(start);
      bodyOsc.stop(start + 0.125);

      // Soft matte cushion harmonic
      const cushionOsc = ctx.createOscillator();
      const cushionGain = ctx.createGain();
      cushionOsc.type = "triangle";
      cushionOsc.frequency.setValueAtTime(freq * 1.5, start);
      cushionOsc.frequency.exponentialRampToValueAtTime(freq, start + 0.02);

      cushionGain.gain.setValueAtTime(0.0001, start);
      cushionGain.gain.linearRampToValueAtTime(0.11, start + 0.004);
      cushionGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.065);

      const cushionVoice: ActiveSustainedAudioVoice = {
        gain: cushionGain,
        oscs: [cushionOsc],
      };
      activeSustainedBlocksVoices.add(cushionVoice);
      cushionOsc.onended = () => {
        activeSustainedBlocksVoices.delete(cushionVoice);
      };

      cushionOsc.connect(cushionGain);
      cushionGain.connect(cushionFilter);
      cushionOsc.start(start);
      cushionOsc.stop(start + 0.075);

      const stepDelay = popCount > 1 ? 0.034 - (0.008 * i) / (popCount - 1) : 0.034;
      offsetSec += stepDelay;
    }

    // 2. Smart Combo Add-Ons (weight scaling for 1 vs 2 vs 3–4+ simultaneous clears)
    if (effectiveCombo === 1) {
      const rootFilter = ctx.createBiquadFilter();
      rootFilter.type = "lowpass";
      rootFilter.frequency.setValueAtTime(900, cascadeStart);
      rootFilter.connect(output);

      const rootOsc = ctx.createOscillator();
      const rootGain = ctx.createGain();
      rootOsc.type = "sine";
      rootOsc.frequency.setValueAtTime(261.63 * pitchMultiplier, cascadeStart);

      rootGain.gain.setValueAtTime(0.0001, cascadeStart);
      rootGain.gain.linearRampToValueAtTime(0.13, cascadeStart + 0.008);
      rootGain.gain.exponentialRampToValueAtTime(0.0001, cascadeStart + 0.21);

      const rootVoice: ActiveSustainedAudioVoice = { gain: rootGain, oscs: [rootOsc] };
      activeSustainedBlocksVoices.add(rootVoice);
      rootOsc.onended = () => {
        activeSustainedBlocksVoices.delete(rootVoice);
      };

      rootOsc.connect(rootGain);
      rootGain.connect(rootFilter);
      rootOsc.start(cascadeStart);
      rootOsc.stop(cascadeStart + 0.225);
    } else if (effectiveCombo === 2) {
      [
        { freq: 261.63, peak: 0.16 },
        { freq: 392.0, peak: 0.12 },
      ].forEach(({ freq, peak }) => {
        const chordOsc = ctx.createOscillator();
        const chordGain = ctx.createGain();
        chordOsc.type = "sine";
        chordOsc.frequency.setValueAtTime(freq * pitchMultiplier, cascadeStart);

        chordGain.gain.setValueAtTime(0.0001, cascadeStart);
        chordGain.gain.linearRampToValueAtTime(peak, cascadeStart + 0.01);
        chordGain.gain.exponentialRampToValueAtTime(0.0001, cascadeStart + 0.26);

        const voice: ActiveSustainedAudioVoice = { gain: chordGain, oscs: [chordOsc] };
        activeSustainedBlocksVoices.add(voice);
        chordOsc.onended = () => {
          activeSustainedBlocksVoices.delete(voice);
        };

        chordOsc.connect(chordGain);
        chordGain.connect(cushionFilter);
        chordOsc.start(cascadeStart);
        chordOsc.stop(cascadeStart + 0.275);
      });

      const dropOsc = ctx.createOscillator();
      const dropGain = ctx.createGain();
      dropOsc.type = "sine";
      dropOsc.frequency.setValueAtTime(145, cascadeStart);
      dropOsc.frequency.exponentialRampToValueAtTime(68, cascadeStart + 0.17);

      dropGain.gain.setValueAtTime(0.0001, cascadeStart);
      dropGain.gain.linearRampToValueAtTime(0.16, cascadeStart + 0.008);
      dropGain.gain.exponentialRampToValueAtTime(0.0001, cascadeStart + 0.17);

      const dropVoice: ActiveSustainedAudioVoice = { gain: dropGain, oscs: [dropOsc] };
      activeSustainedBlocksVoices.add(dropVoice);
      dropOsc.onended = () => {
        activeSustainedBlocksVoices.delete(dropVoice);
      };

      dropOsc.connect(dropGain);
      dropGain.connect(output);
      dropOsc.start(cascadeStart);
      dropOsc.stop(cascadeStart + 0.185);
    } else {
      [
        { freq: 261.63, peak: 0.18 },
        { freq: 329.63, peak: 0.13 },
        { freq: 392.0, peak: 0.13 },
      ].forEach(({ freq, peak }) => {
        const triadOsc = ctx.createOscillator();
        const triadGain = ctx.createGain();
        triadOsc.type = "sine";
        triadOsc.frequency.setValueAtTime(freq * pitchMultiplier, cascadeStart);

        triadGain.gain.setValueAtTime(0.0001, cascadeStart);
        triadGain.gain.linearRampToValueAtTime(peak, cascadeStart + 0.01);
        triadGain.gain.exponentialRampToValueAtTime(0.0001, cascadeStart + 0.31);

        const voice: ActiveSustainedAudioVoice = { gain: triadGain, oscs: [triadOsc] };
        activeSustainedBlocksVoices.add(voice);
        triadOsc.onended = () => {
          activeSustainedBlocksVoices.delete(voice);
        };

        triadOsc.connect(triadGain);
        triadGain.connect(cushionFilter);
        triadOsc.start(cascadeStart);
        triadOsc.stop(cascadeStart + 0.325);
      });

      const whooshFilter = ctx.createBiquadFilter();
      whooshFilter.type = "lowpass";
      whooshFilter.frequency.setValueAtTime(420, cascadeStart);
      whooshFilter.connect(output);

      const whooshOsc = ctx.createOscillator();
      const whooshGain = ctx.createGain();
      whooshOsc.type = "sine";
      whooshOsc.frequency.setValueAtTime(170, cascadeStart);
      whooshOsc.frequency.exponentialRampToValueAtTime(56, cascadeStart + 0.22);

      whooshGain.gain.setValueAtTime(0.0001, cascadeStart);
      whooshGain.gain.linearRampToValueAtTime(0.22, cascadeStart + 0.01);
      whooshGain.gain.exponentialRampToValueAtTime(0.0001, cascadeStart + 0.22);

      const whooshVoice: ActiveSustainedAudioVoice = { gain: whooshGain, oscs: [whooshOsc] };
      activeSustainedBlocksVoices.add(whooshVoice);
      whooshOsc.onended = () => {
        activeSustainedBlocksVoices.delete(whooshVoice);
      };

      whooshOsc.connect(whooshGain);
      whooshGain.connect(whooshFilter);
      whooshOsc.start(cascadeStart);
      whooshOsc.stop(cascadeStart + 0.235);

      const shimmerFilter = ctx.createBiquadFilter();
      shimmerFilter.type = "lowpass";
      shimmerFilter.frequency.setValueAtTime(2600, cascadeStart);
      shimmerFilter.connect(output);

      const shimmerStart = cascadeStart + 0.02;
      [783.99, 1046.5].forEach((rawFreq) => {
        const airOsc = ctx.createOscillator();
        const airGain = ctx.createGain();
        airOsc.type = "sine";
        airOsc.frequency.setValueAtTime(rawFreq * pitchMultiplier, shimmerStart);

        airGain.gain.setValueAtTime(0.0001, shimmerStart);
        airGain.gain.linearRampToValueAtTime(0.055, shimmerStart + 0.01);
        airGain.gain.exponentialRampToValueAtTime(0.0001, shimmerStart + 0.19);

        const airVoice: ActiveSustainedAudioVoice = { gain: airGain, oscs: [airOsc] };
        activeSustainedBlocksVoices.add(airVoice);
        airOsc.onended = () => {
          activeSustainedBlocksVoices.delete(airVoice);
        };

        airOsc.connect(airGain);
        airGain.connect(shimmerFilter);
        airOsc.start(shimmerStart);
        airOsc.stop(shimmerStart + 0.205);
      });
    }
  } catch { }
}

/**
 * Short C Major Pentatonic 3-note Zen sparkle when crossing previous best mid-game.
 */
function playMidGameBestShimmerSound(soundEnabled = true): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);
    const notes = [783.99, 1046.5, 1318.51]; // G5 -> C6 -> E6 (C Major Pentatonic)

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.068;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(2450, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);

      const voice: ActiveSustainedAudioVoice = { gain, oscs: [osc] };
      activeSustainedBlocksVoices.add(voice);
      osc.onended = () => {
        activeSustainedBlocksVoices.delete(voice);
      };

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(output);
      osc.start(start);
      osc.stop(start + 0.28);
    });
  } catch { }
}

/**
 * Short fire-and-forget 2-note descending silicone-marimba sigh on Out of Moves.
 */
function playOutOfMovesSighSound(soundEnabled = true): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);
    const notes = [329.63, 246.94]; // E4 -> B3

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.105;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.96, start + 0.16);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(980, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.17, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.19);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(output);
      osc.start(start);
      osc.stop(start + 0.21);
    });
  } catch { }
}

/**
 * Short fire-and-forget UI tap cue for Play Again / Back to Home actions.
 */
function playModalTapSound(
  variant: "playAgain" | "backHome",
  soundEnabled = true
): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "sine";
    if (variant === "playAgain") {
      osc.frequency.setValueAtTime(340, now);
      osc.frequency.exponentialRampToValueAtTime(460, now + 0.055);
    } else {
      osc.frequency.setValueAtTime(290, now);
      osc.frequency.exponentialRampToValueAtTime(220, now + 0.06);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    osc.connect(gain);
    gain.connect(output);
    osc.start(now);
    osc.stop(now + 0.13);
  } catch { }
}

/**
 * Repeating soft score count-up tick (+3% rising pitch per tick) with fade-out protection.
 */
function playScoreCountTickSound(tickIndex: number, soundEnabled = true): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);
    const freq = 520 * Math.min(1.85, Math.pow(1.03, tickIndex));

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.055, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);

    const voice: ActiveSustainedAudioVoice = { gain, oscs: [osc] };
    activeSustainedBlocksVoices.add(voice);
    osc.onended = () => {
      activeSustainedBlocksVoices.delete(voice);
    };

    osc.connect(gain);
    gain.connect(output);
    osc.start(now);
    osc.stop(now + 0.05);
  } catch { }
}

/**
 * Sustained 3-note ascending New Best Zen chord with 50ms interruption fade protection.
 */
function playNewBestChordSound(soundEnabled = true): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(2200, now);
    filter.Q.setValueAtTime(0.65, now);
    filter.connect(output);

    notes.forEach((freq, idx) => {
      const start = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const shimmer = ctx.createOscillator();
      const voiceGain = ctx.createGain();
      const shimmerGain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      shimmer.type = "sine";
      shimmer.frequency.setValueAtTime(freq * 2, start);

      voiceGain.gain.setValueAtTime(0.0001, start);
      voiceGain.gain.linearRampToValueAtTime(0.16, start + 0.012);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.48);

      shimmerGain.gain.setValueAtTime(0.0001, start);
      shimmerGain.gain.linearRampToValueAtTime(0.025, start + 0.01);
      shimmerGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

      const voice: ActiveSustainedAudioVoice = {
        gain: voiceGain,
        oscs: [osc, shimmer],
      };
      activeSustainedBlocksVoices.add(voice);
      osc.onended = () => {
        activeSustainedBlocksVoices.delete(voice);
      };

      osc.connect(voiceGain);
      shimmer.connect(shimmerGain);
      shimmerGain.connect(voiceGain);
      voiceGain.connect(filter);

      osc.start(start);
      shimmer.start(start);
      osc.stop(start + 0.5);
      shimmer.stop(start + 0.24);
    });
  } catch { }
}

/**
 * Soft silicone double-tick cue fired on Time Rush completed minute / 1:00 marks.
 */
function playRushMinuteMarkerSound(soundEnabled = true): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);
    [659.25, 783.99].forEach((freq, idx) => {
      const start = now + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.075, start + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.065);

      osc.connect(gain);
      gain.connect(output);
      osc.start(start);
      osc.stop(start + 0.07);
    });
  } catch { }
}

/**
 * Crisp tactile Time Rush final-15s per-second tick (gently stepping pitch up on final 5s).
 */
function playRushFinalTickSound(remainingSec: number, soundEnabled = true): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);
    const freq = remainingSec <= 5 ? 740 + (5 - remainingSec) * 75 : 640;
    const peakGain = remainingSec <= 5 ? 0.095 : 0.062;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    osc.connect(gain);
    gain.connect(output);
    osc.start(now);
    osc.stop(now + 0.055);
  } catch { }
}

/**
 * Decisive soft chime on 0:00 Time's Up expiration.
 */
function playRushTimeUpChimeSound(soundEnabled = true): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);
    [523.25, 392.0].forEach((freq, idx) => {
      const start = now + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);

      osc.connect(gain);
      gain.connect(output);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  } catch { }
}

/**
 * Bright positive Zen silicone chime for #2 / #3 Podium finishes (#1 uses playNewBestChordSound fanfare).
 */
function playPodiumChimeSound(rank: number, soundEnabled = true): void {
  if (rank <= 1) {
    playNewBestChordSound(soundEnabled);
    return;
  }
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);
    [523.25, 659.25].forEach((freq, idx) => {
      const start = now + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.13, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);

      osc.connect(gain);
      gain.connect(output);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  } catch { }
}

/**
 * Fire-and-forget Block Sync settings/history UI audio cues with ±3% pitch variation.
 */
function playBlockSyncSettingsUiSound(
  cue: BlockSyncSettingsAudioCue,
  soundEnabled = true
): void {
  if (!soundEnabled || getSettings().soundEffects === false) return;
  const ctx = getBlocksAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const output = getBlocksAudioOutput(ctx);
    const microShift = 0.97 + Math.random() * 0.06; // ±3% organic micro-variation

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";

    if (cue === "toggleOn" || cue === "open") {
      const f0 = (cue === "open" ? 360 : 410) * microShift;
      const f1 = (cue === "open" ? 500 : 590) * microShift;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + 0.055);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      osc.connect(gain);
      gain.connect(output);
      osc.start(now);
      osc.stop(now + 0.095);
    } else if (cue === "toggleOff" || cue === "close") {
      const f0 = (cue === "close" ? 420 : 470) * microShift;
      const f1 = (cue === "close" ? 280 : 320) * microShift;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + 0.058);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.1, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
      osc.connect(gain);
      gain.connect(output);
      osc.start(now);
      osc.stop(now + 0.095);
    } else if (cue === "replayConfirm") {
      const notes = [440 * microShift, 659.25 * microShift];
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.05;
        const nOsc = ctx.createOscillator();
        const nGain = ctx.createGain();
        nOsc.type = "sine";
        nOsc.frequency.setValueAtTime(freq, start);
        nGain.gain.setValueAtTime(0.0001, start);
        nGain.gain.linearRampToValueAtTime(0.13, start + 0.006);
        nGain.gain.exponentialRampToValueAtTime(0.0001, start + 0.14);
        nOsc.connect(nGain);
        nGain.connect(output);
        nOsc.start(start);
        nOsc.stop(start + 0.15);
      });
    } else {
      // Soft row tap
      osc.frequency.setValueAtTime(370 * microShift, now);
      osc.frequency.exponentialRampToValueAtTime(440 * microShift, now + 0.036);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.09, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
      osc.connect(gain);
      gain.connect(output);
      osc.start(now);
      osc.stop(now + 0.075);
    }
  } catch { }
}

type BlockSyncHapticKind =
  | "light"
  | "medium"
  | "combo"
  | "success"
  | "success-double"
  | "warning";

function triggerBlockSyncHaptic(kind: BlockSyncHapticKind): void {
  if (!isHapticsEnabled() || getSettings().vibrations === false) return;
  try {
    if (Capacitor.isNativePlatform()) {
      if (kind === "light") {
        void Haptics.impact({ style: ImpactStyle.Light }).catch(() => { });
      } else if (kind === "medium" || kind === "combo") {
        void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => { });
      } else if (kind === "success") {
        void Haptics.notification({ type: NotificationType.Success }).catch(() => { });
      } else if (kind === "success-double") {
        void Haptics.notification({ type: NotificationType.Success }).catch(() => { });
        window.setTimeout(() => {
          void Haptics.notification({ type: NotificationType.Success }).catch(() => { });
        }, 120);
      } else if (kind === "warning") {
        void Haptics.notification({ type: NotificationType.Warning }).catch(() => { });
      }
      return;
    }

    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      if (kind === "light") navigator.vibrate(10);
      else if (kind === "medium") navigator.vibrate(24);
      else if (kind === "combo") navigator.vibrate([12, 34, 18]);
      else if (kind === "success") navigator.vibrate(18);
      else if (kind === "success-double") navigator.vibrate([16, 48, 28]);
      else if (kind === "warning") navigator.vibrate([24, 36, 18]);
    }
  } catch { }
}

function triggerHapticSnap(groupsCleared = 0, isCelebration = false): void {
  if (isCelebration || groupsCleared >= 2) {
    triggerBlockSyncHaptic("success-double");
  } else if (groupsCleared > 0) {
    triggerBlockSyncHaptic("success");
  } else {
    triggerBlockSyncHaptic("medium");
  }
}

function checkBlockSyncReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Shared sculpted 3D metallic gold-and-pastel specular emblem for Block Sync
 * mid-game record crossings and Beat 3 celebration crest (zero flat wireframe outline).
 */
const BlockSyncSculptedGlint: React.FC<{
  tone: "record" | "podium" | "time_up" | "quiet";
  darkMode: boolean;
  uidSuffix: string;
  sizeClass?: string;
}> = ({ tone, darkMode, uidSuffix, sizeClass = "w-12 h-12 sm:w-14 sm:h-14" }) => {
  const isCoolTone = tone === "time_up";
  const bodyGradId = `bs-glint-body-${uidSuffix}`;
  const bevelGradId = `bs-glint-bevel-${uidSuffix}`;
  const specGradId = `bs-glint-spec-${uidSuffix}`;
  const gemGradId = `bs-glint-gem-${uidSuffix}`;

  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`relative shrink-0 ${sizeClass} ${isCoolTone
        ? darkMode
          ? "drop-shadow-[0_6px_18px_rgba(56,189,248,0.45)]"
          : "drop-shadow-[0_6px_16px_rgba(43,140,238,0.34)]"
        : darkMode
          ? "drop-shadow-[0_6px_20px_rgba(251,191,36,0.5)]"
          : "drop-shadow-[0_6px_18px_rgba(217,119,6,0.36)]"
        }`}
      fill="none"
    >
      <defs>
        <linearGradient id={bodyGradId} x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          {isCoolTone ? (
            <>
              <stop offset="0%" stopColor="#F0F9FF" />
              <stop offset="42%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#0284C7" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="38%" stopColor="#FDE047" />
              <stop offset="78%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </>
          )}
        </linearGradient>
        <linearGradient id={bevelGradId} x1="32" y1="30" x2="32" y2="54" gradientUnits="userSpaceOnUse">
          {isCoolTone ? (
            <>
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0369A1" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#92400E" />
            </>
          )}
        </linearGradient>
        <linearGradient id={specGradId} x1="16" y1="12" x2="46" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={gemGradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor={isCoolTone ? "#BAE6FD" : "#FEF3C7"} />
          <stop offset="100%" stopColor={isCoolTone ? "#0EA5E9" : "#D97706"} />
        </radialGradient>
      </defs>

      {isCoolTone ? (
        <>
          {/* Sculpted Faceted Diamond Starburst Emblem */}
          <path d="M32 6 L44 22 L32 32 L20 22 Z" fill={`url(#${bodyGradId})`} />
          <path d="M32 6 L32 32 L20 22 Z" fill={`url(#${specGradId})`} />
          <path d="M20 22 L32 32 L12 38 Z" fill={`url(#${bodyGradId})`} opacity="0.92" />
          <path d="M44 22 L52 38 L32 32 Z" fill={`url(#${bevelGradId})`} />
          <path d="M12 38 L32 32 L32 58 Z" fill={`url(#${bevelGradId})`} opacity="0.94" />
          <path d="M52 38 L32 58 L32 32 Z" fill={`url(#${bevelGradId})`} />
          <circle cx="32" cy="31" r="4.5" fill={`url(#${gemGradId})`} />
        </>
      ) : (
        <>
          {/* Sculpted 3D Metallic Gold-and-Pastel Crown & Top Diamond Glint */}
          <path
            d="M11 43 L14 21 L24 31 L32 14 L40 31 L50 21 L53 43 Z"
            fill={`url(#${bodyGradId})`}
          />
          {/* Left-side specular highlight facet */}
          <path
            d="M14 21 L24 31 L32 14 L32 43 L11 43 Z"
            fill={`url(#${specGradId})`}
          />
          {/* Rich lower gold/amber bevel base bar */}
          <rect x="11" y="43" width="42" height="8" rx="4" fill={`url(#${bevelGradId})`} />
          <rect x="13" y="43.8" width="38" height="2" rx="1" fill="#FFFFFF" opacity="0.45" />
          {/* Sculpted pastel-pearl tip spheres & center jewel */}
          <circle cx="14" cy="19.5" r="3" fill={`url(#${gemGradId})`} />
          <circle cx="32" cy="12" r="3.8" fill={`url(#${gemGradId})`} />
          <circle cx="50" cy="19.5" r="3" fill={`url(#${gemGradId})`} />
          <path d="M32 25 L36.5 32 L32 39 L27.5 32 Z" fill={`url(#${gemGradId})`} />
        </>
      )}
    </svg>
  );
};

/**
 * Cornerless, borderless multi-stop radial atmospheric mist backdrop:
 * dense theme color directly behind text for 100% legibility -> seamless fade to 0 alpha.
 */
const BlockSyncFeatheredAura: React.FC<{
  tone: "record" | "podium" | "time_up" | "quiet";
  darkMode: boolean;
}> = ({ tone, darkMode }) => {
  const isCool = tone === "time_up";
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -inset-x-28 -inset-y-16 select-none"
    >
      {/* Primary dense theme mist core fading to 0 well before container edges */}
      <div
        className="absolute inset-0 blur-xl"
        style={{
          background: darkMode
            ? "radial-gradient(ellipse 56% 46% at 50% 54%, rgba(20, 26, 33, 0.96) 0%, rgba(20, 26, 33, 0.88) 38%, rgba(20, 26, 33, 0.45) 64%, rgba(20, 26, 33, 0) 86%)"
            : "radial-gradient(ellipse 56% 46% at 50% 54%, rgba(244, 248, 251, 0.97) 0%, rgba(244, 248, 251, 0.9) 38%, rgba(244, 248, 251, 0.48) 64%, rgba(244, 248, 251, 0) 86%)",
        }}
      />
      {/* Soft warm gold or cool sky atmospheric shimmer mist */}
      <div
        className="absolute inset-0 blur-2xl"
        style={{
          background: isCool
            ? darkMode
              ? "radial-gradient(ellipse 46% 38% at 50% 42%, rgba(56, 189, 248, 0.24) 0%, rgba(20, 26, 33, 0) 76%)"
              : "radial-gradient(ellipse 46% 38% at 50% 42%, rgba(56, 189, 248, 0.22) 0%, rgba(244, 248, 251, 0) 76%)"
            : darkMode
              ? "radial-gradient(ellipse 46% 38% at 50% 42%, rgba(251, 191, 36, 0.24) 0%, rgba(20, 26, 33, 0) 76%)"
              : "radial-gradient(ellipse 46% 38% at 50% 42%, rgba(251, 191, 36, 0.26) 0%, rgba(244, 248, 251, 0) 76%)",
        }}
      />
    </div>
  );
};

/**
 * Block Sync (/blocks) — Zen 9x9 Sudoku-Block Hybrid.
 * Phase 2.1 locks Spawner Tray overflow auto-scaling for all 12 shapes across 5 pastel
 * families, calibrated deep charcoal Dark Mode contrast, board action bar, Web Audio
 * synthesis, Vault persistence, and interactive "How to Play" tutorial.
 */
export const BlockSyncGame: React.FC<BlockSyncGameProps> = ({
  darkMode,
  uid,
  soundEffects,
  vibrations,
  language: _language,
  isSettingsOpen = false,
  hasPendingMultiplayerRoom = false,
  suppressAutoHowToPlay = false,
  launchConfig = null,
  onCloseSettings,
  onToggleSoundEffects,
  onToggleVibrations,
  onLanguageChange: _onLanguageChange,
  onBackHome,
  onOpenMoreGames: _onOpenMoreGames,
  onOpenMultiplayer,
  onModalOpenChange,
  closeModalRef,
  registerReplayTrigger,
  multiplayerRoom = null,
  roomStandings,
  onSubmitRoomResult,
  onLeaveMultiplayerRoom,
}) => {
  const { t } = useTranslation();
  const tRef = useRef(t);
  tRef.current = t;
  const isRoomMode = Boolean(multiplayerRoom);
  const effectiveMode: BlockSyncRoomMode = multiplayerRoom?.mode ?? launchConfig?.mode ?? "classic";
  const effectiveTimeLimitSec = multiplayerRoom?.timeLimitSec ?? launchConfig?.timeLimitSec ?? 180;
  const activeSeed: number | null = multiplayerRoom?.roomSeed ?? launchConfig?.seed ?? null;
  const isUndoAllowed = multiplayerRoom
    ? multiplayerRoom.undoAllowed
    : (launchConfig?.undoAllowed ?? true);

  const initialSessionRef = useRef<BlocksSavedSession | null | undefined>(undefined);
  const initialPendingRoomRef = useRef<BlockSyncPendingRoomSession | null | undefined>(undefined);
  if (initialSessionRef.current === undefined) {
    if (multiplayerRoom) {
      // Never load or overwrite Solo saved session while inside a multiplayer room
      initialSessionRef.current = null;
      const candidateRoom = getPendingBlocksRoomSession(uid, multiplayerRoom.roomCode);
      initialPendingRoomRef.current =
        candidateRoom &&
          candidateRoom.config.roomSeed === multiplayerRoom.roomSeed &&
          candidateRoom.config.mode === multiplayerRoom.mode
          ? candidateRoom
          : null;
    } else if (launchConfig?.resumeSession) {
      initialPendingRoomRef.current = null;
      initialSessionRef.current = launchConfig.resumeSession;
    } else if (effectiveMode === "classic" && activeSeed === null) {
      initialPendingRoomRef.current = null;
      const candidate = loadBlocksSavedSession(uid);
      initialSessionRef.current =
        candidate &&
          candidate.boardState.every((row) =>
            row.every((cell) => !cell || cell.color in PASTEL_TILE_CLASSES_LIGHT)
          ) &&
          candidate.currentBlocks.every((p) => !p || p.color in PASTEL_TILE_CLASSES_LIGHT)
          ? candidate
          : null;
    } else {
      initialPendingRoomRef.current = null;
      initialSessionRef.current = null;
    }
  }
  const restoredSession = initialSessionRef.current;
  const restoredPendingRoom = initialPendingRoomRef.current ?? null;

  const restoreBoardFromPending = (rawBoard: (string | null)[][]): BoardState =>
    rawBoard.map((row) =>
      row.map((cellColor) =>
        cellColor && cellColor in PASTEL_TILE_CLASSES_LIGHT
          ? { color: cellColor as PastelColorKey }
          : null
      )
    );

  const restoreTrayFromPending = (
    slots: Array<BlockSyncPendingRoomTraySlot | null>,
    roomSeed?: number,
    trayIndex?: number
  ): (PolyominoPiece | null)[] => {
    const mapped = slots.map((slot) => {
      if (!slot) return null;
      const color = (
        slot.colorKey in PASTEL_TILE_CLASSES_LIGHT ? slot.colorKey : "sky"
      ) as PastelColorKey;
      return {
        uid: slot.id,
        shapeId: slot.shapeId as BlockShapeId,
        variantId: slot.id,
        shape: slot.cells.map((row) => row.map((v) => (v ? 1 : 0) as 0 | 1)),
        color,
      };
    });
    if (mapped.every((s) => s === null) && typeof roomSeed === "number") {
      return generateSeededBlockTray(roomSeed, trayIndex ?? 0);
    }
    return mapped;
  };

  const [boardState, setBoardState] = useState<BoardState>(() => {
    if (restoredSession) {
      return cloneStableBoard(restoredSession.boardState as BoardState);
    }
    if (restoredPendingRoom) {
      return restoreBoardFromPending(restoredPendingRoom.board);
    }
    return createEmptyBoard();
  });
  const [currentBlocks, setCurrentBlocks] = useState<(PolyominoPiece | null)[]>(() => {
    if (restoredSession) {
      return cloneTrayBlocks(restoredSession.currentBlocks as (PolyominoPiece | null)[]);
    }
    if (restoredPendingRoom && multiplayerRoom) {
      return restoreTrayFromPending(
        restoredPendingRoom.tray,
        multiplayerRoom.roomSeed,
        restoredPendingRoom.roomTrayIndex
      );
    }
    if (activeSeed !== null) {
      return generateSeededBlockTray(activeSeed, 0);
    }
    return spawnThreeBlocks(0);
  });
  const reducedMotion = useMemo(() => checkBlockSyncReducedMotion(), []);
  const [score, setScore] = useState<number>(
    () => restoredSession?.score ?? restoredPendingRoom?.score ?? 0
  );
  const [bestScore, setBestScore] = useState<number>(() => loadBlocksVault(uid).bestScore);
  const [initialSessionBest, setInitialSessionBest] = useState<number>(
    () => loadBlocksVault(uid).bestScore
  );
  const [rushRemainingSec, setRushRemainingSec] = useState<number | null>(() => {
    if (effectiveMode !== "rush") return null;
    if (restoredPendingRoom?.rushEndAt) {
      return Math.max(0, Math.ceil((restoredPendingRoom.rushEndAt - Date.now()) / 1000));
    }
    return effectiveTimeLimitSec;
  });
  const [clearFeedback, setClearFeedback] = useState<ClearFeedback | null>(null);
  const [isBoardLockedBeat, setIsBoardLockedBeat] = useState<boolean>(false);
  const [trayDealState, setTrayDealState] = useState<{
    key: number;
    shouldAnimate: boolean;
  }>({ key: 1, shouldAnimate: false });
  const [placedPopKeys, setPlacedPopKeys] = useState<Set<string>>(() => new Set());
  const [clearShockwaves, setClearShockwaves] = useState<
    Array<{ id: number; cxPct: number; cyPct: number; isCombo: boolean }>
  >([]);
  const [fallingTiles, setFallingTiles] = useState<FallingClearTile[]>([]);
  const [midGameBestBanner, setMidGameBestBanner] = useState<{
    id: number;
    exiting: boolean;
  } | null>(null);
  const [milestoneRain, setMilestoneRain] = useState<{
    active: boolean;
    burstKey: number;
  }>({ active: false, burstKey: 0 });
  const [bestCardGoldPulse, setBestCardGoldPulse] = useState<boolean>(false);
  const [endFinalePhase, setEndFinalePhase] = useState<
    "idle" | "beat1_settle" | "beat2_elevate" | "beat3_crest" | "beat4_modal"
  >("idle");
  const [showFinaleRibbon, setShowFinaleRibbon] = useState<boolean>(false);
  const [crestDissolving, setCrestDissolving] = useState<boolean>(false);
  const [finaleContext, setFinaleContext] = useState<{
    isCelebratory: boolean;
    headline: string;
    tone: "record" | "podium" | "time_up" | "quiet";
    isNewBest: boolean;
    selfRank: number | null;
  }>({
    isCelebratory: false,
    headline: "",
    tone: "quiet",
    isNewBest: false,
    selfRank: null,
  });
  const [finaleConfetti, setFinaleConfetti] = useState<{
    active: boolean;
    burstKey: number;
    intensity: "full" | "podium";
  }>({ active: false, burstKey: 0, intensity: "podium" });
  const [isEndGamePeeking, setIsEndGamePeeking] = useState<boolean>(false);
  const [hasPeekedThisRun, setHasPeekedThisRun] = useState<boolean>(false);
  const [gameOverSummary, setGameOverSummary] = useState<GameOverSummary | null>(null);
  const [dragState, setDragState] = useState<ActiveDragState | null>(null);
  const [hoverCells, setHoverCells] = useState<GridCoord[]>([]);
  const [clearPreviewSteps, setClearPreviewSteps] = useState<Map<string, number>>(
    () => new Map()
  );
  const [hoverWaveSignature, setHoverWaveSignature] = useState<string>("");
  const lastHoverSignatureRef = useRef<string>("");
  const lastClearPreviewSigRef = useRef<string>("");
  const lastClearPreviewHapticAtRef = useRef<number>(0);
  const [boardShake, setBoardShake] = useState<{ key: number; tier: 1 | 2 | 3 } | null>(null);
  const boardShakeTimerRef = useRef<number | null>(null);
  const [boardMetrics, setBoardMetrics] = useState<BoardMetrics>({
    cellSize: TRAY_BASE_CELL_PX,
    gapPx: TRAY_BASE_GAP_PX,
  });
  const [traySlotMetrics, setTraySlotMetrics] = useState<TraySlotMetrics>({
    slotWidth: 96,
    slotHeight: 112,
  });

  const isGameOver = gameOverSummary !== null;

  const [localSoundOn, setLocalSoundOn] = useState<boolean>(
    () => soundEffects ?? getSettings().soundEffects !== false
  );
  const [localMusicOn, setLocalMusicOn] = useState<boolean>(
    () => getSettings().musicEnabled !== false
  );
  const [localVibrationsOn, setLocalVibrationsOn] = useState<boolean>(
    () => vibrations ?? isHapticsEnabled()
  );
  const soundOn = soundEffects !== undefined ? soundEffects : localSoundOn;
  const musicOn = localMusicOn;
  const vibrationsOn = vibrations !== undefined ? vibrations : localVibrationsOn;
  const [showTutorial, setShowTutorial] = useState<boolean>(false);
  const [tutorialStage, setTutorialStage] = useState<0 | 1 | 2 | 3>(0);
  const [isFirstTimeTutorialPending, setIsFirstTimeTutorialPending] = useState<boolean>(() => {
    try {
      return (
        typeof window !== "undefined" &&
        !hasSeenBlocksTutorial(uid) &&
        loadBlocksVault(uid).gamesPlayed === 0 &&
        getBlocksMatchHistory(uid).length === 0
      );
    } catch {
      return false;
    }
  });
  const [isFirstTimeTutorialActive, setIsFirstTimeTutorialActive] = useState<boolean>(false);
  const [tutorialExitState, setTutorialExitState] = useState<{
    active: boolean;
    dx: number;
    dy: number;
  } | null>(null);
  const [helpButtonPulse, setHelpButtonPulse] = useState<boolean>(false);
  const [pendingRoomRevision, setPendingRoomRevision] = useState<number>(0);
  const [canUndo, setCanUndo] = useState<boolean>(() =>
    Boolean(restoredSession && restoredSession.historyStack.length > 0)
  );

  const suppressAutoHowToPlayRef = useRef<boolean>(suppressAutoHowToPlay);
  suppressAutoHowToPlayRef.current = suppressAutoHowToPlay;
  const helpButtonRef = useRef<HTMLButtonElement | null>(null);
  const howToPlayCardRef = useRef<HTMLDivElement | null>(null);
  const tutorialClosingRef = useRef<boolean>(false);
  const tutorialAutoTimerRef = useRef<number | null>(null);
  const tutorialExitTimerRef = useRef<number | null>(null);
  const helpPulseTimerRef = useRef<number | null>(null);
  const rushPausedRemainingMsRef = useRef<number | null>(null);

  // First-time-only How-to-Play auto-open after a brief 350ms settle delay (Solo + Room Links/Codes)
  useEffect(() => {
    if (tutorialAutoTimerRef.current !== null) {
      window.clearTimeout(tutorialAutoTimerRef.current);
      tutorialAutoTimerRef.current = null;
    }

    const alreadySeen = hasSeenBlocksTutorial(uid);
    const hasCompletedMatches =
      loadBlocksVault(uid).gamesPlayed > 0 || getBlocksMatchHistory(uid).length > 0;

    if (alreadySeen || hasCompletedMatches || isGameOver) {
      setIsFirstTimeTutorialPending(false);
      return;
    }

    if (suppressAutoHowToPlay || isSettingsOpen || showTutorial) {
      setIsFirstTimeTutorialPending(false);
      return;
    }

    setIsFirstTimeTutorialPending(true);
    tutorialAutoTimerRef.current = window.setTimeout(() => {
      tutorialAutoTimerRef.current = null;
      setIsFirstTimeTutorialPending(false);
      if (hasSeenBlocksTutorial(uidRef.current)) return;
      if (
        suppressAutoHowToPlayRef.current ||
        isSettingsOpenRef.current ||
        isGameOverRef.current ||
        showTutorialRef.current
      ) {
        return;
      }
      if (
        loadBlocksVault(uidRef.current).gamesPlayed > 0 ||
        getBlocksMatchHistory(uidRef.current).length > 0
      ) {
        return;
      }
      tutorialClosingRef.current = false;
      setTutorialExitState(null);
      setIsFirstTimeTutorialActive(true);
      setShowTutorial(true);
    }, 350);

    return () => {
      if (tutorialAutoTimerRef.current !== null) {
        window.clearTimeout(tutorialAutoTimerRef.current);
        tutorialAutoTimerRef.current = null;
      }
    };
  }, [suppressAutoHowToPlay, isSettingsOpen, isGameOver, uid, multiplayerRoom?.roomCode, showTutorial]);

  useEffect(() => {
    return () => {
      if (tutorialAutoTimerRef.current !== null) {
        window.clearTimeout(tutorialAutoTimerRef.current);
      }
      if (tutorialExitTimerRef.current !== null) {
        window.clearTimeout(tutorialExitTimerRef.current);
      }
      if (helpPulseTimerRef.current !== null) {
        window.clearTimeout(helpPulseTimerRef.current);
      }
    };
  }, []);

  // Continuous 4-stage How-to-Play demo loop (Row -> Column -> 3x3 Box -> Combo x2)
  useEffect(() => {
    if (!showTutorial) return;
    setTutorialStage(0);
    if (reducedMotion || typeof window === "undefined") return;
    const intervalId = window.setInterval(() => {
      setTutorialStage((prev) => ((prev + 1) % 4) as 0 | 1 | 2 | 3);
    }, 2700);
    return () => window.clearInterval(intervalId);
  }, [showTutorial, reducedMotion]);

  const boardGridRef = useRef<HTMLDivElement | null>(null);
  const trayContainerRef = useRef<HTMLElement | null>(null);
  const trayPieceRefs = useRef<(HTMLDivElement | null)[]>([null, null, null]);
  const returnTimerRef = useRef<number | null>(null);
  const vanishTimersRef = useRef<Set<number>>(new Set());
  const fallingTileTimersRef = useRef<Set<number>>(new Set());
  const feedbackTimerRef = useRef<number | null>(null);
  const clarityBeatTimerRef = useRef<number | null>(null);
  const midGameBannerTimerRef = useRef<number | null>(null);
  const midGameBannerExitTimerRef = useRef<number | null>(null);
  const milestoneRainTimerRef = useRef<number | null>(null);
  const bestPulseTimerRef = useRef<number | null>(null);
  const trayDealTimersRef = useRef<number[]>([]);
  const placedPopTimerRef = useRef<number | null>(null);
  const shockwaveTimersRef = useRef<Set<number>>(new Set());
  const finaleTimersRef = useRef<number[]>([]);
  const finaleAudioPlayedRef = useRef<boolean>(false);
  const endFinalePhaseRef = useRef<
    "idle" | "beat1_settle" | "beat2_elevate" | "beat3_crest" | "beat4_modal"
  >("idle");
  const isEndGamePeekingRef = useRef<boolean>(false);
  const finaleContextRef = useRef(finaleContext);
  finaleContextRef.current = finaleContext;
  const clearBatchSeqRef = useRef<number>(0);
  const shockwaveSeqRef = useRef<number>(0);
  const feedbackSeqRef = useRef<number>(0);
  const midGameSeqRef = useRef<number>(0);
  const clearStreakRef = useRef<number>(restoredSession?.clearStreak ?? 0);
  const hasCrossedBestThisRunRef = useRef<boolean>(
    Boolean(
      initialSessionBest > 0 &&
      ((restoredSession && restoredSession.score > initialSessionBest) ||
        (restoredPendingRoom && restoredPendingRoom.score > initialSessionBest))
    )
  );
  const matchRecordedForCurrentRunRef = useRef<boolean>(false);
  const runAnalyticsSeqRef = useRef<number>(1);
  const lastTrackedBlocksStartKeyRef = useRef<string | null>(null);
  const hasPlacedPieceInRunRef = useRef<boolean>(
    Boolean(
      (restoredSession && restoredSession.score > 0) ||
      (restoredPendingRoom && restoredPendingRoom.score > 0)
    )
  );
  const lastTrayShapeIdsRef = useRef<BlockShapeId[]>(
    restoredSession && restoredSession.lastTrayShapeIds.length > 0
      ? (restoredSession.lastTrayShapeIds as BlockShapeId[])
      : currentBlocks
        .filter((p): p is PolyominoPiece => p !== null)
        .map((p) => p.shapeId)
  );
  const historyStackRef = useRef<MoveSnapshot[]>(
    restoredSession
      ? restoredSession.historyStack.map((snap) => ({
        boardState: cloneStableBoard(snap.boardState as BoardState),
        currentBlocks: cloneTrayBlocks(snap.currentBlocks as (PolyominoPiece | null)[]),
        score: snap.score,
        clearStreak: snap.clearStreak,
        lastTrayShapeIds: [...snap.lastTrayShapeIds] as BlockShapeId[],
        roomTrayIndex: 0,
        linesCleared: 0,
        bestCombo: 0,
      }))
      : []
  );
  const stableBoardRef = useRef<BoardState>(
    restoredSession
      ? cloneStableBoard(restoredSession.boardState as BoardState)
      : restoredPendingRoom
        ? restoreBoardFromPending(restoredPendingRoom.board)
        : createEmptyBoard()
  );

  const roomTrayIndexRef = useRef<number>(restoredPendingRoom?.roomTrayIndex ?? 0);
  const soloTrayIndexRef = useRef<number>(0);
  const linesClearedRef = useRef<number>(restoredPendingRoom?.linesCleared ?? 0);
  const bestComboRef = useRef<number>(restoredPendingRoom?.bestCombo ?? 0);
  const roomStartedAtRef = useRef<number>(restoredPendingRoom?.startedAt ?? Date.now());
  const roomSubmittedForCurrentRunRef = useRef<boolean>(false);
  const rushEndAtRef = useRef<number | null>(
    effectiveMode === "rush"
      ? (restoredPendingRoom?.rushEndAt ?? Date.now() + effectiveTimeLimitSec * 1000)
      : null
  );
  const [rushMinutePulse, setRushMinutePulse] = useState<boolean>(false);
  const rushMinutePulseTimerRef = useRef<number | null>(null);
  const lastRushWholeSecRef = useRef<number | null>(null);
  const lastRushMinuteMarkTriggeredRef = useRef<number | null>(null);

  const dragStateRef = useRef<ActiveDragState | null>(null);
  const boardStateRef = useRef<BoardState>(boardState);
  const currentBlocksRef = useRef<(PolyominoPiece | null)[]>(currentBlocks);
  const scoreRef = useRef<number>(score);
  const isGameOverRef = useRef<boolean>(isGameOver);
  const isBoardLockedBeatRef = useRef<boolean>(isBoardLockedBeat);
  const initialSessionBestRef = useRef<number>(initialSessionBest);
  const uidRef = useRef<string | null | undefined>(uid);
  const soundOnRef = useRef<boolean>(soundOn);
  const musicOnRef = useRef<boolean>(musicOn);
  const vibrationsOnRef = useRef<boolean>(vibrationsOn);
  const isSettingsOpenRef = useRef<boolean>(isSettingsOpen);
  const showTutorialRef = useRef<boolean>(showTutorial);
  const gameOverSummaryRef = useRef<GameOverSummary | null>(gameOverSummary);
  const endGameModalSettledRef = useRef<boolean>(false);
  const endGamePlayAgainTriggerRef = useRef<(() => void) | null>(null);
  const multiplayerRoomRef = useRef<BlockSyncRoomConfig | null>(multiplayerRoom);
  const roomStandingsRef = useRef<BlockSyncRoomStandingEntry[] | undefined>(roomStandings);
  const onSubmitRoomResultRef = useRef(onSubmitRoomResult);
  const onLeaveMultiplayerRoomRef = useRef(onLeaveMultiplayerRoom);
  const isUndoAllowedRef = useRef<boolean>(isUndoAllowed);
  const launchConfigRef = useRef<BlockSyncLaunchConfig | null>(launchConfig);
  const effectiveModeRef = useRef<BlockSyncRoomMode>(effectiveMode);
  const effectiveTimeLimitSecRef = useRef<number>(effectiveTimeLimitSec);
  const activeSeedRef = useRef<number | null>(activeSeed);

  dragStateRef.current = dragState;
  boardStateRef.current = boardState;
  currentBlocksRef.current = currentBlocks;
  scoreRef.current = score;
  isGameOverRef.current = isGameOver;
  isBoardLockedBeatRef.current = isBoardLockedBeat;
  endFinalePhaseRef.current = endFinalePhase;
  isEndGamePeekingRef.current = isEndGamePeeking;
  initialSessionBestRef.current = initialSessionBest;
  uidRef.current = uid;
  soundOnRef.current = soundOn;
  musicOnRef.current = musicOn;
  vibrationsOnRef.current = vibrationsOn;
  isSettingsOpenRef.current = isSettingsOpen;
  showTutorialRef.current = showTutorial;
  gameOverSummaryRef.current = gameOverSummary;
  multiplayerRoomRef.current = multiplayerRoom;
  roomStandingsRef.current = roomStandings;
  onSubmitRoomResultRef.current = onSubmitRoomResult;
  onLeaveMultiplayerRoomRef.current = onLeaveMultiplayerRoom;
  isUndoAllowedRef.current = isUndoAllowed;
  launchConfigRef.current = launchConfig;
  effectiveModeRef.current = effectiveMode;
  effectiveTimeLimitSecRef.current = effectiveTimeLimitSec;
  activeSeedRef.current = activeSeed;

  const applySoundSetting = useCallback(
    (next: boolean, playBoardThud = false) => {
      soundOnRef.current = next;
      setLocalSoundOn(next);
      if (onToggleSoundEffects) {
        onToggleSoundEffects(next);
      } else {
        saveSettings({ soundEffects: next });
      }
      if (playBoardThud && next) {
        playSiliconeThudSound(true);
      }
    },
    [onToggleSoundEffects]
  );

  const handleToggleSound = useCallback(() => {
    applySoundSetting(!soundOnRef.current, true);
  }, [applySoundSetting]);

  const handleToggleMusic = useCallback(() => {
    const next = !musicOnRef.current;
    musicOnRef.current = next;
    setLocalMusicOn(next);
    saveSettings({ musicEnabled: next });
  }, []);

  const handleToggleVibrations = useCallback(() => {
    const next = !vibrationsOnRef.current;
    vibrationsOnRef.current = next;
    setLocalVibrationsOn(next);
    setGlobalHapticsEnabled(next);
    if (onToggleVibrations) {
      onToggleVibrations(next);
    } else {
      saveSettings({ vibrations: next, hapticVibrations: next });
    }
  }, [onToggleVibrations]);

  // Peer modal mutual exclusion: opening Settings auto-closes How to Play, and vice versa
  useEffect(() => {
    if (isSettingsOpen) {
      setShowTutorial(false);
    }
  }, [isSettingsOpen]);

  const closeHowToPlayModal = useCallback(() => {
    markBlocksTutorialSeen(uidRef.current);
    setIsFirstTimeTutorialPending(false);
    if (!showTutorialRef.current || tutorialClosingRef.current) return;

    if (reducedMotion || typeof window === "undefined") {
      setTutorialExitState(null);
      setIsFirstTimeTutorialActive(false);
      setShowTutorial(false);
      return;
    }

    tutorialClosingRef.current = true;
    const cardEl = howToPlayCardRef.current;
    const helpEl = helpButtonRef.current;
    let dx = 0;
    let dy = -140;
    if (cardEl && helpEl) {
      const cardRect = cardEl.getBoundingClientRect();
      const helpRect = helpEl.getBoundingClientRect();
      if (cardRect.width > 0 && helpRect.width > 0) {
        dx = helpRect.left + helpRect.width / 2 - (cardRect.left + cardRect.width / 2);
        dy = helpRect.top + helpRect.height / 2 - (cardRect.top + cardRect.height / 2);
      }
    }

    setTutorialExitState({ active: false, dx, dy });
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setTutorialExitState({ active: true, dx, dy });
      });
    });

    if (tutorialExitTimerRef.current !== null) {
      window.clearTimeout(tutorialExitTimerRef.current);
    }
    tutorialExitTimerRef.current = window.setTimeout(() => {
      tutorialExitTimerRef.current = null;
      tutorialClosingRef.current = false;
      setTutorialExitState(null);
      setIsFirstTimeTutorialActive(false);
      setShowTutorial(false);

      setHelpButtonPulse(true);
      if (helpPulseTimerRef.current !== null) {
        window.clearTimeout(helpPulseTimerRef.current);
      }
      helpPulseTimerRef.current = window.setTimeout(() => {
        helpPulseTimerRef.current = null;
        setHelpButtonPulse(false);
      }, 320);
    }, 260);
  }, [reducedMotion]);

  const openHowToPlayModal = useCallback(() => {
    if (isSettingsOpenRef.current) {
      onCloseSettings?.();
    }
    if (tutorialExitTimerRef.current !== null) {
      window.clearTimeout(tutorialExitTimerRef.current);
      tutorialExitTimerRef.current = null;
    }
    tutorialClosingRef.current = false;
    setTutorialExitState(null);
    setShowTutorial(true);
  }, [onCloseSettings]);

  const toggleHowToPlayModal = useCallback(() => {
    if (showTutorialRef.current) {
      closeHowToPlayModal();
    } else {
      openHowToPlayModal();
    }
  }, [closeHowToPlayModal, openHowToPlayModal]);

  const isRunInProgress =
    score > 0 ||
    boardState.some((row) => row.some((cell) => cell !== null));

  const clearCelebrationTimers = useCallback(() => {
    if (clarityBeatTimerRef.current !== null) {
      window.clearTimeout(clarityBeatTimerRef.current);
      clarityBeatTimerRef.current = null;
    }
    if (midGameBannerTimerRef.current !== null) {
      window.clearTimeout(midGameBannerTimerRef.current);
      midGameBannerTimerRef.current = null;
    }
    if (midGameBannerExitTimerRef.current !== null) {
      window.clearTimeout(midGameBannerExitTimerRef.current);
      midGameBannerExitTimerRef.current = null;
    }
    if (milestoneRainTimerRef.current !== null) {
      window.clearTimeout(milestoneRainTimerRef.current);
      milestoneRainTimerRef.current = null;
    }
    if (bestPulseTimerRef.current !== null) {
      window.clearTimeout(bestPulseTimerRef.current);
      bestPulseTimerRef.current = null;
    }
    trayDealTimersRef.current.forEach((id) => window.clearTimeout(id));
    trayDealTimersRef.current = [];
    if (placedPopTimerRef.current !== null) {
      window.clearTimeout(placedPopTimerRef.current);
      placedPopTimerRef.current = null;
    }
    shockwaveTimersRef.current.forEach((id) => window.clearTimeout(id));
    shockwaveTimersRef.current.clear();
    finaleTimersRef.current.forEach((id) => window.clearTimeout(id));
    finaleTimersRef.current = [];
    setMilestoneRain((prev) => (prev.active ? { ...prev, active: false } : prev));
    setFinaleConfetti((prev) => (prev.active ? { ...prev, active: false } : prev));
    setShowFinaleRibbon(false);
    setCrestDissolving(false);
  }, []);

  const scheduleTrayDealAudio = useCallback(
    (initialDelayMs: number, filledSlots: boolean[]) => {
      trayDealTimersRef.current.forEach((id) => window.clearTimeout(id));
      trayDealTimersRef.current = [];
      if (reducedMotion || typeof window === "undefined") return;
      [0, 1, 2].forEach((slotIndex) => {
        if (!filledSlots[slotIndex]) return;
        const timerId = window.setTimeout(() => {
          playBlocksTrayDealTick(slotIndex, soundOnRef.current);
        }, initialDelayMs + slotIndex * 40);
        trayDealTimersRef.current.push(timerId);
      });
    },
    [reducedMotion]
  );

  // Instant 60fps Board Opening sound without blocking tray piece touch readiness
  useEffect(() => {
    if (!reducedMotion) {
      playBlocksBoardOpenChime(soundOnRef.current);
    }
    return () => {
      trayDealTimersRef.current.forEach((id) => window.clearTimeout(id));
      trayDealTimersRef.current = [];
    };
  }, [reducedMotion]);

  // Reload isolated vault whenever identity changes (Guest <-> Authenticated UID)
  useEffect(() => {
    clearCelebrationTimers();
    stopSustainedBlocksAudio(0.05);
    const vaultBest = loadBlocksVault(uid).bestScore;
    setBestScore(vaultBest);
    setInitialSessionBest(vaultBest);
    initialSessionBestRef.current = vaultBest;
    hasCrossedBestThisRunRef.current = false;
    matchRecordedForCurrentRunRef.current = false;
    hasPlacedPieceInRunRef.current = false;
    setPendingRoomRevision((v) => v + 1);
    setIsBoardLockedBeat(false);
    setMidGameBestBanner(null);
    setBestCardGoldPulse(false);
  }, [clearCelebrationTimers, uid]);

  const triggerMidGameBestCross = useCallback(() => {
    if (midGameBannerTimerRef.current !== null) {
      window.clearTimeout(midGameBannerTimerRef.current);
    }
    if (midGameBannerExitTimerRef.current !== null) {
      window.clearTimeout(midGameBannerExitTimerRef.current);
    }
    if (milestoneRainTimerRef.current !== null) {
      window.clearTimeout(milestoneRainTimerRef.current);
    }
    if (bestPulseTimerRef.current !== null) {
      window.clearTimeout(bestPulseTimerRef.current);
    }

    midGameSeqRef.current += 1;
    const burstId = midGameSeqRef.current;
    setMidGameBestBanner({ id: burstId, exiting: false });
    setMilestoneRain({ active: true, burstKey: burstId });
    setBestCardGoldPulse(true);
    playMidGameBestShimmerSound(soundOnRef.current);
    triggerBlockSyncHaptic("success");

    bestPulseTimerRef.current = window.setTimeout(() => {
      setBestCardGoldPulse(false);
      bestPulseTimerRef.current = null;
    }, 520);

    midGameBannerTimerRef.current = window.setTimeout(() => {
      midGameBannerTimerRef.current = null;
      setMidGameBestBanner((prev) => (prev ? { ...prev, exiting: true } : null));
      midGameBannerExitTimerRef.current = window.setTimeout(() => {
        midGameBannerExitTimerRef.current = null;
        setMidGameBestBanner(null);
      }, 240);
    }, 1700);

    milestoneRainTimerRef.current = window.setTimeout(() => {
      milestoneRainTimerRef.current = null;
      setMilestoneRain((prev) =>
        prev.burstKey === burstId && prev.active ? { ...prev, active: false } : prev
      );
    }, 3400);
  }, []);

  const hasPendingRoomIndicator = useMemo(() => {
    if (multiplayerRoom) return false;
    return Boolean(getMostRecentPendingBlocksRoom(uid) || hasPendingMultiplayerRoom);
  }, [multiplayerRoom, uid, pendingRoomRevision, isGameOver, hasPendingMultiplayerRoom]);

  const tileClasses = darkMode
    ? PASTEL_TILE_CLASSES_DARK
    : PASTEL_TILE_CLASSES_LIGHT;

  const hoverCellSet = useMemo(() => {
    const keys = new Set<string>();
    for (const cell of hoverCells) {
      keys.add(`${cell.row},${cell.col}`);
    }
    return keys;
  }, [hoverCells]);

  const clearHoverPreview = useCallback(() => {
    lastClearPreviewSigRef.current = "";
    if (lastHoverSignatureRef.current === "") return;
    lastHoverSignatureRef.current = "";
    setHoverWaveSignature("");
    setHoverCells([]);
    setClearPreviewSteps(new Map());
  }, []);

  const clearReturnTimer = useCallback(() => {
    if (returnTimerRef.current !== null) {
      window.clearTimeout(returnTimerRef.current);
      returnTimerRef.current = null;
    }
  }, []);

  const clearAllVanishTimers = useCallback(() => {
    vanishTimersRef.current.forEach((timerId) => {
      window.clearTimeout(timerId);
    });
    vanishTimersRef.current.clear();
  }, []);

  const clearFallingTiles = useCallback(() => {
    fallingTileTimersRef.current.forEach((timerId) => {
      window.clearTimeout(timerId);
    });
    fallingTileTimersRef.current.clear();
    setFallingTiles([]);
  }, []);

  const clearFeedbackTimer = useCallback(() => {
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
  }, []);

  const clearBoardShakeTimer = useCallback(() => {
    if (boardShakeTimerRef.current !== null) {
      window.clearTimeout(boardShakeTimerRef.current);
      boardShakeTimerRef.current = null;
    }
    setBoardShake(null);
  }, []);

  useEffect(() => {
    const boardEl = boardGridRef.current;
    const trayEl = trayContainerRef.current;
    if (!boardEl && !trayEl) return;

    const syncMetrics = () => {
      if (boardGridRef.current) {
        setBoardMetrics(measureBoardMetrics(boardGridRef.current));
      }
      if (trayContainerRef.current) {
        setTraySlotMetrics(measureTraySlotMetrics(trayContainerRef.current));
      }
    };
    syncMetrics();

    const observer = new ResizeObserver(syncMetrics);
    if (boardEl) observer.observe(boardEl);
    if (trayEl) observer.observe(trayEl);
    window.addEventListener("resize", syncMetrics);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", syncMetrics);
    };
  }, []);

  const persistActiveSession = useCallback(() => {
    if (isGameOverRef.current) return;

    const activeRoom = multiplayerRoomRef.current;
    if (activeRoom) {
      if (!hasPlacedPieceInRunRef.current && scoreRef.current === 0) return;
      // Save per-room pending state in isolated room vault; NEVER touch Solo savedSession
      const boardSnapshot = stableBoardRef.current.map((row) =>
        row.map((cell) => (cell ? cell.color : null))
      );
      const traySlots: Array<BlockSyncPendingRoomTraySlot | null> =
        currentBlocksRef.current.map((piece) =>
          piece
            ? {
              id: piece.uid,
              shapeId: piece.shapeId,
              cells: piece.shape.map((r) => [...r]),
              colorKey: piece.color,
            }
            : null
        );
      savePendingBlocksRoomSession(uidRef.current, {
        config: activeRoom,
        board: boardSnapshot,
        tray: traySlots,
        roomTrayIndex: roomTrayIndexRef.current,
        score: scoreRef.current,
        linesCleared: linesClearedRef.current,
        bestCombo: bestComboRef.current,
        startedAt: roomStartedAtRef.current,
        ...(rushEndAtRef.current !== null ? { rushEndAt: rushEndAtRef.current } : {}),
        updatedAt: Date.now(),
      });
      return;
    }

    if (historyStackRef.current.length === 0 && scoreRef.current === 0) return;
    if (launchConfigRef.current?.isDaily || effectiveModeRef.current === "rush") return;

    saveBlocksSoloSessionLocalOnly(
      {
        boardState: cloneStableBoard(stableBoardRef.current),
        currentBlocks: cloneTrayBlocks(currentBlocksRef.current),
        score: scoreRef.current,
        clearStreak: clearStreakRef.current,
        lastTrayShapeIds: [...lastTrayShapeIdsRef.current],
        historyStack: historyStackRef.current.map((snap) => ({
          boardState: cloneStableBoard(snap.boardState),
          currentBlocks: cloneTrayBlocks(snap.currentBlocks),
          score: snap.score,
          clearStreak: snap.clearStreak,
          lastTrayShapeIds: [...snap.lastTrayShapeIds],
        })),
        updatedAt: Date.now(),
      },
      uidRef.current
    );
  }, []);

  useEffect(() => {
    const handlePageHide = () => {
      persistActiveSession();
    };
    const handleVisibilitySave = () => {
      if (document.visibilityState === "hidden") {
        persistActiveSession();
      }
    };
    window.addEventListener("pagehide", handlePageHide);
    document.addEventListener("visibilitychange", handleVisibilitySave);

    return () => {
      window.removeEventListener("pagehide", handlePageHide);
      document.removeEventListener("visibilitychange", handleVisibilitySave);
      persistActiveSession();
      stopSustainedBlocksAudio(0.05);
      clearCelebrationTimers();
      clearReturnTimer();
      clearAllVanishTimers();
      clearFallingTiles();
      clearFeedbackTimer();
      clearBoardShakeTimer();
    };
  }, [
    clearAllVanishTimers,
    clearBoardShakeTimer,
    clearCelebrationTimers,
    clearFallingTiles,
    clearFeedbackTimer,
    clearReturnTimer,
    persistActiveSession,
  ]);

  const finalizeGameOver = useCallback(
    (finalScore: number, endReason: "out_of_moves" | "time_up" = "out_of_moves") => {
      const activeRoom = multiplayerRoomRef.current;
      if (activeRoom) {
        clearPendingBlocksRoomSession(uidRef.current, activeRoom.roomCode);
      } else if (!launchConfigRef.current?.isDaily && effectiveModeRef.current === "classic") {
        clearBlocksSoloSessionLocalOnly(uidRef.current);
      }
      setPendingRoomRevision((v) => v + 1);
      setIsBoardLockedBeat(false);
      isBoardLockedBeatRef.current = false;
      const vaultOutcome = updateBlocksBestScore(finalScore, uidRef.current);
      setBestScore(vaultOutcome.bestScore);
      isGameOverRef.current = true;

      const boardSnapshot = stableBoardRef.current.map((row) =>
        row.map((cell) => (cell ? cell.color : null))
      );

      if (activeRoom && !roomSubmittedForCurrentRunRef.current) {
        roomSubmittedForCurrentRunRef.current = true;
        const elapsedSec = Math.max(
          0,
          Math.round((Date.now() - roomStartedAtRef.current) / 1000)
        );
        const durationSec =
          activeRoom.mode === "rush"
            ? Math.min(activeRoom.timeLimitSec, elapsedSec)
            : elapsedSec;

        onSubmitRoomResultRef.current?.({
          roomCode: activeRoom.roomCode,
          score: finalScore,
          linesCleared: linesClearedRef.current,
          bestCombo: bestComboRef.current,
          mode: activeRoom.mode,
          endReason,
          durationSec,
          boardSnapshot,
        });
      }

      const existingStandings = activeRoom ? roomStandingsRef.current || [] : [];
      const existingCompletedSelf = activeRoom
        ? existingStandings.find((entry) => entry.isSelf && !entry.statusLabel)
        : undefined;
      const previousSavedRoomScore = existingCompletedSelf
        ? existingCompletedSelf.score
        : null;
      const didImproveRoomScore = activeRoom
        ? previousSavedRoomScore === null || finalScore > previousSavedRoomScore
        : false;
      const savedRoomBestScore =
        activeRoom && previousSavedRoomScore !== null
          ? Math.max(previousSavedRoomScore, finalScore)
          : undefined;

      const mergedStandingsForHistory = activeRoom
        ? (() => {
          const list = existingStandings.map((entry) =>
            entry.isSelf
              ? {
                ...entry,
                score: Math.max(entry.score, finalScore),
                statusLabel: undefined,
              }
              : { ...entry }
          );
          if (!list.some((entry) => entry.isSelf)) {
            list.push({
              id: uidRef.current || "self",
              name: tRef.current("blocks_you"),
              score: finalScore,
              isSelf: true,
              statusLabel: undefined,
            });
          }
          list.sort((a, b) => {
            const aDone = !a.statusLabel;
            const bDone = !b.statusLabel;
            if (aDone !== bDone) return aDone ? -1 : 1;
            return b.score - a.score;
          });
          return list;
        })()
        : [];
      const selfOptimisticRank =
        mergedStandingsForHistory.findIndex((entry) => entry.isSelf) + 1;

      if (!matchRecordedForCurrentRunRef.current) {
        matchRecordedForCurrentRunRef.current = true;
        trackGameEvent("game_complete", {
          game: "blocks",
          mode:
            !activeRoom && launchConfigRef.current?.isDaily
              ? "daily"
              : effectiveModeRef.current,
          outcome: "game_over",
          score_or_seconds: Math.max(0, Math.round(finalScore)),
          is_multiplayer: Boolean(activeRoom),
        });
        const percentile = calculateBlockSyncPercentile(finalScore).higherThanPercent;
        const cappedStandingRows = (() => {
          if (!activeRoom || mergedStandingsForHistory.length === 0) return [];
          const picked = [...mergedStandingsForHistory.slice(0, 3)];
          const selfRow = mergedStandingsForHistory.find((entry) => entry.isSelf);
          if (selfRow && !picked.some((entry) => entry.id === selfRow.id || entry.isSelf)) {
            picked.push(selfRow);
          }
          return picked.slice(0, 4);
        })();
        const mappedStandings: BlocksMatchStandingEntry[] | undefined =
          cappedStandingRows.length > 0
            ? cappedStandingRows.map((entry) => ({
              uid: entry.id,
              name: entry.name,
              score: entry.score,
              isCurrentUser: entry.isSelf,
            }))
            : undefined;

        recordBlocksMatchHistory(uidRef.current, {
          id: vaultOutcome.currentRunId,
          score: finalScore,
          bestAtTime: vaultOutcome.bestScore,
          isNewBest: vaultOutcome.isNewBest,
          percentile,
          mode: activeRoom ? "multiplayer" : "solo",
          ...(activeRoom ? { roomCode: activeRoom.roomCode } : {}),
          ...(mappedStandings ? { roomStandings: mappedStandings } : {}),
          boardSnapshot,
        });
        if (!activeRoom && launchConfigRef.current?.isDaily && launchConfigRef.current.dailyDateKey) {
          recordBlocksDailyCompletion(uidRef.current, launchConfigRef.current.dailyDateKey, {
            score: finalScore,
            linesCleared: linesClearedRef.current,
            bestCombo: bestComboRef.current,
            mode: effectiveModeRef.current,
          });
        } else {
          notifyBlocksStorageUpdated(uidRef.current, { source: "local", skipCloudSync: false });
        }
      }

      const willCelebratePodium = Boolean(
        activeRoom &&
        didImproveRoomScore &&
        (selfOptimisticRank === 1 ||
          (selfOptimisticRank === 2 && mergedStandingsForHistory.length >= 2) ||
          (selfOptimisticRank === 3 && mergedStandingsForHistory.length >= 3))
      );

      const isCelebratoryFinale = Boolean(
        vaultOutcome.isNewBest || willCelebratePodium
      );
      const finaleHeadline = vaultOutcome.isNewBest
        ? tRef.current("blocks_new_record")
        : willCelebratePodium
          ? selfOptimisticRank === 1
            ? mergedStandingsForHistory.length > 1
              ? tRef.current("blocks_winner")
              : tRef.current("blocks_leader")
            : selfOptimisticRank === 2
              ? tRef.current("blocks_rank_2nd")
              : tRef.current("blocks_rank_3rd")
          : endReason === "time_up"
            ? tRef.current("blocks_times_up")
            : "";
      const finaleTone: "record" | "podium" | "time_up" | "quiet" =
        vaultOutcome.isNewBest
          ? "record"
          : willCelebratePodium
            ? "podium"
            : endReason === "time_up"
              ? "time_up"
              : "quiet";

      const soloRuns: BlockSyncSoloRunEntry[] = vaultOutcome.topRuns.map((entry) => ({
        id: entry.id,
        score: entry.score,
        achievedAt: entry.achievedAt,
        isCurrent: entry.id === vaultOutcome.currentRunId,
        label:
          entry.id === vaultOutcome.currentRunId
            ? tRef.current("blocks_this_run")
            : entry.id.startsWith("legacy-best-")
              ? tRef.current("blocks_prior_best")
              : undefined,
      }));

      finaleTimersRef.current.forEach((id) => window.clearTimeout(id));
      finaleTimersRef.current = [];
      finaleAudioPlayedRef.current = false;
      setIsEndGamePeeking(false);
      setHasPeekedThisRun(false);
      setShowFinaleRibbon(false);
      setCrestDissolving(false);
      setFinaleContext({
        isCelebratory: isCelebratoryFinale,
        headline: finaleHeadline,
        tone: finaleTone,
        isNewBest: vaultOutcome.isNewBest,
        selfRank: selfOptimisticRank > 0 ? selfOptimisticRank : null,
      });

      setGameOverSummary({
        finalScore,
        previousBestScore: vaultOutcome.previousBestScore,
        bestScore: vaultOutcome.bestScore,
        initialSessionBest: initialSessionBestRef.current,
        isNewBest: vaultOutcome.isNewBest,
        endReason,
        roomCode: activeRoom?.roomCode,
        savedRoomBestScore,
        didImproveRoomScore,
        soloRuns,
      });

      const triggerCelebrationMedia = () => {
        if (!finaleAudioPlayedRef.current) {
          finaleAudioPlayedRef.current = true;
          if (vaultOutcome.isNewBest || (willCelebratePodium && selfOptimisticRank === 1)) {
            playBlocksRoyalFanfare(soundOnRef.current);
            triggerBlockSyncHaptic(
              vaultOutcome.isNewBest || selfOptimisticRank === 1 ? "success-double" : "success"
            );
          } else if (willCelebratePodium) {
            playPodiumChimeSound(selfOptimisticRank, soundOnRef.current);
            triggerBlockSyncHaptic("success");
          }
        }
      };

      if (!isCelebratoryFinale) {
        if (endReason === "time_up") {
          triggerBlockSyncHaptic("light");
        } else {
          playOutOfMovesSighSound(soundOnRef.current);
          triggerBlockSyncHaptic("warning");
        }
        setEndFinalePhase("beat4_modal");
        endFinalePhaseRef.current = "beat4_modal";
        finaleAudioPlayedRef.current = true;
        return;
      }

      if (reducedMotion || typeof window === "undefined") {
        triggerCelebrationMedia();
        setEndFinalePhase("beat4_modal");
        endFinalePhaseRef.current = "beat4_modal";
        return;
      }

      // Smooth 4-Beat Clean-Canvas Celebration Choreography (~3.8s total)
      const beat1RemainingMs = endReason === "time_up" ? 450 : 100;

      setEndFinalePhase("beat1_settle");
      endFinalePhaseRef.current = "beat1_settle";

      // Beat 2 (~450ms): Fade out HUD/tray into Clean Theme Canvas, elevate 9x9 board, reveal Zero-Gravity blocks, play Royal Fanfare & launch Crystal Rain
      const enterBeat2Timer = window.setTimeout(() => {
        setEndFinalePhase("beat2_elevate");
        endFinalePhaseRef.current = "beat2_elevate";
        triggerCelebrationMedia();

        midGameSeqRef.current += 1;
        setFinaleConfetti({
          active: true,
          burstKey: midGameSeqRef.current,
          intensity: vaultOutcome.isNewBest || selfOptimisticRank === 1 ? "full" : "podium",
        });
      }, beat1RemainingMs);

      // Beat 3 (~950ms): Editorial Royal Achievement Crest enters smoothly
      const enterBeat3Timer = window.setTimeout(() => {
        setEndFinalePhase("beat3_crest");
        endFinalePhaseRef.current = "beat3_crest";
        setCrestDissolving(false);
        setShowFinaleRibbon(true);
      }, beat1RemainingMs + 500);

      // Beat 4 (~3400ms): Smoothly dissolve Royal Crest & glide End-Game Modal in over 400ms
      const enterBeat4Timer = window.setTimeout(() => {
        setCrestDissolving(true);
        setEndFinalePhase("beat4_modal");
        endFinalePhaseRef.current = "beat4_modal";
      }, beat1RemainingMs + 2950);

      // Clean unmount of dissolved crest after 400ms cross-morph completes (~3800ms)
      const clearCrestTimer = window.setTimeout(() => {
        setShowFinaleRibbon(false);
        setCrestDissolving(false);
      }, beat1RemainingMs + 3350);

      finaleTimersRef.current.push(
        enterBeat2Timer,
        enterBeat3Timer,
        enterBeat4Timer,
        clearCrestTimer
      );
    },
    [reducedMotion]
  );

  const skipToAct3Modal = useCallback(() => {
    if (
      endFinalePhaseRef.current !== "beat1_settle" &&
      endFinalePhaseRef.current !== "beat2_elevate" &&
      endFinalePhaseRef.current !== "beat3_crest"
    ) {
      return;
    }
    finaleTimersRef.current.forEach((id) => window.clearTimeout(id));
    finaleTimersRef.current = [];

    const ctx = finaleContextRef.current;
    if (!finaleAudioPlayedRef.current && ctx.isCelebratory) {
      finaleAudioPlayedRef.current = true;
      if (ctx.isNewBest || (ctx.tone === "podium" && ctx.selfRank === 1)) {
        playBlocksRoyalFanfare(soundOnRef.current);
        triggerBlockSyncHaptic(ctx.isNewBest || ctx.selfRank === 1 ? "success-double" : "success");
      } else if (ctx.tone === "podium" && ctx.selfRank) {
        playPodiumChimeSound(ctx.selfRank, soundOnRef.current);
        triggerBlockSyncHaptic("success");
      }
    }

    if (showFinaleRibbon) {
      setCrestDissolving(true);
      const cleanupId = window.setTimeout(() => {
        setShowFinaleRibbon(false);
        setCrestDissolving(false);
      }, 400);
      finaleTimersRef.current.push(cleanupId);
    } else {
      setCrestDissolving(false);
    }

    setEndFinalePhase("beat4_modal");
    endFinalePhaseRef.current = "beat4_modal";
  }, [showFinaleRibbon]);

  const handlePeekBoard = useCallback(() => {
    stopSustainedBlocksAudio(0.04);
    finaleTimersRef.current.forEach((id) => window.clearTimeout(id));
    finaleTimersRef.current = [];
    setShowFinaleRibbon(false);
    setCrestDissolving(false);
    setIsEndGamePeeking(true);
    setHasPeekedThisRun(true);
  }, []);

  const handleReopenEndGameFromTrophy = useCallback(() => {
    setHasPeekedThisRun(true);
    setIsEndGamePeeking(false);
    setEndFinalePhase("beat4_modal");
    endFinalePhaseRef.current = "beat4_modal";
  }, []);

  const isRushFirstTimeTutorialPaused = Boolean(
    effectiveMode === "rush" &&
    !isGameOver &&
    (isFirstTimeTutorialPending || (showTutorial && isFirstTimeTutorialActive))
  );

  // Wall-clock Time Rush countdown (`mode === "rush"`) + behavioral tension psychology
  useEffect(() => {
    if (effectiveMode !== "rush" || isGameOver) {
      if (effectiveMode !== "rush") {
        setRushRemainingSec(null);
        setRushMinutePulse(false);
        lastRushWholeSecRef.current = null;
        lastRushMinuteMarkTriggeredRef.current = null;
        rushPausedRemainingMsRef.current = null;
      }
      return;
    }

    // Defer / pause Time Rush clock while brand-new players view initial How-to-Play demo
    if (isRushFirstTimeTutorialPaused) {
      const pausedMs =
        rushPausedRemainingMsRef.current !== null
          ? rushPausedRemainingMsRef.current
          : rushEndAtRef.current !== null
            ? Math.max(0, rushEndAtRef.current - Date.now())
            : effectiveTimeLimitSec * 1000;
      rushPausedRemainingMsRef.current = pausedMs;
      rushEndAtRef.current = null;
      const heldSec = Math.ceil(pausedMs / 1000);
      lastRushWholeSecRef.current = heldSec;
      setRushRemainingSec((prev) => (prev === heldSec ? prev : heldSec));
      return;
    }

    if (rushPausedRemainingMsRef.current !== null) {
      rushEndAtRef.current = Date.now() + rushPausedRemainingMsRef.current;
      rushPausedRemainingMsRef.current = null;
    } else if (rushEndAtRef.current === null) {
      rushEndAtRef.current = Date.now() + effectiveTimeLimitSec * 1000;
    }

    // Seed initial baseline second cleanly so mount doesn't false-fire minute mark at T=0
    if (lastRushWholeSecRef.current === null) {
      lastRushWholeSecRef.current = Math.ceil(
        Math.max(0, rushEndAtRef.current - Date.now()) / 1000
      );
    }

    const syncClock = () => {
      if (isGameOverRef.current || rushEndAtRef.current === null) return;
      const remainingMs = Math.max(0, rushEndAtRef.current - Date.now());
      const nextSec = Math.ceil(remainingMs / 1000);
      const prevSec = lastRushWholeSecRef.current;

      setRushRemainingSec((prev) => (prev === nextSec ? prev : nextSec));

      if (prevSec !== null && nextSec < prevSec) {
        // Check crossed whole-minute marks & final 1:00 threshold cleanly
        for (let s = prevSec - 1; s >= nextSec; s -= 1) {
          if (
            s > 0 &&
            s < effectiveTimeLimitSec &&
            s % 60 === 0 &&
            lastRushMinuteMarkTriggeredRef.current !== s
          ) {
            lastRushMinuteMarkTriggeredRef.current = s;
            setRushMinutePulse(true);
            if (rushMinutePulseTimerRef.current !== null) {
              window.clearTimeout(rushMinutePulseTimerRef.current);
            }
            rushMinutePulseTimerRef.current = window.setTimeout(() => {
              setRushMinutePulse(false);
              rushMinutePulseTimerRef.current = null;
            }, 340);
            playRushMinuteMarkerSound(soundOnRef.current);
          }
        }

        // Peak escalation in final 15s (gentle pitch step-up & light haptics in final 5s)
        if (nextSec >= 1 && nextSec <= 15) {
          playRushFinalTickSound(nextSec, soundOnRef.current);
          if (nextSec <= 5) {
            triggerBlockSyncHaptic("light");
          }
        }

        lastRushWholeSecRef.current = nextSec;
      }

      if (remainingMs <= 0) {
        isGameOverRef.current = true;
        if (rushMinutePulseTimerRef.current !== null) {
          window.clearTimeout(rushMinutePulseTimerRef.current);
          rushMinutePulseTimerRef.current = null;
        }
        setRushMinutePulse(false);
        if (clarityBeatTimerRef.current !== null) {
          window.clearTimeout(clarityBeatTimerRef.current);
          clarityBeatTimerRef.current = null;
        }
        clearReturnTimer();
        clearHoverPreview();
        dragStateRef.current = null;
        setDragState(null);
        setIsBoardLockedBeat(false);
        isBoardLockedBeatRef.current = false;
        playRushTimeUpChimeSound(soundOnRef.current);
        triggerBlockSyncHaptic("warning");
        finalizeGameOver(scoreRef.current, "time_up");
      }
    };

    syncClock();
    const intervalId = window.setInterval(syncClock, 250);
    const handleVisibilityOrFocus = () => syncClock();
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      if (rushMinutePulseTimerRef.current !== null) {
        window.clearTimeout(rushMinutePulseTimerRef.current);
        rushMinutePulseTimerRef.current = null;
      }
    };
  }, [
    multiplayerRoom?.roomCode,
    effectiveMode,
    effectiveTimeLimitSec,
    isGameOver,
    isRushFirstTimeTutorialPaused,
    clearHoverPreview,
    clearReturnTimer,
    finalizeGameOver,
  ]);

  const emitBlocksGameStart = useCallback((seq: number) => {
    const activeRoom = multiplayerRoomRef.current;
    const isDaily = Boolean(!activeRoom && launchConfigRef.current?.isDaily);
    const mode = isDaily ? "daily" : effectiveModeRef.current;
    const key = `${uidRef.current ?? "guest"}:${activeRoom?.roomCode ?? (isDaily ? launchConfigRef.current?.dailyDateKey ?? "daily" : "solo")}:${mode}:${seq}`;
    const nowMs = Date.now();
    if (
      lastTrackedBlocksStartKeyRef.current === key ||
      (lastBlocksStartAnalyticsKey === key && nowMs - lastBlocksStartAnalyticsAt < 1500)
    ) {
      return;
    }
    lastTrackedBlocksStartKeyRef.current = key;
    lastBlocksStartAnalyticsKey = key;
    lastBlocksStartAnalyticsAt = nowMs;
    trackGameEvent("game_start", {
      game: "blocks",
      mode,
      is_multiplayer: Boolean(activeRoom),
    });
  }, []);

  const handlePlayAgain = useCallback(() => {
    const activeRoom = multiplayerRoomRef.current;
    stopSustainedBlocksAudio(0.05);
    clearCelebrationTimers();
    clearReturnTimer();
    clearAllVanishTimers();
    clearFallingTiles();
    clearFeedbackTimer();
    clearBoardShakeTimer();
    if (!activeRoom && !launchConfigRef.current?.isDaily && effectiveModeRef.current === "classic") {
      clearBlocksSoloSessionLocalOnly(uidRef.current);
    }

    const freshVaultBest = loadBlocksVault(uidRef.current).bestScore;
    setBestScore(freshVaultBest);
    setInitialSessionBest(freshVaultBest);
    initialSessionBestRef.current = freshVaultBest;
    hasCrossedBestThisRunRef.current = false;
    matchRecordedForCurrentRunRef.current = false;
    hasPlacedPieceInRunRef.current = false;
    setPendingRoomRevision((v) => v + 1);
    roomTrayIndexRef.current = 0;
    soloTrayIndexRef.current = 0;
    linesClearedRef.current = 0;
    bestComboRef.current = 0;
    roomStartedAtRef.current = Date.now();
    roomSubmittedForCurrentRunRef.current = false;

    const emptyBoard = createEmptyBoard();
    const freshSeed = activeRoom?.roomSeed ?? activeSeedRef.current;
    const freshTray =
      freshSeed !== null
        ? generateSeededBlockTray(freshSeed, 0)
        : spawnThreeBlocks(0, lastTrayShapeIdsRef.current);
    lastTrayShapeIdsRef.current = freshTray
      .filter((p): p is PolyominoPiece => p !== null)
      .map((p) => p.shapeId);

    if (effectiveModeRef.current === "rush") {
      const limitSec = activeRoom?.timeLimitSec ?? effectiveTimeLimitSecRef.current;
      rushEndAtRef.current = Date.now() + limitSec * 1000;
      setRushRemainingSec(limitSec);
      lastRushWholeSecRef.current = limitSec;
    } else {
      rushEndAtRef.current = null;
      lastRushWholeSecRef.current = null;
      lastRushMinuteMarkTriggeredRef.current = null;
      setRushMinutePulse(false);
      setRushRemainingSec(null);
      lastRushWholeSecRef.current = null;
    }
    lastRushMinuteMarkTriggeredRef.current = null;
    setRushMinutePulse(false);

    stableBoardRef.current = emptyBoard;
    boardStateRef.current = emptyBoard;
    currentBlocksRef.current = freshTray;
    dragStateRef.current = null;
    scoreRef.current = 0;
    clearStreakRef.current = 0;
    historyStackRef.current = [];
    isGameOverRef.current = false;
    isBoardLockedBeatRef.current = false;
    endGameModalSettledRef.current = false;

    setBoardState(emptyBoard);
    setCurrentBlocks(freshTray);
    setScore(0);
    setCanUndo(false);
    setIsBoardLockedBeat(false);
    setMidGameBestBanner(null);
    setBestCardGoldPulse(false);
    setPlacedPopKeys(new Set());
    setClearShockwaves([]);
    setEndFinalePhase("idle");
    endFinalePhaseRef.current = "idle";
    setShowFinaleRibbon(false);
    setCrestDissolving(false);
    setIsEndGamePeeking(false);
    setHasPeekedThisRun(false);
    finaleAudioPlayedRef.current = false;
    clearHoverPreview();
    setClearFeedback(null);
    setDragState(null);
    setGameOverSummary(null);

    runAnalyticsSeqRef.current += 1;
    emitBlocksGameStart(runAnalyticsSeqRef.current);

    if (!reducedMotion) {
      setTrayDealState((prev) => ({ key: prev.key + 1, shouldAnimate: false }));
      playBlocksBoardOpenChime(soundOnRef.current);
    }
  }, [
    clearAllVanishTimers,
    clearBoardShakeTimer,
    clearCelebrationTimers,
    clearFallingTiles,
    clearFeedbackTimer,
    clearHoverPreview,
    clearReturnTimer,
    emitBlocksGameStart,
    reducedMotion,
  ]);

  // Restore saved per-room progress or reset cleanly if multiplayerRoom identity/config changes while mounted
  const roomIdentityKey = multiplayerRoom
    ? `${multiplayerRoom.roomCode}:${multiplayerRoom.roomSeed}:${multiplayerRoom.mode}:${multiplayerRoom.undoAllowed ? 1 : 0}:${multiplayerRoom.timeLimitSec}`
    : "solo";

  useEffect(() => {
    emitBlocksGameStart(runAnalyticsSeqRef.current);
  }, [
    roomIdentityKey,
    launchConfig?.isDaily,
    launchConfig?.dailyDateKey,
    effectiveMode,
    emitBlocksGameStart,
  ]);
  const prevRoomIdentityKeyRef = useRef<string>(roomIdentityKey);
  useEffect(() => {
    if (prevRoomIdentityKeyRef.current === roomIdentityKey) return;
    prevRoomIdentityKeyRef.current = roomIdentityKey;

    if (!multiplayerRoom) {
      // Transitioning from Room -> Solo: restore saved Solo run safely without clearing blocks_*_savedSession
      const savedSolo = loadBlocksSavedSession(uidRef.current);
      const validSolo =
        savedSolo &&
          savedSolo.boardState.every((row) =>
            row.every((cell) => !cell || cell.color in PASTEL_TILE_CLASSES_LIGHT)
          ) &&
          savedSolo.currentBlocks.every((p) => !p || p.color in PASTEL_TILE_CLASSES_LIGHT)
          ? savedSolo
          : null;

      stopSustainedBlocksAudio(0.05);
      clearCelebrationTimers();
      clearReturnTimer();
      clearAllVanishTimers();
      clearFeedbackTimer();
      clearBoardShakeTimer();

      const nextBoard = validSolo
        ? cloneStableBoard(validSolo.boardState as BoardState)
        : createEmptyBoard();
      const nextTray = validSolo
        ? cloneTrayBlocks(validSolo.currentBlocks as (PolyominoPiece | null)[])
        : spawnThreeBlocks(0, lastTrayShapeIdsRef.current);

      stableBoardRef.current = nextBoard;
      boardStateRef.current = nextBoard;
      currentBlocksRef.current = nextTray;
      lastTrayShapeIdsRef.current = nextTray
        .filter((p): p is PolyominoPiece => p !== null)
        .map((p) => p.shapeId);
      const freshVaultBest = loadBlocksVault(uidRef.current).bestScore;
      setBestScore(freshVaultBest);
      setInitialSessionBest(freshVaultBest);
      initialSessionBestRef.current = freshVaultBest;
      scoreRef.current = validSolo?.score ?? 0;
      hasCrossedBestThisRunRef.current = Boolean(
        freshVaultBest > 0 && validSolo && validSolo.score > freshVaultBest
      );
      matchRecordedForCurrentRunRef.current = false;
      hasPlacedPieceInRunRef.current = Boolean(validSolo && validSolo.score > 0);
      setPendingRoomRevision((v) => v + 1);
      clearStreakRef.current = validSolo?.clearStreak ?? 0;
      historyStackRef.current = validSolo
        ? validSolo.historyStack.map((snap) => ({
          boardState: cloneStableBoard(snap.boardState as BoardState),
          currentBlocks: cloneTrayBlocks(snap.currentBlocks as (PolyominoPiece | null)[]),
          score: snap.score,
          clearStreak: snap.clearStreak,
          lastTrayShapeIds: [...snap.lastTrayShapeIds] as BlockShapeId[],
          roomTrayIndex: 0,
          linesCleared: 0,
          bestCombo: 0,
        }))
        : [];
      roomTrayIndexRef.current = 0;
      linesClearedRef.current = 0;
      bestComboRef.current = 0;
      rushEndAtRef.current = null;
      lastRushWholeSecRef.current = null;
      lastRushMinuteMarkTriggeredRef.current = null;
      setRushMinutePulse(false);
      isGameOverRef.current = false;
      isBoardLockedBeatRef.current = false;
      endGameModalSettledRef.current = false;

      setBoardState(nextBoard);
      setCurrentBlocks(nextTray);
      setScore(scoreRef.current);
      setCanUndo(historyStackRef.current.length > 0);
      setRushRemainingSec(null);
      setIsBoardLockedBeat(false);
      setMidGameBestBanner(null);
      setBestCardGoldPulse(false);
      setEndFinalePhase("idle");
      endFinalePhaseRef.current = "idle";
      setIsEndGamePeeking(false);
      setHasPeekedThisRun(false);
      clearHoverPreview();
      setClearFeedback(null);
      setDragState(null);
      setGameOverSummary(null);
      return;
    }

    const pending = getPendingBlocksRoomSession(uidRef.current, multiplayerRoom.roomCode);
    if (
      pending &&
      pending.config.roomSeed === multiplayerRoom.roomSeed &&
      pending.config.mode === multiplayerRoom.mode
    ) {
      stopSustainedBlocksAudio(0.05);
      clearCelebrationTimers();
      clearReturnTimer();
      clearAllVanishTimers();
      clearFeedbackTimer();
      clearBoardShakeTimer();

      const restoredBoard = restoreBoardFromPending(pending.board);
      const restoredTray = restoreTrayFromPending(
        pending.tray,
        multiplayerRoom.roomSeed,
        pending.roomTrayIndex
      );

      roomTrayIndexRef.current = pending.roomTrayIndex;
      linesClearedRef.current = pending.linesCleared;
      bestComboRef.current = pending.bestCombo;
      roomStartedAtRef.current = pending.startedAt;
      roomSubmittedForCurrentRunRef.current = false;
      matchRecordedForCurrentRunRef.current = false;
      hasPlacedPieceInRunRef.current = pending.score > 0;
      setPendingRoomRevision((v) => v + 1);
      rushEndAtRef.current =
        multiplayerRoom.mode === "rush"
          ? (pending.rushEndAt ?? Date.now() + multiplayerRoom.timeLimitSec * 1000)
          : null;

      stableBoardRef.current = restoredBoard;
      boardStateRef.current = restoredBoard;
      currentBlocksRef.current = restoredTray;
      lastTrayShapeIdsRef.current = restoredTray
        .filter((p): p is PolyominoPiece => p !== null)
        .map((p) => p.shapeId);
      const freshVaultBest = loadBlocksVault(uidRef.current).bestScore;
      setBestScore(freshVaultBest);
      setInitialSessionBest(freshVaultBest);
      initialSessionBestRef.current = freshVaultBest;
      scoreRef.current = pending.score;
      hasCrossedBestThisRunRef.current = Boolean(
        freshVaultBest > 0 && pending.score > freshVaultBest
      );
      clearStreakRef.current = 0;
      historyStackRef.current = [];
      isGameOverRef.current = false;
      isBoardLockedBeatRef.current = false;
      endGameModalSettledRef.current = false;

      setBoardState(restoredBoard);
      setCurrentBlocks(restoredTray);
      setScore(pending.score);
      setCanUndo(false);
      setIsBoardLockedBeat(false);
      setMidGameBestBanner(null);
      setBestCardGoldPulse(false);
      setEndFinalePhase("idle");
      endFinalePhaseRef.current = "idle";
      setIsEndGamePeeking(false);
      setHasPeekedThisRun(false);
      clearHoverPreview();
      setClearFeedback(null);
      setDragState(null);
      setGameOverSummary(null);
      setRushRemainingSec(
        rushEndAtRef.current !== null
          ? Math.max(0, Math.ceil((rushEndAtRef.current - Date.now()) / 1000))
          : null
      );
      lastRushWholeSecRef.current =
        rushEndAtRef.current !== null
          ? Math.max(0, Math.ceil((rushEndAtRef.current - Date.now()) / 1000))
          : null;
      lastRushMinuteMarkTriggeredRef.current = null;
      setRushMinutePulse(false);
      return;
    }

    handlePlayAgain();
  }, [
    roomIdentityKey,
    multiplayerRoom,
    handlePlayAgain,
    clearAllVanishTimers,
    clearBoardShakeTimer,
    clearCelebrationTimers,
    clearFallingTiles,
    clearFeedbackTimer,
    clearHoverPreview,
    clearReturnTimer,
  ]);

  const handleUndo = useCallback(() => {
    if (!isUndoAllowedRef.current) return;
    if (isGameOverRef.current || isBoardLockedBeatRef.current || dragStateRef.current) return;
    const prevSnapshot = historyStackRef.current.pop();
    if (!prevSnapshot) return;

    clearReturnTimer();
    clearAllVanishTimers();
    clearFallingTiles();
    clearFeedbackTimer();
    clearBoardShakeTimer();

    const restoredBoard = cloneStableBoard(prevSnapshot.boardState);
    stableBoardRef.current = restoredBoard;
    boardStateRef.current = restoredBoard;
    currentBlocksRef.current = prevSnapshot.currentBlocks;
    scoreRef.current = prevSnapshot.score;
    clearStreakRef.current = prevSnapshot.clearStreak;
    lastTrayShapeIdsRef.current = [...prevSnapshot.lastTrayShapeIds];
    roomTrayIndexRef.current = prevSnapshot.roomTrayIndex;
    linesClearedRef.current = prevSnapshot.linesCleared;
    bestComboRef.current = prevSnapshot.bestCombo;

    setBoardState(restoredBoard);
    setCurrentBlocks(prevSnapshot.currentBlocks);
    setScore(prevSnapshot.score);
    setCanUndo(historyStackRef.current.length > 0);
    setClearFeedback(null);
    clearHoverPreview();

    persistActiveSession();
    playSiliconeLiftSound(soundOnRef.current);
    triggerBlockSyncHaptic("light");
  }, [clearAllVanishTimers, clearBoardShakeTimer, clearFallingTiles, clearFeedbackTimer, clearHoverPreview, clearReturnTimer, persistActiveSession]);

  const handleNavigateHomeClick = useCallback(() => {
    stopSustainedBlocksAudio(0.05);
    persistActiveSession();
    clearCelebrationTimers();
    clearReturnTimer();
    clearAllVanishTimers();
    clearFallingTiles();
    clearFeedbackTimer();
    clearBoardShakeTimer();
    if (multiplayerRoomRef.current && onLeaveMultiplayerRoomRef.current) {
      onLeaveMultiplayerRoomRef.current();
      return;
    }
    if (onBackHome) {
      onBackHome();
      return;
    }
    if (typeof window !== "undefined") {
      window.history.pushState({ view: "home" }, "", "/");
      window.dispatchEvent(new PopStateEvent("popstate", { state: { view: "home" } }));
    }
  }, [
    clearAllVanishTimers,
    clearBoardShakeTimer,
    clearCelebrationTimers,
    clearFallingTiles,
    clearFeedbackTimer,
    clearReturnTimer,
    onBackHome,
    persistActiveSession,
  ]);

  const registerPlayAgainTrigger = useCallback(
    (triggerFn: (() => void) | null) => {
      endGamePlayAgainTriggerRef.current = triggerFn;
    },
    []
  );

  useEffect(() => {
    registerReplayTrigger?.(() => handlePlayAgain());
    return () => registerReplayTrigger?.(null);
  }, [registerReplayTrigger, handlePlayAgain]);

  useEffect(() => {
    onModalOpenChange?.(
      Boolean(
        showTutorial ||
        (isGameOver && endFinalePhase === "beat4_modal" && !isEndGamePeeking)
      )
    );
  }, [showTutorial, isGameOver, endFinalePhase, isEndGamePeeking, onModalOpenChange]);

  useEffect(() => {
    if (!closeModalRef) return;
    closeModalRef.current = () => {
      if (showTutorialRef.current) {
        closeHowToPlayModal();
        return true;
      }
      return false;
    };
    return () => {
      if (closeModalRef) closeModalRef.current = null;
    };
  }, [closeModalRef, closeHowToPlayModal]);

  // Scoped & guarded Web Keyboard Shortcut Parity inside Block Sync
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      if (
        activeEl &&
        (activeEl.tagName === "INPUT" ||
          activeEl.tagName === "TEXTAREA" ||
          activeEl.tagName === "SELECT" ||
          activeEl.isContentEditable)
      ) {
        return;
      }

      // Yield cleanly ONLY if a visible external App.tsx dialog is open
      // (ignores always-mounted aria-hidden containers like closed DifficultyBottomSheet)
      const externalDialogs = document.querySelectorAll(
        '[role="dialog"][aria-modal="true"]:not([data-block-sync-dialog="true"])'
      );
      const externalDialogOpen = Array.from(externalDialogs).some((el) => {
        if (el.closest('[aria-hidden="true"]')) return false;
        const htmlEl = el as HTMLElement;
        const style = window.getComputedStyle(htmlEl);
        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          style.opacity === "0"
        ) {
          return false;
        }
        const rect = htmlEl.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      });
      if (externalDialogOpen || isSettingsOpenRef.current) return;

      const keyLower = e.key.toLowerCase();

      // Ctrl+Z / Cmd+Z (without Shift): Undo last move when active and allowed
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && keyLower === "z") {
        if (
          isUndoAllowedRef.current &&
          !isGameOverRef.current &&
          !isBoardLockedBeatRef.current &&
          !dragStateRef.current &&
          !showTutorialRef.current &&
          historyStackRef.current.length > 0
        ) {
          e.preventDefault();
          handleUndo();
        }
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      // M: Toggle Block Sync sound mute/unmute
      if (keyLower === "m") {
        e.preventDefault();
        handleToggleSound();
        return;
      }

      // ? (Shift+/) or H: Toggle Block Sync Help/Rules modal when active
      if (e.key === "?" || (e.shiftKey && e.key === "/") || keyLower === "h") {
        if (!isGameOverRef.current && !isBoardLockedBeatRef.current && !dragStateRef.current) {
          e.preventDefault();
          toggleHowToPlayModal();
        }
        return;
      }

      // Escape / Backspace: Skip Spotlight finale cleanly or close Help/Rules
      if (e.key === "Escape" || e.key === "Backspace") {
        if (showTutorialRef.current) {
          e.preventDefault();
          closeHowToPlayModal();
        } else if (
          endFinalePhaseRef.current === "beat1_settle" ||
          endFinalePhaseRef.current === "beat2_elevate" ||
          endFinalePhaseRef.current === "beat3_crest"
        ) {
          e.preventDefault();
          skipToAct3Modal();
        }
        return;
      }

      // Enter / Space: Tap-to-Skip Celebration Finale OR trigger Play Again when settled
      if (e.key === "Enter" || e.key === " ") {
        if (
          endFinalePhaseRef.current === "beat1_settle" ||
          endFinalePhaseRef.current === "beat2_elevate" ||
          endFinalePhaseRef.current === "beat3_crest"
        ) {
          e.preventDefault();
          skipToAct3Modal();
          return;
        }
        if (
          gameOverSummaryRef.current &&
          endFinalePhaseRef.current === "beat4_modal" &&
          !isEndGamePeekingRef.current &&
          endGameModalSettledRef.current &&
          activeEl?.id !== "block-sync-back-home-button" &&
          activeEl?.id !== "block-sync-endgame-close-button"
        ) {
          e.preventDefault();
          endGamePlayAgainTriggerRef.current?.();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [handleToggleSound, handleUndo, skipToAct3Modal]);

  const updateHoverPreview = useCallback(
    (nextDrag: ActiveDragState | null) => {
      if (!nextDrag || nextDrag.isReturning || !boardGridRef.current) {
        clearHoverPreview();
        return;
      }
      const boardRect = boardGridRef.current.getBoundingClientRect();
      const placement = resolveGridPlacement(
        nextDrag,
        boardRect,
        boardStateRef.current
      );
      if (!placement) {
        clearHoverPreview();
        return;
      }
      const nextSignature = `${nextDrag.piece.uid}:${placement.anchorRow},${placement.anchorCol}`;
      if (lastHoverSignatureRef.current === nextSignature) {
        return;
      }
      lastHoverSignatureRef.current = nextSignature;
      setHoverWaveSignature(nextSignature);
      setHoverCells(placement.cells);
      const nextClearSteps = getAnticipatedClearWaves(
        boardStateRef.current,
        placement.cells
      );
      const nextClearSig =
        nextClearSteps.size > 0
          ? Array.from(nextClearSteps.keys()).sort().join("|")
          : "";
      if (nextClearSig !== "" && nextClearSig !== lastClearPreviewSigRef.current) {
        const nowMs =
          typeof performance !== "undefined" ? performance.now() : Date.now();
        if (nowMs - lastClearPreviewHapticAtRef.current >= 100) {
          triggerBlockSyncHaptic("light");
          lastClearPreviewHapticAtRef.current = nowMs;
        }
      }
      lastClearPreviewSigRef.current = nextClearSig;
      setClearPreviewSteps(nextClearSteps);
    },
    [clearHoverPreview]
  );

  const trayRenderCellSize = Math.max(TRAY_BASE_CELL_PX, boardMetrics.cellSize);
  const trayRenderGapPx = Math.max(TRAY_BASE_GAP_PX, boardMetrics.gapPx);

  const handlePiecePointerDown = useCallback(
    (slotIndex: number, piece: PolyominoPiece, e: React.PointerEvent<HTMLDivElement>) => {
      if (isGameOverRef.current || isBoardLockedBeatRef.current) return;
      if (e.button !== 0 && e.pointerType === "mouse") return;
      e.preventDefault();

      // Unlock/resume Web Audio and fire immediate (<60ms) Light pickup feedback
      playSiliconeLiftSound(soundOnRef.current);
      triggerBlockSyncHaptic("light");

      clearReturnTimer();
      lastClearPreviewSigRef.current = "";

      const trayEl = trayPieceRefs.current[slotIndex];
      const boardEl = boardGridRef.current;
      if (!trayEl || !boardEl) return;

      const trayRect = trayEl.getBoundingClientRect();
      const boardRect = boardEl.getBoundingClientRect();
      const liveMetrics = measureBoardMetrics(boardEl);
      const cols = piece.shape[0].length;

      const trayVisualWidth = trayRect.width;
      const dragWidth =
        cols * liveMetrics.cellSize + Math.max(0, cols - 1) * liveMetrics.gapPx;
      const trayReturnScale =
        dragWidth > 0 ? Math.min(1, trayVisualWidth / dragWidth) : 0.45;

      const nextDrag: ActiveDragState = {
        slotIndex,
        piece,
        pointerId: e.pointerId,
        pointerType: e.pointerType,
        clientX: e.clientX,
        clientY: e.clientY,
        homeCenterX: trayRect.left + trayRect.width / 2,
        homeCenterY: trayRect.top + trayRect.height / 2,
        trayReturnScale,
        boardCellPitch: boardRect.width / BOARD_SIZE,
        boardCellSize: liveMetrics.cellSize,
        boardGapPx: liveMetrics.gapPx,
        isReturning: false,
      };

      setDragState(nextDrag);
      updateHoverPreview(nextDrag);
    },
    [clearReturnTimer, updateHoverPreview]
  );

  useEffect(() => {
    if (!dragState || dragState.isReturning) return;

    const handlePointerMove = (e: PointerEvent) => {
      const active = dragStateRef.current;
      if (!active || active.isReturning || e.pointerId !== active.pointerId) return;

      const updated: ActiveDragState = {
        ...active,
        clientX: e.clientX,
        clientY: e.clientY,
      };
      dragStateRef.current = updated;
      setDragState(updated);
      updateHoverPreview(updated);
    };

    const handlePointerFinish = (e: PointerEvent) => {
      const active = dragStateRef.current;
      if (!active || active.isReturning || e.pointerId !== active.pointerId) return;

      const latestDrag: ActiveDragState = {
        ...active,
        clientX: e.clientX,
        clientY: e.clientY,
      };

      const boardEl = boardGridRef.current;
      const placement =
        e.type === "pointerup" && boardEl && !isGameOverRef.current
          ? resolveGridPlacement(
            latestDrag,
            boardEl.getBoundingClientRect(),
            boardStateRef.current
          )
          : null;

      clearHoverPreview();

      if (placement) {
        // 0. Record pre-move snapshot for Undo
        historyStackRef.current = [
          ...historyStackRef.current.slice(-(MAX_UNDO_HISTORY - 1)),
          {
            boardState: cloneStableBoard(boardStateRef.current),
            currentBlocks: cloneTrayBlocks(currentBlocksRef.current),
            score: scoreRef.current,
            clearStreak: clearStreakRef.current,
            lastTrayShapeIds: [...lastTrayShapeIdsRef.current],
            roomTrayIndex: roomTrayIndexRef.current,
            linesCleared: linesClearedRef.current,
            bestCombo: bestComboRef.current,
          },
        ];
        setCanUndo(true);

        // 1. Place the block squares onto a cloned board & trigger 140ms cell snap pop
        const placedBoard = boardStateRef.current.map((row) =>
          row.map((cell) => (cell ? { ...cell } : null))
        );
        const snappedKeys = new Set<string>();
        let centroidRowSum = 0;
        let centroidColSum = 0;
        for (const cell of placement.cells) {
          placedBoard[cell.row][cell.col] = {
            color: latestDrag.piece.color,
            isClearing: false,
          };
          snappedKeys.add(`${cell.row},${cell.col}`);
          centroidRowSum += cell.row;
          centroidColSum += cell.col;
        }
        if (!reducedMotion && snappedKeys.size > 0) {
          setPlacedPopKeys(snappedKeys);
          if (placedPopTimerRef.current !== null) {
            window.clearTimeout(placedPopTimerRef.current);
          }
          placedPopTimerRef.current = window.setTimeout(() => {
            setPlacedPopKeys(new Set());
            placedPopTimerRef.current = null;
          }, 150);
        }

        // 2. Analyze 3-Way Sudoku clears (Rows, Columns, 3x3 Sub-Grids)
        const clearAnalysis = analyzeSudokuClears(placedBoard);
        const groupsCleared = clearAnalysis.groupsClearedCount;
        if (groupsCleared > 0) {
          linesClearedRef.current += groupsCleared;
          if (groupsCleared > bestComboRef.current) {
            bestComboRef.current = groupsCleared;
          }
        }
        const nextStreak = groupsCleared > 0 ? clearStreakRef.current + 1 : 0;
        clearStreakRef.current = nextStreak;
        const isCelebrationClear =
          groupsCleared >= 2 || (groupsCleared > 0 && nextStreak >= 2);

        // 3. Calculate Score & Combo Multiplier
        const placementPoints = placement.cells.length * POINTS_PER_PLACED_SQUARE;
        const clearPoints =
          groupsCleared > 0
            ? groupsCleared * POINTS_PER_CLEARED_GROUP * groupsCleared
            : 0;
        const pointsDelta = placementPoints + clearPoints;
        const nextTotalScore = scoreRef.current + pointsDelta;

        scoreRef.current = nextTotalScore;
        hasPlacedPieceInRunRef.current = true;
        setScore(nextTotalScore);

        if (
          initialSessionBestRef.current > 0 &&
          nextTotalScore > initialSessionBestRef.current &&
          !hasCrossedBestThisRunRef.current
        ) {
          hasCrossedBestThisRunRef.current = true;
          triggerMidGameBestCross();
        }

        if (groupsCleared > 0) {
          feedbackSeqRef.current += 1;
          setClearFeedback({
            id: feedbackSeqRef.current,
            pointsDelta,
            comboMultiplier: groupsCleared,
            streakCount: nextStreak,
          });
          clearFeedbackTimer();
          feedbackTimerRef.current = window.setTimeout(() => {
            setClearFeedback(null);
            feedbackTimerRef.current = null;
          }, isCelebrationClear ? 1350 : 1100);
        }

        // 4. Immediate 0ms logical + visual clear + Detached Pop-Out & Gravity Cascade Wave
        let logicalPostClearBoard = placedBoard;
        if (clearAnalysis.clearKeys.size > 0) {
          clearBatchSeqRef.current += 1;
          const batchId = clearBatchSeqRef.current;

          const capturedClearedCells: Array<{ row: number; col: number; color: PastelColorKey }> = [];
          clearAnalysis.clearKeys.forEach((key) => {
            const [rStr, cStr] = key.split(",");
            const row = Number(rStr);
            const col = Number(cStr);
            const preCell = placedBoard[row]?.[col];
            if (preCell) {
              capturedClearedCells.push({ row, col, color: preCell.color });
            }
          });

          logicalPostClearBoard = placedBoard.map((row, r) =>
            row.map((cell, c) =>
              clearAnalysis.clearKeys.has(`${r},${c}`) ? null : cell
            )
          );

          boardStateRef.current = logicalPostClearBoard;
          setBoardState(logicalPostClearBoard);

          const gridEl = boardGridRef.current;
          const rect = gridEl?.getBoundingClientRect();
          if (rect && rect.width > 0 && rect.height > 0 && capturedClearedCells.length > 0) {
            const gapPx = gridEl ? parseFloat(getComputedStyle(gridEl).columnGap) || 4 : 4;
            const cellW = (rect.width - gapPx * 8) / 9;
            const cellH = (rect.height - gapPx * 8) / 9;
            const originRow =
              placement.cells.length > 0 ? centroidRowSum / placement.cells.length : 4;
            const originCol =
              placement.cells.length > 0 ? centroidColSum / placement.cells.length : 4;

            const dists = capturedClearedCells.map(({ row, col }) =>
              Math.hypot(row - originRow, col - originCol)
            );
            const maxDist = Math.max(0.001, ...dists);
            const waveSpanMs = Math.min(185, Math.round(maxDist * 26));

            const batchTiles: FallingClearTile[] = capturedClearedCells.map(
              ({ row, col, color }, idx) => {
                const dist = dists[idx];
                const delayMs =
                  reducedMotion || capturedClearedCells.length <= 1
                    ? 0
                    : Math.round((dist / maxDist) * waveSpanMs);
                const dxFromOrigin = col - originCol;
                const sideSign =
                  dxFromOrigin === 0
                    ? (row + col) % 2 === 0
                      ? 1
                      : -1
                    : Math.sign(dxFromOrigin);
                const spreadMag =
                  Math.min(18, 6 + Math.abs(dxFromOrigin) * 2.2) +
                  ((row * 7 + col * 13) % 5);
                const driftApexX = Math.round(sideSign * spreadMag * 0.45);
                const driftEndX = Math.round(sideSign * spreadMag * 1.15);
                const liftY = -(
                  18 +
                  (clearAnalysis.groupsClearedCount >= 2 ? 5 : 0) +
                  ((row + col) % 4)
                );
                const isLowRow = row >= 7;
                const jitterY = (row * 11 + col * 5) % 24;
                const fallEndY = (isLowRow ? 195 : 248) + jitterY;
                const rotApex = Math.round(sideSign * (5 + ((row + col) % 4)));
                const rotEnd = Math.round(sideSign * (17 + ((row + col * 3) % 8)));

                return {
                  id: `fall-${batchId}-${row}-${col}`,
                  batchId,
                  color,
                  left: rect.left + col * (cellW + gapPx),
                  top: rect.top + row * (cellH + gapPx),
                  width: cellW,
                  height: cellH,
                  delayMs,
                  durationMs: reducedMotion ? 220 : 480,
                  liftY,
                  driftApexX,
                  driftEndX,
                  fallEndY,
                  rotApex,
                  rotEnd,
                  isCombo: clearAnalysis.groupsClearedCount >= 2,
                };
              }
            );

            setFallingTiles((prev) => [...prev.slice(-72), ...batchTiles]);
            const cleanupDelayMs = reducedMotion ? 260 : waveSpanMs + 520;
            const fallTimerId = window.setTimeout(() => {
              fallingTileTimersRef.current.delete(fallTimerId);
              setFallingTiles((prev) => prev.filter((t) => t.batchId !== batchId));
            }, cleanupDelayMs);
            fallingTileTimersRef.current.add(fallTimerId);
          }
        } else {
          boardStateRef.current = placedBoard;
          setBoardState(placedBoard);
        }

        playSiliconeThudSound(soundOnRef.current, groupsCleared > 0);
        if (groupsCleared > 0) {
          playMarimbaClearSound(groupsCleared, nextStreak, soundOnRef.current);
          if (!reducedMotion) {
            const shakeTier: 1 | 2 | 3 =
              groupsCleared >= 3 ? 3 : groupsCleared === 2 ? 2 : 1;
            if (boardShakeTimerRef.current !== null) {
              window.clearTimeout(boardShakeTimerRef.current);
            }
            setBoardShake((prev) => ({ key: (prev?.key ?? 0) + 1, tier: shakeTier }));
            boardShakeTimerRef.current = window.setTimeout(() => {
              setBoardShake(null);
              boardShakeTimerRef.current = null;
            }, 250);
          }
          if (!reducedMotion && placement.cells.length > 0) {
            shockwaveSeqRef.current += 1;
            const waveId = shockwaveSeqRef.current;
            const cxPct = ((centroidColSum / placement.cells.length + 0.5) / BOARD_SIZE) * 100;
            const cyPct = ((centroidRowSum / placement.cells.length + 0.5) / BOARD_SIZE) * 100;
            setClearShockwaves((prev) => [
              ...prev.slice(-3),
              { id: waveId, cxPct, cyPct, isCombo: isCelebrationClear },
            ]);
            const waveTimer = window.setTimeout(() => {
              shockwaveTimersRef.current.delete(waveTimer);
              setClearShockwaves((prev) => prev.filter((w) => w.id !== waveId));
            }, 460);
            shockwaveTimersRef.current.add(waveTimer);
          }
        }
        triggerHapticSnap(groupsCleared, isCelebrationClear);

        // 5. Update tray & respawn 3 progressive-scaled blocks when empty
        const consumedTray = currentBlocksRef.current.map((slot, idx) =>
          idx === latestDrag.slotIndex ? null : slot
        );
        let nextTray: (PolyominoPiece | null)[];
        if (consumedTray.every((slot) => slot === null)) {
          if (multiplayerRoomRef.current) {
            const nextTrayIdx = roomTrayIndexRef.current + 1;
            roomTrayIndexRef.current = nextTrayIdx;
            nextTray = generateSeededBlockTray(
              multiplayerRoomRef.current.roomSeed,
              nextTrayIdx
            );
          } else if (activeSeedRef.current !== null) {
            const nextSoloIdx = soloTrayIndexRef.current + 1;
            soloTrayIndexRef.current = nextSoloIdx;
            nextTray = generateSeededBlockTray(
              activeSeedRef.current,
              nextSoloIdx
            );
          } else {
            nextTray = spawnThreeBlocks(
              nextTotalScore,
              lastTrayShapeIdsRef.current,
              latestDrag.piece.shapeId,
              logicalPostClearBoard
            );
          }
          lastTrayShapeIdsRef.current = nextTray
            .filter((p): p is PolyominoPiece => p !== null)
            .map((p) => p.shapeId);
          if (!reducedMotion) {
            setTrayDealState((prev) => ({ key: prev.key + 1, shouldAnimate: true }));
            scheduleTrayDealAudio(
              0,
              nextTray.map((p) => Boolean(p))
            );
          }
        } else {
          nextTray = consumedTray;
        }

        stableBoardRef.current = logicalPostClearBoard;
        currentBlocksRef.current = nextTray;
        setCurrentBlocks(nextTray);

        dragStateRef.current = null;
        setDragState(null);

        // 6. Evaluate Game Over against post-clear board & active tray blocks
        if (!hasAnyValidMove(logicalPostClearBoard, nextTray)) {
          isGameOverRef.current = true;
          isBoardLockedBeatRef.current = true;
          setIsBoardLockedBeat(true);
          if (!multiplayerRoomRef.current && !launchConfigRef.current?.isDaily && effectiveModeRef.current === "classic") {
            clearBlocksSoloSessionLocalOnly(uidRef.current);
          }
          if (clarityBeatTimerRef.current !== null) {
            window.clearTimeout(clarityBeatTimerRef.current);
          }
          clarityBeatTimerRef.current = window.setTimeout(() => {
            clarityBeatTimerRef.current = null;
            finalizeGameOver(nextTotalScore, "out_of_moves");
          }, 380);
        } else {
          persistActiveSession();
        }
        return;
      }

      // Invalid drop: crisp 180ms spring return + Warning haptic back to tray slot
      playSiliconeReturnSound(soundOnRef.current);
      triggerBlockSyncHaptic("warning");
      setDragState({
        ...latestDrag,
        isReturning: true,
      });

      clearReturnTimer();
      returnTimerRef.current = window.setTimeout(() => {
        setDragState(null);
        returnTimerRef.current = null;
      }, 185);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerFinish);
    window.addEventListener("pointercancel", handlePointerFinish);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerFinish);
      window.removeEventListener("pointercancel", handlePointerFinish);
    };
  }, [
    clearFeedbackTimer,
    clearHoverPreview,
    clearReturnTimer,
    dragState?.isReturning,
    dragState?.pointerId,
    finalizeGameOver,
    persistActiveSession,
    reducedMotion,
    scheduleTrayDealAudio,
    triggerMidGameBestCross,
    updateHoverPreview,
  ]);

  const floatingOverlayStyle = useMemo<React.CSSProperties | null>(() => {
    if (!dragState) return null;

    const { x, y } = dragState.isReturning
      ? { x: dragState.homeCenterX, y: dragState.homeCenterY }
      : getDragVisualCenter(dragState);

    const scale = dragState.isReturning ? dragState.trayReturnScale : 1.06;

    return {
      left: 0,
      top: 0,
      transform: `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${scale})`,
      transition: dragState.isReturning
        ? "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)"
        : "none",
      willChange: "transform",
    };
  }, [dragState]);

  const percentileData = useMemo(() => {
    if (!gameOverSummary) return null;
    return calculateBlockSyncPercentile(gameOverSummary.finalScore);
  }, [gameOverSummary]);

  const renderPolyominoSquareTiles = (
    piece: PolyominoPiece,
    cellPx: number,
    gapPx: number
  ) => {
    const rows = piece.shape.length;
    const cols = piece.shape[0].length;
    return (
      <div
        className="grid"
        style={{
          gridTemplateRows: `repeat(${rows}, ${cellPx}px)`,
          gridTemplateColumns: `repeat(${cols}, ${cellPx}px)`,
          gap: `${gapPx}px`,
        }}
      >
        {piece.shape.map((rowArr, r) =>
          rowArr.map((filled, c) =>
            filled === 1 ? (
              <div
                key={`${piece.uid}-${r}-${c}`}
                className={`w-full h-full aspect-square rounded-[24%] ${tileClasses[piece.color]}`}
              />
            ) : (
              <div
                key={`${piece.uid}-empty-${r}-${c}`}
                className="w-full h-full aspect-square"
              />
            )
          )
        )}
      </div>
    );
  };

  return (
    <main
      id="block-sync-screen"
      className={`flex-1 min-h-0 h-full w-full overflow-y-auto overscroll-y-contain flex flex-col items-center px-2 sm:px-3 md:px-6 pt-[calc(70px+env(safe-area-inset-top,0px))] pb-[max(12px,env(safe-area-inset-bottom,0px))] select-none transition-colors duration-300 ${darkMode ? "bg-[#141A21] text-slate-100" : "bg-[#F4F8FB] text-[#2C3E50]"
        }`}
    >
      <style>{`
        @keyframes blockSyncZenVanish {
          0% {
            transform: scale(1);
            opacity: 1;
          }
          32% {
            transform: scale(1.06);
            opacity: 0.9;
          }
          100% {
            transform: scale(0.45);
            opacity: 0;
          }
        }
        @keyframes blockSyncComboVanish {
          0% {
            transform: scale(1);
            filter: brightness(1);
            opacity: 1;
          }
          36% {
            transform: scale(1.12);
            filter: brightness(1.14);
            opacity: 0.96;
          }
          100% {
            transform: scale(0.36);
            filter: brightness(1.04);
            opacity: 0;
          }
        }
        @keyframes blockSyncFadeIn {
          from {
            opacity: 0;
            transform: scale(0.97);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        @keyframes bsRushMinutePop {
          0% { transform: scale(1); }
          45% { transform: scale(1.09); }
          100% { transform: scale(1); }
        }
        @keyframes bsRushHeartbeat {
          0%, 100% { transform: scale(1); }
          14% { transform: scale(1.07); }
          28% { transform: scale(1); }
          42% { transform: scale(1.045); }
          70% { transform: scale(1); }
        }
        .bs-rush-minute-pop {
          animation: bsRushMinutePop 320ms cubic-bezier(0.22, 1, 0.36, 1);
          will-change: transform;
        }
        .bs-rush-heartbeat {
          animation: bsRushHeartbeat 1s ease-in-out infinite;
          will-change: transform;
        }
        @media (prefers-reduced-motion: reduce) {
          .bs-rush-minute-pop,
          .bs-rush-heartbeat,
          .bs-tut-piece,
          .bs-tut-finger,
          .bs-tut-hover,
          .bs-tut-vanish,
          .bs-tut-pop {
            animation: none !important;
          }
        }
        @keyframes bsTutPiece {
          0%, 8% { transform: translate(0px, 0px) scale(1); opacity: 1; }
          16% { transform: translate(calc(var(--bs-tut-dx) * 0.2), -14px) scale(1.06); opacity: 1; }
          44% { transform: translate(var(--bs-tut-dx), var(--bs-tut-dy)) scale(1.05); opacity: 1; }
          49%, 60% { transform: translate(var(--bs-tut-dx), var(--bs-tut-dy)) scale(1); opacity: 1; }
          66% { transform: translate(var(--bs-tut-dx), var(--bs-tut-dy)) scale(1.06); opacity: 0.92; }
          78%, 100% { transform: translate(var(--bs-tut-dx), var(--bs-tut-dy)) scale(0.38); opacity: 0; }
        }
        @keyframes bsTutFinger {
          0%, 8% { transform: translate(0px, 0px) scale(1); opacity: 0.95; }
          14% { transform: translate(0px, 0px) scale(0.9); opacity: 1; }
          44% { transform: translate(var(--bs-tut-dx), var(--bs-tut-dy)) scale(0.9); opacity: 1; }
          49% { transform: translate(var(--bs-tut-dx), var(--bs-tut-dy)) scale(1); opacity: 0.92; }
          56%, 100% { transform: translate(var(--bs-tut-dx), var(--bs-tut-dy)) scale(1); opacity: 0; }
        }
        @keyframes bsTutHover {
          0%, 22% { opacity: 0; }
          32%, 47% { opacity: 1; }
          51%, 100% { opacity: 0; }
        }
        @keyframes bsTutVanish {
          0%, 60% { transform: scale(1); opacity: 1; }
          66% { transform: scale(1.06); opacity: 0.92; }
          78%, 100% { transform: scale(0.38); opacity: 0; }
        }
        @keyframes bsTutPop {
          0%, 56% { transform: translateY(6px) scale(0.9); opacity: 0; }
          66% { transform: translateY(-2px) scale(1); opacity: 1; }
          84% { transform: translateY(-10px) scale(1); opacity: 1; }
          96%, 100% { transform: translateY(-15px) scale(0.95); opacity: 0; }
        }
        .bs-tut-piece { animation: bsTutPiece 2.7s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .bs-tut-finger { animation: bsTutFinger 2.7s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .bs-tut-hover { animation: bsTutHover 2.7s ease-in-out forwards; }
        .bs-tut-vanish { animation: bsTutVanish 2.7s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        .bs-tut-pop { animation: bsTutPop 2.7s cubic-bezier(0.22, 1, 0.36, 1) forwards; }
        @keyframes blockSyncClearPreviewEnter {
          0% {
            opacity: 0;
            transform: scale(0.84);
          }
          100% {
            opacity: 0.94;
            transform: scale(0.985);
          }
        }
        @keyframes blockSyncClearPreviewWave {
          0%, 100% {
            opacity: 0.94;
            transform: scale(0.985);
          }
          50% {
            opacity: 1;
            transform: scale(1.035);
          }
        }
        .block-sync-vanishing-cell {
          animation: blockSyncZenVanish ${VANISH_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .block-sync-combo-vanishing-cell {
          animation: blockSyncComboVanish ${VANISH_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .block-sync-clear-preview-wave {
          will-change: transform, opacity;
        }
        .block-sync-fade-in {
          animation: blockSyncFadeIn 240ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes bsMidBestEnter {
          0% { transform: translateY(10px) scale(0.84); opacity: 0; }
          70% { transform: translateY(-2px) scale(1.04); opacity: 1; }
          100% { transform: translateY(0) scale(1); opacity: 1; }
        }
        @keyframes bsMidBestExit {
          0% { transform: translateY(0) scale(1); opacity: 1; }
          100% { transform: translateY(-14px) scale(0.96); opacity: 0; }
        }
        @keyframes bsHelpButtonPulse {
          0% { transform: scale(1); }
          45% { transform: scale(1.18); }
          100% { transform: scale(1); }
        }
        @keyframes bsTrayDealIn {
          0% { transform: translateY(10px) scale(0.92); opacity: 0.3; }
          100% { transform: translateY(0) scale(1); opacity: 1; }
        }
        @keyframes bsCellSnapPop {
          0% { transform: scale(1.1); }
          60% { transform: scale(0.96); }
          100% { transform: scale(1); }
        }
        @keyframes bsShockwaveRipple {
          0% { transform: translate(-50%, -50%) scale(0.22); opacity: 0.72; }
          100% { transform: translate(-50%, -50%) scale(2.05); opacity: 0; }
        }
        @keyframes bsBoardShakeT1A {
          0% { transform: translate3d(0, 0, 0); }
          28% { transform: translate3d(1.5px, 1px, 0); }
          62% { transform: translate3d(-1.5px, -1px, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        @keyframes bsBoardShakeT1B {
          0% { transform: translate3d(0, 0, 0); }
          28% { transform: translate3d(-1.5px, 1px, 0); }
          62% { transform: translate3d(1.5px, -1px, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        @keyframes bsBoardShakeT2A {
          0% { transform: translate3d(0, 0, 0); }
          22% { transform: translate3d(-3.5px, 2px, 0); }
          48% { transform: translate3d(3.5px, -2px, 0); }
          74% { transform: translate3d(-1.5px, 1px, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        @keyframes bsBoardShakeT2B {
          0% { transform: translate3d(0, 0, 0); }
          22% { transform: translate3d(3.5px, 2px, 0); }
          48% { transform: translate3d(-3.5px, -2px, 0); }
          74% { transform: translate3d(1.5px, 1px, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        @keyframes bsBoardShakeT3A {
          0% { transform: translate3d(0, 0, 0); }
          18% { transform: translate3d(-5.5px, 3px, 0); }
          38% { transform: translate3d(5.5px, -2.5px, 0); }
          58% { transform: translate3d(-3.5px, 2px, 0); }
          78% { transform: translate3d(2px, -1px, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        @keyframes bsBoardShakeT3B {
          0% { transform: translate3d(0, 0, 0); }
          18% { transform: translate3d(5.5px, 3px, 0); }
          38% { transform: translate3d(-5.5px, -2.5px, 0); }
          58% { transform: translate3d(3.5px, 2px, 0); }
          78% { transform: translate3d(-2px, -1px, 0); }
          100% { transform: translate3d(0, 0, 0); }
        }
        .bs-board-shake-t1a { animation: bsBoardShakeT1A 110ms ease-out both; }
        .bs-board-shake-t1b { animation: bsBoardShakeT1B 110ms ease-out both; }
        .bs-board-shake-t2a { animation: bsBoardShakeT2A 165ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        .bs-board-shake-t2b { animation: bsBoardShakeT2B 165ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        .bs-board-shake-t3a { animation: bsBoardShakeT3A 220ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        .bs-board-shake-t3b { animation: bsBoardShakeT3B 220ms cubic-bezier(0.22, 1, 0.36, 1) both; }
        @keyframes bsCascadeFallArc {
          0% {
            transform: translate3d(0px, 0px, 0) rotate(0deg) scale(1);
            animation-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
          }
          20% {
            transform: translate3d(var(--bs-drift-apex, 0px), var(--bs-lift-y, -20px), 0) rotate(var(--bs-rot-apex, 0deg)) scale(1.03);
            animation-timing-function: cubic-bezier(0.32, 0, 0.67, 0);
          }
          100% {
            transform: translate3d(var(--bs-drift-end, 0px), var(--bs-fall-y, 260px), 0) rotate(var(--bs-rot-end, 0deg)) scale(0.92);
          }
        }
        @keyframes bsCascadeFadeOut {
          0%, 56% {
            opacity: 1;
            animation-timing-function: ease-in;
          }
          100% {
            opacity: 0;
          }
        }
        .bs-cascade-fall-arc {
          animation-name: bsCascadeFallArc;
          animation-duration: var(--bs-dur, 480ms);
          animation-delay: var(--bs-delay, 0ms);
          animation-fill-mode: both;
          will-change: transform;
          backface-visibility: hidden;
          contain: layout style paint;
        }
        .bs-cascade-fade-tile {
          animation-name: bsCascadeFadeOut;
          animation-duration: var(--bs-dur, 480ms);
          animation-delay: var(--bs-delay, 0ms);
          animation-fill-mode: both;
          will-change: opacity;
        }
        @keyframes bsZeroGFadeIn {
          0% { opacity: 0; transform: scale(0.92); }
          100% { opacity: 1; transform: scale(1); }
        }
        @keyframes bsZeroGDriftA {
          0%, 100% { transform: translate3d(0px, 0px, 0) rotate(-8deg); }
          50% { transform: translate3d(6px, -14px, 0) rotate(6deg); }
        }
        @keyframes bsZeroGDriftB {
          0%, 100% { transform: translate3d(0px, 0px, 0) rotate(10deg); }
          50% { transform: translate3d(-8px, -16px, 0) rotate(-4deg); }
        }
        @keyframes bsZeroGDriftC {
          0%, 100% { transform: translate3d(0px, 0px, 0) rotate(4deg); }
          50% { transform: translate3d(7px, 12px, 0) rotate(-9deg); }
        }
        @keyframes bsCrestEnter {
          0% { transform: translateY(8px); opacity: 0; }
          100% { transform: translateY(0); opacity: 1; }
        }
        @keyframes bsCrestDissolve {
          0% { transform: translateY(0); opacity: 1; }
          100% { transform: translateY(-10px); opacity: 0; }
        }
        .bs-help-button-pulse {
          animation: bsHelpButtonPulse 320ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .bs-cell-snap-pop {
          animation: bsCellSnapPop 140ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .bs-shockwave-ripple {
          animation: bsShockwaveRipple 440ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
          will-change: transform, opacity;
        }
        .bs-zerog-layer {
          animation: bsZeroGFadeIn 500ms ease-out both;
          will-change: transform, opacity;
        }
        .bs-zerog-a {
          animation: bsZeroGDriftA 7.2s ease-in-out infinite;
          will-change: transform;
        }
        .bs-zerog-b {
          animation: bsZeroGDriftB 8.4s ease-in-out infinite;
          will-change: transform;
        }
        .bs-zerog-c {
          animation: bsZeroGDriftC 6.8s ease-in-out infinite;
          will-change: transform;
        }
        .bs-crest-enter {
          animation: bsCrestEnter 320ms cubic-bezier(0.22, 1, 0.36, 1) both;
          will-change: transform, opacity;
        }
        .bs-crest-dissolve {
          animation: bsCrestDissolve 400ms ease-out forwards;
          will-change: transform, opacity;
        }
        @media (prefers-reduced-motion: reduce) {
          .bs-cascade-fall-arc {
            animation: none !important;
          }
          .bs-cascade-fade-tile {
            animation: bsCascadeFadeOut 220ms ease-out 0ms both !important;
          }
          .bs-help-button-pulse,
          .bs-cell-snap-pop,
          .bs-shockwave-ripple,
          .bs-board-shake-t1a,
          .bs-board-shake-t1b,
          .bs-board-shake-t2a,
          .bs-board-shake-t2b,
          .bs-board-shake-t3a,
          .bs-board-shake-t3b,
          .bs-zerog-layer,
          .bs-zerog-a,
          .bs-zerog-b,
          .bs-zerog-c,
          .bs-crest-enter,
          .bs-crest-dissolve {
            animation: none !important;
          }
        }
      `}</style>

      {/* 25% Full-Screen 3D Crystal-Pastel Milestone Rain on Mid-Game Best Crossing */}
      <BlockSyncConfettiRain
        active={milestoneRain.active}
        burstKey={milestoneRain.burstKey}
        isDarkMode={darkMode}
        intensity="milestone"
      />

      {/* Beat 2–4 Crystal-Pastel Rain (stops spawning at ~2600ms, bottom 25% smooth alpha fade, never cuts mid-air) */}
      <BlockSyncConfettiRain
        active={finaleConfetti.active}
        burstKey={finaleConfetti.burstKey}
        isDarkMode={darkMode}
        intensity={finaleConfetti.intensity}
        emitDurationMs={2600}
      />

      {/* Beats 2–4 Zero-Gravity Floating 3D Pastel Silicone Polyomino Space (continues behind Modal & Board-Peek) */}
      {!reducedMotion &&
        finaleContext.isCelebratory &&
        (endFinalePhase === "beat2_elevate" ||
          endFinalePhase === "beat3_crest" ||
          endFinalePhase === "beat4_modal") && (
          <div
            aria-hidden="true"
            className="bs-zerog-layer pointer-events-none fixed inset-0 z-[5] overflow-hidden"
          >
            {[
              {
                key: "zg-tl",
                posCls: "top-[12%] left-[5%] sm:left-[10%]",
                driftCls: "bs-zerog-a",
                color: "sky" as PastelColorKey,
                shape: [
                  [1, 1],
                  [1, 0],
                ],
                cellPx: 14,
              },
              {
                key: "zg-tr",
                posCls: "top-[15%] right-[6%] sm:right-[11%]",
                driftCls: "bs-zerog-b",
                color: "amber" as PastelColorKey,
                shape: [[1, 1, 1]],
                cellPx: 13,
              },
              {
                key: "zg-ml",
                posCls: "top-[48%] left-[3%] sm:left-[7%]",
                driftCls: "bs-zerog-c",
                color: "emerald" as PastelColorKey,
                shape: [
                  [1, 0],
                  [1, 1],
                ],
                cellPx: 13,
              },
              {
                key: "zg-mr",
                posCls: "top-[44%] right-[3%] sm:right-[8%]",
                driftCls: "bs-zerog-a",
                color: "violet" as PastelColorKey,
                shape: [
                  [1, 1],
                  [0, 1],
                ],
                cellPx: 13,
              },
              {
                key: "zg-bl",
                posCls: "bottom-[14%] left-[8%] sm:left-[14%]",
                driftCls: "bs-zerog-b",
                color: "rose" as PastelColorKey,
                shape: [[1, 1]],
                cellPx: 14,
              },
              {
                key: "zg-br",
                posCls: "bottom-[12%] right-[8%] sm:right-[14%]",
                driftCls: "bs-zerog-c",
                color: "cyan" as PastelColorKey,
                shape: [
                  [1, 1],
                  [1, 1],
                ],
                cellPx: 12,
              },
            ].map((item) => (
              <div key={item.key} className={`absolute ${item.posCls} opacity-75`}>
                <div
                  className={`${item.driftCls} p-1.5 rounded-xl backdrop-blur-[1px] ${darkMode
                    ? "bg-[#1B242E]/75 shadow-[0_12px_28px_rgba(0,0,0,0.45)]"
                    : "bg-white/70 shadow-[0_10px_24px_rgba(43,140,238,0.12)]"
                    }`}
                >
                  <div
                    className="grid gap-[3px]"
                    style={{
                      gridTemplateColumns: `repeat(${item.shape[0].length}, ${item.cellPx}px)`,
                      gridTemplateRows: `repeat(${item.shape.length}, ${item.cellPx}px)`,
                    }}
                  >
                    {item.shape.map((row, rIdx) =>
                      row.map((filled, cIdx) =>
                        filled === 1 ? (
                          <span
                            key={`${item.key}-${rIdx}-${cIdx}`}
                            className={`w-full h-full rounded-[26%] ${tileClasses[item.color]}`}
                          />
                        ) : (
                          <span key={`${item.key}-e-${rIdx}-${cIdx}`} className="w-full h-full" />
                        )
                      )
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      {/* Beats 2–3 Clean Theme Canvas Tap-to-Skip Hit Layer */}
      {(endFinalePhase === "beat2_elevate" || endFinalePhase === "beat3_crest") && (
        <div
          role="button"
          tabIndex={0}
          aria-label={t("blocks_match_summary")}
          onClick={skipToAct3Modal}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
              e.preventDefault();
              skipToAct3Modal();
            }
          }}
          className="fixed inset-0 z-[38] cursor-pointer bg-transparent"
        />
      )}

      {/* Adaptive Optical Upper-Middle Top Spacer (~36/64 weighted split) */}
      <div
        aria-hidden="true"
        style={{ flexGrow: 0.72, flexShrink: 1, flexBasis: "0px" }}
        className="w-full min-h-[12px] max-h-[14dvh]"
      />

      <div className="w-full max-w-[448px] mx-auto flex flex-col items-center justify-center gap-2.5 sm:gap-3 shrink-0">
        {/* Sudoku-Aligned Board Group: Compact Room Badge (when active) + Symmetric 3-Module HUD + 9x9 Board */}
        <div className="relative z-10 w-full max-w-[min(92vw,424px,47dvh)] flex flex-col gap-1.5 shrink-0">
          {(multiplayerRoom || effectiveMode === "rush" || launchConfig?.isDaily) && (
            <div
              id="block-sync-room-hud-bar"
              className={`w-full flex items-center justify-between gap-2 px-0.5 min-w-0 transition-opacity duration-[500ms] ease-out ${endFinalePhase === "beat2_elevate" ||
                endFinalePhase === "beat3_crest" ||
                (endFinalePhase === "beat4_modal" && finaleContext.isCelebratory && !isEndGamePeeking)
                ? "opacity-0 pointer-events-none"
                : "opacity-100"
                }`}
            >
              {multiplayerRoom ? (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-2xl text-[10.5px] font-mono font-bold tracking-wider uppercase truncate ${darkMode
                    ? "bg-[#1B242E] text-slate-200 shadow-[0_4px_12px_rgba(0,0,0,0.3)]"
                    : "bg-[#E6F1F8]/95 text-[#2C3E50] shadow-[0_4px_12px_rgba(44,62,80,0.05)]"
                    }`}
                >
                  <span className="opacity-60">{t("blocks_room")}</span>
                  <span aria-hidden="true" className="opacity-40">
                    ·
                  </span>
                  <span className="tabular-nums">{multiplayerRoom.roomCode}</span>
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-2xl text-[10.5px] font-mono font-bold tracking-wider uppercase truncate ${darkMode
                    ? "bg-[#1B242E] text-[#7DD3FC] shadow-[0_4px_12px_rgba(0,0,0,0.3)]"
                    : "bg-[#E6F1F8]/95 text-[#1D74C8] shadow-[0_4px_12px_rgba(44,62,80,0.05)]"
                    }`}
                >
                  {launchConfig?.isDaily
                    ? `${t("blocks_daily_label")} · ${launchConfig.dailyDateKey || ""}`
                    : t("blocks_mode_rush")}
                </span>
              )}

              {effectiveMode === "rush" ? (
                (() => {
                  const displaySec = Math.max(
                    0,
                    rushRemainingSec ?? effectiveTimeLimitSec
                  );
                  const mins = Math.floor(displaySec / 60);
                  const secs = displaySec % 60;
                  const formattedClock = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
                  const isCriticalTime = displaySec <= 15;
                  const isWarmUrgency = displaySec > 15 && displaySec <= 30;
                  return (
                    <span
                      id="block-sync-rush-timer-pill"
                      aria-live="off"
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-2xl text-[10.5px] font-mono font-extrabold tracking-wider uppercase tabular-nums shrink-0 transition-colors duration-200 ${isCriticalTime
                        ? `${darkMode
                          ? "bg-[#4c0519]/90 text-[#fda4af] ring-1 ring-rose-400/60 shadow-[0_0_16px_rgba(244,63,94,0.28)]"
                          : "bg-[#FFE4E6] text-[#9D174D] ring-1 ring-rose-400/60 shadow-[0_0_14px_rgba(244,63,94,0.20)]"
                        } ${displaySec > 0 && !isGameOver ? "bs-rush-heartbeat" : ""}`
                        : isWarmUrgency
                          ? darkMode
                            ? "bg-[#F59E0B]/20 text-[#FBBF24] ring-1 ring-[#F59E0B]/45"
                            : "bg-amber-100/95 text-[#D97706] ring-1 ring-[#F59E0B]/55"
                          : darkMode
                            ? "bg-[#1B242E] text-[#38BDF8] shadow-[0_4px_12px_rgba(0,0,0,0.3)]"
                            : "bg-[#E6F1F8]/95 text-[#0369A1] shadow-[0_4px_12px_rgba(44,62,80,0.05)]"
                        } ${rushMinutePulse && !isCriticalTime ? "bs-rush-minute-pop" : ""}`}
                    >
                      <Clock className="w-3 h-3 shrink-0" aria-hidden="true" />
                      <span>{t("blocks_mode_rush_short")}</span>
                      <span>{formattedClock}</span>
                    </span>
                  );
                })()
              ) : (
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-2xl text-[10.5px] font-mono font-extrabold tracking-wider uppercase shrink-0 ${darkMode
                    ? "bg-[#1B242E] text-[#34D399] shadow-[0_4px_12px_rgba(0,0,0,0.3)]"
                    : "bg-[#E6F1F8]/95 text-[#065F46] shadow-[0_4px_12px_rgba(44,62,80,0.05)]"
                    }`}
                >
                  {t("blocks_mode_classic")}
                </span>
              )}
            </div>
          )}

          {/* Symmetric 3-Module Instrument HUD Bar Aligned 1:1 with 9x9 Board */}
          <div
            className={`w-full grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 mb-0.5 transition-opacity duration-[500ms] ease-out ${endFinalePhase === "beat2_elevate" ||
              endFinalePhase === "beat3_crest" ||
              (endFinalePhase === "beat4_modal" && finaleContext.isCelebratory && !isEndGamePeeking)
              ? "opacity-0 pointer-events-none"
              : "opacity-100"
              }`}
          >
            {/* Left (1fr): Current Score Card */}
            <div
              aria-label={t("blocks_score")}
              className={`min-w-0 w-full h-[48px] px-2 sm:px-3 rounded-[clamp(10px,3vw,16px)] flex flex-col items-center justify-center transition-colors duration-300 ${darkMode
                ? "bg-[#1B242E] border-none shadow-[0_6px_18px_rgba(0,0,0,0.34)]"
                : "bg-[#E8F2FA]/90 border border-[#C4DCEF]/75 shadow-[0_6px_18px_rgba(44,62,80,0.06)]"
                }`}
            >
              <span
                className={`text-[9.5px] leading-none font-semibold tracking-[0.10em] uppercase whitespace-nowrap truncate max-w-full opacity-55 ${darkMode ? "text-slate-100" : "text-[#2C3E50]"
                  }`}
              >
                {t("blocks_score")}
              </span>
              <span
                id="block-sync-score-value"
                className={`mt-0.5 text-[16px] sm:text-[18px] leading-tight font-extrabold tabular-nums tracking-tight whitespace-nowrap truncate max-w-full ${darkMode ? "text-slate-100" : "text-[#2C3E50]"
                  }`}
              >
                {score.toLocaleString()}
              </span>
            </div>

            {/* Center (auto): Soft Dock for Sound, Multiplayer & Help */}
            <div
              className={`h-[48px] px-1.5 rounded-[clamp(10px,3vw,16px)] flex items-center justify-center gap-1 shrink-0 transition-colors duration-300 ${darkMode
                ? "bg-[#1B242E] border-none shadow-[0_6px_18px_rgba(0,0,0,0.34)]"
                : "bg-[#E8F2FA]/90 border border-[#C4DCEF]/75 shadow-[0_6px_18px_rgba(44,62,80,0.06)]"
                }`}
              id="block-sync-action-bar"
            >
              {[
                {
                  id: "block-sync-speaker-button",
                  label: soundOn ? t("blocks_aria_mute") : t("blocks_aria_unmute"),
                  onClick: handleToggleSound,
                  icon: soundOn ? (
                    <Volume2 className="w-4 h-4" />
                  ) : (
                    <VolumeX className="w-4 h-4" />
                  ),
                },
                {
                  id: "block-sync-multiplayer-button",
                  label: isGameOver ? t("blocks_match_summary") : t("blocks_aria_multiplayer"),
                  onClick: () => {
                    if (isGameOver) {
                      handleReopenEndGameFromTrophy();
                    } else {
                      onOpenMultiplayer?.();
                    }
                  },
                  icon: isGameOver ? (
                    <Trophy
                      className={`w-4 h-4 transition-transform duration-200 ${isEndGamePeeking ? "scale-110 text-amber-500" : "scale-105"}`}
                    />
                  ) : (
                    <Users className="w-4 h-4 transition-transform duration-200" />
                  ),
                },
                {
                  id: "block-sync-tutorial-button",
                  label: t("blocks_aria_how_to_play"),
                  onClick: openHowToPlayModal,
                  icon: <HelpCircle className="w-4 h-4" />,
                },
              ].map((btn) => (
                <button
                  key={btn.id}
                  id={btn.id}
                  ref={btn.id === "block-sync-tutorial-button" ? helpButtonRef : undefined}
                  type="button"
                  aria-label={btn.label}
                  title={btn.label}
                  onClick={btn.onClick}
                  className={`relative w-9 h-9 rounded-xl border-none flex items-center justify-center cursor-pointer transition-all duration-150 active:scale-90 ${btn.id === "block-sync-tutorial-button" && helpButtonPulse
                    ? "bs-help-button-pulse"
                    : ""
                    } ${darkMode
                      ? "text-slate-200 hover:bg-[#24303D]"
                      : "text-[#49637A] hover:bg-[#D5E6F3]/80"
                    }`}
                >
                  {btn.icon}
                  {btn.id === "block-sync-multiplayer-button" &&
                    !isGameOver &&
                    hasPendingRoomIndicator && (
                      <span
                        id="block-sync-multiplayer-pending-dot"
                        aria-hidden="true"
                        className="pointer-events-none absolute top-1 right-1 translate-x-0.5 -translate-y-0.5 flex h-2.5 w-2.5 items-center justify-center"
                      >
                        {!reducedMotion && (
                          <span
                            className={`absolute inset-0 rounded-full animate-ping motion-reduce:animate-none ${darkMode ? "bg-[#38BDF8]/40" : "bg-[#2B8CEE]/40"
                              }`}
                          />
                        )}
                        <span
                          className={`relative h-2 w-2 rounded-full ring-2 ${darkMode
                            ? "bg-[#38BDF8] ring-[#19222C]"
                            : "bg-[#2B8CEE] ring-[#E8F2FA]"
                            }`}
                        />
                      </span>
                    )}
                </button>
              ))}
            </div>

            {/* Right (1fr): Best Score Card (with 260ms warm-gold Mid-Game Best Cross pulse) */}
            <div
              id="block-sync-best-card"
              aria-label={t("blocks_best")}
              className={`min-w-0 w-full h-[48px] px-2 sm:px-3 rounded-[clamp(10px,3vw,16px)] flex flex-col items-center justify-center transition-all duration-[260ms] ${bestCardGoldPulse
                ? darkMode
                  ? "bg-[#2B2618] border-none ring-2 ring-[#F9CF43]/70 shadow-[0_0_20px_rgba(249,207,67,0.28)] scale-[1.03]"
                  : "bg-amber-100/95 border-none ring-2 ring-amber-400/75 shadow-[0_6px_20px_rgba(245,158,11,0.25)] scale-[1.03]"
                : darkMode
                  ? "bg-[#1B242E] border-none shadow-[0_6px_18px_rgba(0,0,0,0.34)]"
                  : "bg-[#E8F2FA]/90 border border-[#C4DCEF]/75 shadow-[0_6px_18px_rgba(44,62,80,0.06)]"
                }`}
            >
              <span
                className={`text-[9.5px] leading-none font-semibold tracking-[0.10em] uppercase whitespace-nowrap truncate max-w-full opacity-55 ${darkMode ? "text-slate-100" : "text-[#2C3E50]"
                  }`}
              >
                {t("blocks_best")}
              </span>
              <span
                id="block-sync-best-value"
                className={`mt-0.5 text-[16px] sm:text-[18px] leading-tight font-extrabold tabular-nums tracking-tight whitespace-nowrap truncate max-w-full ${bestCardGoldPulse
                  ? darkMode
                    ? "text-[#F9CF43]"
                    : "text-[#925808]"
                  : darkMode
                    ? "text-slate-200"
                    : "text-[#3B556C]"
                  }`}
              >
                {Math.max(bestScore, score).toLocaleString()}
              </span>
            </div>
          </div>

          {/* Centered 9x9 Board — Instant 60fps Mount, Smooth Elevation & Editorial Royal Crest */}
          <div
            id="block-sync-board-shake-wrapper"
            style={boardShake && !reducedMotion ? { willChange: "transform" } : undefined}
            className={`w-full ${
              boardShake && !reducedMotion
                ? boardShake.tier === 3
                  ? boardShake.key % 2 === 0
                    ? "bs-board-shake-t3a"
                    : "bs-board-shake-t3b"
                  : boardShake.tier === 2
                    ? boardShake.key % 2 === 0
                      ? "bs-board-shake-t2a"
                      : "bs-board-shake-t2b"
                    : boardShake.key % 2 === 0
                      ? "bs-board-shake-t1a"
                      : "bs-board-shake-t1b"
                : ""
            }`}
          >
          <section
            aria-label="Block Sync 9 by 9 Board"
            onClick={
              endFinalePhase === "beat2_elevate" || endFinalePhase === "beat3_crest"
                ? skipToAct3Modal
                : undefined
            }
            style={{
              transition:
                "transform 550ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 500ms ease-out",
              transform:
                !reducedMotion &&
                finaleContext.isCelebratory &&
                !isEndGamePeeking &&
                (endFinalePhase === "beat2_elevate" ||
                  endFinalePhase === "beat3_crest" ||
                  endFinalePhase === "beat4_modal")
                  ? "translate3d(0, -12px, 0) scale(1.02)"
                  : "translate3d(0, 0, 0) scale(1)",
            }}
            className={`relative w-full aspect-square p-2.5 sm:p-3.5 rounded-[clamp(16px,4.8vw,24px)] backdrop-blur-md ${endFinalePhase === "beat2_elevate" || endFinalePhase === "beat3_crest"
              ? "z-[45] cursor-pointer"
              : "z-10"
              } ${darkMode
                ? "bg-[#19222C] border border-slate-700/50 shadow-[0_14px_38px_rgba(0,0,0,0.52)]"
                : "bg-[#D1E4F3]/95 border border-[#B7D2E8]/60 shadow-[0_12px_36px_rgba(44,62,80,0.08)]"
              }`}
          >
            {/* Beat 3 Edgeless Feathered Theme Aura + Sculpted 3D Metallic Gold-Pastel Glint (zero box/border/wireframe) */}
            {showFinaleRibbon && finaleContext.headline && (
              <div
                aria-live="polite"
                className="pointer-events-none absolute inset-0 z-[50] flex items-center justify-center p-4"
              >
                <div
                  id="block-sync-finale-ribbon"
                  className={`${crestDissolving ? "bs-crest-dissolve" : "bs-crest-enter"} relative flex flex-col items-center justify-center gap-2 text-center select-none`}
                >
                  <BlockSyncFeatheredAura tone={finaleContext.tone} darkMode={darkMode} />
                  <BlockSyncSculptedGlint
                    tone={finaleContext.tone}
                    darkMode={darkMode}
                    uidSuffix="finale"
                    sizeClass="w-12 h-12 sm:w-14 sm:h-14"
                  />
                  <span
                    className={`relative text-xl sm:text-2xl font-black uppercase tracking-[0.18em] leading-none whitespace-nowrap ${finaleContext.tone === "record" || finaleContext.tone === "podium"
                      ? darkMode
                        ? "text-[#FEF08A] drop-shadow-[0_2px_14px_rgba(20,26,33,0.92)]"
                        : "text-[#78350F] drop-shadow-[0_1px_10px_rgba(244,248,251,0.95)]"
                      : darkMode
                        ? "text-[#E0F2FE] drop-shadow-[0_2px_14px_rgba(20,26,33,0.92)]"
                        : "text-[#1E3A5F] drop-shadow-[0_1px_10px_rgba(244,248,251,0.95)]"
                      }`}
                  >
                    {finaleContext.headline}
                  </span>
                </div>
              </div>
            )}

            {/* Non-Blocking Center-of-Board Mid-Game Edgeless Feathered Theme Aura + Sculpted Glint */}
            {midGameBestBanner && (
              <div
                key={`midgame-best-${midGameBestBanner.id}`}
                aria-live="polite"
                className="pointer-events-none absolute inset-0 z-[40] flex items-center justify-center"
              >
                <div
                  id="block-sync-midgame-best-banner"
                  style={
                    reducedMotion
                      ? undefined
                      : {
                        animation: midGameBestBanner.exiting
                          ? "bsMidBestExit 240ms ease-in forwards"
                          : "bsMidBestEnter 220ms cubic-bezier(0.22, 1, 0.36, 1) forwards",
                        willChange: "transform, opacity",
                      }
                  }
                  className="relative flex flex-col items-center justify-center gap-1.5 text-center select-none"
                >
                  <BlockSyncFeatheredAura tone="record" darkMode={darkMode} />
                  <BlockSyncSculptedGlint
                    tone="record"
                    darkMode={darkMode}
                    uidSuffix={`mid-${midGameBestBanner.id}`}
                    sizeClass="w-10 h-10 sm:w-11 sm:h-11"
                  />
                  <span
                    className={`relative text-base sm:text-lg font-black uppercase tracking-[0.18em] leading-none whitespace-nowrap ${darkMode
                      ? "text-[#FEF08A] drop-shadow-[0_2px_12px_rgba(20,26,33,0.92)]"
                      : "text-[#78350F] drop-shadow-[0_1px_8px_rgba(244,248,251,0.95)]"
                      }`}
                  >
                    {t("blocks_new_best_banner")}
                  </span>
                </div>
              </div>
            )}

            {/* Non-shifting Floating Combo / Clear Points Pill */}
            {clearFeedback && (
              <div className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 z-20">
                {(() => {
                  const isCelebration =
                    clearFeedback.comboMultiplier >= 2 ||
                    clearFeedback.streakCount >= 2;
                  const labels = [`+${clearFeedback.pointsDelta}`];
                  if (clearFeedback.comboMultiplier > 1) {
                    labels.push(t("blocks_combo_x", { n: clearFeedback.comboMultiplier }));
                  }
                  if (clearFeedback.streakCount > 1) {
                    labels.push(t("blocks_streak_n", { n: clearFeedback.streakCount }));
                  }

                  return (
                    <div
                      id="block-sync-combo-pill"
                      key={`combo-pill-${clearFeedback.id}`}
                      className={`block-sync-fade-in inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border-none text-xs font-semibold tabular-nums tracking-wide whitespace-nowrap ${isCelebration
                        ? darkMode
                          ? "bg-[#2C243D] text-[#D8B4FE] shadow-[0_6px_18px_rgba(0,0,0,0.48)]"
                          : "bg-purple-200 text-[#432C7A] shadow-[0_6px_18px_rgba(67,44,122,0.14)]"
                        : darkMode
                          ? "bg-[#22303E] text-[#98C8E8] shadow-[0_6px_16px_rgba(0,0,0,0.45)]"
                          : "bg-sky-200 text-[#1E4E70] shadow-[0_6px_16px_rgba(44,62,80,0.12)]"
                        }`}
                    >
                      {isCelebration && (
                        <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{labels.join(" · ")}</span>
                    </div>
                  );
                })()}
              </div>
            )}

            <div
              ref={boardGridRef}
              className="relative w-full h-full grid grid-cols-9 grid-rows-9 gap-1 sm:gap-1.5"
            >
              {/* Directional GPU-only Silicone Shockwave Ripples on Row/Col/Box Clears */}
              {!reducedMotion &&
                clearShockwaves.map((wave) => (
                  <div
                    key={`shockwave-${wave.id}`}
                    aria-hidden="true"
                    style={{ left: `${wave.cxPct}%`, top: `${wave.cyPct}%` }}
                    className={`bs-shockwave-ripple pointer-events-none absolute z-[18] w-28 h-28 rounded-full border-2 ${wave.isCombo
                      ? darkMode
                        ? "border-purple-300/75 shadow-[0_0_22px_rgba(216,180,254,0.35)]"
                        : "border-purple-400/70 shadow-[0_0_20px_rgba(168,85,247,0.28)]"
                      : darkMode
                        ? "border-sky-300/70 shadow-[0_0_18px_rgba(125,211,252,0.28)]"
                        : "border-sky-400/65 shadow-[0_0_16px_rgba(56,189,248,0.24)]"
                      }`}
                  />
                ))}

              {boardState.map((rowArr, rowIdx) =>
                rowArr.map((cell, colIdx) => {
                  const cellKey = `${rowIdx},${colIdx}`;
                  const isHovered = hoverCellSet.has(cellKey);
                  const isJustPlaced = !reducedMotion && placedPopKeys.has(cellKey);
                  const clearWaveStep =
                    dragState && !dragState.isReturning
                      ? clearPreviewSteps.get(cellKey)
                      : undefined;
                  const isClearPreview = clearWaveStep !== undefined;
                  const waveDelayMs = (clearWaveStep ?? 0) * 28;
                  const isAltSudokuBox =
                    (Math.floor(rowIdx / SUBGRID_SIZE) +
                      Math.floor(colIdx / SUBGRID_SIZE)) %
                    2 ===
                    1;

                  const activeHoverClass =
                    isHovered && dragState
                      ? `${(darkMode
                        ? HOVER_PREVIEW_CLASSES_DARK
                        : HOVER_PREVIEW_CLASSES_LIGHT)[dragState.piece.color]
                      } scale-[0.98]`
                      : "";

                  const emptyCellClass = darkMode
                    ? isAltSudokuBox
                      ? "border-none bg-[#283747] shadow-[inset_0_2px_6px_rgba(0,0,0,0.52)]"
                      : "border-none bg-[#0E141B] shadow-[inset_0_3px_7px_rgba(0,0,0,0.74)]"
                    : isAltSudokuBox
                      ? "border-none bg-[#BDD9EE]/95 shadow-[inset_0_2px_6px_rgba(88,128,166,0.30)]"
                      : "border-none bg-white shadow-[inset_0_2px_6px_rgba(116,154,186,0.28)]";

                  return (
                    <div
                      key={`block-sync-cell-${rowIdx}-${colIdx}`}
                      className={`relative w-full h-full aspect-square rounded-[24%] transition-all duration-150 ${cell
                        ? `${tileClasses[cell.color]} ${isJustPlaced ? "bs-cell-snap-pop" : ""} ${cell.isClearing
                          ? `${cell.isComboClear
                            ? "block-sync-combo-vanishing-cell"
                            : "block-sync-vanishing-cell"
                          } pointer-events-none`
                          : ""
                        }`
                        : isHovered
                          ? activeHoverClass
                          : emptyCellClass
                        }`}
                    >
                      {cell && !cell.isClearing && isClearPreview && dragState && (
                        <div
                          key={`clear-wave-${hoverWaveSignature}-${cellKey}`}
                          aria-hidden="true"
                          style={{
                            animation: `blockSyncClearPreviewEnter 190ms cubic-bezier(0.22, 1, 0.36, 1) ${waveDelayMs}ms backwards, blockSyncClearPreviewWave 1350ms ease-in-out ${waveDelayMs + 190}ms infinite`,
                          }}
                          className={`pointer-events-none absolute -inset-px rounded-[inherit] block-sync-clear-preview-wave ${tileClasses[dragState.piece.color]} ${darkMode
                            ? "ring-[1.5px] ring-white/80 shadow-[0_0_12px_rgba(255,255,255,0.28)]"
                            : "ring-[1.5px] ring-white/95 shadow-[0_0_12px_rgba(255,255,255,0.55)]"
                            }`}
                        />
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </section>
          </div>
        </div>

        {/* Overflow-Safe Auto-Scaling Flex Spawner Tray */}
        <section
          ref={trayContainerRef}
          aria-label="Block Sync Piece Spawner Tray"
          className={`w-full max-w-[min(92vw,424px,47dvh)] h-24 sm:h-28 px-2.5 sm:px-3.5 py-2 rounded-[clamp(16px,4.8vw,24px)] backdrop-blur-md flex items-center justify-between gap-2 sm:gap-2.5 overflow-hidden shrink-0 transition-opacity duration-[500ms] ease-out ${endFinalePhase === "beat2_elevate" ||
            endFinalePhase === "beat3_crest" ||
            (endFinalePhase === "beat4_modal" && finaleContext.isCelebratory && !isEndGamePeeking)
            ? "opacity-0 pointer-events-none"
            : "opacity-100"
            } ${darkMode
              ? "bg-[#1B242E] border-none shadow-[0_10px_30px_rgba(0,0,0,0.42)]"
              : "bg-[#E8F2FA]/90 border border-[#C4DCEF]/75 shadow-[0_10px_30px_rgba(44,62,80,0.06)]"
            }`}
        >
          {currentBlocks.map((piece, slotIndex) => {
            const isBeingDragged = dragState?.slotIndex === slotIndex;
            const trayScale = piece
              ? getTrayPieceScale(
                piece.shape,
                trayRenderCellSize,
                trayRenderGapPx,
                traySlotMetrics
              )
              : 0.5;
            const rawDims = piece
              ? getTrayPieceRawDimensions(
                piece.shape,
                trayRenderCellSize,
                trayRenderGapPx
              )
              : { rawWidth: 0, rawHeight: 0 };

            return (
              <div
                key={`spawner-slot-${slotIndex}`}
                className="flex-1 min-w-0 min-h-0 h-full flex items-center justify-center overflow-hidden"
              >
                {piece && (
                  <div
                    key={`tray-deal-${trayDealState.key}-${slotIndex}`}
                    role="button"
                    tabIndex={0}
                    aria-label={`Draggable ${piece.variantId} block`}
                    onPointerDown={(e) => handlePiecePointerDown(slotIndex, piece, e)}
                    style={{
                      touchAction: "none",
                      ...(trayDealState.shouldAnimate && !reducedMotion
                        ? {
                          animation: `bsTrayDealIn 180ms cubic-bezier(0.22, 1, 0.36, 1) ${slotIndex * 35}ms both`,
                        }
                        : {}),
                    }}
                    className={`w-full h-full min-w-0 min-h-0 flex items-center justify-center rounded-2xl transition-[transform,opacity] duration-200 ${isGameOver || isBoardLockedBeat
                      ? "opacity-45 cursor-default pointer-events-none"
                      : isBeingDragged
                        ? "opacity-0 pointer-events-none"
                        : "opacity-100 cursor-grab active:cursor-grabbing hover:scale-[1.04]"
                      }`}
                  >
                    <div
                      className="flex items-center justify-center shrink-0"
                      style={{
                        width: `${rawDims.rawWidth * trayScale}px`,
                        height: `${rawDims.rawHeight * trayScale}px`,
                      }}
                    >
                      <div
                        ref={(el) => {
                          trayPieceRefs.current[slotIndex] = el;
                        }}
                        className="flex items-center justify-center origin-center shrink-0"
                        style={{
                          transform: `scale(${trayScale})`,
                        }}
                      >
                        {renderPolyominoSquareTiles(
                          piece,
                          trayRenderCellSize,
                          trayRenderGapPx
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </section>

        {/* Bottom-Left Compact Undo Control Below Spawner Tray (hidden when room disables Undo) */}
        {isUndoAllowed && (
          <div
            className={`w-full min-w-0 max-w-[min(92vw,424px,47dvh)] flex items-center justify-start shrink-0 transition-opacity duration-[500ms] ease-out ${endFinalePhase === "beat2_elevate" ||
              endFinalePhase === "beat3_crest" ||
              (endFinalePhase === "beat4_modal" && finaleContext.isCelebratory && !isEndGamePeeking)
              ? "opacity-0 pointer-events-none"
              : "opacity-100"
              }`}
          >
            <button
              id="block-sync-undo-button"
              type="button"
              aria-label={t("blocks_aria_undo")}
              title={t("blocks_aria_undo")}
              disabled={isGameOver || isBoardLockedBeat || !canUndo}
              onClick={handleUndo}
              className={`h-8 sm:h-9 px-3.5 rounded-2xl border-none inline-flex items-center justify-center gap-1.5 max-w-full overflow-hidden text-xs font-semibold transition-all duration-150 ${isGameOver || isBoardLockedBeat || !canUndo
                ? darkMode
                  ? "bg-[#1B242E]/65 text-slate-500 opacity-50 cursor-not-allowed shadow-[0_3px_10px_rgba(0,0,0,0.22)]"
                  : "bg-[#E6F1F8]/65 text-[#8AA0B5] opacity-60 cursor-not-allowed shadow-[0_3px_10px_rgba(44,62,80,0.03)]"
                : darkMode
                  ? "bg-[#1B242E] text-slate-200 shadow-[0_4px_12px_rgba(0,0,0,0.38)] cursor-pointer active:scale-[0.97] hover:scale-[1.02]"
                  : "bg-[#E6F1F8]/95 text-[#3B556C] shadow-[0_4px_12px_rgba(44,62,80,0.06)] cursor-pointer active:scale-[0.97] hover:scale-[1.02]"
                }`}
            >
              <Undo2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{t("blocks_undo")}</span>
            </button>
          </div>
        )}
      </div>

      {/* Adaptive Optical Upper-Middle Bottom Spacer (~36/64 weighted split) */}
      <div
        aria-hidden="true"
        style={{ flexGrow: 1.28, flexShrink: 1, flexBasis: "0px" }}
        className="w-full min-h-[12px]"
      />

      {/* Detached Shake-Independent Falling-Tiles Gravity Cascade Layer */}
      {fallingTiles.length > 0 && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-[35] pointer-events-none overflow-hidden"
        >
          {fallingTiles.map((tile) => (
            <div
              key={tile.id}
              className="absolute bs-cascade-fall-arc"
              style={{
                left: `${tile.left}px`,
                top: `${tile.top}px`,
                width: `${tile.width}px`,
                height: `${tile.height}px`,
                ["--bs-dur" as string]: `${tile.durationMs}ms`,
                ["--bs-delay" as string]: `${tile.delayMs}ms`,
                ["--bs-lift-y" as string]: `${tile.liftY}px`,
                ["--bs-drift-apex" as string]: `${tile.driftApexX}px`,
                ["--bs-drift-end" as string]: `${tile.driftEndX}px`,
                ["--bs-fall-y" as string]: `${tile.fallEndY}px`,
                ["--bs-rot-apex" as string]: `${tile.rotApex}deg`,
                ["--bs-rot-end" as string]: `${tile.rotEnd}deg`,
              }}
            >
              <div
                className={`w-full h-full rounded-[24%] bs-cascade-fade-tile ${tileClasses[tile.color]}`}
              />
            </div>
          ))}
        </div>
      )}

      {/* Floating Drag Layer (1:1 Grid Cell Size + scale(1.1) Elevation) */}
      {dragState && floatingOverlayStyle && (
        <div
          aria-hidden="true"
          className={`fixed z-50 pointer-events-none ${dragState.isReturning
            ? ""
            : darkMode
              ? "drop-shadow-[0_18px_30px_rgba(0,0,0,0.58)]"
              : "drop-shadow-[0_18px_30px_rgba(44,62,80,0.22)]"
            }`}
          style={floatingOverlayStyle}
        >
          {renderPolyominoSquareTiles(
            dragState.piece,
            dragState.boardCellSize,
            dragState.boardGapPx
          )}
        </div>
      )}

      {/* Beat 4 End-Game Celebration Modal with Clean Zero-Gravity Space, Board-Peek & Silent Trophy Reopen */}
      {gameOverSummary && percentileData && endFinalePhase === "beat4_modal" && !isEndGamePeeking && (
        <BlockSyncEndGameModal
          darkMode={darkMode}
          finalScore={gameOverSummary.finalScore}
          previousBestScore={gameOverSummary.previousBestScore}
          bestScore={gameOverSummary.bestScore}
          initialSessionBest={gameOverSummary.initialSessionBest}
          isNewBest={gameOverSummary.isNewBest}
          percentileData={percentileData}
          finalBoardState={boardState}
          tileClasses={tileClasses}
          soloRuns={gameOverSummary.soloRuns}
          roomMode={isRoomMode}
          roomCode={gameOverSummary.roomCode}
          savedRoomBestScore={gameOverSummary.savedRoomBestScore}
          didImproveRoomScore={gameOverSummary.didImproveRoomScore}
          endReason={gameOverSummary.endReason}
          skipCelebration={finaleContext.isCelebratory || hasPeekedThisRun}
          skipCountUp={hasPeekedThisRun}
          cleanSpaceBackdrop={finaleContext.isCelebratory}
          onExitToHome={handleNavigateHomeClick}
          standings={
            isRoomMode
              ? (() => {
                const base = (roomStandings || []).map((entry) =>
                  entry.isSelf
                    ? {
                      ...entry,
                      score: Math.max(entry.score, gameOverSummary.finalScore),
                      statusLabel: undefined,
                    }
                    : { ...entry }
                );
                if (!base.some((entry) => entry.isSelf)) {
                  base.push({
                    id: uidRef.current || "self",
                    name: t("blocks_you"),
                    score: gameOverSummary.finalScore,
                    isSelf: true,
                    statusLabel: undefined,
                  });
                }
                base.sort((a, b) => {
                  const aDone = !a.statusLabel;
                  const bDone = !b.statusLabel;
                  if (aDone !== bDone) return aDone ? -1 : 1;
                  return b.score - a.score;
                });
                return base;
              })()
              : roomStandings
          }
          onPlayAgain={handlePlayAgain}
          onBackHome={handleNavigateHomeClick}
          onScoreTick={(tickIndex) =>
            playScoreCountTickSound(tickIndex, soundOnRef.current)
          }
          onNewBestReveal={() => {
            playNewBestChordSound(soundOnRef.current);
            triggerBlockSyncHaptic("success-double");
          }}
          onPodiumReveal={(rank) => {
            playPodiumChimeSound(rank, soundOnRef.current);
            triggerBlockSyncHaptic(rank === 1 ? "success-double" : "medium");
          }}
          onModalSettledChange={(settled) => {
            endGameModalSettledRef.current = settled;
          }}
          onButtonTapCue={(action) => {
            stopSustainedBlocksAudio(0.05);
            playModalTapSound(action, soundOnRef.current);
            triggerBlockSyncHaptic(action === "playAgain" ? "medium" : "light");
          }}
          registerPlayAgainTrigger={registerPlayAgainTrigger}
        />
      )}

      {/* Interactive "How to Play" Guide (auto-opens on first visit) */}
      {showTutorial && (
        <div
          role="dialog"
          aria-modal="true"
          data-block-sync-dialog="true"
          aria-labelledby="block-sync-tutorial-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              closeHowToPlayModal();
            }
          }}
          className={`fixed inset-0 z-[60] flex items-center justify-center p-4 backdrop-blur-sm transition-opacity duration-[260ms] ease-[cubic-bezier(0.32,0.72,0,1)] ${tutorialExitState?.active ? "opacity-0 pointer-events-none" : "opacity-100"
            } ${darkMode ? "bg-black/60" : "bg-[#2C3E50]/25"
            }`}
        >
          <div
            ref={howToPlayCardRef}
            onClick={(e) => e.stopPropagation()}
            style={
              tutorialExitState
                ? {
                  transform: tutorialExitState.active
                    ? `translate3d(${tutorialExitState.dx}px, ${tutorialExitState.dy}px, 0) scale(0.12)`
                    : "translate3d(0px, 0px, 0) scale(1)",
                  opacity: tutorialExitState.active ? 0 : 1,
                  transition:
                    "transform 260ms cubic-bezier(0.32, 0.72, 0, 1), opacity 220ms cubic-bezier(0.32, 0.72, 0, 1)",
                  willChange: "transform, opacity",
                }
                : undefined
            }
            className={`relative ${tutorialExitState ? "" : "block-sync-fade-in"
              } w-full max-w-[360px] max-h-[calc(100dvh-32px)] overflow-y-auto px-5 py-5 rounded-3xl border-none flex flex-col items-center gap-3 text-center ${darkMode
                ? "bg-[#1B242E] text-slate-100 shadow-[0_24px_60px_rgba(0,0,0,0.55)]"
                : "bg-[#F8FBFE] text-[#2C3E50] shadow-[0_24px_60px_rgba(44,62,80,0.14)]"
              }`}
          >
            <div className="w-full flex items-center justify-between gap-2 shrink-0">
              <span className="w-8 shrink-0" aria-hidden="true" />
              <h2
                id="block-sync-tutorial-title"
                className="text-lg sm:text-xl font-bold tracking-tight"
              >
                {t("blocks_how_to_play_title")}
              </h2>
              <button
                id="block-sync-tutorial-close-button"
                type="button"
                aria-label={t("closeBtn")}
                title={t("closeBtn")}
                onClick={closeHowToPlayModal}
                className={`w-8 h-8 rounded-full border-none shrink-0 flex items-center justify-center cursor-pointer transition-colors duration-150 active:scale-90 ${darkMode
                  ? "bg-[#141A21] hover:bg-[#24303D] text-slate-300"
                  : "bg-[#E6F1F8] hover:bg-[#D5E6F3] text-[#49637A]"
                  }`}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {/* 6x6 Real 3x3 Checkerboard 4-Stage Interactive Demo (Row -> Column -> 3x3 Box -> Combo x2) */}
            {(() => {
              const stageConfigs = [
                {
                  key: "row",
                  label: t("blocks_tutorial_step_row"),
                  color: "emerald" as PastelColorKey,
                  prefilled: ["2,0", "2,1", "2,4", "2,5"],
                  targets: ["2,2", "2,3"],
                  pieceOffsets: [
                    [0, 0],
                    [0, 1],
                  ] as readonly [number, number][],
                  cols: 2,
                  rows: 1,
                  startX: 90,
                  startY: 197,
                  dx: 0,
                  dy: -131,
                  fingerX: 112,
                  fingerY: 207,
                  popText: "+100",
                  popTop: 60,
                  isCombo: false,
                },
                {
                  key: "col",
                  label: t("blocks_tutorial_step_col"),
                  color: "sky" as PastelColorKey,
                  prefilled: ["0,2", "1,2", "4,2", "5,2"],
                  targets: ["2,2", "3,2"],
                  pieceOffsets: [
                    [0, 0],
                    [1, 0],
                  ] as readonly [number, number][],
                  cols: 1,
                  rows: 2,
                  startX: 103,
                  startY: 184,
                  dx: -13,
                  dy: -118,
                  fingerX: 112,
                  fingerY: 205,
                  popText: "+100",
                  popTop: 72,
                  isCombo: false,
                },
                {
                  key: "box",
                  label: t("blocks_tutorial_step_box"),
                  color: "violet" as PastelColorKey,
                  prefilled: ["0,3", "0,4", "0,5", "1,3", "1,5", "2,5"],
                  targets: ["1,4", "2,3", "2,4"],
                  pieceOffsets: [
                    [0, 1],
                    [1, 0],
                    [1, 1],
                  ] as readonly [number, number][],
                  cols: 2,
                  rows: 2,
                  startX: 90,
                  startY: 184,
                  dx: 26,
                  dy: -144,
                  fingerX: 112,
                  fingerY: 206,
                  popText: "+100",
                  popTop: 42,
                  isCombo: false,
                },
                {
                  key: "combo",
                  label: t("blocks_tutorial_step_combo"),
                  color: "rose" as PastelColorKey,
                  prefilled: [
                    "3,0", "3,1", "3,2",
                    "4,0", "4,3", "4,4", "4,5",
                    "5,0", "5,1", "5,2",
                  ],
                  targets: ["4,1", "4,2"],
                  pieceOffsets: [
                    [0, 0],
                    [0, 1],
                  ] as readonly [number, number][],
                  cols: 2,
                  rows: 1,
                  startX: 90,
                  startY: 197,
                  dx: -26,
                  dy: -79,
                  fingerX: 112,
                  fingerY: 207,
                  popText: `${t("blocks_combo_x", { n: 2 })}! · +400`,
                  popTop: 94,
                  isCombo: true,
                },
              ];

              const activeStage = stageConfigs[tutorialStage] || stageConfigs[0];
              const prefilledSet = new Set(activeStage.prefilled);
              const targetSet = new Set(activeStage.targets);
              const demoHoverClass = darkMode
                ? HOVER_PREVIEW_CLASSES_DARK[activeStage.color]
                : HOVER_PREVIEW_CLASSES_LIGHT[activeStage.color];

              return (
                <div className="w-full flex flex-col items-center gap-2 shrink-0">
                  {/* Subtle Step Pill Above Mini-Board */}
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold tracking-wide ${activeStage.isCombo
                      ? darkMode
                        ? "bg-[#2C243D] text-[#D8B4FE]"
                        : "bg-purple-200/90 text-[#432C7A]"
                      : darkMode
                        ? "bg-[#141A21] text-[#38BDF8]"
                        : "bg-[#E6F1F8] text-[#2B8CEE]"
                      }`}
                  >
                    {activeStage.isCombo && (
                      <Sparkles className="w-3 h-3 shrink-0" aria-hidden="true" />
                    )}
                    <span>{activeStage.label}</span>
                  </span>

                  {/* Self-Contained 6x6 Mini-Board (2x2 of 3x3 Zones) + Tray Stage */}
                  <div
                    key={`tut-stage-${activeStage.key}`}
                    aria-hidden="true"
                    style={
                      {
                        "--bs-tut-dx": `${activeStage.dx}px`,
                        "--bs-tut-dy": `${activeStage.dy}px`,
                      } as React.CSSProperties
                    }
                    className={`relative w-[228px] h-[240px] rounded-3xl overflow-hidden shrink-0 ${darkMode
                      ? "bg-[#141A21] shadow-[inset_0_2px_10px_rgba(0,0,0,0.55)]"
                      : "bg-[#EBF3F9] shadow-[inset_0_2px_10px_rgba(140,178,209,0.28)]"
                      }`}
                  >
                    {/* Authentic 6x6 Checkerboard Mini-Board (left=30px, top=6px, p=8px -> cell 22px, gap 4px) */}
                    <div
                      className={`absolute left-[30px] top-[6px] w-[168px] h-[168px] p-[8px] rounded-2xl ${darkMode
                        ? "bg-[#19222C] border border-slate-700/50 shadow-[0_8px_20px_rgba(0,0,0,0.48)]"
                        : "bg-[#D1E4F3]/95 border border-[#B7D2E8]/60 shadow-[0_8px_20px_rgba(44,62,80,0.08)]"
                        }`}
                    >
                      <div className="grid grid-cols-6 grid-rows-6 gap-[4px]">
                        {Array.from({ length: 36 }, (_, idx) => {
                          const r = Math.floor(idx / 6);
                          const c = idx % 6;
                          const cellCoord = `${r},${c}`;
                          const isAltBox = (Math.floor(r / 3) + Math.floor(c / 3)) % 2 === 1;
                          const isPrefilled = prefilledSet.has(cellCoord);
                          const isTarget = targetSet.has(cellCoord);

                          const pocketCls = darkMode
                            ? isAltBox
                              ? "border-none bg-[#283747] shadow-[inset_0_2px_5px_rgba(0,0,0,0.52)]"
                              : "border-none bg-[#0E141B] shadow-[inset_0_2px_6px_rgba(0,0,0,0.74)]"
                            : isAltBox
                              ? "border-none bg-[#BDD9EE]/95 shadow-[inset_0_2px_4px_rgba(78,122,160,0.24)]"
                              : "border-none bg-white shadow-[inset_0_2px_4px_rgba(116,154,186,0.16)]";

                          return (
                            <div
                              key={`tut-6x6-${cellCoord}`}
                              className={`relative w-[22px] h-[22px] rounded-[24%] ${pocketCls}`}
                            >
                              {isTarget && (
                                <div
                                  className={`absolute inset-0 rounded-[24%] bs-tut-hover ${demoHoverClass}`}
                                />
                              )}
                              {isPrefilled && (
                                <div
                                  className={`absolute inset-0 rounded-[24%] bs-tut-vanish ${tileClasses[activeStage.color]} !shadow-none`}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Matching Mini Spawner Tray Slot Below Mini-Board */}
                    <div
                      className={`absolute left-[30px] top-[182px] w-[168px] h-[52px] rounded-2xl ${darkMode
                        ? "bg-[#1B242E] shadow-[inset_0_2px_6px_rgba(0,0,0,0.45)]"
                        : "bg-[#E8F2FA]/90 border border-[#C4DCEF]/75 shadow-[inset_0_2px_6px_rgba(140,178,209,0.2)]"
                        }`}
                    />

                    {/* Dragged Polyomino Piece */}
                    <div
                      style={{
                        left: `${activeStage.startX}px`,
                        top: `${activeStage.startY}px`,
                        width: `${activeStage.cols * 22 + (activeStage.cols - 1) * 4}px`,
                        height: `${activeStage.rows * 22 + (activeStage.rows - 1) * 4}px`,
                      }}
                      className="absolute bs-tut-piece pointer-events-none z-10"
                    >
                      {activeStage.pieceOffsets.map(([pr, pc], pIdx) => (
                        <div
                          key={`tut-drag-sq-${pIdx}`}
                          style={{
                            left: `${pc * 26}px`,
                            top: `${pr * 26}px`,
                          }}
                          className={`absolute w-[22px] h-[22px] rounded-[24%] ${tileClasses[activeStage.color]}`}
                        />
                      ))}
                    </div>

                    {/* Crisp Score / Combo Pop Over Cleared Cells */}
                    <div
                      style={{ top: `${activeStage.popTop}px` }}
                      className="pointer-events-none absolute inset-x-0 flex justify-center z-20 bs-tut-pop"
                    >
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold tracking-wide whitespace-nowrap ${activeStage.isCombo
                          ? darkMode
                            ? "bg-[#2C243D] text-[#D8B4FE] shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
                            : "bg-purple-200 text-[#432C7A] shadow-[0_6px_14px_rgba(67,44,122,0.16)]"
                          : darkMode
                            ? "bg-[#22303E] text-yellow-300 shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
                            : "bg-yellow-200 text-[#92400E] shadow-[0_6px_14px_rgba(140,178,209,0.28)]"
                          }`}
                      >
                        {activeStage.popText}
                      </span>
                    </div>

                    {/* Pointer Hand Tracking Drag Movement */}
                    <div
                      style={{
                        left: `${activeStage.fingerX}px`,
                        top: `${activeStage.fingerY}px`,
                      }}
                      className={`pointer-events-none absolute z-30 drop-shadow-sm bs-tut-finger ${darkMode ? "text-slate-100" : "text-[#2C3E50]"
                        }`}
                    >
                      <Hand className="w-5 h-5" />
                    </div>
                  </div>

                  {/* Subtle 4-Dot Stage Indicator (tappable for instant inspection) */}
                  <div className="flex items-center justify-center gap-1.5" role="tablist" aria-label="Demo steps">
                    {stageConfigs.map((st, idx) => {
                      const isActive = tutorialStage === idx;
                      return (
                        <button
                          key={`tut-dot-${st.key}`}
                          type="button"
                          aria-label={st.label}
                          aria-selected={isActive}
                          onClick={() => setTutorialStage(idx as 0 | 1 | 2 | 3)}
                          className={`h-1.5 rounded-full border-none cursor-pointer transition-all duration-200 ${isActive
                            ? darkMode
                              ? "w-5 bg-[#38BDF8]"
                              : "w-5 bg-[#2B8CEE]"
                            : darkMode
                              ? "w-1.5 bg-slate-600/70 hover:bg-slate-500"
                              : "w-1.5 bg-[#B7D2E8] hover:bg-[#8FB7D8]"
                            }`}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            <ol className="w-full flex flex-col gap-2 text-left text-sm font-medium">
              {[
                t("blocks_how_to_play_step1"),
                t("blocks_how_to_play_step2"),
                t("blocks_how_to_play_step3"),
              ].map((text, idx) => (
                <li key={`tut-step-${idx}`} className="flex items-start gap-2.5">
                  <span
                    className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${darkMode
                      ? "bg-[#243445] text-[#A9D2EE]"
                      : "bg-sky-200 text-[#2E5E82]"
                      }`}
                  >
                    {idx + 1}
                  </span>
                  <span className={darkMode ? "text-slate-300" : "text-[#49637A]"}>
                    {text}
                  </span>
                </li>
              ))}
            </ol>

            <button
              id="block-sync-tutorial-start-button"
              type="button"
              onClick={closeHowToPlayModal}
              className={`w-full py-3.5 px-5 rounded-2xl border-none font-semibold text-sm transition-transform duration-150 active:scale-[0.98] hover:scale-[1.02] ${darkMode
                ? "bg-[#6CA3CA] text-slate-950 shadow-[0_8px_22px_rgba(0,0,0,0.38)]"
                : "bg-[#CFE4F4] text-[#223447] shadow-[0_8px_22px_rgba(140,178,209,0.28)]"
                }`}
            >
              {isRunInProgress ? t("blocks_got_it") : t("blocks_got_it_play")}
            </button>
          </div>
        </div>
      )}

      {/* Settings are rendered by the shared persistent App-level <GameSettingsShell /> */}
    </main>
  );
};

export default BlockSyncGame;
