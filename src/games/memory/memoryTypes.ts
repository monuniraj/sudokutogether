export type MemoryMode = "classic" | "smart" | "flash";

export type ClassicGridSize = "4x4" | "4x5" | "6x6";

export type FlashTileCount = 6 | 8 | 10;

export type WavePeekDurationMs = 1500 | 3000 | 5000;

export type FlashSpeedMs = 1500 | 2500 | 4000;

export type MemoryCategoryId =
  | "nature"
  | "animals"
  | "food"
  | "space"
  | "flags"
  | "everyday";

export type SvgPrimitive =
  | {
      tag: "path";
      d: string;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      tag: "circle";
      cx: number;
      cy: number;
      r: number;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      tag: "rect";
      x: number;
      y: number;
      width: number;
      height: number;
      rx?: number;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      tag: "polygon";
      points: string;
      fill?: string;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    }
  | {
      tag: "line";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      stroke?: string;
      strokeWidth?: number;
      opacity?: number;
    };

export interface MemoryCardItem {
  id: string;
  category: MemoryCategoryId;
  label: string;
  hexLight: string;
  hexDark: string;
  /** Distinct 24x24 geometric primitives; uses "currentColor" when inheriting card tint. */
  primitives: SvgPrimitive[];
}

export interface MemoryTileState {
  uid: string;
  pairId: string;
  item: MemoryCardItem;
  tileIndex: number;
  kind: "icon" | "label" | "flash-slot";
  isFaceUp: boolean;
  isMatched: boolean;
  isMissed?: boolean;
  matchedWave?: 1 | 2 | 3;
  slotNumber?: number;
}

export interface MemoryFlashChipState {
  uid: string;
  pairId: string;
  item: MemoryCardItem;
  isMatched: boolean;
  isMissed?: boolean;
  matchedWave?: 1 | 2 | 3;
}

export interface MemoryWaveBreakdown {
  wave1: number;
  wave2: number;
  wave3: number;
}

export interface MemoryRunBoardPair {
  pairId: string;
  label: string;
  iconKey?: string;
  accentColor?: string;
  isSmartPair?: boolean;
}

export interface MemoryRunStandingSnapshot {
  uid: string;
  name: string;
  score: number;
  rank: number;
  isCurrentUser?: boolean;
}

export interface MemoryRunStats {
  mode: MemoryMode;
  gridSize: ClassicGridSize | FlashTileCount;
  categories: MemoryCategoryId[];
  moves: number;
  matchedPairs: number;
  totalPairs: number;
  elapsedSeconds: number;
  accuracyPct: number;
  maxStreak: number;
  score: number;
  waveBreakdown?: MemoryWaveBreakdown;
  flashCorrectCount?: number;
  flashMissedCount?: number;
  flashTotalCount?: number;
  maxPossibleScore?: number;
  isTimeRush: boolean;
  wavePeekUsed: boolean;
  quickPeekUsed: boolean;
  isDaily?: boolean;
  dailyDateKey?: string;
  isExhibition?: boolean;
  isNewBest?: boolean;
  boardPairs?: MemoryRunBoardPair[];
  roomCode?: string;
  playerRank?: number;
  roomStandings?: MemoryRunStandingSnapshot[];
  completedAt: string;
}

export interface MemorySavedSoloSession {
  mode: MemoryMode;
  gridSize: ClassicGridSize | FlashTileCount;
  categories: MemoryCategoryId[];
  seed: string;
  showLabelsClassic: boolean;
  wavePeekEnabled: boolean;
  wavePeekDurationMs?: WavePeekDurationMs;
  flashSpeedMs?: FlashSpeedMs;
  timeRushEnabled: boolean;
  tiles: MemoryTileState[];
  chips: MemoryFlashChipState[];
  moves: number;
  matchedPairs: number;
  streak: number;
  maxStreak: number;
  score: number;
  elapsedSeconds: number;
  remainingSeconds: number;
  flashWave: 1 | 2 | 3;
  waveBreakdown: MemoryWaveBreakdown;
  wavePeekUsed: boolean;
  quickPeekUsed: boolean;
  updatedAt: number;
}

export interface MemoryModeBestRecord {
  bestScore: number;
  bestTimeSec: number | null;
  bestAccuracyPct: number;
  bestStreak: number;
  gamesPlayed: number;
  gamesWon: number;
}

export interface MemoryRoomConfig {
  roomCode: string;
  gameType: "memory";
  seed: string | number;
  roundId?: string;
  mode: MemoryMode;
  gridSize: ClassicGridSize | FlashTileCount;
  tileCount?: FlashTileCount;
  categories: MemoryCategoryId[];
  initialWavePeek: boolean;
  wavePeekDurationMs?: WavePeekDurationMs;
  flashSpeedMs?: FlashSpeedMs;
  timeRush: boolean;
  isHost?: boolean;
  isLocked?: boolean;
}

export interface MemoryParticipantResult {
  score: number;
  moves: number;
  elapsedSeconds: number;
  accuracyPct: number;
  maxStreak: number;
  completed: boolean;
  roundId?: string;
  authUid: string;
  guestId?: string;
  name: string;
}

export interface MemoryRoomStandingEntry {
  id: string;
  authUid?: string;
  guestId?: string;
  name: string;
  score: number;
  moves: number;
  elapsedSeconds: number;
  accuracyPct: number;
  maxStreak: number;
  completed: boolean;
  roundId?: string;
  status?: string;
  left?: boolean;
  isSelf?: boolean;
}

export interface MemoryPendingRoomSession {
  config: MemoryRoomConfig;
  tiles: MemoryTileState[];
  chips: MemoryFlashChipState[];
  moves: number;
  matchedPairs: number;
  streak: number;
  maxStreak: number;
  score: number;
  elapsedSeconds: number;
  remainingSeconds: number;
  flashWave: 1 | 2 | 3;
  waveBreakdown: MemoryWaveBreakdown;
  wavePeekUsed: boolean;
  updatedAt: number;
}

export interface MemoryVaultData {
  version: 1;
  bestByMode: Record<MemoryMode, MemoryModeBestRecord>;
  bestByConfig: Record<string, MemoryModeBestRecord>;
  recentRuns: MemoryRunStats[];
  dailyCompleted: Record<string, MemoryRunStats>;
  dailyStreak: number;
  lastDailyCompletedDate: string | null;
  inProgressSolo?: MemorySavedSoloSession | null;
  pendingRoomSessions?: MemoryPendingRoomSession[];
  updatedAt: number;
}

export interface MemorySettingsData {
  preferredMode: MemoryMode;
  classicGridSize: ClassicGridSize;
  flashTileCount: FlashTileCount;
  selectedCategories: MemoryCategoryId[];
  showLabelsClassic: boolean;
  wavePeekEnabled: boolean;
  wavePeekDurationMs?: WavePeekDurationMs;
  flashSpeedMs?: FlashSpeedMs;
  timeRushEnabled: boolean;
  updatedAt: number;
}
