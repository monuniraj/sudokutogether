import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  Clock,
  Eye,
  Flame,
  HelpCircle,
  Home,
  RotateCcw,
  Sparkles,
  Target,
  Users,
  Waves,
  X,
} from "lucide-react";
import { getGridColumnsForConfig } from "./cardPacks";
import { playModalCue, triggerMemoryHaptic } from "./memoryAudio";
import {
  fetchMemoryDailyTop20,
  submitMemoryDailyCompletion,
  type MemoryDailyLeaderboardEntry,
} from "./memoryDailyCloud";
import { MemoryDailyLeaderboard } from "./MemoryDailyLeaderboard";
import type { MemoryLaunchConfig } from "./MemoryHomeView";
import { submitMemoryRoomResult } from "./memoryMultiplayer";
import {
  getMostRecentPendingMemoryRoom,
  hasSeenMemoryTutorial,
  markMemoryTutorialSeen,
} from "./memoryStorage";
import { getOrCreateGuestIdentity } from "../../utils/storageEngine";
import type {
  ClassicGridSize,
  FlashTileCount,
  MemoryCardItem,
  MemoryFlashChipState,
  MemoryMode,
  MemoryRoomConfig,
  MemoryRoomStandingEntry,
} from "./memoryTypes";
import { getPastelHaloBackground, MemoryVectorIcon } from "./MemoryVectorIcon";
import { getFlashWaveMultiplier, useMemoryEngine } from "./useMemoryEngine";
import { isEditableEventTarget, useTopmostModalKeyboardLayer } from "../../utils/keyboardControls";
import { useTranslation } from "../../i18n/useTranslation";

export interface MemoryGameScreenProps {
  uid?: string | null;
  config: MemoryLaunchConfig;
  darkMode: boolean;
  soundEffects: boolean;
  vibrations: boolean;
  isCompetitive?: boolean;
  isExternalModalOpen?: boolean;
  playerName?: string;
  roomStandings?: MemoryRoomStandingEntry[];
  onPlayAgain: () => void;
  onBackToMemoryHome: () => void;
  onOpenMultiplayer?: () => void;
  onOpenRoomStandings?: (
    roomCode: string,
    mode: MemoryMode,
    gridSize: ClassicGridSize | FlashTileCount,
    standings: MemoryRoomStandingEntry[]
  ) => void;
  onModalOpenChange?: (isOpen: boolean) => void;
  closeModalRef?: React.MutableRefObject<(() => boolean) | null>;
}

