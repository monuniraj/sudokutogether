import React, { useState, useEffect, useRef, useMemo } from "react";
import { RefreshCw, Play } from "lucide-react";
import { useTranslation } from "../../i18n/useTranslation";
import {
  ENABLE_PERMANENT_STAR_SHAPE,
  getColorSudokuSwatch,
  getColorSudokuTrayTheme,
  resolveSudokuVariant,
  type SudokuVariant,
} from "../../games/sudoku/colorSudokuConfig";
import { CHUBBY_HEART_PATH, CHUBBY_STAR_PATH, ColorSudokuTile } from "../../games/sudoku/ColorSudokuTile";
import { digitToAbcLetter, getAbcEmbossedGivenStyle } from "../../games/sudoku/abcSudokuConfig";

export type Difficulty = "EASY" | "MEDIUM" | "HARD" | "EXPERT";

export const DIFFICULTY_GRID_THEMES: Record<Difficulty, {
  activeCell: { light: string; dark: string };
  crosshair: { light: string; dark: string };
  paintCrosshair: { light: string; dark: string };
  identical: { light: string; dark: string };
}> = {
  EASY: {
    activeCell: { light: "#86EFAC", dark: "#0e8365" },
    crosshair: { light: "rgba(34, 197, 94, 0.12)", dark: "#051f18" },
    paintCrosshair: { light: "rgba(34, 197, 94, 0.12)", dark: "#051f18" },
    identical: { light: "#86EFAC", dark: "#0e8365" },
  },
  MEDIUM: {
    activeCell: { light: "#FCD34D", dark: "#713f12" },
    crosshair: { light: "rgba(234, 179, 8, 0.12)", dark: "#1f1403" },
    paintCrosshair: { light: "rgba(234, 179, 8, 0.12)", dark: "#1f1403" },
    identical: { light: "#FCD34D", dark: "#713f12" },
  },
  HARD: {
    activeCell: { light: "#D8B4FE", dark: "#581db8" },
    crosshair: { light: "rgba(168, 85, 247, 0.12)", dark: "#160c2b" },
    paintCrosshair: { light: "rgba(168, 85, 247, 0.12)", dark: "#160c2b" },
    identical: { light: "#D8B4FE", dark: "#581db8" },
  },
  EXPERT: {
    activeCell: { light: "#F9A8D4", dark: "#881337" },
    crosshair: { light: "rgba(244, 63, 94, 0.12)", dark: "#210811" },
    paintCrosshair: { light: "rgba(244, 63, 94, 0.12)", dark: "#210811" },
    identical: { light: "#F9A8D4", dark: "#881337" },
  },
};

export const NOTE_BADGE_TEXT: Record<Difficulty, { light: string; dark: string }> = {
  EASY: { light: "#065F46", dark: "#ECFDF5" },
  MEDIUM: { light: "#78350F", dark: "#FEF08A" },
  HARD: { light: "#6B21A8", dark: "#F3E8FF" },
  EXPERT: { light: "#9D174D", dark: "#FFE4E6" },
};

export interface SudokuCellData {
  value: number;
  isOriginalClue: boolean;
  isAutoSolved?: boolean;
  notes: Set<number> | number[];
  [key: string]: any;
}

export interface SudokuBoardState {
  grid: SudokuCellData[][];
  selectedRow: number | null;
  selectedCol: number | null;
  difficulty?: string;
  isGameOver?: boolean;
  variant?: SudokuVariant;
  [key: string]: any;
}

export interface CompletionPulse {
  type: "row" | "col" | "box" | "combo" | "structures" | "holy_grail";
  row?: number;
  col?: number;
  boxIndex?: number;
  hasRow?: boolean;
  hasCol?: boolean;
  hasBox?: boolean;
  timestamp: number;
}

export interface SudokuBoardProps {
  boardState: SudokuBoardState | null;
  difficulty: Difficulty;
  solutionGrid: number[][];
  isTimerPaused: boolean;
  onResumeSession: () => void;
  visualizingBacktrack?: boolean;
  highlightAreas: boolean;
  highlightIdentical: boolean;
  isNumberFirstInputMode: boolean;
  lockedNum: number | null;
  activeKeypadNum?: number | null;
  darkMode: boolean;
  playClickSound: () => void;
  onCellClick: (r: number, c: number) => void;
  gameSessionKey?: string | number;
  completionPulse?: CompletionPulse | null;
  isVictory?: boolean;
  errorCells?: Set<string>;
  hideNotesOverlay?: boolean;
  onRevealComplete?: (sessionKey: string | number) => void;
  variant?: SudokuVariant;
  boardStyle?: "classic" | "molded";
  id?: string;
}

// Module-level cache tracking completed board reveal animations per game session
const revealedSessionKeys = new Set<string | number>();

