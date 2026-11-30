import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createSeededMemoryDeck } from "./cardPacks";
import {
  playCardFlip,
  playFlashWave,
  playMismatch,
  playPairMatch,
  triggerMemoryHaptic,
} from "./memoryAudio";
import {
  clearInProgressMemorySolo,
  clearPendingMemoryRoomSession,
  hasCompletedMemoryDaily,
  recordMemoryRun,
  saveInProgressMemorySolo,
  savePendingMemoryRoomSession,
} from "./memoryStorage";
import type {
  ClassicGridSize,
  FlashSpeedMs,
  FlashTileCount,
  MemoryCategoryId,
  MemoryFlashChipState,
  MemoryMode,
  MemoryPendingRoomSession,
  MemoryRoomConfig,
  MemoryRunStats,
  MemorySavedSoloSession,
  MemoryTileState,
  MemoryWaveBreakdown,
  WavePeekDurationMs,
} from "./memoryTypes";

export interface UseMemoryEngineOptions {
  uid?: string | null;
  mode: MemoryMode;
  gridSize: ClassicGridSize | FlashTileCount;
  categories: readonly MemoryCategoryId[];
  seed: number | string;
  enableTimer?: boolean;
  wavePeekEnabled?: boolean;
  wavePeekDurationMs?: WavePeekDurationMs;
  flashSpeedMs?: FlashSpeedMs;
  timeRushEnabled?: boolean;
  isCompetitive?: boolean;
  multiplayerRoom?: MemoryRoomConfig | null;
  pendingRoomSession?: MemoryPendingRoomSession | null;
  isDaily?: boolean;
  dailyDateKey?: string;
  isPaused?: boolean;
  deferInitialPeek?: boolean;
  resumeSession?: MemorySavedSoloSession | null;
  soundEffects: boolean;
  vibrations: boolean;
  onComplete?: (stats: MemoryRunStats) => void;
}

const MISMATCH_WINDOW_MS = 550;
const FLASH_MISMATCH_WINDOW_MS = 380;

function getWavePeekDurationMs(
  _mode: MemoryMode,
  wavePeekDurationMs: WavePeekDurationMs = 3000
): number {
  return wavePeekDurationMs;
}

function computeFlashMaxPossibleScore(totalPairs: number): number {
  let total = 0;
  for (let streak = 1; streak <= totalPairs; streak += 1) {
    total += Math.round((120 + Math.min(streak - 1, 5) * 30) * 3);
  }
  return total;
}

function getTimeRushInitialSeconds(
  mode: MemoryMode,
  size: ClassicGridSize | FlashTileCount
): number {
  if (mode === "flash") {
    if (size === 10) return 65;
    if (size === 8) return 52;
    return 40;
  }
  if (size === "6x6") return 72;
  if (size === "4x5") return 62;
  return 45;
}

export function getFlashWaveMultiplier(wave: 1 | 2 | 3): {
  pctLabel: string;
  factorLabel: string;
  factor: number;
} {
  if (wave === 1) return { pctLabel: "100%", factorLabel: "3×", factor: 3 };
  if (wave === 2) return { pctLabel: "65%", factorLabel: "2×", factor: 1.95 };
  return { pctLabel: "35%", factorLabel: "1×", factor: 1.05 };
}