function formatTimerMMSS(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const MemoryGameScreen: React.FC<MemoryGameScreenProps> = ({
  uid = null,
  config,
  darkMode,
  soundEffects,
  vibrations,
  isCompetitive = false,
  isExternalModalOpen = false,
  playerName = "Player",
  roomStandings = [],
  onPlayAgain,
  onBackToMemoryHome,
  onOpenMultiplayer,
  onOpenRoomStandings,
  onModalOpenChange,
  closeModalRef,
}) => {
  const { t } = useTranslation();
  const effectivePlayerName =
    playerName && playerName !== "Player"
      ? playerName
      : getOrCreateGuestIdentity().displayName;
  const [showHowToPlay, setShowHowToPlay] = useState<boolean>(false);
  const [focusedTileIdx, setFocusedTileIdx] = useState<number>(0);
  const [keyboardNavActive, setKeyboardNavActive] = useState<boolean>(false);
  const [hoverDropTileIdx, setHoverDropTileIdx] = useState<number | null>(null);
  const [dragChipState, setDragChipState] = useState<{
    chip: MemoryFlashChipState;
    x: number;
    y: number;
  } | null>(null);
  const [roomSubmissionState, setRoomSubmissionState] = useState<{
    submitting: boolean;
    savedBetterScore: boolean;
    previousBestScore: number | null;
    standings: MemoryRoomStandingEntry[];
  } | null>(null);
  const [dailyLeaderboard, setDailyLeaderboard] = useState<MemoryDailyLeaderboardEntry[]>([]);
  const [dailyLeaderboardLoading, setDailyLeaderboardLoading] = useState<boolean>(false);

  const howToModalRef = useRef<HTMLDivElement | null>(null);
  const summaryModalRef = useRef<HTMLDivElement | null>(null);
  const flashTileRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const submittedRoomRunKeyRef = useRef<string | null>(null);
  const submittedDailyRunKeyRef = useRef<string | null>(null);

  const activeRoom: MemoryRoomConfig | null = config.multiplayerRoom ?? null;
  const isRankedCompetitiveMode = Boolean(isCompetitive || activeRoom);
  const hasPendingMemoryRoom = useMemo(
    () => Boolean(activeRoom || getMostRecentPendingMemoryRoom(uid)),
    [activeRoom, uid]
  );

  const engine = useMemoryEngine({
    uid,
    mode: config.mode,
    gridSize: config.gridSize,
    categories: config.categories,
    seed: config.seed,
    enableTimer: true,
    wavePeekEnabled: activeRoom
      ? Boolean(activeRoom.initialWavePeek)
      : config.wavePeekEnabled,
    timeRushEnabled: activeRoom
      ? Boolean(activeRoom.timeRush)
      : config.timeRushEnabled,
    isCompetitive: isRankedCompetitiveMode,
    multiplayerRoom: activeRoom,
    pendingRoomSession: config.pendingRoomSession,
    isDaily: config.isDaily,
    dailyDateKey: config.dailyDateKey,
    isPaused: showHowToPlay || isExternalModalOpen,
    resumeSession: config.resumeSession,
    soundEffects,
    vibrations,
  });

  // First-time tutorial auto-open (cleared only when Memory Sync scoped progress is reset)
  useEffect(() => {
    if (isExternalModalOpen || engine.isComplete || hasSeenMemoryTutorial(uid)) {
      return;
    }
    const timer = window.setTimeout(() => {
      if (!hasSeenMemoryTutorial(uid)) {
        setShowHowToPlay(true);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [uid, isExternalModalOpen, engine.isComplete]);

  const dismissHowToPlay = useCallback(() => {
    markMemoryTutorialSeen(uid);
    setShowHowToPlay(false);
    playModalCue(false, soundEffects);
  }, [uid, soundEffects]);

  // Reset room submission tracker whenever room or seed changes
  useEffect(() => {
    submittedRoomRunKeyRef.current = null;
    setRoomSubmissionState(null);
  }, [activeRoom?.roomCode, config.seed]);

  // Deferred 300ms multiplayer score submission so 60fps victory wave never drops frames
  useEffect(() => {
    if (!activeRoom || !engine.isComplete || !engine.runSummary || typeof window === "undefined") {
      return;
    }
    const runKey = `${activeRoom.roomCode}:${String(config.seed)}:${engine.runSummary.completedAt}`;
    if (submittedRoomRunKeyRef.current === runKey) return;
    submittedRoomRunKeyRef.current = runKey;

    const summary = engine.runSummary;
    setRoomSubmissionState((prev) => ({
      submitting: true,
      savedBetterScore: prev?.savedBetterScore ?? true,
      previousBestScore: prev?.previousBestScore ?? null,
      standings: prev?.standings ?? [],
    }));

    const submitTimer = window.setTimeout(() => {
      void submitMemoryRoomResult(activeRoom.roomCode, {
        score: summary.score,
        moves: summary.moves,
        elapsedSeconds: summary.elapsedSeconds,
        accuracyPct: summary.accuracyPct,
        maxStreak: summary.maxStreak,
        completed: summary.matchedPairs >= summary.totalPairs && !engine.isTimeUp,
        authUid: uid || "",
        guestId: uid || undefined,
        name: effectivePlayerName,
      }).then((res) => {
        setRoomSubmissionState({
          submitting: false,
          savedBetterScore: res.savedBetterScore,
          previousBestScore: res.previousBestScore,
          standings: res.standings,
        });
      });
    }, 300);

    return () => window.clearTimeout(submitTimer);
  }, [
    activeRoom?.roomCode,
    config.seed,
    engine.isComplete,
    engine.isTimeUp,
    engine.runSummary,
    playerName,
    effectivePlayerName,
    uid,
  ]);

  // Reset daily cloud submission state when daily date or seed changes
  useEffect(() => {
    submittedDailyRunKeyRef.current = null;
    setDailyLeaderboard([]);
    setDailyLeaderboardLoading(false);
  }, [config.isDaily, config.dailyDateKey, config.seed]);

  // Deferred 300ms write-once Daily Challenge cloud sync + Global Top 20 fetch
  useEffect(() => {
    if (
      !config.isDaily ||
      !config.dailyDateKey ||
      activeRoom ||
      !engine.isComplete ||
      !engine.runSummary ||
      typeof window === "undefined"
    ) {
      return;
    }

    const summary = engine.runSummary;
    const dateKey = config.dailyDateKey;
    const runKey = `${dateKey}:${summary.completedAt}`;
    if (submittedDailyRunKeyRef.current === runKey) return;

    let cancelled = false;
    setDailyLeaderboardLoading(true);

    const dailyTimer = window.setTimeout(() => {
      if (cancelled || submittedDailyRunKeyRef.current === runKey) return;
      submittedDailyRunKeyRef.current = runKey;

      if (summary.isExhibition) {
        void fetchMemoryDailyTop20(dateKey).then((entries) => {
          if (cancelled) return;
          setDailyLeaderboard(entries);
          setDailyLeaderboardLoading(false);
        });
        return;
      }

      const guestIdentity = getOrCreateGuestIdentity();
      const resolvedName =
        effectivePlayerName && effectivePlayerName !== "Player"
          ? effectivePlayerName
          : guestIdentity.displayName;

      void submitMemoryDailyCompletion(dateKey, {
        guestId: uid || guestIdentity.id,
        name: resolvedName,
        score: summary.score,
        moves: summary.moves,
        elapsedSeconds: summary.elapsedSeconds,
        accuracyPct: summary.accuracyPct,
        maxStreak: summary.maxStreak,
        completedAt: summary.completedAt,
      }).then((res) => {
        if (cancelled) return;
        setDailyLeaderboard(res.entries);
        setDailyLeaderboardLoading(false);
      });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(dailyTimer);
    };
  }, [
    activeRoom,
    config.dailyDateKey,
    config.isDaily,
    engine.isComplete,
    engine.runSummary,
    playerName,
    effectivePlayerName,
    uid,
  ]);

  useEffect(() => {
    onModalOpenChange?.(showHowToPlay || engine.isComplete);
  }, [showHowToPlay, engine.isComplete, onModalOpenChange]);

  useEffect(() => {
    if (!closeModalRef) return;
    closeModalRef.current = () => {
      if (showHowToPlay) {
        dismissHowToPlay();
        return true;
      }
      return false;
    };
    return () => {
      if (closeModalRef) closeModalRef.current = null;
    };
  }, [closeModalRef, showHowToPlay, dismissHowToPlay]);

  useTopmostModalKeyboardLayer(showHowToPlay, {
    id: "memory-how-to-play-modal",
    priority: 46,
    containerRef: howToModalRef,
    onEscape: () => {
      dismissHowToPlay();
    },
    onBackspace: () => {
      dismissHowToPlay();
    },
  });

  useTopmostModalKeyboardLayer(engine.isComplete, {
    id: "memory-run-summary-modal",
    priority: 45,
    containerRef: summaryModalRef,
    onEscape: onBackToMemoryHome,
    onBackspace: onBackToMemoryHome,
  });

  const cols = useMemo(
    () => getGridColumnsForConfig(config.mode, config.gridSize),
    [config.mode, config.gridSize]
  );

  // Day-1 Web Keyboard Shortcuts: Arrow grid nav, Enter/Space flip, 1-9/0 Flash Match, P Quick Peek
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e.target) || isExternalModalOpen || showHowToPlay) {
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === "?" || e.key.toLowerCase() === "h") {
        e.preventDefault();
        setShowHowToPlay((prev) => {
          const next = !prev;
          playModalCue(next, soundEffects);
          return next;
        });
        return;
      }

      if (engine.isComplete) return;

      if (e.key.toLowerCase() === "p") {
        e.preventDefault();
        engine.triggerQuickPeek();
        return;
      }

      // 1-9 / 0 quick tile selection in Flash Match (1..10)
      if (config.mode === "flash") {
        let slotNum: number | null = null;
        if (e.key >= "1" && e.key <= "9") slotNum = Number(e.key);
        else if (e.key === "0") slotNum = 10;
        else if (e.code?.startsWith("Numpad")) {
          const d = e.code.slice(6);
          if (d >= "1" && d <= "9") slotNum = Number(d);
          else if (d === "0") slotNum = 10;
        }
        if (slotNum !== null && slotNum <= engine.tiles.length) {
          e.preventDefault();
          const idx = slotNum - 1;
          setFocusedTileIdx(idx);
          setKeyboardNavActive(true);
          engine.selectFlashTile(idx);
          return;
        }
      }

      const totalTiles = engine.tiles.length;
      if (totalTiles === 0) return;

      if (
        e.key === "ArrowRight" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowUp"
      ) {
        e.preventDefault();
        setKeyboardNavActive(true);
        setFocusedTileIdx((prev) => {
          if (e.key === "ArrowRight") return (prev + 1) % totalTiles;
          if (e.key === "ArrowLeft") return (prev - 1 + totalTiles) % totalTiles;
          if (e.key === "ArrowDown") {
            return prev + cols < totalTiles ? prev + cols : prev % cols;
          }
          const up = prev - cols;
          if (up >= 0) return up;
          const col = prev % cols;
          const lastRowStart = Math.floor((totalTiles - 1) / cols) * cols;
          return lastRowStart + col < totalTiles
            ? lastRowStart + col
            : Math.max(0, lastRowStart - cols + col);
        });
        return;
      }

      if (e.key === "Enter" || e.key === " ") {
        const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
        if (activeTag === "BUTTON" && !keyboardNavActive) return;
        e.preventDefault();
        setKeyboardNavActive(true);
        if (config.mode === "flash") {
          engine.selectFlashTile(focusedTileIdx);
        } else {
          engine.flipCard(focusedTileIdx);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    cols,
    config.mode,
    engine,
    focusedTileIdx,
    isExternalModalOpen,
    keyboardNavActive,
    showHowToPlay,
    soundEffects,
  ]);

  // Pointer drag-snap for Flash Match chips onto top tiles
  useEffect(() => {
    if (!dragChipState || typeof window === "undefined") return;

    const findTileAtPoint = (clientX: number, clientY: number): number | null => {
      for (const idxStr of Object.keys(flashTileRefs.current)) {
        const el = flashTileRefs.current[Number(idxStr)];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom
        ) {
          return Number(idxStr);
        }
      }
      return null;
    };

    const handleMove = (ev: PointerEvent) => {
      setDragChipState((prev) => (prev ? { ...prev, x: ev.clientX, y: ev.clientY } : null));
      const hitIdx = findTileAtPoint(ev.clientX, ev.clientY);
      setHoverDropTileIdx(hitIdx);
    };

    const handleUp = (ev: PointerEvent) => {
      const hitIdx = findTileAtPoint(ev.clientX, ev.clientY);
      const chip = dragChipState.chip;
      setDragChipState(null);
      setHoverDropTileIdx(null);
      if (hitIdx !== null) {
        engine.evaluateFlashAttempt(hitIdx, chip.uid);
      }
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, [dragChipState, engine]);

  const [showPlusTwoPulse, setShowPlusTwoPulse] = useState<boolean>(false);
  useEffect(() => {
    if (!engine.lastTimeBonusTick) return;
    setShowPlusTwoPulse(true);
    const id = window.setTimeout(() => setShowPlusTwoPulse(false), 750);
    return () => window.clearTimeout(id);
  }, [engine.lastTimeBonusTick]);

  const displayedTimeSec = config.timeRushEnabled
    ? engine.remainingSeconds
    : engine.elapsedSeconds;

  const waveMeta = getFlashWaveMultiplier(engine.flashWave);
  const isDenseGrid = config.mode !== "flash" && config.gridSize === "6x6";

  const hudCardCls = darkMode
    ? "bg-[#1D192B] text-slate-100 shadow-[0_6px_18px_rgba(0,0,0,0.34)]"
    : "bg-white/95 text-[#241B35] shadow-[0_6px_18px_rgba(124,58,237,0.07)]";

  const renderTileFace = (item: MemoryCardItem, kind: "icon" | "label" | "flash-slot") => {
    const accentHex = darkMode ? item.hexDark : item.hexLight;

    if (kind === "label") {
      return (
        <div className="relative w-full h-full px-1.5 pb-[14%] flex flex-col items-center justify-center">
          <span
            style={{
              fontSize: isDenseGrid
                ? "clamp(9.5px, 2.35vw, 12px)"
                : "clamp(11px, 3.2vw, 15px)",
            }}
            className={`font-semibold tracking-tight text-center leading-[1.12] max-w-full break-words select-none ${
              darkMode ? "text-slate-100" : "text-[#1E1633]"
            }`}
          >
            {item.label}
          </span>
          <span
            aria-hidden="true"
            className="absolute bottom-[12%] left-1/2 -translate-x-1/2 w-[48%] h-[3px] rounded-full opacity-90"
            style={{ backgroundColor: accentHex }}
          />
        </div>
      );
    }

    const haloBg = getPastelHaloBackground(accentHex, 0.18);

    return (
      <div className="w-full h-full flex items-center justify-center">
        <div
          className="w-[79%] h-[79%] rounded-[22%] flex flex-col items-center justify-center"
          style={{ backgroundColor: haloBg }}
        >
          <MemoryVectorIcon
            item={item}
            darkMode={darkMode}
            className={
              config.mode === "classic" && config.showLabelsClassic
                ? "w-[70%] h-[70%]"
                : "w-[78%] h-[78%]"
            }
          />
          {config.mode === "classic" && config.showLabelsClassic && (
            <span
              className={`font-semibold leading-none truncate max-w-[90%] mt-0.5 ${
                isDenseGrid ? "text-[8.5px]" : "text-[9.5px]"
              }`}
              style={{ color: accentHex }}
            >
              {item.label}
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <main
      id="memory-game-screen"
      onPointerDown={() => {
        if (keyboardNavActive) setKeyboardNavActive(false);
      }}
      className={`flex-1 min-h-0 h-full w-full overflow-y-auto overscroll-y-contain flex flex-col items-center px-3 sm:px-5 pt-[calc(70px+env(safe-area-inset-top,0px))] pb-[max(16px,env(safe-area-inset-bottom,0px))] select-none transition-colors duration-300 ${
        darkMode ? "bg-[#13111C] text-slate-100" : "bg-[#F7F5FC] text-[#241B35]"
      }`}
    >
      <div className="w-full max-w-[440px] flex-1 flex flex-col items-center justify-center gap-3 py-2">
        {/* Centered HUD Muscle-Memory: [ MOVES ]  [ 👥 ] [ ? ] [ 👁 ]  [ ⏱ TIMER ] */}
        <div className="w-full grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
          {/* Left: MOVES */}
          <div
            id="memory-moves-card"
            className={`min-w-0 h-[48px] px-2.5 rounded-2xl border-0 flex flex-col items-center justify-center ${hudCardCls}`}
          >
            <span className="text-[9.5px] leading-none font-semibold tracking-[0.10em] uppercase opacity-55">
              {t("memory_moves_label")}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[16px] sm:text-[18px] leading-tight font-extrabold tabular-nums">
                {engine.moves}
              </span>
              {engine.streak >= 2 && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[9px] font-black leading-none ${
                    darkMode
                      ? "bg-[#A78BFA]/25 text-[#DDD6FE]"
                      : "bg-[#EFEAFF] text-[#6D28D9]"
                  }`}
                >
                  {engine.streak}×
                </span>
              )}
            </div>
          </div>

          {/* Center Dock: [ 👥 ] [ ? ] (+ Quick Peek lifeline when eligible) */}
          <div
            id="memory-action-bar"
            className={`h-[48px] px-1.5 rounded-2xl border-0 flex items-center gap-1 ${hudCardCls}`}
          >
            <button
              id="memory-hud-multiplayer-btn"
              type="button"
              aria-label="Multiplayer"
              title="Multiplayer"
              onClick={() => onOpenMultiplayer?.()}
              className={`relative w-9 h-9 rounded-xl border-0 flex items-center justify-center cursor-pointer transition-all active:scale-90 ${
                darkMode
                  ? "text-slate-200 hover:bg-white/10"
                  : "text-[#4C3D6B] hover:bg-[#EFEAFF]"
              }`}
            >
              <Users className="w-4 h-4" />
              {hasPendingMemoryRoom && (
                <span
                  id="memory-hud-multiplayer-pending-dot"
                  aria-hidden="true"
                  className="absolute top-1 right-1 translate-x-0.5 -translate-y-0.5 inline-flex h-2 w-2 items-center justify-center"
                >
                  <span
                    className={`absolute inset-0 rounded-full animate-ping motion-reduce:animate-none ${
                      darkMode ? "bg-[#A78BFA]/55" : "bg-[#7C3AED]/55"
                    }`}
                  />
                  <span
                    className={`relative h-1.5 w-1.5 rounded-full ${
                      darkMode ? "bg-[#A78BFA]" : "bg-[#7C3AED]"
                    }`}
                  />
                </span>
              )}
            </button>

            <button
              id="memory-hud-help-btn"
              type="button"
              aria-label="How to Play"
              title="How to Play"
              onClick={() => {
                markMemoryTutorialSeen(uid);
                playModalCue(true, soundEffects);
                setShowHowToPlay(true);
              }}
              className={`w-9 h-9 rounded-xl border-0 flex items-center justify-center cursor-pointer transition-all active:scale-90 ${
                darkMode
                  ? "text-slate-200 hover:bg-white/10"
                  : "text-[#4C3D6B] hover:bg-[#EFEAFF]"
              }`}
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {!isRankedCompetitiveMode && (
              <button
                id="memory-hud-quick-peek-btn"
                type="button"
                aria-label={`${t("memory_quick_peek")} (P)`}
                title={engine.quickPeekUsed ? t("memory_quick_peek_used") : `${t("memory_quick_peek")} (P)`}
                disabled={!engine.canUseQuickPeek}
                onClick={engine.triggerQuickPeek}
                className={`relative w-9 h-9 rounded-xl border-0 flex items-center justify-center transition-all ${
                  engine.canUseQuickPeek
                    ? darkMode
                      ? "text-[#C4B5FD] hover:bg-[#A78BFA]/20 cursor-pointer active:scale-90"
                      : "text-[#6D28D9] hover:bg-[#EFEAFF] cursor-pointer active:scale-90"
                    : "opacity-35 cursor-not-allowed"
                }`}
              >
                <Eye className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Right: TIMER */}
          <div
            id="memory-timer-card"
            className={`relative min-w-0 h-[48px] px-2.5 rounded-2xl border-0 flex flex-col items-center justify-center transition-colors ${
              config.timeRushEnabled && displayedTimeSec <= 10 && !engine.isComplete
                ? darkMode
                  ? "bg-rose-950/75 text-rose-200 ring-2 ring-rose-400/50"
                  : "bg-rose-100 text-rose-800 ring-2 ring-rose-400/60"
                : hudCardCls
            }`}
          >
            <span className="text-[9.5px] leading-none font-semibold tracking-[0.10em] uppercase opacity-55">
              {config.timeRushEnabled ? t("memory_rush_short") : t("memory_timer_label")}
            </span>
            <span className="mt-0.5 text-[16px] sm:text-[18px] leading-tight font-extrabold tabular-nums">
              {formatTimerMMSS(displayedTimeSec)}
            </span>
            {showPlusTwoPulse && (
              <span
                className={`pointer-events-none absolute -top-2.5 right-1 px-1.5 py-0.5 rounded-full text-[10px] font-black shadow-sm ${
                  darkMode ? "bg-emerald-400 text-slate-950" : "bg-emerald-500 text-white"
                }`}
              >
                +2s
              </span>
            )}
          </div>
        </div>

        {/* Status / Wave Strip */}
        <div className="w-full flex items-center justify-between gap-2 px-1 min-h-[28px]">
          <div className="flex items-center gap-2">
            {engine.isWavePeeking ? (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${
                  darkMode ? "bg-[#A78BFA]/20 text-[#DDD6FE]" : "bg-[#EFEAFF] text-[#6D28D9]"
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                {t("memory_memorize_positions")}
              </span>
            ) : engine.isQuickPeeking ? (
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${
                  darkMode ? "bg-amber-500/20 text-amber-200" : "bg-amber-100 text-amber-800"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                {t("memory_quick_peek_active")}
              </span>
            ) : (
              <span
                className={`text-xs font-semibold tabular-nums ${
                  darkMode ? "text-slate-400" : "text-[#6B5B8A]"
                }`}
              >
                {t("memory_pairs_count", { count: `${engine.matchedPairs}/${engine.totalPairs}` })} ·{" "}
                <strong className={darkMode ? "text-[#C4B5FD]" : "text-[#6D28D9]"}>
                  {engine.score.toLocaleString()} pts
                </strong>
              </span>
            )}
          </div>

          {config.mode === "flash" && (
            <div className="flex items-center gap-1.5">
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                  darkMode ? "bg-[#252038] text-[#DDD6FE]" : "bg-[#EFEAFF] text-[#5B21B6]"
                }`}
              >
                {t("memory_wave_status", { wave: engine.flashWave, factor: waveMeta.factorLabel, pct: waveMeta.pctLabel })}
              </span>
              {engine.canTriggerNextFlashWave && (
                <button
                  id="memory-flash-next-wave-btn"
                  type="button"
                  onClick={engine.triggerNextFlashWave}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border-0 text-[11px] font-bold cursor-pointer transition-transform active:scale-95 ${
                    darkMode
                      ? "bg-[#A78BFA] text-[#13111C]"
                      : "bg-[#7C3AED] text-white"
                  }`}
                >
                  <Waves className="w-3 h-3" />
                  <span>{t("memory_peek_wave_btn", { wave: engine.flashWave + 1 })}</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Main Card Grid */}
        <section
          aria-label="Memory Sync Board"
          className={`w-full p-2.5 sm:p-3.5 rounded-3xl border-0 ${
            darkMode
              ? "bg-[#1B1728] shadow-[0_14px_34px_rgba(0,0,0,0.42)]"
              : "bg-[#EDE8FA]/90 shadow-[0_14px_34px_rgba(124,58,237,0.08)]"
          }`}
        >
          <div
            className="w-full grid gap-2 sm:gap-2.5"
            style={{
              gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
            }}
          >
            {engine.tiles.map((tile, idx) => {
              const isSelectedClassic =
                config.mode !== "flash" && engine.selectedTileIndices.includes(idx);
              const isSelectedFlash =
                config.mode === "flash" && engine.selectedFlashTileIdx === idx;
              const isMismatch =
                (config.mode !== "flash" && engine.mismatchIndices.includes(idx)) ||
                (config.mode === "flash" && engine.mismatchFlashPair?.tileIndex === idx);
              const isDropHovered = hoverDropTileIdx === idx && !tile.isMatched;

              const isShown =
                tile.isFaceUp ||
                tile.isMatched ||
                ((engine.isWavePeeking || engine.isQuickPeeking) && !tile.isMatched);

              const isFocused = keyboardNavActive && focusedTileIdx === idx;

              return (
                <button
                  key={tile.uid}
                  ref={(el) => {
                    flashTileRefs.current[idx] = el;
                  }}
                  id={`memory-tile-${idx}`}
                  type="button"
                  aria-label={
                    config.mode === "flash"
                      ? `Tile ${tile.slotNumber}`
                      : `Memory card ${idx + 1}`
                  }
                  disabled={tile.isMatched}
                  onClick={() => {
                    setFocusedTileIdx(idx);
                    if (config.mode === "flash") {
                      engine.selectFlashTile(idx);
                    } else {
                      engine.flipCard(idx);
                    }
                  }}
                  style={{ perspective: "900px" }}
                  className={`relative w-full aspect-square bg-transparent border-0 p-0 cursor-pointer disabled:cursor-default focus:outline-none ${
                    isFocused
                      ? darkMode
                        ? "ring-2 ring-[#A78BFA] rounded-[24%]"
                        : "ring-2 ring-[#7C3AED] rounded-[24%]"
                      : ""
                  }`}
                >
                  <div
                    className="w-full h-full relative"
                    style={{
                      transformStyle: "preserve-3d",
                      transition: "transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1)",
                      transform: isShown
                        ? `rotateY(180deg) scale(${isSelectedClassic || isSelectedFlash ? 1.04 : 1})`
                        : `rotateY(0deg) scale(${isSelectedFlash || isDropHovered ? 1.04 : 1})`,
                    }}
                  >
                    {/* Back Face: Silk-Matte Porcelain + Crisp Rounded Question Mark */}
                    <div
                      style={{ backfaceVisibility: "hidden" }}
                      className={`absolute inset-0 rounded-[24%] flex flex-col items-center justify-center transition-all ${
                        isDropHovered || isSelectedFlash
                          ? darkMode
                            ? "bg-[#31284F] ring-2 ring-[#A78BFA] shadow-[0_8px_18px_rgba(167,139,250,0.28)]"
                            : "bg-[#E2D8FD] ring-2 ring-[#7C3AED] shadow-[0_8px_18px_rgba(124,58,237,0.2)]"
                          : darkMode
                            ? "bg-[#26203A] hover:bg-[#2D2645] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_4px_12px_rgba(0,0,0,0.34)]"
                            : "bg-[#F9F7FE] hover:bg-white shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_rgba(124,58,237,0.08)]"
                      }`}
                    >
                      <svg
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                        className={`${
                          isDenseGrid ? "w-5 h-5" : "w-6 h-6 sm:w-7 sm:h-7"
                        } ${
                          darkMode ? "text-[#A78BFA]/55" : "text-[#7C3AED]/45"
                        }`}
                        fill="none"
                      >
                        <path
                          d="M9.4 9.2a2.7 2.7 0 0 1 5.15 1.1c0 1.65-2.55 2.15-2.55 3.6"
                          stroke="currentColor"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                        <circle cx="12" cy="17.6" r="1.35" fill="currentColor" />
                      </svg>
                      {config.mode === "flash" && tile.slotNumber !== undefined && (
                        <span
                          className={`mt-0.5 text-[11px] sm:text-xs font-black tabular-nums ${
                            darkMode ? "text-[#C4B5FD]" : "text-[#6D28D9]"
                          }`}
                        >
                          {tile.slotNumber}
                        </span>
                      )}
                    </div>

                    {/* Front Face: Silk-Matte Reveal */}
                    <div
                      style={{
                        backfaceVisibility: "hidden",
                        transform: "rotateY(180deg)",
                      }}
                      className={`absolute inset-0 rounded-[24%] flex items-center justify-center transition-all ${
                        tile.isMatched
                          ? darkMode
                            ? "bg-[#1F2C2B] ring-2 ring-emerald-400/55 shadow-[0_4px_14px_rgba(16,185,129,0.16)]"
                            : "bg-emerald-50/95 ring-2 ring-emerald-400/60 shadow-[0_4px_14px_rgba(16,185,129,0.12)]"
                          : isMismatch
                            ? darkMode
                              ? "bg-[#3A1E2A] ring-2 ring-rose-400/70"
                              : "bg-rose-50 ring-2 ring-rose-400/75"
                            : darkMode
                              ? "bg-[#221D34] shadow-[0_6px_16px_rgba(0,0,0,0.38)]"
                              : "bg-white shadow-[0_6px_16px_rgba(124,58,237,0.1)]"
                      }`}
                    >
                      {renderTileFace(tile.item, tile.kind)}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Flash Match Bottom Draggable & Tappable Pastel Word Chips */}
        {config.mode === "flash" && (
          <section
            aria-label="Flash Match Word Chips"
            className={`w-full p-3 rounded-3xl border-0 flex flex-wrap items-center justify-center gap-2 ${
              darkMode
                ? "bg-[#1B1728] shadow-[0_8px_24px_rgba(0,0,0,0.34)]"
                : "bg-white/95 shadow-[0_8px_24px_rgba(124,58,237,0.06)]"
            }`}
          >
            {engine.chips.map((chip) => {
              const isSelected = engine.selectedFlashChipId === chip.uid;
              return (
                <button
                  key={chip.uid}
                  id={`memory-flash-chip-${chip.pairId}`}
                  type="button"
                  disabled={chip.isMatched}
                  onClick={() => engine.selectFlashChip(chip.uid)}
                  onPointerDown={(ev) => {
                    if (chip.isMatched || engine.isComplete || engine.isWavePeeking) return;
                    if (ev.pointerType === "mouse" && ev.button !== 0) return;
                    setDragChipState({ chip, x: ev.clientX, y: ev.clientY });
                  }}
                  style={{ touchAction: "none" }}
                  className={`px-3 py-2 rounded-2xl border-0 text-xs font-extrabold transition-all select-none ${
                    chip.isMatched
                      ? darkMode
                        ? "bg-emerald-500/15 text-emerald-300/60 line-through opacity-50 cursor-default"
                        : "bg-emerald-100/70 text-emerald-800/60 line-through opacity-55 cursor-default"
                      : isSelected
                        ? darkMode
                          ? "bg-[#A78BFA] text-[#13111C] scale-[1.04] shadow-[0_6px_16px_rgba(167,139,250,0.32)] cursor-pointer"
                          : "bg-[#7C3AED] text-white scale-[1.04] shadow-[0_6px_16px_rgba(124,58,237,0.28)] cursor-pointer"
                        : darkMode
                          ? "bg-[#2A233F] text-[#DDD6FE] hover:bg-[#332B4C] cursor-grab active:cursor-grabbing"
                          : "bg-[#EFEAFF] text-[#5B21B6] hover:bg-[#E5DCFE] cursor-grab active:cursor-grabbing"
                  }`}
                >
                  {chip.item.label}
                </button>
              );
            })}
          </section>
        )}

        {/* Dragging Chip Ghost Overlay */}
        {dragChipState && (
          <div
            aria-hidden="true"
            style={{
              position: "fixed",
              left: dragChipState.x,
              top: dragChipState.y - 24,
              transform: "translate(-50%, -50%) scale(1.08)",
              zIndex: 10050,
            }}
            className={`pointer-events-none px-3.5 py-2 rounded-2xl border-0 text-xs font-black shadow-xl ${
              darkMode ? "bg-[#A78BFA] text-[#13111C]" : "bg-[#7C3AED] text-white"
            }`}
          >
            {dragChipState.chip.item.label}
          </div>
        )}
      </div>

      {/* Inline How-to-Play Modal (?) */}
      {showHowToPlay && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4">
          <div
            className="absolute inset-0"
            onClick={dismissHowToPlay}
          />
          <div
            ref={howToModalRef}
            role="dialog"
            aria-modal="true"
            aria-label="How to Play Memory Sync"
            className={`relative z-10 w-full max-w-sm rounded-3xl border-0 p-5 flex flex-col gap-3.5 max-h-[85dvh] overflow-y-auto ${
              darkMode
                ? "bg-[#1C1829] text-slate-100 shadow-[0_18px_48px_rgba(0,0,0,0.55)]"
                : "bg-white text-[#241B35] shadow-[0_18px_48px_rgba(30,27,75,0.14)]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p
                  className={`text-[10px] font-bold uppercase tracking-widest ${
                    darkMode ? "text-[#A78BFA]" : "text-[#7C3AED]"
                  }`}
                >
                  Mo Logic · Memory Sync
                </p>
                <h2 className="text-lg font-black tracking-tight">{t("memory_how_to_play")}</h2>
              </div>
              <button
                type="button"
                aria-label="Close How to Play"
                onClick={dismissHowToPlay}
                className={`w-9 h-9 rounded-full border-0 flex items-center justify-center cursor-pointer ${
                  darkMode ? "bg-white/10 text-slate-200" : "bg-[#EFEAFF] text-[#5B21B6]"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col gap-2.5 text-xs leading-relaxed">
              <div className={`p-3 rounded-2xl ${darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"}`}>
                {t("memory_tutorial_classic_smart")}
              </div>
              <div className={`p-3 rounded-2xl ${darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"}`}>
                {t("memory_tutorial_flash")}
              </div>
              <div className={`p-3 rounded-2xl ${darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"}`}>
                {t("memory_tutorial_controls")}
              </div>
            </div>

            <button
              type="button"
              onClick={dismissHowToPlay}
              className={`w-full py-3 rounded-2xl border-0 font-bold text-xs uppercase tracking-wider cursor-pointer ${
                darkMode ? "bg-[#A78BFA] text-[#13111C]" : "bg-[#7C3AED] text-white"
              }`}
            >
              {t("memory_got_it")}
            </button>
          </div>
        </div>
      )}

      {/* Solo Completion Summary Modal */}
      {engine.isComplete && engine.runSummary && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4">
          <div
            ref={summaryModalRef}
            role="dialog"
            aria-modal="true"
            aria-label="Memory Sync Run Summary"
            className={`relative z-10 w-full max-w-sm rounded-3xl border-0 p-5 flex flex-col gap-4 max-h-[88dvh] overflow-y-auto ${
              darkMode
                ? "bg-[#1C1829] text-slate-100 shadow-[0_18px_48px_rgba(0,0,0,0.6)]"
                : "bg-white text-[#241B35] shadow-[0_18px_48px_rgba(30,27,75,0.16)]"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p
                  className={`text-[10px] font-bold uppercase tracking-widest ${
                    darkMode ? "text-[#A78BFA]" : "text-[#7C3AED]"
                  }`}
                >
                  {engine.isTimeUp
                    ? t("memory_time_up_title")
                    : t("memory_complete_badge", {
                        mode: (
                          config.mode === "smart"
                            ? t("memory_mode_smart")
                            : config.mode === "flash"
                              ? t("memory_mode_flash")
                              : t("memory_mode_classic")
                        ).toUpperCase(),
                      })}
                </p>
                <h2 className="text-xl font-black tracking-tight mt-0.5">
                  {engine.isTimeUp ? t("memory_time_expired") : t("memory_board_cleared")}
                </h2>
                {engine.runSummary.isExhibition && (
                  <span
                    id="memory-practice-replay-badge"
                    className={`mt-1.5 inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      darkMode
                        ? "bg-[#A78BFA]/18 text-[#DDD6FE]"
                        : "bg-[#EFEAFF] text-[#5B21B6]"
                    }`}
                  >
                    {t("memory_practice_unranked")}
                  </span>
                )}
              </div>
              {engine.runSummary.isNewBest && !engine.runSummary.isExhibition && (
                <span
                  id="memory-new-best-badge"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-black ${
                    darkMode
                      ? "bg-amber-400/20 text-amber-300"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  <Award className="w-3.5 h-3.5" />
                  {t("memory_new_best")}
                </span>
              )}
            </div>

            <div
              className={`p-4 rounded-2xl text-center ${
                darkMode ? "bg-[#252038]" : "bg-[#F4EFFD]"
              }`}
            >
              <span className="text-[10px] font-bold uppercase tracking-widest opacity-65">
                {activeRoom ? t("memory_room_score", { code: activeRoom.roomCode }) : t("memory_final_score")}
              </span>
              <p className="text-3xl font-black tabular-nums mt-0.5">
                {engine.runSummary.score.toLocaleString()}
              </p>
              {activeRoom &&
                roomSubmissionState &&
                !roomSubmissionState.savedBetterScore &&
                roomSubmissionState.previousBestScore !== null && (
                  <span
                    className={`mt-1.5 inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      darkMode
                        ? "bg-white/10 text-[#DDD6FE]"
                        : "bg-white text-[#5B21B6]"
                    }`}
                  >
                    {t("memory_room_best_kept", { score: roomSubmissionState.previousBestScore.toLocaleString() })}
                  </span>
                )}
            </div>

            {activeRoom && (() => {
              const displayStandings =
                roomSubmissionState && roomSubmissionState.standings.length > 0
                  ? roomSubmissionState.standings
                  : roomStandings;
              if (displayStandings.length === 0) return null;
              return (
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider opacity-70">
                    <span>{t("memory_room_standings")}</span>
                    {roomSubmissionState?.submitting && <span>{t("memory_syncing")}</span>}
                  </div>
                  <div className="flex flex-col gap-1.5 max-h-28 overflow-y-auto pr-1">
                    {displayStandings.slice(0, 4).map((row, idx) => (
                      <div
                        key={row.id}
                        className={`px-3 py-2 rounded-xl flex items-center justify-between text-xs ${
                          row.isSelf
                            ? darkMode
                              ? "bg-[#2D254A] text-[#EDE9FE]"
                              : "bg-[#EFEAFF] text-[#4C1D95]"
                            : darkMode
                              ? "bg-[#252038]"
                              : "bg-[#F6F3FD]"
                        }`}
                      >
                        <span className="font-bold truncate">
                          #{idx + 1} {row.name}
                          {row.isSelf ? " (You)" : ""}
                        </span>
                        <span className="font-black tabular-nums shrink-0">
                          {row.completed ? row.score.toLocaleString() : "Playing..."}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className={`p-3 rounded-2xl ${darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"}`}>
                <span className="opacity-65 font-semibold block">{t("memory_moves_label")}</span>
                <span className="text-base font-black tabular-nums">{engine.runSummary.moves}</span>
              </div>
              <div className={`p-3 rounded-2xl ${darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"}`}>
                <span className="opacity-65 font-semibold inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" /> {t("timeLabel")}
                </span>
                <span className="text-base font-black tabular-nums block">
                  {formatTimerMMSS(engine.runSummary.elapsedSeconds)}
                </span>
              </div>
              <div className={`p-3 rounded-2xl ${darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"}`}>
                <span className="opacity-65 font-semibold inline-flex items-center gap-1">
                  <Target className="w-3 h-3" /> {t("memory_accuracy_label")}
                </span>
                <span className="text-base font-black tabular-nums block">
                  {engine.runSummary.accuracyPct}%
                </span>
              </div>
              <div className={`p-3 rounded-2xl ${darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"}`}>
                <span className="opacity-65 font-semibold inline-flex items-center gap-1">
                  <Flame className="w-3 h-3" /> {t("memory_max_streak")}
                </span>
                <span className="text-base font-black tabular-nums block">
                  {engine.runSummary.maxStreak}×
                </span>
              </div>
            </div>

            {engine.runSummary.waveBreakdown && (
              <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                <div className={`p-2 rounded-xl ${darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"}`}>
                  <span className="opacity-65 block">Wave 1</span>
                  <strong>{engine.runSummary.waveBreakdown.wave1}</strong>
                </div>
                <div className={`p-2 rounded-xl ${darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"}`}>
                  <span className="opacity-65 block">Wave 2</span>
                  <strong>{engine.runSummary.waveBreakdown.wave2}</strong>
                </div>
                <div className={`p-2 rounded-xl ${darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"}`}>
                  <span className="opacity-65 block">Wave 3</span>
                  <strong>{engine.runSummary.waveBreakdown.wave3}</strong>
                </div>
              </div>
            )}

            {config.isDaily && !activeRoom && (
              <MemoryDailyLeaderboard
                entries={dailyLeaderboard}
                loading={dailyLeaderboardLoading}
                darkMode={darkMode}
              />
            )}

            {activeRoom && onOpenRoomStandings && (
              <button
                type="button"
                onClick={() =>
                  onOpenRoomStandings(
                    activeRoom.roomCode,
                    config.mode,
                    config.gridSize,
                    roomSubmissionState && roomSubmissionState.standings.length > 0
                      ? roomSubmissionState.standings
                      : roomStandings
                  )
                }
                className={`w-full py-2.5 rounded-2xl border-0 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  darkMode ? "bg-[#2B2344] text-[#DDD6FE]" : "bg-[#EFEAFF] text-[#5B21B6]"
                }`}
              >
                <Users className="w-4 h-4" />
                <span>{t("memory_view_leaderboard")}</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={onBackToMemoryHome}
                className={`py-3 rounded-2xl border-0 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  darkMode ? "bg-[#262138] text-slate-200" : "bg-[#EFEAFF] text-[#5B21B6]"
                }`}
              >
                <Home className="w-4 h-4" />
                <span>{t("memory_setup_btn")}</span>
              </button>
              <button
                type="button"
                onClick={onPlayAgain}
                className={`py-3 rounded-2xl border-0 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  darkMode ? "bg-[#A78BFA] text-[#13111C]" : "bg-[#7C3AED] text-white"
                }`}
              >
                <RotateCcw className="w-4 h-4" />
                <span>{activeRoom ? t("memory_replay_room") : t("memory_play_again")}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