function prefersReducedMotionMedia(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export const SudokuBoard: React.FC<SudokuBoardProps> = React.memo(({
  boardState,
  difficulty,
  solutionGrid,
  isTimerPaused,
  onResumeSession,
  visualizingBacktrack,
  highlightAreas,
  highlightIdentical,
  isNumberFirstInputMode,
  lockedNum,
  activeKeypadNum,
  darkMode,
  playClickSound,
  onCellClick,
  gameSessionKey,
  completionPulse,
  isVictory,
  errorCells,
  hideNotesOverlay = false,
  onRevealComplete,
  variant,
  boardStyle = "classic",
  id = "live-sudoku-board"
}) => {
  const { t } = useTranslation();
  const [isRevealing, setIsRevealing] = useState<boolean>(false);
  const [jellyTriggerKey, setJellyTriggerKey] = useState<number>(0);
  const [justPlacedMap, setJustPlacedMap] = useState<Record<string, number>>({});
  const [starPopMap, setStarPopMap] = useState<Record<string, { key: number; delayMs: number }>>({});
  const prevValuesRef = useRef<{ session: string | number | undefined; values: number[][] } | null>(null);
  const prevCompletedUnitsRef = useRef<{ session: string | number | undefined; units: Set<string> } | null>(null);
  const starWaveTimersRef = useRef<number[]>([]);
  const onRevealCompleteRef = useRef(onRevealComplete);
  onRevealCompleteRef.current = onRevealComplete;

  const isUnrevealed = Boolean(gameSessionKey && !revealedSessionKeys.has(gameSessionKey));
  const resolvedVariantForHooks = resolveSudokuVariant(variant ?? boardState?.variant);
  const hookSelRow = boardState?.selectedRow ?? null;
  const hookSelCol = boardState?.selectedCol ?? null;
  const hookSelVal =
    hookSelRow !== null && hookSelCol !== null
      ? boardState?.grid?.[hookSelRow]?.[hookSelCol]?.value ?? 0
      : 0;

  // Dynamic unit-ID completed detection (row-0..8, col-0..8, box-0..8) strictly for Color Sudoku.
  const { completedColorCells, completedColorUnits } = useMemo<{
    completedColorCells: Set<string>;
    completedColorUnits: Map<string, Array<[number, number]>>;
  }>(() => {
    const cellKeys = new Set<string>();
    const unitCoordsMap = new Map<string, Array<[number, number]>>();
    if (resolvedVariantForHooks !== "color" || !boardState?.grid) {
      return { completedColorCells: cellKeys, completedColorUnits: unitCoordsMap };
    }
    const grid = boardState.grid;
    const isUnitComplete = (coords: ReadonlyArray<[number, number]>) => {
      const seen = new Set<number>();
      for (const [ur, uc] of coords) {
        const cell = grid[ur]?.[uc];
        if (!cell) return false;
        const val = cell.value;
        if (val < 1 || val > 9 || seen.has(val)) return false;
        if (errorCells?.has(`${ur},${uc}`)) return false;
        if (!cell.isOriginalClue && solutionGrid?.[ur]?.[uc] && solutionGrid[ur][uc] !== val) {
          return false;
        }
        seen.add(val);
      }
      return seen.size === 9;
    };

    for (let i = 0; i < 9; i++) {
      const rowCoords: Array<[number, number]> = [];
      const colCoords: Array<[number, number]> = [];
      for (let j = 0; j < 9; j++) {
        rowCoords.push([i, j]);
        colCoords.push([j, i]);
      }
      if (isUnitComplete(rowCoords)) {
        unitCoordsMap.set(`row-${i}`, rowCoords);
        rowCoords.forEach(([ur, uc]) => cellKeys.add(`${ur}-${uc}`));
      }
      if (isUnitComplete(colCoords)) {
        unitCoordsMap.set(`col-${i}`, colCoords);
        colCoords.forEach(([ur, uc]) => cellKeys.add(`${ur}-${uc}`));
      }
    }

    for (let br = 0; br < 3; br++) {
      for (let bc = 0; bc < 3; bc++) {
        const boxCoords: Array<[number, number]> = [];
        for (let sr = 0; sr < 3; sr++) {
          for (let sc = 0; sc < 3; sc++) {
            boxCoords.push([br * 3 + sr, bc * 3 + sc]);
          }
        }
        if (isUnitComplete(boxCoords)) {
          unitCoordsMap.set(`box-${br * 3 + bc}`, boxCoords);
          boxCoords.forEach(([ur, uc]) => cellKeys.add(`${ur}-${uc}`));
        }
      }
    }

    return { completedColorCells: cellKeys, completedColorUnits: unitCoordsMap };
  }, [boardState?.grid, resolvedVariantForHooks, errorCells, solutionGrid]);

  const isWinningGameOver = useMemo(() => {
    if (!boardState?.isGameOver) return false;
    const isBoardDefeat = Boolean(
      boardState.maxMistakesLimit !== undefined &&
      boardState.maxMistakesLimit !== null &&
      (boardState.maxMistakesLimit === 0
        ? (boardState.currentMistakesCount ?? 0) > 0
        : (boardState.currentMistakesCount ?? 0) >= boardState.maxMistakesLimit)
    );
    if (isBoardDefeat) return false;
    if (!solutionGrid || solutionGrid.length !== 9) return false;
    return !solutionGrid.some((row, rIdx) =>
      row.some((val, cIdx) => {
        const cellVal = boardState.grid[rIdx]?.[cIdx]?.value ?? 0;
        return cellVal === 0 || cellVal !== val;
      })
    );
  }, [boardState, solutionGrid]);

  useEffect(() => {
    return () => {
      starWaveTimersRef.current.forEach((tid) => window.clearTimeout(tid));
      starWaveTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (resolvedVariantForHooks !== "color" && resolvedVariantForHooks !== "abc") {
      prevCompletedUnitsRef.current = null;
      return;
    }
    if (isWinningGameOver) {
      starWaveTimersRef.current.forEach((tid) => window.clearTimeout(tid));
      starWaveTimersRef.current = [];
      setStarPopMap({});
      prevCompletedUnitsRef.current = {
        session: gameSessionKey,
        units: new Set(completedColorUnits.keys()),
      };
      return;
    }
    if (resolvedVariantForHooks !== "color") {
      prevCompletedUnitsRef.current = null;
      return;
    }
    const prev = prevCompletedUnitsRef.current;
    if (prev && prev.session === gameSessionKey) {
      const newlyCompletedUnitIds: string[] = [];
      completedColorUnits.forEach((_, unitId) => {
        if (!prev.units.has(unitId)) {
          newlyCompletedUnitIds.push(unitId);
        }
      });
      if (newlyCompletedUnitIds.length > 0) {
        const popToken = Date.now();
        const waveAnchorR =
          completionPulse && Date.now() - completionPulse.timestamp < 1150 && completionPulse.row !== undefined
            ? completionPulse.row
            : hookSelRow;
        const waveAnchorC =
          completionPulse && Date.now() - completionPulse.timestamp < 1150 && completionPulse.col !== undefined
            ? completionPulse.col
            : hookSelCol;

        const targetCellDelays = new Map<string, number>();

        if (newlyCompletedUnitIds.length === 1) {
          const singleUnitId = newlyCompletedUnitIds[0];
          const coords = completedColorUnits.get(singleUnitId) || [];
          if (singleUnitId.startsWith("row-")) {
            const unitRow = Number(singleUnitId.slice(4));
            const originC =
              waveAnchorC !== null && waveAnchorR === unitRow ? waveAnchorC : 4;
            coords.forEach(([ur, uc]) => {
              targetCellDelays.set(`${ur}-${uc}`, Math.abs(uc - originC) * 35);
            });
          } else if (singleUnitId.startsWith("col-")) {
            const unitCol = Number(singleUnitId.slice(4));
            const originR =
              waveAnchorR !== null && waveAnchorC === unitCol ? waveAnchorR : 4;
            coords.forEach(([ur, uc]) => {
              targetCellDelays.set(`${ur}-${uc}`, Math.abs(ur - originR) * 35);
            });
          } else {
            const boxIdx = Number(singleUnitId.slice(4));
            const boxCenterR = Math.floor(boxIdx / 3) * 3 + 1;
            const boxCenterC = (boxIdx % 3) * 3 + 1;
            coords.forEach(([ur, uc]) => {
              targetCellDelays.set(
                `${ur}-${uc}`,
                Math.round(Math.hypot(ur - boxCenterR, uc - boxCenterC) * 38)
              );
            });
          }
        } else {
          // Double / Triple combo: collect all unique intersecting cells and radiate outward from placement origin.
          let fallbackR = 4;
          let fallbackC = 4;
          const firstCoords = completedColorUnits.get(newlyCompletedUnitIds[0]) || [];
          const secondCoords = completedColorUnits.get(newlyCompletedUnitIds[1]) || [];
          const secondSet = new Set(secondCoords.map(([ur, uc]) => `${ur}-${uc}`));
          const overlap = firstCoords.find(([ur, uc]) => secondSet.has(`${ur}-${uc}`));
          if (overlap) {
            fallbackR = overlap[0];
            fallbackC = overlap[1];
          }
          const originR = waveAnchorR ?? fallbackR;
          const originC = waveAnchorC ?? fallbackC;

          newlyCompletedUnitIds.forEach((unitId) => {
            const coords = completedColorUnits.get(unitId) || [];
            coords.forEach(([ur, uc]) => {
              const key = `${ur}-${uc}`;
              if (!targetCellDelays.has(key)) {
                targetCellDelays.set(
                  key,
                  Math.min(340, Math.round(Math.hypot(ur - originR, uc - originC) * 35))
                );
              }
            });
          });
        }

        const assignedTokens = new Map<string, number>();
        let seq = 0;
        targetCellDelays.forEach((_, cellKey) => {
          assignedTokens.set(cellKey, popToken + seq);
          seq += 1;
        });

        setStarPopMap((prevMap) => {
          const nextMap = { ...prevMap };
          targetCellDelays.forEach((delayMs, cellKey) => {
            nextMap[cellKey] = {
              key: assignedTokens.get(cellKey)!,
              delayMs,
            };
          });
          return nextMap;
        });

        // Clear unit wave entries cleanly after all staggered cells finish (up to 340ms delay + 620ms bounce = 960ms).
        if (!ENABLE_PERMANENT_STAR_SHAPE) {
          const clearTimer = window.setTimeout(() => {
            setStarPopMap((prevMap) => {
              let changed = false;
              const nextMap = { ...prevMap };
              assignedTokens.forEach((token, cellKey) => {
                if (nextMap[cellKey]?.key === token) {
                  delete nextMap[cellKey];
                  changed = true;
                }
              });
              return changed ? nextMap : prevMap;
            });
          }, 1150);
          starWaveTimersRef.current.push(clearTimer);
        }
      }
    } else {
      starWaveTimersRef.current.forEach((tid) => window.clearTimeout(tid));
      starWaveTimersRef.current = [];
      setStarPopMap({});
    }
    prevCompletedUnitsRef.current = {
      session: gameSessionKey,
      units: new Set(completedColorUnits.keys()),
    };
  }, [
    completedColorUnits,
    completionPulse,
    gameSessionKey,
    hookSelCol,
    hookSelRow,
    isWinningGameOver,
    resolvedVariantForHooks,
  ]);

  useEffect(() => {
    if (resolvedVariantForHooks === "color" && hookSelVal > 0) {
      setJellyTriggerKey((k) => k + 1);
    }
  }, [resolvedVariantForHooks, hookSelRow, hookSelCol, hookSelVal]);

  useEffect(() => {
    if (!boardState || resolvedVariantForHooks !== "color") {
      prevValuesRef.current = null;
      return;
    }
    const nextValues = boardState.grid.map((row) => row.map((c) => c.value));
    const prev = prevValuesRef.current;
    if (prev && prev.session === gameSessionKey) {
      const updates: Record<string, number> = {};
      let hasAny = false;
      const nowToken = Date.now();
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (prev.values[r]?.[c] === 0 && nextValues[r]?.[c] > 0 && !boardState.grid[r][c].isOriginalClue) {
            updates[`${r},${c}`] = nowToken + r * 9 + c;
            hasAny = true;
          }
        }
      }
      if (hasAny) {
        setJustPlacedMap((prevMap) => ({ ...prevMap, ...updates }));
      }
    } else {
      setJustPlacedMap({});
    }
    prevValuesRef.current = { session: gameSessionKey, values: nextValues };
  }, [boardState?.grid, gameSessionKey, resolvedVariantForHooks]);

  useEffect(() => {
    if (!gameSessionKey) {
      setIsRevealing(false);
      return;
    }
    if (revealedSessionKeys.has(gameSessionKey)) {
      setIsRevealing(false);
      return;
    }
    // Startup 150ms Snappy Pause: allow pristine board to visibly settle before wave & audio commence
    const startTimer = setTimeout(() => {
      setIsRevealing(true);
    }, 150);

    const finishTimer = setTimeout(() => {
      revealedSessionKeys.add(gameSessionKey);
      setIsRevealing(false);
      onRevealCompleteRef.current?.(gameSessionKey);
    }, 150 + 850);

    return () => {
      clearTimeout(startTimer);
      clearTimeout(finishTimer);
    };
  }, [gameSessionKey]);

  if (!boardState) {
    return (
      <div className="w-full max-w-[420px] aspect-square flex flex-col items-center justify-center bg-white/95 dark:bg-[#121212] backdrop-blur-md rounded-2xl shadow-xl border border-stone-200/50 dark:border-zinc-800 p-8 my-auto select-none">
        <div className="w-14 h-14 rounded-2xl overflow-hidden shadow-md flex items-center justify-center bg-[#121212] mb-3">
          <img src="/logo.png" alt="Sudoku Sync" className="w-full h-full object-cover select-none" />
        </div>
        <span className="font-sans text-sm font-black tracking-wider text-stone-800 dark:text-zinc-100 uppercase">
          Sudoku Sync
        </span>
        <span
          className="text-[11px] font-semibold text-stone-400 dark:text-zinc-500 font-sans uppercase mt-1"
          style={{ letterSpacing: "0.22em" }}
        >
          By Mo Logic
        </span>
      </div>
    );
  }

  const currentDiff = ((boardState.difficulty || difficulty).toUpperCase()) as Difficulty;
  const effectiveVariant = resolveSudokuVariant(variant ?? boardState.variant);
  // Shapes (♥●★) always stays locked to its signature Molded 3D tray; 123 & ABC follow boardStyle.
  const effectiveBoardStyle: "classic" | "molded" =
    effectiveVariant === "color" || boardStyle === "molded" ? "molded" : "classic";
  const isMoldedBoard = effectiveBoardStyle === "molded";
  const diffTheme = DIFFICULTY_GRID_THEMES[currentDiff] || DIFFICULTY_GRID_THEMES.EASY;
  const noteBadgeColors = NOTE_BADGE_TEXT[currentDiff] || NOTE_BADGE_TEXT.EASY;
  const colorTrayTheme = getColorSudokuTrayTheme(currentDiff, darkMode);
  const moldedGivenStyle =
    effectiveVariant !== "color" && isMoldedBoard
      ? getAbcEmbossedGivenStyle(currentDiff, darkMode)
      : null;

  const heavyBorderR = darkMode
    ? (currentDiff === "EASY" ? "border-r-[#0b6b52]" : currentDiff === "MEDIUM" ? "border-r-[#7c3207]" : currentDiff === "HARD" ? "border-r-[#4c1d95]" : "border-r-[#881337]")
    : (currentDiff === "EASY" ? "border-r-[#065f46]/55" : currentDiff === "MEDIUM" ? "border-r-[#854d0e]/55" : currentDiff === "HARD" ? "border-r-[#6b21a8]/55" : "border-r-[#9d174d]/55");
  const heavyBorderB = darkMode
    ? (currentDiff === "EASY" ? "border-b-[#0b6b52]" : currentDiff === "MEDIUM" ? "border-b-[#7c3207]" : currentDiff === "HARD" ? "border-b-[#4c1d95]" : "border-b-[#881337]")
    : (currentDiff === "EASY" ? "border-b-[#065f46]/55" : currentDiff === "MEDIUM" ? "border-b-[#854d0e]/55" : currentDiff === "HARD" ? "border-b-[#6b21a8]/55" : "border-b-[#9d174d]/55");

  const lightBorderR = darkMode
    ? (currentDiff === "EASY" ? "border-r-[#054031]" : currentDiff === "MEDIUM" ? "border-r-[#532004]" : currentDiff === "HARD" ? "border-r-[#31126b]" : "border-r-[#58061d]")
    : (currentDiff === "EASY" ? "border-r-[#065f46]/32" : currentDiff === "MEDIUM" ? "border-r-[#854d0e]/32" : currentDiff === "HARD" ? "border-r-[#6b21a8]/32" : "border-r-[#9d174d]/32");
  const lightBorderB = darkMode
    ? (currentDiff === "EASY" ? "border-b-[#054031]" : currentDiff === "MEDIUM" ? "border-b-[#532004]" : currentDiff === "HARD" ? "border-b-[#31126b]" : "border-b-[#58061d]")
    : (currentDiff === "EASY" ? "border-b-[#065f46]/32" : currentDiff === "MEDIUM" ? "border-b-[#854d0e]/32" : currentDiff === "HARD" ? "border-b-[#6b21a8]/32" : "border-b-[#9d174d]/32");

  const outerBoardBorderClass = darkMode
    ? (currentDiff === "EASY" ? "border-[#0b6b52]" : currentDiff === "MEDIUM" ? "border-[#7c3207]" : currentDiff === "HARD" ? "border-[#4c1d95]" : "border-[#881337]")
    : (currentDiff === "EASY" ? "border-[#065f46]/55" : currentDiff === "MEDIUM" ? "border-[#854d0e]/55" : currentDiff === "HARD" ? "border-[#6b21a8]/55" : "border-[#9d174d]/55");

  // In Number-First mode with locked brush digit, apply ultra-soft crosshair background
  const isPaintModeActiveWithNumber = isNumberFirstInputMode && lockedNum !== null;
  const allowCrosshairs = highlightAreas;

  const pauseButtonTheme = darkMode ? (
    currentDiff === "EASY" ? "text-emerald-400" :
      currentDiff === "MEDIUM" ? "text-amber-400" :
        currentDiff === "HARD" ? "text-purple-400" :
          "text-rose-400"
  ) : (
    currentDiff === "EASY" ? "text-[#065F46]" :
      currentDiff === "MEDIUM" ? "text-[#854D0E]" :
        currentDiff === "HARD" ? "text-[#6B21A8]" :
          "text-[#9D174D]"
  );

  const isVictoryActive = Boolean(isVictory !== undefined ? isVictory : (boardState?.isGameOver && !boardState.currentMistakesCount && solutionGrid?.length && !solutionGrid.some((row, rIdx) => row.some((val, cIdx) => boardState.grid[rIdx][cIdx].value !== val))));

  const [isVictoryWaveActive, setIsVictoryWaveActive] = useState<boolean>(false);
  const [isColorVictoryFinaleActive, setIsColorVictoryFinaleActive] = useState<boolean>(false);
  const [isClearingHighlights, setIsClearingHighlights] = useState<boolean>(false);

  const reducedMotion = prefersReducedMotionMedia();

  useEffect(() => {
    if (isVictoryActive) {
      setIsClearingHighlights(true);
      if (reducedMotion) {
        setIsVictoryWaveActive(false);
        setIsColorVictoryFinaleActive(false);
        const holdTimer = setTimeout(() => {
          setIsClearingHighlights(false);
        }, 2000);
        return () => {
          clearTimeout(holdTimer);
        };
      }

      const isAbcVariant = resolvedVariantForHooks === "abc";
      const waveDurationMs = isAbcVariant ? 650 : 1150;
      setIsVictoryWaveActive(true);

      let colorWaveTimer: ReturnType<typeof setTimeout> | null = null;
      if (resolvedVariantForHooks === "color") {
        // Center-outward GPU ripple across all 81 shape tiles synced cleanly through the victory window
        setIsColorVictoryFinaleActive(true);
        colorWaveTimer = setTimeout(() => {
          setIsColorVictoryFinaleActive(false);
        }, waveDurationMs);
      } else {
        setIsColorVictoryFinaleActive(false);
      }

      const waveTimer = setTimeout(() => {
        setIsVictoryWaveActive(false);
      }, waveDurationMs);
      // 2-Second Suppression Hold: guarantees highlights stay completely invisible throughout post-wave pause
      const holdTimer = setTimeout(() => {
        setIsClearingHighlights(false);
      }, 2000);
      return () => {
        if (colorWaveTimer) clearTimeout(colorWaveTimer);
        clearTimeout(waveTimer);
        clearTimeout(holdTimer);
      };
    } else {
      setIsVictoryWaveActive(false);
      setIsColorVictoryFinaleActive(false);
      setIsClearingHighlights(false);
    }
  }, [isVictoryActive, resolvedVariantForHooks, reducedMotion]);

  const renderCell = (r: number, c: number) => {
    const cell = boardState.grid[r][c];

    const isConflict = Boolean(errorCells?.has(`${r},${c}`));
    const isMistake =
      isConflict ||
      (cell.value !== 0 &&
        !cell.isOriginalClue &&
        solutionGrid[r] &&
        cell.value !== solutionGrid[r][c]);

    const isSelected = boardState.selectedRow === r && boardState.selectedCol === c;

    let isHighlightedSibling = false;
    if (allowCrosshairs && boardState.selectedRow !== null && boardState.selectedCol !== null) {
      const isRowSibling = boardState.selectedRow === r;
      const isColSibling = boardState.selectedCol === c;
      const isBoxSibling =
        Math.floor(boardState.selectedRow / 3) === Math.floor(r / 3) &&
        Math.floor(boardState.selectedCol / 3) === Math.floor(c / 3);
      isHighlightedSibling = (isRowSibling || isColSibling || isBoxSibling) && !isSelected;
    }

    const selectedCellValue =
      boardState.selectedRow !== null && boardState.selectedCol !== null
        ? boardState.grid[boardState.selectedRow][boardState.selectedCol].value
        : 0;

    const activeSelectedNumber =
      isNumberFirstInputMode && lockedNum !== null
        ? lockedNum
        : activeKeypadNum !== undefined && activeKeypadNum !== null
          ? activeKeypadNum
          : selectedCellValue;

    const isIdenticalValue =
      highlightIdentical &&
      activeSelectedNumber !== 0 &&
      cell.value === activeSelectedNumber &&
      !isSelected;

    const shouldHighlightNotes =
      highlightIdentical && !isClearingHighlights && activeSelectedNumber !== 0;

    const activeColorValue = activeSelectedNumber;
    const isExactFocusedFilledCell = isSelected && cell.value !== 0;
    const isColorFamilyMatch = activeColorValue !== 0 && cell.value === activeColorValue;
    const isColorDimmed = false;

    let cellBgClass = "";
    let cellBgStyle: React.CSSProperties = {};

    if (effectiveVariant === "color") {
      const slotBg = colorTrayTheme.slotEven;
      const slotShadow = colorTrayTheme.slotEvenShadow;
      const isCrosshairSocket = isHighlightedSibling || (isSelected && cell.value !== 0 && allowCrosshairs);

      if (isClearingHighlights) {
        cellBgStyle = {
          backgroundColor: slotBg,
          boxShadow: slotShadow,
        };
      } else if (isMistake && cell.value === 0) {
        cellBgStyle = {
          backgroundColor: darkMode ? "rgba(244, 63, 94, 0.24)" : "rgba(244, 63, 94, 0.16)",
          boxShadow: `${slotShadow}, inset 0 0 0 1.5px rgba(244, 63, 94, 0.55)`,
        };
      } else if (isSelected && cell.value === 0) {
        cellBgStyle = {
          backgroundColor: colorTrayTheme.activeEmptyBg,
          boxShadow: darkMode
            ? `${slotShadow}, inset 0 0 0 2px ${colorTrayTheme.activeEmptyBorder}`
            : `inset 0 0 0 2px ${colorTrayTheme.activeEmptyBorder}`,
        };
      } else if (isCrosshairSocket) {
        cellBgStyle = {
          backgroundColor: colorTrayTheme.crosshairBg,
          boxShadow: darkMode
            ? `${slotShadow}, inset 0 0 0 1.25px ${colorTrayTheme.crosshairBorder}`
            : `inset 0 0 0 1px ${colorTrayTheme.crosshairBorder}`,
        };
      } else {
        cellBgStyle = {
          backgroundColor: slotBg,
          boxShadow: slotShadow,
        };
      }
    } else if (isMoldedBoard) {
      const slotBg = colorTrayTheme.slotEven;
      const slotShadow = colorTrayTheme.slotEvenShadow;
      const isCrosshairSocket = isHighlightedSibling || (isSelected && cell.value !== 0 && allowCrosshairs);

      if (isClearingHighlights) {
        cellBgStyle = {
          backgroundColor: slotBg,
          boxShadow: slotShadow,
        };
      } else if (isMistake) {
        cellBgStyle = {
          backgroundColor: darkMode ? "rgba(244, 63, 94, 0.24)" : "rgba(244, 63, 94, 0.16)",
          boxShadow: `${slotShadow}, inset 0 0 0 1.5px rgba(244, 63, 94, 0.55)`,
        };
      } else if (isSelected) {
        cellBgStyle = {
          backgroundColor:
            cell.value !== 0
              ? darkMode
                ? diffTheme.activeCell.dark
                : diffTheme.activeCell.light
              : colorTrayTheme.activeEmptyBg,
          boxShadow: `${slotShadow}, inset 0 0 0 2px ${colorTrayTheme.activeEmptyBorder}`,
        };
      } else if (isIdenticalValue) {
        cellBgStyle = {
          backgroundColor: darkMode ? diffTheme.identical.dark : diffTheme.identical.light,
          boxShadow: `${slotShadow}, inset 0 0 0 1.5px ${colorTrayTheme.activeEmptyBorder}`,
        };
      } else if (isCrosshairSocket) {
        cellBgStyle = {
          backgroundColor: colorTrayTheme.crosshairBg,
          boxShadow: darkMode
            ? `${slotShadow}, inset 0 0 0 1.25px ${colorTrayTheme.crosshairBorder}`
            : `${slotShadow}, inset 0 1px 0 rgba(255, 255, 255, 0.65), inset 0 0 0 1px ${colorTrayTheme.crosshairBorder}`,
        };
      } else if (cell.isAutoSolved) {
        cellBgStyle = {
          backgroundColor: darkMode ? "rgba(13, 148, 136, 0.14)" : "rgba(20, 184, 166, 0.10)",
          boxShadow: slotShadow,
        };
      } else {
        cellBgStyle = {
          backgroundColor: slotBg,
          boxShadow: slotShadow,
        };
      }
    } else if (isClearingHighlights) {
      // Radial wave wash-away deselection: smoothly transition to neutral background
      if (darkMode) {
        cellBgClass = "bg-zinc-900";
      } else {
        cellBgStyle = {
          backgroundColor: diffTheme.crosshair.light,
        };
      }
    } else if (isSelected && isMistake) {
      // Distinct deep error highlight for active selected mistake cell
      if (darkMode) {
        cellBgStyle = { backgroundColor: "#881337" };
        cellBgClass = "text-white font-black animate-pulse";
      } else {
        cellBgStyle = { backgroundColor: "#fca5a5" };
        cellBgClass = "text-rose-950 font-black animate-pulse";
      }
    } else if (isMistake) {
      // Soft unselected mistake background
      if (darkMode) {
        cellBgClass = "bg-[#4c0519]/40 text-rose-400";
      } else {
        cellBgStyle = { backgroundColor: "#fee2e2" };
        cellBgClass = "text-rose-600";
      }
    } else if (isSelected) {
      cellBgStyle = {
        backgroundColor: darkMode ? diffTheme.activeCell.dark : diffTheme.activeCell.light,
      };
      cellBgClass = darkMode ? "text-white animate-pulse" : "text-stone-900 animate-pulse";
    } else if (isIdenticalValue) {
      cellBgStyle = {
        backgroundColor: darkMode ? diffTheme.identical.dark : diffTheme.identical.light,
      };
      if (darkMode) cellBgClass = "text-white";
    } else if (isHighlightedSibling) {
      if (darkMode) {
        cellBgStyle = {
          backgroundColor: diffTheme.crosshair.dark,
        };
      } else {
        cellBgClass = "bg-white";
      }
    } else if (cell.isAutoSolved) {
      if (darkMode) {
        cellBgStyle = { backgroundColor: "rgba(13, 148, 136, 0.14)" };
      } else {
        cellBgStyle = { backgroundColor: "rgba(20, 184, 166, 0.10)" };
      }
    } else {
      if (darkMode) {
        cellBgClass = "bg-zinc-900";
      } else {
        cellBgStyle = {
          backgroundColor: diffTheme.crosshair.light,
        };
      }
    }

    let borderClasses = "";
    if (!isMoldedBoard) {
      if (c === 2 || c === 5) {
        borderClasses += ` border-r-[2.4px] ${heavyBorderR}`;
      } else if (c === 8) {
        borderClasses += " border-r-0";
      } else {
        borderClasses += ` ${darkMode ? "border-r-[1.5px]" : "border-r"} ${lightBorderR}`;
      }

      if (r === 2 || r === 5) {
        borderClasses += ` border-b-[2.4px] ${heavyBorderB}`;
      } else if (r === 8) {
        borderClasses += " border-b-0";
      } else {
        borderClasses += ` ${darkMode ? "border-b-[1.5px]" : "border-b"} ${lightBorderB}`;
      }
    }

    const hasNotesSet = cell.notes instanceof Set ? cell.notes : new Set(cell.notes || []);

    // Continuous radial micro-staggering from center (4,4)
    const dist = Math.hypot(r - 4, c - 4);
    const ringIndex = Math.max(Math.abs(r - 4), Math.abs(c - 4));
    const isAbcVictory = effectiveVariant === "abc";
    // ABC retains its inward ring wave (0..180ms); Classic & Color radiate center-outward from (4,4) (0..240ms)
    const victoryDelayMs = isAbcVictory
      ? (4 - ringIndex) * 45
      : Math.round(dist * 42);
    const washDelayMs = isAbcVictory ? (4 - ringIndex) * 45 : victoryDelayMs;
    // Starting Reveal (Inside-Out: Center at 0ms, Corners at ~215ms)
    const cellDelayMs = Math.round(dist * 38);
    // Peak Saturation Digit Emergence: offset to hit peak color saturation at 45% of 480ms (~216ms -> 210ms)
    const digitRevealDelay = cellDelayMs + 210;
    let isPulseActive = false;
    let pulseAnimation = "";
    let pulseDelayMs = 0;

    if (cell && cell.value !== 0 && cell.value !== null && completionPulse && (Date.now() - completionPulse.timestamp < 1150)) {
      const sheenAnim = darkMode
        ? "inkWaveSheenDark 450ms cubic-bezier(0.25, 1, 0.5, 1) forwards"
        : "inkWaveSheenLight 450ms cubic-bezier(0.25, 1, 0.5, 1) forwards";

      const currentCellBox = Math.floor(r / 3) * 3 + Math.floor(c / 3);
      const targetRow = completionPulse.row ?? 4;
      const targetCol = completionPulse.col ?? 4;
      const targetBox = completionPulse.boxIndex ?? (Math.floor(targetRow / 3) * 3 + Math.floor(targetCol / 3));

      const isRowMatch = (completionPulse.type === "row" || Boolean(completionPulse.hasRow)) && targetRow === r;
      const isColMatch = (completionPulse.type === "col" || Boolean(completionPulse.hasCol)) && targetCol === c;
      const isBoxMatch = (completionPulse.type === "box" || Boolean(completionPulse.hasBox)) && currentCellBox === targetBox;

      if (completionPulse.type === "holy_grail") {
        // Strict 3-Way Holy Grail: Animate strictly the completed Row, Column, AND 3x3 Box
        if (targetRow === r || targetCol === c || currentCellBox === targetBox) {
          isPulseActive = true;
          pulseAnimation = sheenAnim;
          pulseDelayMs = Math.round(Math.hypot(r - targetRow, c - targetCol) * 35);
        }
      } else if (isRowMatch || isColMatch || isBoxMatch) {
        // Strict single or multi-structure isolation: ZERO cross-bleed into uncompleted sectors!
        isPulseActive = true;
        pulseAnimation = sheenAnim;
        if (isRowMatch) {
          pulseDelayMs = Math.abs(c - targetCol) * 35;
        } else if (isColMatch) {
          pulseDelayMs = Math.abs(r - targetRow) * 35;
        } else {
          const boxCenterR = Math.floor(r / 3) * 3 + 1;
          const boxCenterC = Math.floor(c / 3) * 3 + 1;
          pulseDelayMs = Math.round(Math.hypot(r - boxCenterR, c - boxCenterC) * 38);
        }
      } else if (completionPulse.type === "combo") {
        const inSameRow = r === targetRow;
        const inSameCol = c === targetCol;
        const inSameBox = currentCellBox === targetBox;
        if (inSameRow || inSameCol || inSameBox) {
          isPulseActive = true;
          pulseAnimation = sheenAnim;
          pulseDelayMs = Math.round(Math.hypot(r - targetRow, c - targetCol) * 40);
        }
      }
    }

    const isColorUnitCompleted =
      effectiveVariant === "color" && completedColorCells.has(`${r}-${c}`);
    const starPopEntry =
      !isWinningGameOver && isColorUnitCompleted ? starPopMap[`${r}-${c}`] : undefined;
    const isColorFinaleCell =
      effectiveVariant === "color" && isColorVictoryFinaleActive && Boolean(cell && cell.value !== 0);
    const isClassicVictoryCell =
      effectiveVariant === "classic" && isVictoryWaveActive && Boolean(cell && cell.value !== 0);

    const isSheenOverlayActive =
      effectiveVariant === "color"
        ? Boolean(isRevealing || starPopEntry || (isVictoryWaveActive && cell && cell.value !== 0))
        : Boolean(isPulseActive || (isVictoryWaveActive && cell && cell.value !== 0) || isRevealing);

    let overlayAnimation = "";
    let overlayDelayMs = 0;

    if (effectiveVariant === "color" && starPopEntry && !isRevealing && !isVictoryWaveActive) {
      overlayAnimation = darkMode
        ? "inkWaveSheenDark 520ms cubic-bezier(0.22, 1, 0.36, 1) forwards"
        : "inkWaveSheenLight 520ms cubic-bezier(0.22, 1, 0.36, 1) forwards";
      overlayDelayMs = starPopEntry.delayMs;
    } else if (isPulseActive) {
      overlayAnimation = pulseAnimation;
      overlayDelayMs = pulseDelayMs;
    } else if (isVictoryWaveActive && cell && cell.value !== 0) {
      const sheenDuration = isAbcVictory ? "450ms" : "520ms";
      const sheenCurve = isAbcVictory
        ? "cubic-bezier(0.25, 1, 0.5, 1)"
        : "cubic-bezier(0.22, 1, 0.36, 1)";
      overlayAnimation = darkMode
        ? `inkWaveSheenDark ${sheenDuration} ${sheenCurve} forwards`
        : `inkWaveSheenLight ${sheenDuration} ${sheenCurve} forwards`;
      overlayDelayMs = victoryDelayMs;
    } else if (isRevealing) {
      overlayAnimation = darkMode
        ? "inkWaveSheenDark 450ms cubic-bezier(0.25, 1, 0.5, 1) forwards"
        : "inkWaveSheenLight 450ms cubic-bezier(0.25, 1, 0.5, 1) forwards";
      overlayDelayMs = cellDelayMs;
    }

    const handleCellTap = () => {
      if (effectiveVariant === "color" && cell.value > 0 && isSelected) {
        setJellyTriggerKey((k) => k + 1);
      }
      onCellClick(r, c);
    };

    return (
      <div
        key={`${gameSessionKey || "s"}-${r}-${c}`}
        onClick={handleCellTap}
        style={{
          ...cellBgStyle,
          transition: isClearingHighlights
            ? "background-color 250ms ease-out var(--wash-delay, 0ms), opacity 250ms ease-out var(--wash-delay, 0ms)"
            : "background-color 200ms ease-out",
          transform: "translateZ(0)",
          willChange: isClearingHighlights ? "background-color, opacity" : undefined,
          ["--ring-index" as any]: ringIndex,
          ["--wash-delay" as any]: `${washDelayMs}ms`,
        }}
        className={`cell aspect-square relative cursor-pointer select-none ${isMoldedBoard
          ? `rounded-[6px] sm:rounded-[7px] ${effectiveVariant === "color" && isColorFamilyMatch ? "z-10" : ""}`
          : ""
          } ${cellBgClass} ${borderClasses} p-0 overflow-visible flex items-center justify-center`}
      >
        {/* Isolated Sheen Wave Overlay (Zero State & Style Collision) */}
        {isSheenOverlayActive && (
          <div
            className="absolute inset-0 pointer-events-none rounded-[inherit] z-1"
            style={{
              animation: overlayAnimation,
              animationDelay: "var(--reveal-delay, 0ms)",
              transform: "translateZ(0)",
              willChange: "opacity",
              ["--reveal-delay" as any]: `${overlayDelayMs}ms`,
            }}
          />
        )}
        {cell.value !== 0 ? (
          effectiveVariant === "color" ? (
            <div
              className="absolute inset-0 z-2 p-[3px] sm:p-[3.5px] flex items-center justify-center select-none pointer-events-none"
              style={{
                opacity: isUnrevealed ? 0 : 1,
                animation: isRevealing
                  ? "inkDigitFadeIn 220ms ease-out var(--digit-delay, 0ms) forwards"
                  : isColorFinaleCell && !reducedMotion
                    ? "colorVictoryTileRipple 520ms cubic-bezier(0.22, 1, 0.36, 1) var(--victory-delay, 0ms) both"
                    : undefined,
                transform: "translateZ(0)",
                willChange: isColorFinaleCell ? "transform, opacity, filter" : "transform, opacity",
                ["--digit-delay" as any]: `${digitRevealDelay}ms`,
                ["--victory-delay" as any]: `${victoryDelayMs}ms`,
              }}
            >
              <ColorSudokuTile
                value={cell.value}
                darkMode={darkMode}
                isOriginalClue={cell.isOriginalClue}
                isColorHighlighted={isColorFamilyMatch}
                isPrimarySelected={isExactFocusedFilledCell}
                isUnitCompleted={ENABLE_PERMANENT_STAR_SHAPE && isColorUnitCompleted}
                isDimmed={isColorDimmed}
                isMistake={isMistake}
                isConflict={isConflict}
                isAutoSolved={cell.isAutoSolved}
                jellyTriggerKey={jellyTriggerKey}
                justPlacedKey={justPlacedMap[`${r},${c}`] || 0}
                starPopKey={starPopEntry?.key || 0}
                starPopDelayMs={starPopEntry?.delayMs || 0}
                victoryWaveKey={0}
                victoryWaveDelayMs={isColorFinaleCell ? victoryDelayMs : 0}
              />
            </div>
          ) : (
            <div
              className={`absolute inset-0 z-2 flex items-center justify-center text-center select-none ${isConflict
                ? darkMode
                  ? "text-rose-300 font-sans font-extrabold animate-pulse"
                  : "text-rose-700 font-sans font-extrabold animate-pulse"
                : cell.isOriginalClue
                  ? effectiveVariant === "abc" && isMoldedBoard
                    ? "font-sans font-extrabold tracking-tight"
                    : darkMode
                      ? isSelected || isIdenticalValue
                        ? "text-[#F8FAFC] font-sans font-extrabold"
                        : "text-[#F8FAFC] font-sans font-normal"
                      : "text-stone-900 font-sans font-normal"
                  : cell.isAutoSolved
                    ? darkMode
                      ? isSelected || isIdenticalValue
                        ? "text-[#5EEAD4] font-sans font-extrabold"
                        : "text-[#2DD4BF] font-sans font-semibold"
                      : "text-[#0D9488] font-sans font-semibold"
                    : isMistake
                      ? darkMode
                        ? "text-rose-300 handwriting font-black animate-pulse"
                        : "text-rose-700 handwriting font-black animate-pulse"
                      : darkMode
                        ? isSelected || isIdenticalValue
                          ? "text-[#38bdf8] handwriting font-extrabold"
                          : "text-[#38bdf8] handwriting font-normal"
                        : "text-[#2B6CB0] handwriting font-normal"
                }`}
              style={{
                ...(isMoldedBoard && cell.isOriginalClue && !isConflict && moldedGivenStyle
                  ? {
                    color: moldedGivenStyle.color,
                    textShadow: moldedGivenStyle.textShadow,
                  }
                  : {}),
                fontSize:
                  cell.isOriginalClue || cell.isAutoSolved
                    ? "clamp(22px, min(7.5vw, 6.5vh), 42px)"
                    : "clamp(26px, min(9.5vw, 8.5vh), 50px)",
                opacity: isUnrevealed ? 0 : 1,
                animation: isRevealing ? "inkDigitFadeIn 220ms ease-out var(--digit-delay, 0ms) forwards" : undefined,
                transform: "translateZ(0)",
                willChange: "transform, opacity",
                ["--digit-delay" as any]: `${digitRevealDelay}ms`,
                lineHeight: 1,
                margin: 0,
                padding: 0,
              }}
            >
              <span
                className="sudoku-digit-text"
                style={{
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  transform: "translate(-50%, -50%)",
                  lineHeight: 1,
                  margin: 0,
                  padding: 0,
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    transformOrigin: "50% 50%",
                    animation:
                      isClassicVictoryCell && !reducedMotion
                        ? "classicVictoryNumeralWave 520ms cubic-bezier(0.22, 1, 0.36, 1) var(--victory-delay, 0ms) both"
                        : undefined,
                    ["--victory-delay" as any]: `${victoryDelayMs}ms`,
                  }}
                >
                  {effectiveVariant === "abc" ? digitToAbcLetter(cell.value) : cell.value}
                </span>
              </span>
            </div>
          )
        ) : (
          /* High-legibility candidate note digits (or 3x3 mini color boxes in Color Sudoku) */
          <div
            className={`absolute inset-0 z-2 grid grid-cols-3 grid-rows-3 ${isMoldedBoard ? "p-[3px]" : "p-[2px]"
              } leading-none select-none pointer-events-none transition-opacity duration-300 ease-out ${!isUnrevealed && !isRevealing && !hideNotesOverlay && hasNotesSet.size > 0 ? "opacity-100" : "opacity-0"
              }`}
            style={{
              fontSize:
                isMoldedBoard
                  ? "clamp(8px, min(2.25vw, 1.95vh), 12px)"
                  : "clamp(8.5px, min(2.45vw, 2.1vh), 13px)",
              lineHeight: 1,
            }}
          >
            {hasNotesSet.size > 0 &&
              Array.from({ length: 9 }).map((_, id) => {
                const cand = id + 1;
                const hasNote = hasNotesSet.has(cand);
                const isCandHighlighted =
                  effectiveVariant === "color"
                    ? hasNote && !isClearingHighlights && activeColorValue === cand
                    : hasNote && shouldHighlightNotes && cand === activeSelectedNumber;
                if (effectiveVariant === "color") {
                  const noteSwatch = hasNote ? getColorSudokuSwatch(cand, darkMode) : null;
                  const noteSvgPath =
                    noteSwatch?.shape === "star"
                      ? CHUBBY_STAR_PATH
                      : noteSwatch?.shape === "heart"
                        ? CHUBBY_HEART_PATH
                        : null;
                  return (
                    <div key={id} className="w-full h-full flex items-center justify-center">
                      {noteSwatch &&
                        (noteSvgPath ? (
                          <svg
                            viewBox="0 0 100 100"
                            aria-hidden="true"
                            className={`w-[86%] h-[86%] max-w-[14px] max-h-[14px] overflow-visible transition-transform duration-150 ${isCandHighlighted ? "scale-125" : ""
                              }`}
                          >
                            {isCandHighlighted && (
                              <path
                                d={noteSvgPath}
                                fill="none"
                                stroke={darkMode ? "#F8FAFC" : "#0F172A"}
                                strokeWidth="18"
                                strokeLinejoin="round"
                              />
                            )}
                            <path
                              d={noteSvgPath}
                              fill={noteSwatch.fill}
                              stroke={noteSwatch.border}
                              strokeWidth="9"
                              strokeLinejoin="round"
                            />
                          </svg>
                        ) : (
                          <span
                            className={`border w-[74%] h-[74%] max-w-[12.5px] max-h-[12.5px] rounded-full transition-transform duration-150 ${isCandHighlighted
                              ? darkMode
                                ? "scale-125 ring-[1.5px] ring-white"
                                : "scale-125 ring-[1.5px] ring-slate-900"
                              : ""
                              }`}
                            style={{
                              backgroundColor: noteSwatch.fill,
                              borderColor: noteSwatch.border,
                            }}
                          />
                        ))}
                    </div>
                  );
                }
                return (
                  <div key={id} className="w-full h-full flex items-center justify-center text-center">
                    {hasNote && (
                      <span
                        className={`w-[88%] h-[88%] max-w-[18px] max-h-[18px] rounded-[4px] flex items-center justify-center font-sans leading-none transition-colors duration-150 ${isCandHighlighted
                          ? "font-semibold"
                          : isSelected
                            ? darkMode
                              ? "text-white/90 font-normal"
                              : "text-stone-800 font-normal"
                            : darkMode
                              ? "text-sky-200/80 font-normal"
                              : "text-slate-600/90 font-normal"
                          }`}
                        style={{
                          ...(isCandHighlighted
                            ? {
                              backgroundColor: darkMode ? diffTheme.identical.dark : diffTheme.identical.light,
                              color: darkMode ? noteBadgeColors.dark : noteBadgeColors.light,
                            }
                            : {}),
                          lineHeight: 1,
                        }}
                      >
                        {effectiveVariant === "abc" ? digitToAbcLetter(cand) : cand}
                      </span>
                    )}
                  </div>
                );
              })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      id={id}
      className={
        isMoldedBoard
          ? "relative w-full aspect-square grid grid-cols-3 grid-rows-3 gap-[4px] sm:gap-[5px] p-1.5 overflow-hidden box-border rounded-[18px] sm:rounded-[20px] border sudoku-board transition-colors duration-200"
          : `relative w-full aspect-square grid grid-cols-9 p-0 overflow-hidden box-border rounded-xl sudoku-board transition-colors duration-200 ${darkMode ? "bg-zinc-900 border-[2.4px]" : "bg-white border-[2.4px]"} ${outerBoardBorderClass}`
      }
      style={
        isMoldedBoard
          ? {
            backgroundColor: colorTrayTheme.trayBg,
            borderColor: colorTrayTheme.trayBorder,
            boxShadow: colorTrayTheme.trayShadow,
            width: "100%",
            maxWidth: "100%",
            margin: "0 auto",
          }
          : {
            boxShadow: darkMode ? "0 4px 20px rgba(0,0,0,0.6)" : "0 4px 20px rgba(43,108,176,0.03)",
            width: "100%",
            maxWidth: "100%",
            margin: "0 auto",
          }
      }
    >
      <style>{`
        @keyframes inkWaveSheenLight {
          0% {
            background-color: transparent;
            opacity: 0;
            transform: translateZ(0);
          }
          45% {
            background-color: ${diffTheme.activeCell.light};
            opacity: 0.70;
            transform: translateZ(0);
          }
          100% {
            background-color: transparent;
            opacity: 0;
            transform: translateZ(0);
          }
        }
        @keyframes inkWaveSheenDark {
          0% {
            background-color: transparent;
            opacity: 0;
            transform: translateZ(0);
          }
          45% {
            background-color: ${diffTheme.activeCell.dark};
            opacity: 0.70;
            transform: translateZ(0);
          }
          100% {
            background-color: transparent;
            opacity: 0;
            transform: translateZ(0);
          }
        }
        @keyframes inkDigitFadeIn {
          0% {
            opacity: 0;
            transform: translateZ(0);
          }
          100% {
            opacity: 1;
            transform: translateZ(0);
          }
        }
        @keyframes classicVictoryNumeralWave {
          0% {
            transform: translateZ(0) scale(1);
          }
          42% {
            transform: translateZ(0) scale(1.16);
          }
          100% {
            transform: translateZ(0) scale(1);
          }
        }
        @keyframes colorVictoryTileRipple {
          0% {
            transform: translateZ(0) scale(1);
            filter: brightness(1);
          }
          42% {
            transform: translateZ(0) scale(1.14);
            filter: brightness(1.12);
          }
          100% {
            transform: translateZ(0) scale(1);
            filter: brightness(1);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .sudoku-board * {
            animation-duration: 0.001ms !important;
            animation-delay: 0ms !important;
          }
        }
        .sudoku-digit-text {
          position: absolute !important;
          top: 50% !important;
          left: 50% !important;
          transform: translate(-50%, -50%) !important;
          line-height: 1 !important;
          margin: 0 !important;
          padding: 0 !important;
          display: block !important;
          white-space: nowrap !important;
        }
      `}</style>
      {/* MINIMALIST PAUSE SCREEN OVERLAY */}
      {isTimerPaused && !boardState.isGameOver && (
        <div
          onClick={() => {
            playClickSound();
            onResumeSession();
          }}
          className={`absolute inset-0 ${darkMode ? "bg-zinc-950/75 text-zinc-100" : "bg-[#FDFBF7]/75 text-stone-900"
            } backdrop-blur-[8px] z-45 flex items-center justify-center cursor-pointer select-none overflow-hidden rounded-[inherit]`}
          style={{ backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
          title={t("resumeGameTitle")}
        >
          <div
            className={`w-20 h-20 sm:w-22 sm:h-22 rounded-full flex items-center justify-center transition-all duration-200 border-none cursor-pointer active:scale-95 group hover:scale-105 ${darkMode
              ? `bg-zinc-900/90 ${pauseButtonTheme} hover:bg-zinc-800`
              : `bg-white/90 ${pauseButtonTheme} hover:bg-white`
              }`}
            style={{
              boxShadow: darkMode ? "0 4px 16px rgba(0, 0, 0, 0.4)" : "0 4px 12px rgba(0, 0, 0, 0.06)",
              backdropFilter: "blur(8px)",
              WebkitBackdropFilter: "blur(8px)"
            }}
          >
            <Play className="w-8 h-8 sm:w-9 sm:h-9 fill-current translate-x-0.5 transition-transform duration-200 group-hover:scale-110" />
          </div>
        </div>
      )}

      {isMoldedBoard
        ? Array.from({ length: 3 }).map((_, boxR) =>
          Array.from({ length: 3 }).map((_, boxC) => (
            <div
              key={`${effectiveVariant}-box-${boxR}-${boxC}`}
              style={{
                backgroundColor: colorTrayTheme.subBoxSeamBg,
                ...(darkMode
                  ? { boxShadow: `inset 0 0 3.5px 0.5px ${colorTrayTheme.trayBg}` }
                  : {}),
              }}
              className={`grid grid-cols-3 grid-rows-3 ${darkMode ? "gap-[2px] sm:gap-[2.5px]" : "gap-[2px]"} p-0 w-full h-full rounded-[6px] sm:rounded-[7px] overflow-visible`}
            >
              {Array.from({ length: 3 }).map((_, subR) =>
                Array.from({ length: 3 }).map((_, subC) =>
                  renderCell(boxR * 3 + subR, boxC * 3 + subC)
                )
              )}
            </div>
          ))
        )
        : Array.from({ length: 9 }).map((_, r) =>
          Array.from({ length: 9 }).map((_, c) => renderCell(r, c))
        )}
    </div>
  );
});

SudokuBoard.displayName = "SudokuBoard";