export function useMemoryEngine(options: UseMemoryEngineOptions) {
  const {
    uid = null,
    mode,
    gridSize,
    categories,
    seed,
    enableTimer = false,
    wavePeekEnabled,
    wavePeekDurationMs = 3000,
    flashSpeedMs = 2500,
    timeRushEnabled = false,
    isCompetitive = false,
    multiplayerRoom = null,
    pendingRoomSession = null,
    isDaily = false,
    dailyDateKey,
    isPaused = false,
    deferInitialPeek = false,
    resumeSession = null,
    soundEffects,
    vibrations,
    onComplete,
  } = options;

  const isRankedCompetitiveMode = Boolean(isCompetitive || multiplayerRoom);
  const resolvedWavePeekDefault = multiplayerRoom
    ? Boolean(multiplayerRoom.initialWavePeek)
    : wavePeekEnabled !== undefined
      ? wavePeekEnabled
      : !isCompetitive;

  const legacyHardTileCount =
    enableTimer && !isDaily && mode !== "flash" && gridSize === "6x6"
      ? multiplayerRoom
        ? pendingRoomSession?.tiles?.length ?? 0
        : !isRankedCompetitiveMode
          ? resumeSession?.tiles?.length ?? 0
          : 0
      : 0;
  const isLegacySixBySixResume = legacyHardTileCount === 36;
  const isLegacyFourBySevenResume = legacyHardTileCount === 28;

  const initialDeck = useMemo(() => {
    const baseDeck = createSeededMemoryDeck(seed, mode, gridSize, categories);
    if (mode !== "flash" && gridSize === "6x6" && !isLegacySixBySixResume) {
      // Portrait 4×6 Hard Grid (12 pairs / 24 wide cards) while preserving legacy 4×7 (28) & 6×6 (36) resumes
      const targetPairCount = isLegacyFourBySevenResume ? 14 : 12;
      const keptPairIds = new Set<string>();
      for (const tile of baseDeck.tiles) {
        if (keptPairIds.size < targetPairCount) {
          keptPairIds.add(tile.pairId);
        }
        if (keptPairIds.size >= targetPairCount) break;
      }
      const compactTiles = baseDeck.tiles
        .filter((tile) => keptPairIds.has(tile.pairId))
        .map((tile, idx) => ({ ...tile, tileIndex: idx }));
      return {
        ...baseDeck,
        pairCount: targetPairCount,
        tiles: compactTiles,
      };
    }
    return baseDeck;
  }, [seed, mode, gridSize, categories, isLegacySixBySixResume, isLegacyFourBySevenResume]);

  const [tiles, setTiles] = useState<MemoryTileState[]>(() => initialDeck.tiles);
  const [chips, setChips] = useState<MemoryFlashChipState[]>(() => initialDeck.chips);
  const [selectedTileIndices, setSelectedTileIndices] = useState<number[]>([]);
  const [selectedFlashTileIdx, setSelectedFlashTileIdx] = useState<number | null>(null);
  const [selectedFlashChipId, setSelectedFlashChipId] = useState<string | null>(null);
  const [mismatchIndices, setMismatchIndices] = useState<number[]>([]);
  const [mismatchFlashPair, setMismatchFlashPair] = useState<{
    tileIndex: number;
    chipId: string;
  } | null>(null);

  const [moves, setMoves] = useState<number>(0);
  const [matchedPairs, setMatchedPairs] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    timeRushEnabled ? getTimeRushInitialSeconds(mode, gridSize) : 0
  );
  const [lastTimeBonusTick, setLastTimeBonusTick] = useState<number>(0);

  const [isWavePeeking, setIsWavePeeking] = useState<boolean>(false);
  const [wavePeekUsed, setWavePeekUsed] = useState<boolean>(false);
  const [isQuickPeeking, setIsQuickPeeking] = useState<boolean>(false);
  const [quickPeekUsed, setQuickPeekUsed] = useState<boolean>(false);

  const [flashWave, setFlashWave] = useState<1 | 2 | 3>(1);
  const [waveBreakdown, setWaveBreakdown] = useState<MemoryWaveBreakdown>({
    wave1: 0,
    wave2: 0,
    wave3: 0,
  });

  const [isComplete, setIsComplete] = useState<boolean>(false);
  const [isTimeUp, setIsTimeUp] = useState<boolean>(false);
  const [runSummary, setRunSummary] = useState<MemoryRunStats | null>(null);

  // Refs synced synchronously for speed-tap mismatch flush & zero-stale-closure callbacks
  const tilesRef = useRef(tiles);
  tilesRef.current = tiles;
  const chipsRef = useRef(chips);
  chipsRef.current = chips;
  const selectedTileIndicesRef = useRef(selectedTileIndices);
  selectedTileIndicesRef.current = selectedTileIndices;
  const mismatchIndicesRef = useRef(mismatchIndices);
  mismatchIndicesRef.current = mismatchIndices;
  const mismatchFlashPairRef = useRef(mismatchFlashPair);
  mismatchFlashPairRef.current = mismatchFlashPair;
  const movesRef = useRef(moves);
  movesRef.current = moves;
  const matchedPairsRef = useRef(matchedPairs);
  matchedPairsRef.current = matchedPairs;
  const streakRef = useRef(streak);
  streakRef.current = streak;
  const maxStreakRef = useRef(maxStreak);
  maxStreakRef.current = maxStreak;
  const scoreRef = useRef(score);
  scoreRef.current = score;
  const elapsedSecondsRef = useRef(elapsedSeconds);
  elapsedSecondsRef.current = elapsedSeconds;
  const flashWaveRef = useRef(flashWave);
  flashWaveRef.current = flashWave;
  const waveBreakdownRef = useRef(waveBreakdown);
  waveBreakdownRef.current = waveBreakdown;
  const wavePeekUsedRef = useRef(wavePeekUsed);
  wavePeekUsedRef.current = wavePeekUsed;
  const quickPeekUsedRef = useRef(quickPeekUsed);
  quickPeekUsedRef.current = quickPeekUsed;
  const isWavePeekingRef = useRef(isWavePeeking);
  isWavePeekingRef.current = isWavePeeking;
  const isQuickPeekingRef = useRef(isQuickPeeking);
  isQuickPeekingRef.current = isQuickPeeking;
  const isCompleteRef = useRef(isComplete);
  isCompleteRef.current = isComplete;
  const isTimeUpRef = useRef(isTimeUp);
  isTimeUpRef.current = isTimeUp;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const soundEffectsRef = useRef(soundEffects);
  soundEffectsRef.current = soundEffects;
  const deferInitialPeekRef = useRef(Boolean(deferInitialPeek));
  deferInitialPeekRef.current = Boolean(deferInitialPeek);
  const pendingInitialPeekRef = useRef<boolean>(false);

  const mismatchTimerRef = useRef<number | null>(null);
  const peekTimerRef = useRef<number | null>(null);
  const finalizedForRunRef = useRef<boolean>(false);
  const initialDailyLockedRef = useRef<boolean>(false);

  const totalPairs = initialDeck.pairCount;

  const clearPendingTimers = useCallback(() => {
    if (typeof window === "undefined") return;
    if (mismatchTimerRef.current !== null) {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }
    if (peekTimerRef.current !== null) {
      window.clearTimeout(peekTimerRef.current);
      peekTimerRef.current = null;
    }
  }, []);

  const triggerInitialWavePeek = useCallback(
    (shouldPeek: boolean, playSound: boolean) => {
      if (peekTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(peekTimerRef.current);
        peekTimerRef.current = null;
      }
      if (!shouldPeek || typeof window === "undefined") {
        isWavePeekingRef.current = false;
        setIsWavePeeking(false);
        return;
      }
      isWavePeekingRef.current = true;
      setIsWavePeeking(true);
      setWavePeekUsed(true);
      wavePeekUsedRef.current = true;
      if (playSound) {
        playFlashWave(soundEffectsRef.current);
      }
      const durationMs = getWavePeekDurationMs(mode, wavePeekDurationMs);
      peekTimerRef.current = window.setTimeout(() => {
        peekTimerRef.current = null;
        isWavePeekingRef.current = false;
        setIsWavePeeking(false);
      }, durationMs);
    },
    [mode, wavePeekDurationMs]
  );

  const triggerInitialWavePeekRef = useRef(triggerInitialWavePeek);
  triggerInitialWavePeekRef.current = triggerInitialWavePeek;

  // Reset or hydrate board cleanly whenever seed/mode/size/categories/resume change
  useEffect(() => {
    clearPendingTimers();
    finalizedForRunRef.current = false;
    initialDailyLockedRef.current = Boolean(
      isDaily && dailyDateKey && hasCompletedMemoryDaily(uid, dailyDateKey)
    );

    const canHydrateRoomResume = Boolean(
      enableTimer &&
        !isDaily &&
        multiplayerRoom &&
        pendingRoomSession &&
        pendingRoomSession.config?.roomCode === multiplayerRoom.roomCode &&
        String(pendingRoomSession.config.seed) === String(seed) &&
        pendingRoomSession.config.mode === mode &&
        pendingRoomSession.config.gridSize === gridSize &&
        Array.isArray(pendingRoomSession.tiles) &&
        pendingRoomSession.tiles.length === initialDeck.tiles.length
    );

    const canHydrateSoloResume = Boolean(
      enableTimer &&
        !isDaily &&
        !isRankedCompetitiveMode &&
        resumeSession &&
        resumeSession.seed === String(seed) &&
        resumeSession.mode === mode &&
        resumeSession.gridSize === gridSize &&
        Array.isArray(resumeSession.tiles) &&
        resumeSession.tiles.length === initialDeck.tiles.length
    );

    const hydrateSource = canHydrateRoomResume
      ? pendingRoomSession
      : canHydrateSoloResume
        ? resumeSession
        : null;

    if (hydrateSource) {
      setTiles(hydrateSource.tiles);
      tilesRef.current = hydrateSource.tiles;
      setChips(hydrateSource.chips);
      chipsRef.current = hydrateSource.chips;

      setSelectedTileIndices([]);
      selectedTileIndicesRef.current = [];
      setSelectedFlashTileIdx(null);
      setSelectedFlashChipId(null);
      setMismatchIndices([]);
      mismatchIndicesRef.current = [];
      setMismatchFlashPair(null);
      mismatchFlashPairRef.current = null;

      setMoves(hydrateSource.moves);
      movesRef.current = hydrateSource.moves;
      setMatchedPairs(hydrateSource.matchedPairs);
      matchedPairsRef.current = hydrateSource.matchedPairs;
      setStreak(hydrateSource.streak);
      streakRef.current = hydrateSource.streak;
      setMaxStreak(hydrateSource.maxStreak);
      maxStreakRef.current = hydrateSource.maxStreak;
      setScore(hydrateSource.score);
      scoreRef.current = hydrateSource.score;
      setElapsedSeconds(hydrateSource.elapsedSeconds);
      elapsedSecondsRef.current = hydrateSource.elapsedSeconds;
      setRemainingSeconds(hydrateSource.remainingSeconds);

      isQuickPeekingRef.current = false;
      setIsQuickPeeking(false);
      setQuickPeekUsed(
        "quickPeekUsed" in hydrateSource ? Boolean(hydrateSource.quickPeekUsed) : false
      );
      quickPeekUsedRef.current =
        "quickPeekUsed" in hydrateSource ? Boolean(hydrateSource.quickPeekUsed) : false;
      setWavePeekUsed(hydrateSource.wavePeekUsed);
      wavePeekUsedRef.current = hydrateSource.wavePeekUsed;
      setFlashWave(hydrateSource.flashWave);
      flashWaveRef.current = hydrateSource.flashWave;
      setWaveBreakdown(hydrateSource.waveBreakdown);
      waveBreakdownRef.current = hydrateSource.waveBreakdown;
      pendingInitialPeekRef.current = false;
      isWavePeekingRef.current = false;
      setIsWavePeeking(false);
    } else {
      setTiles(initialDeck.tiles);
      tilesRef.current = initialDeck.tiles;
      setChips(initialDeck.chips);
      chipsRef.current = initialDeck.chips;

      setSelectedTileIndices([]);
      selectedTileIndicesRef.current = [];
      setSelectedFlashTileIdx(null);
      setSelectedFlashChipId(null);
      setMismatchIndices([]);
      mismatchIndicesRef.current = [];
      setMismatchFlashPair(null);
      mismatchFlashPairRef.current = null;

      setMoves(0);
      movesRef.current = 0;
      setMatchedPairs(0);
      matchedPairsRef.current = 0;
      setStreak(0);
      streakRef.current = 0;
      setMaxStreak(0);
      maxStreakRef.current = 0;
      setScore(0);
      scoreRef.current = 0;
      setElapsedSeconds(0);
      elapsedSecondsRef.current = 0;
      setRemainingSeconds(
        timeRushEnabled ? getTimeRushInitialSeconds(mode, gridSize) : 0
      );

      isQuickPeekingRef.current = false;
      setIsQuickPeeking(false);
      setQuickPeekUsed(false);
      quickPeekUsedRef.current = false;
      setWavePeekUsed(false);
      wavePeekUsedRef.current = false;
      setFlashWave(1);
      flashWaveRef.current = 1;
      setWaveBreakdown({ wave1: 0, wave2: 0, wave3: 0 });
      waveBreakdownRef.current = { wave1: 0, wave2: 0, wave3: 0 };

      if (enableTimer && resolvedWavePeekDefault) {
        if (deferInitialPeekRef.current) {
          pendingInitialPeekRef.current = true;
          isWavePeekingRef.current = false;
          setIsWavePeeking(false);
        } else {
          pendingInitialPeekRef.current = false;
          triggerInitialWavePeekRef.current(true, false);
        }
      } else {
        pendingInitialPeekRef.current = false;
        isWavePeekingRef.current = false;
        setIsWavePeeking(false);
      }
    }

    setIsComplete(false);
    isCompleteRef.current = false;
    setIsTimeUp(false);
    isTimeUpRef.current = false;
    setRunSummary(null);

    return () => {
      clearPendingTimers();
    };
  }, [
    initialDeck,
    enableTimer,
    resolvedWavePeekDefault,
    wavePeekDurationMs,
    flashSpeedMs,
    timeRushEnabled,
    mode,
    gridSize,
    isDaily,
    dailyDateKey,
    isRankedCompetitiveMode,
    multiplayerRoom,
    pendingRoomSession,
    seed,
    uid,
    resumeSession,
    clearPendingTimers,
  ]);

  // Launch deferred initial Memorize Peek cleanly once How-to-Play closes
  useEffect(() => {
    if (!deferInitialPeek && pendingInitialPeekRef.current && !isComplete) {
      pendingInitialPeekRef.current = false;
      triggerInitialWavePeekRef.current(true, false);
    }
  }, [deferInitialPeek, isComplete]);

  // Persist active in-progress Solo or Multiplayer Room state in isolated UID vault buckets
  useEffect(() => {
    if (
      !enableTimer ||
      isDaily ||
      moves <= 0 ||
      isComplete ||
      isTimeUp
    ) {
      return;
    }

    const normalizedTiles = tiles.map((t) =>
      t.isMatched || t.isMissed ? t : { ...t, isFaceUp: false }
    );

    if (multiplayerRoom) {
      savePendingMemoryRoomSession(uid, {
        config: multiplayerRoom,
        tiles: normalizedTiles,
        chips,
        moves,
        matchedPairs,
        streak,
        maxStreak,
        score,
        elapsedSeconds,
        remainingSeconds,
        flashWave,
        waveBreakdown,
        wavePeekUsed,
        updatedAt: Date.now(),
      });
      return;
    }

    if (isRankedCompetitiveMode) {
      return;
    }

    saveInProgressMemorySolo(uid, {
      mode,
      gridSize,
      categories: [...categories],
      seed: String(seed),
      showLabelsClassic: false,
      wavePeekEnabled: resolvedWavePeekDefault,
      wavePeekDurationMs,
      flashSpeedMs,
      timeRushEnabled,
      tiles: normalizedTiles,
      chips,
      moves,
      matchedPairs,
      streak,
      maxStreak,
      score,
      elapsedSeconds,
      remainingSeconds,
      flashWave,
      waveBreakdown,
      wavePeekUsed,
      quickPeekUsed,
      updatedAt: Date.now(),
    });
  }, [
    uid,
    enableTimer,
    isDaily,
    isRankedCompetitiveMode,
    multiplayerRoom,
    mode,
    gridSize,
    categories,
    seed,
    resolvedWavePeekDefault,
    wavePeekDurationMs,
    flashSpeedMs,
    timeRushEnabled,
    tiles,
    chips,
    moves,
    matchedPairs,
    streak,
    maxStreak,
    score,
    elapsedSeconds,
    remainingSeconds,
    flashWave,
    waveBreakdown,
    wavePeekUsed,
    quickPeekUsed,
    isComplete,
    isTimeUp,
  ]);

  const finalizeRun = useCallback(
    (finalMoves: number, finalMatchedPairs: number, finalScore: number, finalMaxStreak: number, didWin: boolean, nextWaveBreakdown?: MemoryWaveBreakdown) => {
      if (finalizedForRunRef.current || finalMoves <= 0) return;
      finalizedForRunRef.current = true;
      clearPendingTimers();

      if (multiplayerRoom) {
        clearPendingMemoryRoomSession(uid, multiplayerRoom.roomCode);
      } else if (!isDaily && !isRankedCompetitiveMode) {
        clearInProgressMemorySolo(uid);
      }

      const accuracyPct =
        mode === "flash"
          ? finalMoves > 0
            ? Math.min(100, Math.max(0, Math.round((finalMatchedPairs / finalMoves) * 100)))
            : 0
          : finalMoves > 0
            ? Math.min(100, Math.max(0, Math.round((totalPairs / finalMoves) * 100)))
            : 100;

      const flashMissedFinal =
        mode === "flash" ? chipsRef.current.filter((c) => c.isMissed).length : 0;

      const boardPairs: NonNullable<MemoryRunStats["boardPairs"]> = [];
      const seenPairIds = new Set<string>();
      for (const tile of tilesRef.current) {
        if (!tile?.pairId || seenPairIds.has(tile.pairId)) continue;
        seenPairIds.add(tile.pairId);
        boardPairs.push({
          pairId: tile.pairId,
          label: tile.item.label,
          iconKey: tile.item.id,
          accentColor: tile.item.hexLight,
          isSmartPair: mode === "smart" || mode === "flash",
        });
      }

      const baseStats: MemoryRunStats = {
        mode,
        gridSize,
        categories: [...categories],
        moves: finalMoves,
        matchedPairs: finalMatchedPairs,
        totalPairs,
        elapsedSeconds: elapsedSecondsRef.current,
        accuracyPct,
        maxStreak: finalMaxStreak,
        score: finalScore,
        waveBreakdown: mode === "flash" ? (nextWaveBreakdown || waveBreakdownRef.current) : undefined,
        ...(mode === "flash"
          ? {
              flashCorrectCount: finalMatchedPairs,
              flashMissedCount: flashMissedFinal,
              flashTotalCount: totalPairs,
              maxPossibleScore: computeFlashMaxPossibleScore(totalPairs),
            }
          : {}),
        isTimeRush: timeRushEnabled,
        wavePeekUsed: wavePeekUsedRef.current,
        quickPeekUsed: quickPeekUsedRef.current,
        isDaily,
        dailyDateKey,
        isExhibition: initialDailyLockedRef.current || undefined,
        ...(boardPairs.length > 0 ? { boardPairs } : {}),
        ...(multiplayerRoom?.roomCode ? { roomCode: multiplayerRoom.roomCode } : {}),
        completedAt: new Date().toISOString(),
      };

      // Competitive multiplayer runs persist into 50-match recentRuns history without mutating solo bestByMode/bestByConfig
      const { isNewBest, isExhibition } = recordMemoryRun(uid, baseStats, {
        rankedCompetitive: isRankedCompetitiveMode,
      });
      const finalStats: MemoryRunStats = {
        ...baseStats,
        isExhibition: isRankedCompetitiveMode ? false : isExhibition,
        isNewBest: isRankedCompetitiveMode || isExhibition ? false : isNewBest,
      };

      setIsComplete(true);
      isCompleteRef.current = true;
      if (!didWin) {
        setIsTimeUp(true);
        isTimeUpRef.current = true;
      }
      setRunSummary(finalStats);

      if (!didWin) {
        playMismatch(soundEffects);
        triggerMemoryHaptic("mismatch", vibrations);
      }

      onCompleteRef.current?.(finalStats);
    },
    [
      categories,
      clearPendingTimers,
      dailyDateKey,
      gridSize,
      isDaily,
      isRankedCompetitiveMode,
      mode,
      multiplayerRoom,
      soundEffects,
      timeRushEnabled,
      totalPairs,
      uid,
      vibrations,
    ]
  );

  // Active-only ticker (passive preview cards set enableTimer=false)
  useEffect(() => {
    if (
      !enableTimer ||
      isPaused ||
      isWavePeeking ||
      isQuickPeeking ||
      isComplete ||
      isTimeUp ||
      typeof window === "undefined"
    ) {
      return;
    }

    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        elapsedSecondsRef.current = next;
        return next;
      });

      if (timeRushEnabled) {
        setRemainingSeconds((prev) => {
          if (prev <= 1) {
            window.setTimeout(() => {
              if (!isCompleteRef.current && !isTimeUpRef.current) {
                finalizeRun(
                  Math.max(1, movesRef.current),
                  matchedPairsRef.current,
                  scoreRef.current,
                  maxStreakRef.current,
                  false
                );
              }
            }, 0);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [
    enableTimer,
    finalizeRun,
    isComplete,
    isPaused,
    isQuickPeeking,
    isTimeUp,
    isWavePeeking,
    timeRushEnabled,
  ]);

  const flushActiveMismatch = useCallback((): MemoryTileState[] => {
    if (mismatchTimerRef.current !== null && typeof window !== "undefined") {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }

    const pendingIndices = mismatchIndicesRef.current;
    const pendingFlash = mismatchFlashPairRef.current;

    if (pendingIndices.length === 0 && !pendingFlash) {
      return tilesRef.current;
    }

    const hideSet = new Set<number>(pendingIndices);
    if (pendingFlash) {
      hideSet.add(pendingFlash.tileIndex);
    }

    const nextTiles = tilesRef.current.map((t, idx) =>
      hideSet.has(idx) && !t.isMatched && !t.isMissed ? { ...t, isFaceUp: false } : t
    );

    tilesRef.current = nextTiles;
    setTiles(nextTiles);
    setMismatchIndices([]);
    mismatchIndicesRef.current = [];
    setMismatchFlashPair(null);
    mismatchFlashPairRef.current = null;
    setSelectedTileIndices([]);
    selectedTileIndicesRef.current = [];

    return nextTiles;
  }, []);

  const resetUnmatchedFaceUpTiles = useCallback((): MemoryTileState[] => {
    if (mismatchTimerRef.current !== null && typeof window !== "undefined") {
      window.clearTimeout(mismatchTimerRef.current);
      mismatchTimerRef.current = null;
    }

    const nextTiles = tilesRef.current.map((t) =>
      !t.isMatched && !t.isMissed && t.isFaceUp ? { ...t, isFaceUp: false } : t
    );

    tilesRef.current = nextTiles;
    setTiles(nextTiles);
    setMismatchIndices([]);
    mismatchIndicesRef.current = [];
    setMismatchFlashPair(null);
    mismatchFlashPairRef.current = null;
    setSelectedTileIndices([]);
    selectedTileIndicesRef.current = [];

    return nextTiles;
  }, []);

  // Classic & Smart card tap handler (supports speed tap-override during 550ms mismatch window)
  const flipCard = useCallback(
    (tileIndex: number) => {
      if (
        mode === "flash" ||
        !enableTimer ||
        isWavePeeking ||
        isWavePeekingRef.current ||
        isQuickPeeking ||
        isQuickPeekingRef.current ||
        isCompleteRef.current ||
        isTimeUpRef.current ||
        isPaused
      ) {
        return;
      }

      // Immediately flush any active 550ms mismatch before processing this 3rd tap,
      // and defensively normalize any stray unmatched face-up tile when idle.
      let workingTiles =
        mismatchIndicesRef.current.length > 0 ? flushActiveMismatch() : tilesRef.current;
      if (
        selectedTileIndicesRef.current.length === 0 &&
        mismatchIndicesRef.current.length === 0 &&
        workingTiles.some((t) => !t.isMatched && t.isFaceUp)
      ) {
        workingTiles = resetUnmatchedFaceUpTiles();
      }

      const target = workingTiles[tileIndex];
      if (!target || target.isMatched || target.isFaceUp) return;

      const currentlySelected = selectedTileIndicesRef.current;
      if (currentlySelected.includes(tileIndex) || currentlySelected.length >= 2) {
        return;
      }

      const revealedTiles = workingTiles.map((t, idx) =>
        idx === tileIndex ? { ...t, isFaceUp: true } : t
      );
      tilesRef.current = revealedTiles;
      setTiles(revealedTiles);

      if (currentlySelected.length === 0) {
        const nextSel = [tileIndex];
        selectedTileIndicesRef.current = nextSel;
        setSelectedTileIndices(nextSel);
        playCardFlip(soundEffects);
        triggerMemoryHaptic("flip", vibrations);
        return;
      }

      // 2nd card flipped -> evaluate pair
      const firstIndex = currentlySelected[0];
      const firstCard = revealedTiles[firstIndex];
      const nextMoves = movesRef.current + 1;
      movesRef.current = nextMoves;
      setMoves(nextMoves);

      if (firstCard && firstCard.pairId === target.pairId) {
        const matchedTiles = revealedTiles.map((t, idx) =>
          idx === firstIndex || idx === tileIndex
            ? { ...t, isFaceUp: true, isMatched: true }
            : t
        );
        tilesRef.current = matchedTiles;
        setTiles(matchedTiles);
        setSelectedTileIndices([]);
        selectedTileIndicesRef.current = [];

        const nextStreak = streakRef.current + 1;
        const nextMaxStreak = Math.max(maxStreakRef.current, nextStreak);
        streakRef.current = nextStreak;
        maxStreakRef.current = nextMaxStreak;
        setStreak(nextStreak);
        setMaxStreak(nextMaxStreak);

        const modeMultiplier = mode === "smart" ? 1.25 : 1;
        const streakBonus = Math.min(nextStreak - 1, 5) * 35;
        const deltaScore = Math.round((100 + streakBonus) * modeMultiplier);
        const nextScore = scoreRef.current + deltaScore;
        scoreRef.current = nextScore;
        setScore(nextScore);

        const nextMatched = matchedPairsRef.current + 1;
        matchedPairsRef.current = nextMatched;
        setMatchedPairs(nextMatched);

        if (timeRushEnabled) {
          setRemainingSeconds((prev) => prev + 2);
          setLastTimeBonusTick(Date.now());
        }

        if (nextMatched >= totalPairs) {
          playPairMatch(nextStreak, soundEffects);
          triggerMemoryHaptic("flip", vibrations);
          finalizeRun(nextMoves, nextMatched, nextScore, nextMaxStreak, true);
        } else {
          playPairMatch(nextStreak, soundEffects);
          triggerMemoryHaptic(nextStreak >= 3 ? "streak" : "match", vibrations);
        }
      } else {
        // Mismatch window (550ms, skippable cleanly on next tap)
        streakRef.current = 0;
        setStreak(0);
        const badPair = [firstIndex, tileIndex];
        setMismatchIndices(badPair);
        mismatchIndicesRef.current = badPair;
        setSelectedTileIndices(badPair);
        selectedTileIndicesRef.current = badPair;

        playMismatch(soundEffects);
        triggerMemoryHaptic("mismatch", vibrations);

        if (typeof window !== "undefined") {
          mismatchTimerRef.current = window.setTimeout(() => {
            flushActiveMismatch();
          }, MISMATCH_WINDOW_MS);
        }
      }
    },
    [
      enableTimer,
      finalizeRun,
      flushActiveMismatch,
      isPaused,
      isQuickPeeking,
      isWavePeeking,
      mode,
      resetUnmatchedFaceUpTiles,
      soundEffects,
      timeRushEnabled,
      totalPairs,
      vibrations,
    ]
  );

  // Flash Match evaluation helper (shared between tile-first, chip-first, and drag-snap)
  const evaluateFlashAttempt = useCallback(
    (tileIndex: number, chipId: string) => {
      if (
        mode !== "flash" ||
        !enableTimer ||
        isWavePeeking ||
        isWavePeekingRef.current ||
        isQuickPeeking ||
        isQuickPeekingRef.current ||
        isCompleteRef.current ||
        isTimeUpRef.current ||
        isPaused
      ) {
        return;
      }

      const workingTiles = mismatchFlashPairRef.current
        ? flushActiveMismatch()
        : tilesRef.current;

      const targetTile = workingTiles[tileIndex];
      const targetChip = chipsRef.current.find((c) => c.uid === chipId);
      if (
        !targetTile ||
        targetTile.isMatched ||
        targetTile.isMissed ||
        !targetChip ||
        targetChip.isMatched ||
        targetChip.isMissed
      ) {
        return;
      }

      const activeWave = flashWaveRef.current;
      const nextMoves = movesRef.current + 1;
      movesRef.current = nextMoves;
      setMoves(nextMoves);
      setSelectedFlashTileIdx(null);
      setSelectedFlashChipId(null);

      if (targetTile.pairId === targetChip.pairId) {
        const nextTiles = workingTiles.map((t, idx) =>
          idx === tileIndex
            ? { ...t, isFaceUp: true, isMatched: true, matchedWave: activeWave }
            : t
        );
        const nextChips = chipsRef.current.map((c) =>
          c.uid === chipId ? { ...c, isMatched: true, matchedWave: activeWave } : c
        );

        tilesRef.current = nextTiles;
        chipsRef.current = nextChips;
        setTiles(nextTiles);
        setChips(nextChips);

        const nextStreak = streakRef.current + 1;
        const nextMaxStreak = Math.max(maxStreakRef.current, nextStreak);
        streakRef.current = nextStreak;
        maxStreakRef.current = nextMaxStreak;
        setStreak(nextStreak);
        setMaxStreak(nextMaxStreak);

        const waveMult = getFlashWaveMultiplier(activeWave).factor;
        const deltaScore = Math.round((120 + Math.min(nextStreak - 1, 5) * 30) * waveMult);
        const nextScore = scoreRef.current + deltaScore;
        scoreRef.current = nextScore;
        setScore(nextScore);

        const prevBreakdown = waveBreakdownRef.current;
        const nextBreakdown: MemoryWaveBreakdown = {
          wave1: prevBreakdown.wave1 + (activeWave === 1 ? 1 : 0),
          wave2: prevBreakdown.wave2 + (activeWave === 2 ? 1 : 0),
          wave3: prevBreakdown.wave3 + (activeWave === 3 ? 1 : 0),
        };
        waveBreakdownRef.current = nextBreakdown;
        setWaveBreakdown(nextBreakdown);

        const nextMatched = matchedPairsRef.current + 1;
        matchedPairsRef.current = nextMatched;
        setMatchedPairs(nextMatched);

        if (timeRushEnabled) {
          setRemainingSeconds((prev) => prev + 2);
          setLastTimeBonusTick(Date.now());
        }

        const missedSoFar = nextChips.filter((c) => c.isMissed).length;
        if (nextMatched + missedSoFar >= totalPairs) {
          playPairMatch(nextStreak, soundEffects);
          triggerMemoryHaptic("flip", vibrations);
          finalizeRun(nextMoves, nextMatched, nextScore, nextMaxStreak, true, nextBreakdown);
        } else {
          playPairMatch(nextStreak, soundEffects);
          triggerMemoryHaptic(nextStreak >= 3 ? "streak" : "match", vibrations);
        }
      } else {
        // Zero-peek anti-exploit: do NOT reveal tapped wrong tile (tileIndex stays face-down);
        // mark attempted chip as permanently missed and reveal+dim its TRUE card on the board.
        const revealedTrueTiles = workingTiles.map((t) =>
          t.pairId === targetChip.pairId ? { ...t, isFaceUp: true, isMissed: true } : t
        );
        const nextChips = chipsRef.current.map((c) =>
          c.uid === chipId ? { ...c, isMissed: true } : c
        );

        tilesRef.current = revealedTrueTiles;
        chipsRef.current = nextChips;
        setTiles(revealedTrueTiles);
        setChips(nextChips);

        streakRef.current = 0;
        setStreak(0);
        const badFlash = { tileIndex, chipId };
        mismatchFlashPairRef.current = badFlash;
        setMismatchFlashPair(badFlash);

        playMismatch(soundEffects);
        triggerMemoryHaptic("mismatch", vibrations);

        const hasRemainingUnattempted = nextChips.some((c) => !c.isMatched && !c.isMissed);
        const missedCount = nextChips.filter((c) => c.isMissed).length;

        if (typeof window !== "undefined") {
          mismatchTimerRef.current = window.setTimeout(() => {
            flushActiveMismatch();
          }, FLASH_MISMATCH_WINDOW_MS);
        }

        if (!hasRemainingUnattempted || matchedPairsRef.current + missedCount >= totalPairs) {
          finalizeRun(
            nextMoves,
            matchedPairsRef.current,
            scoreRef.current,
            maxStreakRef.current,
            true,
            waveBreakdownRef.current
          );
        }
      }
    },
    [
      enableTimer,
      finalizeRun,
      flushActiveMismatch,
      isPaused,
      isQuickPeeking,
      isWavePeeking,
      mode,
      soundEffects,
      timeRushEnabled,
      totalPairs,
      vibrations,
    ]
  );

  const selectFlashTile = useCallback(
    (tileIndex: number) => {
      if (
        mode !== "flash" ||
        isWavePeeking ||
        isWavePeekingRef.current ||
        isQuickPeeking ||
        isQuickPeekingRef.current ||
        isComplete ||
        isTimeUp ||
        isPaused
      ) {
        return;
      }
      const workingTiles = mismatchFlashPairRef.current
        ? flushActiveMismatch()
        : tilesRef.current;
      const targetTile = workingTiles[tileIndex];
      if (!targetTile || targetTile.isMatched || targetTile.isMissed) return;

      playCardFlip(soundEffects);
      triggerMemoryHaptic("flip", vibrations);

      if (selectedFlashChipId) {
        evaluateFlashAttempt(tileIndex, selectedFlashChipId);
      } else {
        setSelectedFlashTileIdx((prev) => (prev === tileIndex ? null : tileIndex));
      }
    },
    [
      evaluateFlashAttempt,
      flushActiveMismatch,
      isComplete,
      isPaused,
      isQuickPeeking,
      isTimeUp,
      isWavePeeking,
      mode,
      selectedFlashChipId,
      soundEffects,
      vibrations,
    ]
  );

  const selectFlashChip = useCallback(
    (chipId: string) => {
      if (
        mode !== "flash" ||
        isWavePeeking ||
        isWavePeekingRef.current ||
        isQuickPeeking ||
        isQuickPeekingRef.current ||
        isComplete ||
        isTimeUp ||
        isPaused
      ) {
        return;
      }
      const targetChip = chipsRef.current.find((c) => c.uid === chipId);
      if (!targetChip || targetChip.isMatched || targetChip.isMissed) return;

      playCardFlip(soundEffects);
      triggerMemoryHaptic("flip", vibrations);

      if (selectedFlashTileIdx !== null) {
        evaluateFlashAttempt(selectedFlashTileIdx, chipId);
      } else {
        setSelectedFlashChipId((prev) => (prev === chipId ? null : chipId));
      }
    },
    [
      evaluateFlashAttempt,
      isComplete,
      isPaused,
      isQuickPeeking,
      isTimeUp,
      isWavePeeking,
      mode,
      selectedFlashTileIdx,
      soundEffects,
      vibrations,
    ]
  );

  // Trigger Wave 2 (65% / 2x) or Wave 3 (35% / 1x) in Flash Match Mode
  const triggerNextFlashWave = useCallback(() => {
    if (
      mode !== "flash" ||
      !enableTimer ||
      isWavePeeking ||
      isWavePeekingRef.current ||
      isQuickPeeking ||
      isQuickPeekingRef.current ||
      isCompleteRef.current ||
      isTimeUpRef.current ||
      isPaused ||
      flashWaveRef.current >= 3 ||
      typeof window === "undefined"
    ) {
      return;
    }

    if (peekTimerRef.current !== null) {
      window.clearTimeout(peekTimerRef.current);
      peekTimerRef.current = null;
    }
    flushActiveMismatch();
    const nextWave = (flashWaveRef.current + 1) as 2 | 3;
    flashWaveRef.current = nextWave;
    setFlashWave(nextWave);
    setSelectedFlashTileIdx(null);
    setSelectedFlashChipId(null);
    isWavePeekingRef.current = true;
    setIsWavePeeking(true);
    setWavePeekUsed(true);
    wavePeekUsedRef.current = true;
    playFlashWave(soundEffects);

    peekTimerRef.current = window.setTimeout(() => {
      peekTimerRef.current = null;
      isWavePeekingRef.current = false;
      setIsWavePeeking(false);
    }, getWavePeekDurationMs(mode, wavePeekDurationMs));
  }, [
    enableTimer,
    flushActiveMismatch,
    isPaused,
    isQuickPeeking,
    isWavePeeking,
    mode,
    soundEffects,
    wavePeekDurationMs,
  ]);

  // 1x Solo Quick Peek lifeline (strictly disabled in competitive/multiplayer runs)
  const triggerQuickPeek = useCallback(() => {
    if (
      isRankedCompetitiveMode ||
      quickPeekUsedRef.current ||
      !enableTimer ||
      isWavePeeking ||
      isWavePeekingRef.current ||
      isQuickPeeking ||
      isQuickPeekingRef.current ||
      isCompleteRef.current ||
      isTimeUpRef.current ||
      isPaused ||
      typeof window === "undefined"
    ) {
      return;
    }

    if (peekTimerRef.current !== null) {
      window.clearTimeout(peekTimerRef.current);
      peekTimerRef.current = null;
    }
    resetUnmatchedFaceUpTiles();
    setQuickPeekUsed(true);
    quickPeekUsedRef.current = true;
    isQuickPeekingRef.current = true;
    setIsQuickPeeking(true);
    playFlashWave(soundEffects);
    triggerMemoryHaptic("flip", vibrations);

    peekTimerRef.current = window.setTimeout(() => {
      peekTimerRef.current = null;
      resetUnmatchedFaceUpTiles();
      isQuickPeekingRef.current = false;
      setIsQuickPeeking(false);
    }, wavePeekDurationMs);
  }, [
    enableTimer,
    isRankedCompetitiveMode,
    isPaused,
    isQuickPeeking,
    isWavePeeking,
    resetUnmatchedFaceUpTiles,
    soundEffects,
    vibrations,
    wavePeekDurationMs,
  ]);

  const flashTotalCount = totalPairs;
  const flashMissedCount = useMemo(
    () => (mode === "flash" ? chips.filter((c) => c.isMissed).length : 0),
    [chips, mode]
  );
  const flashCorrectCount = mode === "flash" ? matchedPairs : 0;
  const maxPossibleScore = useMemo(
    () => (mode === "flash" ? computeFlashMaxPossibleScore(totalPairs) : 0),
    [mode, totalPairs]
  );

  const optimalAccuracyPct =
    mode === "flash"
      ? moves > 0
        ? Math.min(100, Math.max(0, Math.round((matchedPairs / moves) * 100)))
        : 100
      : moves > 0
        ? Math.min(100, Math.max(0, Math.round((totalPairs / moves) * 100)))
        : 100;

  return {
    tiles,
    chips,
    totalPairs,
    moves,
    matchedPairs,
    flashCorrectCount,
    flashMissedCount,
    flashTotalCount,
    maxPossibleScore,
    streak,
    maxStreak,
    score,
    elapsedSeconds,
    remainingSeconds,
    lastTimeBonusTick,
    accuracyPct: optimalAccuracyPct,
    selectedTileIndices,
    selectedFlashTileIdx,
    selectedFlashChipId,
    mismatchIndices,
    mismatchFlashPair,
    isWavePeeking,
    isQuickPeeking,
    quickPeekUsed,
    canUseQuickPeek:
      !isRankedCompetitiveMode &&
      !quickPeekUsed &&
      !isWavePeeking &&
      !isQuickPeeking &&
      !isComplete &&
      !isTimeUp &&
      enableTimer,
    flashWave,
    waveBreakdown,
    canTriggerNextFlashWave:
      mode === "flash" &&
      flashWave < 3 &&
      !isWavePeeking &&
      !isQuickPeeking &&
      !isComplete &&
      !isTimeUp &&
      enableTimer,
    isComplete,
    isTimeUp,
    runSummary,
    flipCard,
    selectFlashTile,
    selectFlashChip,
    evaluateFlashAttempt,
    triggerNextFlashWave,
    triggerQuickPeek,
  };
}
