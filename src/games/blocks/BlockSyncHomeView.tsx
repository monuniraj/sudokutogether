import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion } from "framer-motion";
import {
  Award,
  BarChart2,
  Calendar,
  Clock,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  Undo2,
  Users,
  Zap,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { MoLogicGamesShelf } from "../../core/ui/MoLogicGamesShelf";
import { MoModal } from "../../core/ui/MoModal";
import { useTranslation } from "../../i18n/useTranslation";
import { getGameTheme, type MoLogicGameId } from "../../utils/gameThemeRegistry";
import { triggerHapticTap } from "../../utils/haptics";
import {
  handleRovingMenuArrowKey,
  hasActiveModalKeyboardLayer,
  isEditableEventTarget,
  useTopmostModalKeyboardLayer,
} from "../../utils/keyboardControls";
import { playMoAirDewClick } from "../../utils/soundEffects";
import { loadBlocksSavedSession, loadBlocksVault, type BlocksVault } from "../../utils/storageEngine";
import { playBlocksSignatureModalCue, playBlocksTumblerWhoosh } from "./blocksAudio";
import {
  getMostRecentPendingBlocksRoom,
  hashRoomSeed,
  type BlockSyncRoomTimeLimitSec,
} from "./blocksRoomEngine";
import {
  BLOCKS_STORAGE_EVENT,
  loadBlocksDailyState,
  loadBlocksSettings,
  saveBlocksSettings,
  type BlocksDailyState,
  type BlockSyncLaunchConfig,
  type BlocksSettingsData,
  type BlocksSoloMode,
} from "./blocksStorage";

export interface BlockSyncHomeViewProps {
  uid?: string | null;
  darkMode: boolean;
  soundEffects: boolean;
  vibrations: boolean;
  isOnline?: boolean;
  isExternalOverlayOpen?: boolean;
  onStartGame: (config: BlockSyncLaunchConfig) => void;
  onOpenMultiplayer?: () => void;
  onSelectShelfGame?: (targetGame: MoLogicGameId) => void;
  shelfTitle?: string;
  shelfResetKey?: number | string;
  onModalOpenChange?: (isOpen: boolean) => void;
  closeModalRef?: React.MutableRefObject<(() => boolean) | null>;
  playClickSound?: () => void;
}

const RUSH_DURATIONS: readonly BlockSyncRoomTimeLimitSec[] = [120, 180, 300, 600];
const BLOCKS_SHOWCASE_MODES: readonly BlocksSoloMode[] = ["classic", "rush"];

const MINI_SHOWCASE_BLOCKS_9X9: ReadonlyArray<ReadonlyArray<string | null>> = [
  ["sky", "sky", "sky", null, null, null, "amber", "amber", null],
  ["sky", null, null, "mint", null, null, "amber", null, null],
  [null, null, null, "mint", "mint", null, null, null, "lavender"],
  [null, "coral", "coral", null, "mint", null, null, "lavender", "lavender"],
  ["coral", "coral", null, null, null, "sky", "sky", null, null],
  [null, null, null, "amber", "amber", "sky", null, null, null],
  ["mint", "mint", null, "amber", null, null, "coral", "coral", null],
  ["mint", null, null, null, "lavender", "lavender", "coral", null, null],
  [null, null, "sky", "sky", "lavender", null, null, "amber", "amber"],
];

const SHOWCASE_PIECE_CLASSES: Record<
  string,
  { light: string; dark: string }
> = {
  sky: {
    light: "bg-sky-300 border border-sky-400/75 shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.86),inset_0_-2px_2px_rgba(2,132,199,0.28)]",
    dark: "bg-[#38BDF8]/88 border border-sky-300/40 shadow-[inset_0_1.5px_1.5px_rgba(255,255,255,0.26),inset_0_-2px_2px_rgba(2,132,199,0.55)]",
  },
  mint: {
    light: "bg-emerald-300 border border-emerald-400/75 shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.86),inset_0_-2px_2px_rgba(5,150,105,0.28)]",
    dark: "bg-[#34D399]/84 border border-emerald-300/40 shadow-[inset_0_1.5px_1.5px_rgba(255,255,255,0.26),inset_0_-2px_2px_rgba(5,150,105,0.55)]",
  },
  coral: {
    light: "bg-rose-300 border border-rose-400/75 shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.86),inset_0_-2px_2px_rgba(225,29,72,0.26)]",
    dark: "bg-rose-400/84 border border-rose-300/40 shadow-[inset_0_1.5px_1.5px_rgba(255,255,255,0.26),inset_0_-2px_2px_rgba(225,29,72,0.55)]",
  },
  amber: {
    light: "bg-amber-300 border border-amber-400/80 shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.88),inset_0_-2px_2px_rgba(217,119,6,0.28)]",
    dark: "bg-amber-400/88 border border-amber-300/40 shadow-[inset_0_1.5px_1.5px_rgba(255,255,255,0.26),inset_0_-2px_2px_rgba(217,119,6,0.55)]",
  },
  lavender: {
    light: "bg-violet-300 border border-violet-400/75 shadow-[inset_0_1.5px_2px_rgba(255,255,255,0.86),inset_0_-2px_2px_rgba(124,58,237,0.26)]",
    dark: "bg-violet-400/84 border border-violet-300/40 shadow-[inset_0_1.5px_1.5px_rgba(255,255,255,0.26),inset_0_-2px_2px_rgba(124,58,237,0.55)]",
  },
};

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const BlockSyncHomeView: React.FC<BlockSyncHomeViewProps> = ({
  uid = null,
  darkMode,
  soundEffects,
  vibrations,
  isExternalOverlayOpen = false,
  onStartGame,
  onOpenMultiplayer,
  onSelectShelfGame,
  shelfTitle,
  shelfResetKey,
  onModalOpenChange,
  closeModalRef,
}) => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const themeTokens = getGameTheme("blocks");
  const modeTheme = darkMode ? themeTokens.dark : themeTokens.light;

  const [settings, setSettings] = useState<BlocksSettingsData>(() => loadBlocksSettings(uid));
  const [vault, setVault] = useState<BlocksVault>(() => loadBlocksVault(uid));
  const [dailyState, setDailyState] = useState<BlocksDailyState>(() => loadBlocksDailyState(uid));
  const [savedSolo, setSavedSolo] = useState(() => loadBlocksSavedSession(uid));
  const [pendingRoom, setPendingRoom] = useState(() => getMostRecentPendingBlocksRoom(uid));
  const [tumblerDirection, setTumblerDirection] = useState<1 | -1>(1);
  const [isPageVisible, setIsPageVisible] = useState<boolean>(() =>
    typeof document === "undefined" ? true : document.visibilityState !== "hidden"
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleVisibility = () => {
      setIsPageVisible(document.visibilityState !== "hidden");
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const [showPlaySheet, setShowPlaySheet] = useState<boolean>(false);
  const [showStatsSheet, setShowStatsSheet] = useState<boolean>(false);
  const [showDailySheet, setShowDailySheet] = useState<boolean>(false);

  const todayKey = useMemo(() => getTodayDateKey(), []);
  const dailySeed = useMemo(() => hashRoomSeed(`blocks-daily-${todayKey}`), [todayKey]);

  const homeRootRef = useRef<HTMLElement | null>(null);
  const playSheetRef = useRef<HTMLDivElement | null>(null);
  const statsSheetRef = useRef<HTMLDivElement | null>(null);
  const dailySheetRef = useRef<HTMLDivElement | null>(null);
  const shelfContainerRef = useRef<HTMLDivElement | null>(null);
  const lastAudioPointerAtRef = useRef<number>(0);
  const dragRotateY = useMotionValue(0);
  const showcaseSwipeRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    lastDx: number;
    lastDy: number;
    dragging: boolean;
    swiped: boolean;
  }>({ pointerId: null, startX: 0, startY: 0, lastDx: 0, lastDy: 0, dragging: false, swiped: false });

  const fireZoneFeedback = useCallback(
    (zone: "zone1" | "zone2-open" | "zone2-close" | "zone3") => {
      if (zone === "zone1") {
        playMoAirDewClick(soundEffects);
        triggerHapticTap(vibrations);
      } else if (zone === "zone2-open") {
        playBlocksSignatureModalCue(true, soundEffects);
        triggerHapticTap(vibrations);
      } else if (zone === "zone2-close") {
        playBlocksSignatureModalCue(false, soundEffects);
      } else {
        playBlocksTumblerWhoosh(soundEffects);
        triggerHapticTap(vibrations);
      }
    },
    [soundEffects, vibrations]
  );

  const onZonePointerDown = useCallback(
    (zone: "zone1" | "zone2-open" | "zone2-close") => () => {
      lastAudioPointerAtRef.current =
        typeof performance !== "undefined" ? performance.now() : Date.now();
      fireZoneFeedback(zone);
    },
    [fireZoneFeedback]
  );

  const ensureKeyboardZoneAudio = useCallback(
    (zone: "zone1" | "zone2-open" | "zone2-close") => {
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (now - lastAudioPointerAtRef.current < 320) return;
      fireZoneFeedback(zone);
    },
    [fireZoneFeedback]
  );

  const refreshLocalState = useCallback(() => {
    setSettings(loadBlocksSettings(uid));
    setVault(loadBlocksVault(uid));
    setDailyState(loadBlocksDailyState(uid));
    setSavedSolo(loadBlocksSavedSession(uid));
    setPendingRoom(getMostRecentPendingBlocksRoom(uid));
  }, [uid]);

  useEffect(() => {
    refreshLocalState();
    setShowPlaySheet(false);
    setShowStatsSheet(false);
    setShowDailySheet(false);
  }, [refreshLocalState]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleStorageUpdate = () => refreshLocalState();
    window.addEventListener(BLOCKS_STORAGE_EVENT, handleStorageUpdate);
    return () => window.removeEventListener(BLOCKS_STORAGE_EVENT, handleStorageUpdate);
  }, [refreshLocalState]);

  useEffect(() => {
    onModalOpenChange?.(showPlaySheet || showStatsSheet || showDailySheet);
  }, [showPlaySheet, showStatsSheet, showDailySheet, onModalOpenChange]);

  useEffect(() => {
    if (!closeModalRef) return;
    closeModalRef.current = () => {
      if (showPlaySheet) {
        setShowPlaySheet(false);
        playBlocksSignatureModalCue(false, soundEffects);
        return true;
      }
      if (showDailySheet) {
        setShowDailySheet(false);
        playBlocksSignatureModalCue(false, soundEffects);
        return true;
      }
      if (showStatsSheet) {
        setShowStatsSheet(false);
        playBlocksSignatureModalCue(false, soundEffects);
        return true;
      }
      return false;
    };
    return () => {
      if (closeModalRef) closeModalRef.current = null;
    };
  }, [closeModalRef, showPlaySheet, showDailySheet, showStatsSheet, soundEffects]);

  useTopmostModalKeyboardLayer(showPlaySheet, {
    id: "blocks-home-play-sheet",
    priority: 45,
    containerRef: playSheetRef,
    onEscape: () => {
      setShowPlaySheet(false);
      playBlocksSignatureModalCue(false, soundEffects);
    },
    onBackspace: () => {
      setShowPlaySheet(false);
      playBlocksSignatureModalCue(false, soundEffects);
    },
  });

  useTopmostModalKeyboardLayer(showDailySheet, {
    id: "blocks-home-daily-sheet",
    priority: 45,
    containerRef: dailySheetRef,
    onEscape: () => {
      setShowDailySheet(false);
      playBlocksSignatureModalCue(false, soundEffects);
    },
    onBackspace: () => {
      setShowDailySheet(false);
      playBlocksSignatureModalCue(false, soundEffects);
    },
  });

  useTopmostModalKeyboardLayer(showStatsSheet, {
    id: "blocks-home-stats-sheet",
    priority: 44,
    containerRef: statsSheetRef,
    onEscape: () => {
      setShowStatsSheet(false);
      playBlocksSignatureModalCue(false, soundEffects);
    },
    onBackspace: () => {
      setShowStatsSheet(false);
      playBlocksSignatureModalCue(false, soundEffects);
    },
  });

  const updateSettings = (patch: Partial<BlocksSettingsData>) => {
    setSettings((prev) => {
      const next: BlocksSettingsData = { ...prev, ...patch, updatedAt: Date.now() };
      saveBlocksSettings(next, uid);
      return next;
    });
  };

  const rotateShowcaseMode = useCallback(
    (direction: 1 | -1, targetMode?: BlocksSoloMode) => {
      const currentIdx = BLOCKS_SHOWCASE_MODES.indexOf(settings.preferredMode);
      const nextMode =
        targetMode ??
        BLOCKS_SHOWCASE_MODES[
        (currentIdx + direction + BLOCKS_SHOWCASE_MODES.length) %
        BLOCKS_SHOWCASE_MODES.length
        ];
      if (nextMode === settings.preferredMode) return;
      setTumblerDirection(direction);
      fireZoneFeedback("zone3");
      updateSettings({ preferredMode: nextMode });
    },
    [settings.preferredMode, fireZoneFeedback]
  );

  // Home-level 2D Keyboard Navigation (active strictly when zero sheets/modals/overlays are open)
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      showPlaySheet ||
      showStatsSheet ||
      showDailySheet ||
      isExternalOverlayOpen
    ) {
      return;
    }

    const getHomeNavRows = (): HTMLElement[][] => {
      const root = homeRootRef.current;
      if (!root) return [];
      const row0 = ["blocks-home-daily-card", "blocks-home-best-card"]
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => Boolean(el && !el.hasAttribute("disabled")));
      const row1 = ["blocks-home-showcase-card"]
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => Boolean(el));
      const row2 = ["blocks-home-resume-btn", "blocks-home-multiplayer-btn"]
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => Boolean(el && !el.hasAttribute("disabled")));
      const row3 = ["blocks-play-cta"]
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => Boolean(el && !el.hasAttribute("disabled")));
      const shelfRow: HTMLElement[] = shelfContainerRef.current
        ? Array.from(
          shelfContainerRef.current.querySelectorAll<HTMLElement>(
            '[data-mologic-games-shelf="blocks"] button'
          )
        )
        : [];
      const rows: HTMLElement[][] = [row0, row1, row2, row3, shelfRow];
      return rows.filter((r) => r.length > 0);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.defaultPrevented ||
        hasActiveModalKeyboardLayer() ||
        isEditableEventTarget(e.target)
      ) {
        return;
      }

      if (
        e.key !== "ArrowUp" &&
        e.key !== "ArrowDown" &&
        e.key !== "ArrowLeft" &&
        e.key !== "ArrowRight"
      ) {
        return;
      }

      const activeEl = document.activeElement as HTMLElement | null;
      const isInsideHome = activeEl && homeRootRef.current?.contains(activeEl);

      // Keep Showcase left/right rotation consistent if focus is on showcase card or edge chevrons
      if (
        (e.key === "ArrowLeft" || e.key === "ArrowRight") &&
        (activeEl?.id === "blocks-home-showcase-card" ||
          activeEl?.id === "blocks-showcase-prev-mode" ||
          activeEl?.id === "blocks-showcase-next-mode")
      ) {
        e.preventDefault();
        rotateShowcaseMode(e.key === "ArrowLeft" ? -1 : 1);
        return;
      }

      const rows = getHomeNavRows();
      if (rows.length === 0) return;

      if (!isInsideHome) {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          const firstTarget = e.key === "ArrowDown" ? rows[0]?.[0] : rows[rows.length - 1]?.[0];
          firstTarget?.focus({ preventScroll: true });
          firstTarget?.scrollIntoView({
            block: "nearest",
            behavior: prefersReducedMotion ? "auto" : "smooth",
          });
        }
        return;
      }

      let curRow = -1;
      let curCol = -1;
      rows.forEach((row, rIdx) => {
        const cIdx = row.findIndex((el) => el === activeEl || el.contains(activeEl));
        if (cIdx !== -1) {
          curRow = rIdx;
          curCol = cIdx;
        }
      });

      if (curRow === -1) {
        if (e.key === "ArrowDown" || e.key === "ArrowUp") {
          e.preventDefault();
          rows[0]?.[0]?.focus({ preventScroll: true });
        }
        return;
      }

      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const rowButtons = rows[curRow];
        if (rowButtons.length <= 1) return;
        e.preventDefault();
        const delta = e.key === "ArrowRight" ? 1 : -1;
        const nextCol = (curCol + delta + rowButtons.length) % rowButtons.length;
        const nextEl = rowButtons[nextCol];
        nextEl?.focus({ preventScroll: true });
        nextEl?.scrollIntoView({
          block: "nearest",
          inline: "nearest",
          behavior: prefersReducedMotion ? "auto" : "smooth",
        });
        return;
      }

      e.preventDefault();
      const rowDelta = e.key === "ArrowDown" ? 1 : -1;
      const nextRowIdx = (curRow + rowDelta + rows.length) % rows.length;
      const nextRow = rows[nextRowIdx];
      const targetCol = Math.min(curCol, nextRow.length - 1);
      const nextEl = nextRow[targetCol];
      nextEl?.focus({ preventScroll: true });
      nextEl?.scrollIntoView({
        block: "nearest",
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    showPlaySheet,
    showStatsSheet,
    showDailySheet,
    isExternalOverlayOpen,
    prefersReducedMotion,
    rotateShowcaseMode,
  ]);

  const handleOpenPlaySheet = () => {
    ensureKeyboardZoneAudio("zone2-open");
    setShowPlaySheet(true);
  };

  const handleStartConfiguredGame = () => {
    ensureKeyboardZoneAudio("zone2-open");
    setShowPlaySheet(false);
    onStartGame({
      mode: settings.preferredMode,
      timeLimitSec: settings.rushTimeLimitSec,
      undoAllowed: settings.undoAllowed,
    });
  };

  const dailyRecord = dailyState.dailyCompleted[todayKey];

  const handleDailyCardClick = () => {
    ensureKeyboardZoneAudio("zone2-open");
    if (dailyRecord) {
      setShowDailySheet(true);
      return;
    }
    onStartGame({
      mode: "classic",
      undoAllowed: true,
      seed: dailySeed,
      isDaily: true,
      dailyDateKey: todayKey,
    });
  };

  const handlePracticeDaily = () => {
    ensureKeyboardZoneAudio("zone2-open");
    setShowDailySheet(false);
    onStartGame({
      mode: "classic",
      undoAllowed: true,
      seed: dailySeed,
      isDaily: true,
      dailyDateKey: todayKey,
    });
  };

  const handleResumeSolo = () => {
    if (!savedSolo) return;
    ensureKeyboardZoneAudio("zone2-open");
    onStartGame({
      mode: "classic",
      undoAllowed: true,
      resumeSession: savedSolo,
    });
  };

  const handleShelfKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") {
      return;
    }
    const buttons: HTMLButtonElement[] = shelfContainerRef.current
      ? Array.from(
        shelfContainerRef.current.querySelectorAll<HTMLButtonElement>(
          '[data-mologic-games-shelf="blocks"] button'
        )
      )
      : [];
    if (buttons.length === 0) return;
    handleRovingMenuArrowKey(e.nativeEvent, buttons, "horizontal");
  };

  const surfaceCls = darkMode
    ? "bg-[#1E2633] text-slate-100 shadow-[0_8px_28px_rgba(0,0,0,0.34)]"
    : "bg-white/95 text-[#1E293B] shadow-[0_8px_28px_rgba(43,140,238,0.07)]";

  const mutedTextCls = darkMode ? "text-slate-400" : "text-[#587089]";
  const focusRingCls = `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${darkMode ? "focus-visible:ring-[#38BDF8]" : "focus-visible:ring-[#2B8CEE]"
    }`;
  const averageScore = useMemo(() => {
    const matches = vault.recentMatches || [];
    if (matches.length === 0) return 0;
    const sum = matches.reduce((acc, m) => acc + (m.score || 0), 0);
    return Math.round(sum / matches.length);
  }, [vault.recentMatches]);

  const activeModeLabel =
    settings.preferredMode === "rush" ? t("blocks_mode_rush") : t("blocks_mode_classic");
  const rushMinutesLabel = t("blocks_min_short", { min: settings.rushTimeLimitSec / 60 });
  const activeModeSubtitle =
    settings.preferredMode === "rush" ? rushMinutesLabel : t("blocks_mode_classic_hint");

  const tumblerVariants = {
    enter: (dir: number) =>
      prefersReducedMotion
        ? { opacity: 0 }
        : {
          rotateY: dir * 74,
          z: -36,
          scale: 0.92,
          opacity: 0,
        },
    center: {
      rotateY: 0,
      z: 0,
      scale: 1,
      opacity: 1,
    },
    exit: (dir: number) =>
      prefersReducedMotion
        ? { opacity: 0 }
        : {
          rotateY: -dir * 74,
          z: -36,
          scale: 0.92,
          opacity: 0,
        },
  };

  const shouldFloatIdle = !prefersReducedMotion && isPageVisible;

  return (
    <main
      ref={homeRootRef}
      id="block-sync-home-view"
      className={`flex-1 min-h-0 h-full w-full overflow-y-auto overscroll-y-contain flex flex-col items-center px-3 sm:px-6 pt-[calc(98px+env(safe-area-inset-top,0px))] pb-[env(safe-area-inset-bottom,0px)] select-none transition-colors duration-300 ${darkMode ? "bg-[#141A21] text-slate-100" : "bg-[#F4F8FB] text-[#1E293B]"
        }`}
    >
      <style>{`
        @keyframes bsHomeFloatUp {
          0%, 100% { transform: translate3d(0, -3px, 0); }
          50% { transform: translate3d(0, 3px, 0); }
        }
        @keyframes bsHomeFloatDown {
          0%, 100% { transform: translate3d(0, 3px, 0); }
          50% { transform: translate3d(0, -3px, 0); }
        }
        .bs-home-float-up {
          animation: bsHomeFloatUp 3.6s ease-in-out infinite;
          will-change: transform;
        }
        .bs-home-float-down {
          animation: bsHomeFloatDown 3.6s ease-in-out infinite;
          will-change: transform;
        }
        @media (prefers-reduced-motion: reduce) {
          .bs-home-float-up,
          .bs-home-float-down {
            animation: none !important;
          }
        }
      `}</style>
      <div className="w-full max-w-md mx-auto flex-1 min-h-full flex flex-col justify-between gap-3 sm:gap-4 pt-4 pb-5 sm:pt-5 sm:pb-8">
        {/* 1. TOP 2-CARD STATUS ROW (0ms staggered GPU entrance) */}
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={
            prefersReducedMotion
              ? { duration: 0.1 }
              : { type: "spring", stiffness: 360, damping: 28, mass: 0.8, delay: 0 }
          }
          className="grid grid-cols-2 gap-3 shrink-0 transform-gpu"
        >
          <button
            id="blocks-home-daily-card"
            type="button"
            onPointerDown={onZonePointerDown("zone2-open")}
            onClick={handleDailyCardClick}
            className={`p-3.5 rounded-3xl border-0 text-left flex flex-col justify-between gap-2 cursor-pointer transition-all active:scale-[0.98] ${focusRingCls} ${darkMode
              ? "bg-[#1B2532] hover:bg-[#223041] shadow-[0_8px_24px_rgba(0,0,0,0.32)]"
              : "bg-[#E6F2FC] hover:bg-[#DAEBF9] shadow-[0_8px_24px_rgba(43,140,238,0.08)]"
              }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest ${darkMode ? "text-[#38BDF8]" : "text-[#1D74C8]"
                  }`}
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                {t("blocks_daily_label")}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${dailyRecord
                  ? darkMode
                    ? "bg-emerald-500/20 text-emerald-300"
                    : "bg-emerald-100 text-emerald-800"
                  : darkMode
                    ? "bg-[#38BDF8]/18 text-[#7DD3FC]"
                    : "bg-white/90 text-[#2B8CEE]"
                  }`}
              >
                {dailyRecord ? dailyRecord.score.toLocaleString() : "9×9"}
              </span>
            </div>
            <div>
              <p className="font-black text-sm tracking-tight leading-snug">{t("blocks_daily_seed")}</p>
              <p className={`text-[11px] font-medium mt-0.5 ${mutedTextCls}`}>
                {dailyRecord ? t("blocks_daily_completed_stats") : t("blocks_daily_ready")}
              </p>
            </div>
          </button>

          <button
            id="blocks-home-best-card"
            type="button"
            onPointerDown={onZonePointerDown("zone2-open")}
            onClick={() => {
              ensureKeyboardZoneAudio("zone2-open");
              setShowStatsSheet(true);
            }}
            className={`p-3.5 rounded-3xl border-0 text-left flex flex-col justify-between gap-2 cursor-pointer transition-all active:scale-[0.98] ${focusRingCls} ${surfaceCls}`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest ${darkMode ? "text-[#38BDF8]" : "text-[#2B8CEE]"
                  }`}
              >
                <BarChart2 className="w-3.5 h-3.5 shrink-0" />
                {t("blocks_best_record")}
              </span>
              <span className={`text-[10px] font-semibold tabular-nums ${mutedTextCls}`}>
                {t("blocks_games_count", { count: vault.gamesPlayed || 0 })}
              </span>
            </div>
            <div>
              <p className="font-black text-lg tabular-nums leading-none">
                {vault.bestScore > 0 ? vault.bestScore.toLocaleString() : "--"}
              </p>
              <p className={`text-[11px] font-medium mt-1 ${mutedTextCls}`}>
                {t("blocks_tap_for_stats")}
              </p>
            </div>
          </button>
        </motion.div>

        {/* 2. ADAPTIVE NEGATIVE SPACE */}
        <div className="flex-1 min-h-[8px] max-h-[28px]" aria-hidden="true" />

        {/* 3. THUMB-ZONE STACK: INTERACTIVE 3D TUMBLER SHOWCASE + RESUME/MULTIPLAYER + PLAY CTA + SHELF */}
        <div className="flex flex-col gap-2.5 sm:gap-3 w-full shrink-0">
          {/* Interactive 3D Cylinder Tumbler Carousel (45ms staggered GPU entrance + Live Finger Drag Tilt) */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.1 }
                : { type: "spring", stiffness: 340, damping: 26, mass: 0.85, delay: 0.045 }
            }
            className="w-full transform-gpu"
          >
            <div
              id="blocks-home-showcase-card"
              role="button"
              tabIndex={0}
              aria-label={`${activeModeLabel} · ${activeModeSubtitle}. ${t("blocks_tap_to_customize")}`}
              onPointerDown={(e) => {
                showcaseSwipeRef.current = {
                  pointerId: e.pointerId,
                  startX: e.clientX,
                  startY: e.clientY,
                  lastDx: 0,
                  lastDy: 0,
                  dragging: false,
                  swiped: false,
                };
              }}
              onPointerMove={(e) => {
                const st = showcaseSwipeRef.current;
                if (st.pointerId !== e.pointerId) return;
                const dx = e.clientX - st.startX;
                const dy = e.clientY - st.startY;
                st.lastDx = dx;
                st.lastDy = dy;
                if (!st.dragging && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) * 1.1) {
                  st.dragging = true;
                }
                if (st.dragging && !prefersReducedMotion) {
                  const clampedTilt = Math.max(-16, Math.min(16, (dx / 110) * 16));
                  dragRotateY.set(clampedTilt);
                }
              }}
              onPointerUp={(e) => {
                const st = showcaseSwipeRef.current;
                if (st.pointerId !== e.pointerId) return;
                const dx = e.clientX - st.startX;
                const dy = e.clientY - st.startY;
                st.pointerId = null;
                animate(dragRotateY, 0, {
                  duration: prefersReducedMotion ? 0.05 : 0.18,
                  ease: [0.22, 1, 0.36, 1],
                });

                if (st.dragging && Math.abs(dx) >= 26 && Math.abs(dx) > Math.abs(dy) * 1.15) {
                  st.swiped = true;
                  rotateShowcaseMode(dx < 0 ? 1 : -1);
                } else if (!st.dragging && Math.abs(dx) < 12 && Math.abs(dy) < 12) {
                  lastAudioPointerAtRef.current =
                    typeof performance !== "undefined" ? performance.now() : Date.now();
                  fireZoneFeedback("zone2-open");
                }
              }}
              onPointerCancel={() => {
                showcaseSwipeRef.current = {
                  pointerId: null,
                  startX: 0,
                  startY: 0,
                  lastDx: 0,
                  lastDy: 0,
                  dragging: false,
                  swiped: false,
                };
                animate(dragRotateY, 0, { duration: 0.15 });
              }}
              onClick={() => {
                if (showcaseSwipeRef.current.swiped) {
                  showcaseSwipeRef.current.swiped = false;
                  return;
                }
                handleOpenPlaySheet();
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleOpenPlaySheet();
                } else if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  rotateShowcaseMode(-1);
                } else if (e.key === "ArrowRight") {
                  e.preventDefault();
                  rotateShowcaseMode(1);
                }
              }}
              className={`relative overflow-hidden touch-pan-y w-full py-4 sm:py-5 px-8 rounded-3xl border-0 flex flex-col items-center justify-center text-center gap-3 cursor-pointer transition-all active:scale-[0.99] ${focusRingCls} ${surfaceCls}`}
            >
              {/* Seamless Borderless Edge-Aligned Chevrons */}
              <button
                type="button"
                id="blocks-showcase-prev-mode"
                aria-label={t("blocks_game_mode")}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  lastAudioPointerAtRef.current =
                    typeof performance !== "undefined" ? performance.now() : Date.now();
                  rotateShowcaseMode(-1);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
                  if (now - lastAudioPointerAtRef.current >= 320) {
                    rotateShowcaseMode(-1);
                  }
                }}
                className="group absolute left-0 top-1/2 -translate-y-1/2 z-20 min-w-[44px] min-h-[64px] bg-transparent border-0 flex items-center justify-center cursor-pointer focus-visible:outline-none"
              >
                <ChevronLeft className="w-5 h-5 stroke-[2.2] opacity-[0.32] group-hover:opacity-[0.78] group-active:opacity-[0.85] transition-opacity" />
              </button>

              <button
                type="button"
                id="blocks-showcase-next-mode"
                aria-label={t("blocks_game_mode")}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  lastAudioPointerAtRef.current =
                    typeof performance !== "undefined" ? performance.now() : Date.now();
                  rotateShowcaseMode(1);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
                  if (now - lastAudioPointerAtRef.current >= 320) {
                    rotateShowcaseMode(1);
                  }
                }}
                className="group absolute right-0 top-1/2 -translate-y-1/2 z-20 min-w-[44px] min-h-[64px] bg-transparent border-0 flex items-center justify-center cursor-pointer focus-visible:outline-none"
              >
                <ChevronRight className="w-5 h-5 stroke-[2.2] opacity-[0.32] group-hover:opacity-[0.78] group-active:opacity-[0.85] transition-opacity" />
              </button>

              {/* In-Place 3D Cylinder Tumbler Stage with Live Finger-Tracking Tilt */}
              <div
                className="relative w-full h-[142px] sm:h-[152px] flex items-center justify-center pointer-events-none"
                style={{ perspective: "900px" }}
                aria-hidden="true"
              >
                <motion.div
                  style={{
                    transformStyle: "preserve-3d",
                    rotateY: dragRotateY,
                  }}
                  className="relative flex items-center justify-center transform-gpu"
                >
                  <AnimatePresence mode="popLayout" custom={tumblerDirection} initial={false}>
                    <motion.div
                      key={settings.preferredMode}
                      custom={tumblerDirection}
                      variants={tumblerVariants}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={
                        prefersReducedMotion
                          ? { duration: 0.14 }
                          : { type: "spring", stiffness: 255, damping: 24, mass: 0.85 }
                      }
                      style={{ transformStyle: "preserve-3d" }}
                      className="relative flex items-center justify-center transform-gpu"
                    >
                      {settings.preferredMode === "classic" ? (
                        <div className="relative flex items-center justify-center">
                          {/* Plump Beveled 9x9 Silicone Grid */}
                          <div
                            style={{
                              transform: "perspective(520px) rotateX(10deg) rotateZ(-4deg)",
                            }}
                            className={`w-[124px] h-[124px] sm:w-[134px] sm:h-[134px] p-1.5 rounded-[20px] grid grid-cols-9 grid-rows-9 gap-[2.5px] ${darkMode
                              ? "bg-[#131A22] shadow-[0_14px_30px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.14)]"
                              : "bg-[#DBEAF7] shadow-[0_14px_28px_rgba(43,140,238,0.14),inset_0_1px_0_rgba(255,255,255,0.85)]"
                              }`}
                          >
                            {MINI_SHOWCASE_BLOCKS_9X9.map((row, r) =>
                              row.map((colorKey, c) => {
                                const isAltBox = (Math.floor(r / 3) + Math.floor(c / 3)) % 2 === 1;
                                const cellCls = colorKey
                                  ? SHOWCASE_PIECE_CLASSES[colorKey][darkMode ? "dark" : "light"]
                                  : darkMode
                                    ? isAltBox
                                      ? "bg-[#222D3B]"
                                      : "bg-[#171F2A]"
                                    : isAltBox
                                      ? "bg-[#C7DFF2]"
                                      : "bg-white/95";
                                return (
                                  <span
                                    key={`bs-mini-${r}-${c}`}
                                    className={`w-full h-full rounded-[2.5px] ${cellCls}`}
                                  />
                                );
                              })
                            )}
                          </div>

                          {/* Floating 3D Polyomino Pieces (uninterrupted GPU float outer wrapper, never reset on drag/tumble) */}
                          <div
                            className={`absolute -right-6 -top-2 ${shouldFloatIdle ? "bs-home-float-up" : ""}`}
                          >
                            <div
                              style={{ transform: "rotate(12deg) translateZ(18px)" }}
                              className={`grid grid-cols-2 gap-[3px] p-1.5 rounded-xl transform-gpu ${
                                darkMode
                                  ? "bg-[#1E2A38]/95 shadow-[0_12px_24px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.16)]"
                                  : "bg-white/80 shadow-[0_10px_22px_rgba(15,23,42,0.18),inset_0_1px_0_rgba(255,255,255,0.9)]"
                              }`}
                            >
                              <span className={`w-3.5 h-3.5 rounded-[4px] ${SHOWCASE_PIECE_CLASSES.sky[darkMode ? "dark" : "light"]}`} />
                              <span className="w-3.5 h-3.5" />
                              <span className={`w-3.5 h-3.5 rounded-[4px] ${SHOWCASE_PIECE_CLASSES.sky[darkMode ? "dark" : "light"]}`} />
                              <span className={`w-3.5 h-3.5 rounded-[4px] ${SHOWCASE_PIECE_CLASSES.sky[darkMode ? "dark" : "light"]}`} />
                            </div>
                          </div>
                          <div
                            className={`absolute -left-5 -bottom-1.5 ${shouldFloatIdle ? "bs-home-float-down" : ""}`}
                          >
                            <div
                              style={{ transform: "rotate(-10deg) translateZ(14px)" }}
                              className={`grid grid-cols-2 gap-[3px] p-1.5 rounded-xl transform-gpu ${
                                darkMode
                                  ? "bg-[#1E2A38]/95 shadow-[0_10px_20px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.16)]"
                                  : "bg-white/85 shadow-[0_8px_18px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.9)]"
                              }`}
                            >
                              <span className={`w-3 h-3 rounded-[3.5px] ${SHOWCASE_PIECE_CLASSES.mint[darkMode ? "dark" : "light"]}`} />
                              <span className={`w-3 h-3 rounded-[3.5px] ${SHOWCASE_PIECE_CLASSES.mint[darkMode ? "dark" : "light"]}`} />
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* Time Rush: 9x9 Silicone Mini Backdrop + 3D Stopwatch & Orbiting Polyominoes */
                        <div className="relative flex items-center justify-center">
                          <div
                            style={{
                              transform: "perspective(520px) rotateX(11deg) rotateZ(-8deg) translateX(-16px)",
                            }}
                            className={`w-[104px] h-[104px] sm:w-[112px] sm:h-[112px] p-1.5 rounded-[18px] grid grid-cols-9 grid-rows-9 gap-[2px] opacity-85 ${darkMode
                              ? "bg-[#131A22] shadow-[0_12px_24px_rgba(0,0,0,0.52),inset_0_1px_0_rgba(255,255,255,0.12)]"
                              : "bg-[#DCEBFA] shadow-[0_12px_24px_rgba(43,140,238,0.14),inset_0_1px_0_rgba(255,255,255,0.85)]"
                              }`}
                          >
                            {MINI_SHOWCASE_BLOCKS_9X9.map((row, r) =>
                              row.map((colorKey, c) => {
                                const isAltBox = (Math.floor(r / 3) + Math.floor(c / 3)) % 2 === 1;
                                const cellCls = colorKey
                                  ? SHOWCASE_PIECE_CLASSES[colorKey][darkMode ? "dark" : "light"]
                                  : darkMode
                                    ? isAltBox
                                      ? "bg-[#222D3B]"
                                      : "bg-[#171F2A]"
                                    : isAltBox
                                      ? "bg-[#C7DFF2]"
                                      : "bg-white/95";
                                return (
                                  <span
                                    key={`bs-rush-mini-${r}-${c}`}
                                    className={`w-full h-full rounded-[2px] ${cellCls}`}
                                  />
                                );
                              })
                            )}
                          </div>

                          {/* 3D Beveled Circular Stopwatch Emblem + Motion-Arc */}
                          <div
                            style={{ transform: "rotate(6deg) translate(22px, 4px) translateZ(20px)" }}
                            className="relative w-[84px] h-[84px] flex items-center justify-center"
                          >
                            {/* Outer Motion-Arc Ring */}
                            <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
                              <path
                                d="M 16 68 A 40 40 0 1 1 82 72"
                                fill="none"
                                stroke={darkMode ? "#38BDF8" : "#2B8CEE"}
                                strokeWidth="4.5"
                                strokeLinecap="round"
                                strokeDasharray="18 9"
                                opacity="0.72"
                              />
                            </svg>
                            {/* Stopwatch Crown */}
                            <span
                              className={`absolute -top-0.5 w-4 h-2 rounded-t-md ${darkMode ? "bg-[#38BDF8]" : "bg-[#2B8CEE]"
                                }`}
                            />
                            {/* Beveled Face */}
                            <div
                              className={`relative w-[64px] h-[64px] rounded-full flex flex-col items-center justify-center border-2 ${darkMode
                                ? "bg-[#1C2836] border-[#38BDF8]/70 shadow-[0_12px_26px_rgba(0,0,0,0.6),inset_0_2px_3px_rgba(255,255,255,0.26),inset_0_-2px_4px_rgba(2,132,199,0.4)]"
                                : "bg-white border-[#2B8CEE]/65 shadow-[0_12px_26px_rgba(43,140,238,0.24),inset_0_2px_4px_rgba(255,255,255,0.9),inset_0_-2px_3px_rgba(43,140,238,0.18)]"
                                }`}
                            >
                              <Timer
                                className={`w-6 h-6 ${darkMode ? "text-[#38BDF8]" : "text-[#2B8CEE]"
                                  }`}
                              />
                              <span
                                className={`text-[9px] font-black tabular-nums leading-none mt-0.5 ${darkMode ? "text-[#7DD3FC]" : "text-[#1D74C8]"
                                  }`}
                              >
                                {rushMinutesLabel}
                              </span>
                            </div>
                          </div>

                          {/* Orbiting Polyomino Accents (uninterrupted GPU float outer wrapper) */}
                          <div
                            className={`absolute -left-5 -top-1 ${shouldFloatIdle ? "bs-home-float-up" : ""}`}
                          >
                            <div
                              style={{ transform: "rotate(-14deg) translateZ(16px)" }}
                              className={`grid grid-cols-2 gap-[2.5px] p-1 rounded-lg transform-gpu ${
                                darkMode
                                  ? "bg-[#1E2A38]/95 shadow-[0_8px_18px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.16)]"
                                  : "bg-white/90 shadow-md"
                              }`}
                            >
                              <span className={`w-2.5 h-2.5 rounded-[3px] ${SHOWCASE_PIECE_CLASSES.amber[darkMode ? "dark" : "light"]}`} />
                              <span className={`w-2.5 h-2.5 rounded-[3px] ${SHOWCASE_PIECE_CLASSES.amber[darkMode ? "dark" : "light"]}`} />
                            </div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </motion.div>
              </div>

              {/* Synced Title, Subtitle & Pagination Dots */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`blocks-meta-${settings.preferredMode}`}
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.18 }}
                  className="flex flex-col items-center pointer-events-none"
                >
                  <h2 className="font-black text-lg tracking-tight leading-tight">
                    <span>{activeModeLabel}</span>{" "}
                    <span className={darkMode ? "text-[#38BDF8]" : "text-[#2B8CEE]"}>
                      · {activeModeSubtitle}
                    </span>
                  </h2>
                  <span className={`text-[11px] font-semibold mt-0.5 ${mutedTextCls}`}>
                    {t("blocks_tap_to_customize")}
                  </span>
                </motion.div>
              </AnimatePresence>

              {/* Pagination Indicator Dots */}
              <div className="flex items-center justify-center gap-1.5 pt-0.5 z-20">
                {BLOCKS_SHOWCASE_MODES.map((m, idx) => {
                  const isActive = settings.preferredMode === m;
                  const currentIdx = BLOCKS_SHOWCASE_MODES.indexOf(settings.preferredMode);
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-label={m === "rush" ? t("blocks_mode_rush") : t("blocks_mode_classic")}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        lastAudioPointerAtRef.current =
                          typeof performance !== "undefined" ? performance.now() : Date.now();
                        rotateShowcaseMode(idx > currentIdx ? 1 : -1, m);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className={`h-1.5 rounded-full border-0 p-0 cursor-pointer transition-all duration-200 ${isActive
                        ? darkMode
                          ? "w-5 bg-[#38BDF8]"
                          : "w-5 bg-[#2B8CEE]"
                        : darkMode
                          ? "w-1.5 bg-white/25 hover:bg-white/45"
                          : "w-1.5 bg-slate-300 hover:bg-slate-400"
                        }`}
                    />
                  );
                })}
              </div>
            </div>
          </motion.div>

          {/* 90ms staggered CTA Block: RESUME / MULTIPLAYER + Primary PLAY CTA */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.1 }
                : { duration: 0.24, ease: [0.22, 1, 0.36, 1], delay: 0.09 }
            }
            className="flex flex-col gap-2.5 sm:gap-3 w-full transform-gpu"
          >
            {/* RESUME (only when active saved solo session exists) + MULTIPLAYER row */}
            <div className={`grid gap-2.5 ${savedSolo ? "grid-cols-2" : "grid-cols-1"}`}>
              {savedSolo && (
                <button
                  id="blocks-home-resume-btn"
                  type="button"
                  onPointerDown={onZonePointerDown("zone2-open")}
                  onClick={handleResumeSolo}
                  className={`h-11 px-3 rounded-2xl border-0 text-xs font-extrabold tracking-wide uppercase flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-[0.98] ${focusRingCls} ${darkMode
                    ? "bg-[#1E2633] hover:bg-[#273244] text-[#7DD3FC] shadow-[0_6px_16px_rgba(0,0,0,0.28)]"
                    : "bg-white/95 hover:bg-white text-[#1D74C8] shadow-[0_6px_16px_rgba(43,140,238,0.08)]"
                    }`}
                >
                  <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {t("blocks_resume_btn")} · {savedSolo.score.toLocaleString()}
                  </span>
                </button>
              )}

              <button
                id="blocks-home-multiplayer-btn"
                type="button"
                onPointerDown={onZonePointerDown("zone2-open")}
                onClick={() => {
                  ensureKeyboardZoneAudio("zone2-open");
                  onOpenMultiplayer?.();
                }}
                className={`relative h-11 px-3 rounded-2xl border-0 text-xs font-extrabold tracking-wide uppercase flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-[0.98] ${focusRingCls} ${darkMode
                  ? "bg-[#1E2633] hover:bg-[#273244] text-[#7DD3FC] shadow-[0_6px_16px_rgba(0,0,0,0.28)]"
                  : "bg-white/95 hover:bg-white text-[#1D74C8] shadow-[0_6px_16px_rgba(43,140,238,0.08)]"
                  }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span>{t("blocks_multiplayer_btn")}</span>
                {pendingRoom && (
                  <span
                    id="blocks-home-multiplayer-pending-dot"
                    aria-hidden="true"
                    className="absolute top-2 right-2 inline-flex h-2.5 w-2.5 items-center justify-center"
                  >
                    <span
                      className={`absolute inset-0 rounded-full animate-ping motion-reduce:animate-none ${darkMode ? "bg-[#38BDF8]/60" : "bg-[#2B8CEE]/55"
                        }`}
                    />
                    <span
                      className={`relative h-2 w-2 rounded-full ${darkMode ? "bg-[#38BDF8]" : "bg-[#2B8CEE]"
                        }`}
                    />
                  </span>
                )}
              </button>
            </div>

            {/* Primary PLAY CTA */}
            <button
              id="blocks-play-cta"
              type="button"
              onPointerDown={onZonePointerDown("zone2-open")}
              onClick={handleOpenPlaySheet}
              className={`w-full py-3.5 sm:py-4 px-6 rounded-2xl border-0 font-black text-sm tracking-wider uppercase flex items-center justify-center gap-2.5 cursor-pointer transition-all active:scale-[0.98] ${focusRingCls} ${darkMode
                ? "bg-[#38BDF8] hover:bg-[#56CAF9] text-[#082032] shadow-[0_8px_24px_rgba(56,189,248,0.28)]"
                : "bg-[#2B8CEE] hover:bg-[#227AD6] text-white shadow-[0_8px_24px_rgba(43,140,238,0.28)]"
                }`}
            >
              <Play className="w-5 h-5 fill-current stroke-[2.2]" />
              <span>{t("blocks_play_cta")}</span>
            </button>
          </motion.div>

          {/* 135ms staggered Shelf Row (zero focus-ring clipping) */}
          {onSelectShelfGame && (
            <motion.div
              ref={shelfContainerRef}
              onKeyDown={handleShelfKeyDown}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0.1 }
                  : { duration: 0.24, ease: [0.22, 1, 0.36, 1], delay: 0.135 }
              }
              className="pt-2 p-1 -m-1 transform-gpu"
            >
              <MoLogicGamesShelf
                currentGameId="blocks"
                darkMode={darkMode}
                shelfTitle={shelfTitle}
                onSelectGame={onSelectShelfGame}
                resetKey={shelfResetKey}
              />
            </motion.div>
          )}
        </div>
      </div>

      {/* Bottom-Sheet Pre-Game Setup & Customize Modal */}
      <MoModal
        isOpen={showPlaySheet}
        onClose={() => {
          setShowPlaySheet(false);
          playBlocksSignatureModalCue(false, soundEffects);
        }}
        variant="bottom-sheet"
        dialogRef={playSheetRef}
        id="blocks-play-sheet"
        ariaLabel="Block Sync Setup"
        maxWidthClass="max-w-md"
        backdropClassName="bg-black/45 backdrop-blur-[2px]"
        surfaceClassName={
          darkMode ? "bg-[#18202B] text-slate-100" : "bg-[#F9FCFF] text-[#1E293B]"
        }
        boxShadow={modeTheme.modalShadow}
      >
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 pb-[max(1rem,env(safe-area-inset-bottom,0px))] flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-col">
              <span className={`text-[10px] font-bold uppercase tracking-[0.2em] ${mutedTextCls}`}>
                MO LOGIC
              </span>
              <h2 className="text-lg font-black tracking-tight uppercase leading-none mt-0.5">
                <span>BLOCK</span>{" "}
                <span className={darkMode ? "text-[#38BDF8]" : "text-[#2B8CEE]"}>SYNC</span>
              </h2>
            </div>
            <button
              type="button"
              aria-label={t("closeBtn")}
              onPointerDown={onZonePointerDown("zone2-close")}
              onClick={() => {
                ensureKeyboardZoneAudio("zone2-close");
                setShowPlaySheet(false);
              }}
              className={modeTheme.closeButton}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Mode Tabs: Classic vs Time Rush */}
          <div
            role="tablist"
            aria-label={t("blocks_game_mode")}
            className={`p-1 rounded-2xl grid grid-cols-2 gap-1 ${darkMode ? "bg-[#121820]" : "bg-[#EAF2FA]"
              }`}
          >
            {(["classic", "rush"] as const).map((m) => {
              const active = settings.preferredMode === m;
              return (
                <button
                  key={m}
                  id={`blocks-setup-mode-${m}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onPointerDown={onZonePointerDown("zone1")}
                  onClick={() => {
                    ensureKeyboardZoneAudio("zone1");
                    updateSettings({ preferredMode: m });
                  }}
                  className={`py-2.5 px-2 rounded-xl border-0 flex flex-col items-center justify-center cursor-pointer transition-all ${active
                    ? darkMode
                      ? "bg-[#38BDF8] text-[#082032] shadow-sm"
                      : "bg-[#2B8CEE] text-white shadow-sm"
                    : darkMode
                      ? "bg-transparent text-slate-300 hover:bg-white/5"
                      : "bg-transparent text-[#46607A] hover:bg-white/60"
                    }`}
                >
                  <span className="font-bold text-xs inline-flex items-center gap-1.5">
                    {m === "rush" ? <Zap className="w-3.5 h-3.5" /> : <Layers className="w-3.5 h-3.5" />}
                    {m === "rush" ? t("blocks_mode_rush") : t("blocks_mode_classic")}
                  </span>
                  <span className={`text-[10px] mt-0.5 ${active ? "opacity-85" : "opacity-65"}`}>
                    {m === "rush" ? t("blocks_mode_rush_hint") : t("blocks_mode_classic_hint")}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Time Limit (when Time Rush is selected) */}
          {settings.preferredMode === "rush" && (
            <div className="flex flex-col gap-2">
              <span className={`text-[11px] font-bold uppercase tracking-wider inline-flex items-center gap-1.5 ${mutedTextCls}`}>
                <Clock className="w-3.5 h-3.5" />
                {t("blocks_time_limit_label")}
              </span>
              <div className="grid grid-cols-4 gap-2">
                {RUSH_DURATIONS.map((sec) => {
                  const active = settings.rushTimeLimitSec === sec;
                  return (
                    <button
                      key={sec}
                      type="button"
                      onPointerDown={onZonePointerDown("zone1")}
                      onClick={() => {
                        ensureKeyboardZoneAudio("zone1");
                        updateSettings({ rushTimeLimitSec: sec });
                      }}
                      className={`py-2.5 rounded-2xl border-0 text-xs font-extrabold tabular-nums cursor-pointer transition-all ${active
                        ? darkMode
                          ? "bg-[#38BDF8]/25 text-[#7DD3FC] ring-2 ring-inset ring-[#38BDF8]"
                          : "bg-[#DCEEFF] text-[#1D74C8] ring-2 ring-inset ring-[#2B8CEE]"
                        : darkMode
                          ? "bg-[#202B38] text-slate-300 hover:bg-[#283647]"
                          : "bg-[#EEF5FC] text-[#46607A] hover:bg-[#E1EEF9]"
                        }`}
                    >
                      {t("blocks_min_short", { min: sec / 60 })}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Undo Toggle */}
          <button
            id="blocks-setup-undo-toggle"
            type="button"
            aria-pressed={settings.undoAllowed}
            onPointerDown={onZonePointerDown("zone1")}
            onClick={() => {
              ensureKeyboardZoneAudio("zone1");
              updateSettings({ undoAllowed: !settings.undoAllowed });
            }}
            className={`w-full px-3.5 py-3 rounded-2xl border-0 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${darkMode ? "bg-[#202B38] text-slate-100" : "bg-[#EEF5FC] text-[#1E293B]"
              }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Undo2 className="w-4 h-4 shrink-0 opacity-80" />
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold">{t("blocks_allow_undo")}</span>
                <span className={`text-[10.5px] ${mutedTextCls}`}>{t("blocks_undo_hint")}</span>
              </div>
            </div>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${settings.undoAllowed
                ? darkMode
                  ? "bg-[#38BDF8] text-[#082032]"
                  : "bg-[#2B8CEE] text-white"
                : darkMode
                  ? "bg-white/10 text-slate-400"
                  : "bg-slate-200 text-slate-600"
                }`}
            >
              {settings.undoAllowed ? t("blocks_undo_on") : t("blocks_undo_off")}
            </span>
          </button>

          {/* Start Game CTA */}
          <button
            id="blocks-sheet-start-btn"
            type="button"
            onPointerDown={onZonePointerDown("zone2-open")}
            onClick={handleStartConfiguredGame}
            className={`w-full mt-1 py-3.5 px-6 rounded-2xl border-0 font-black text-sm tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] ${darkMode
              ? "bg-[#38BDF8] hover:bg-[#56CAF9] text-[#082032] shadow-[0_8px_22px_rgba(56,189,248,0.28)]"
              : "bg-[#2B8CEE] hover:bg-[#227AD6] text-white shadow-[0_8px_22px_rgba(43,140,238,0.28)]"
              }`}
          >
            <Play className="w-4 h-4 fill-current stroke-[2.2]" />
            <span>{t("blocks_start_game")}</span>
          </button>
        </div>
      </MoModal>

      {/* Bottom-Sheet Statistics Info Sheet (Top Best Record Card) */}
      <MoModal
        isOpen={showStatsSheet}
        onClose={() => {
          setShowStatsSheet(false);
          playBlocksSignatureModalCue(false, soundEffects);
        }}
        variant="bottom-sheet"
        dialogRef={statsSheetRef}
        id="blocks-home-stats-sheet"
        ariaLabel={t("blocks_statistics")}
        maxWidthClass="max-w-md"
        backdropClassName="bg-black/45 backdrop-blur-[2px]"
        surfaceClassName={
          darkMode ? "bg-[#18202B] text-slate-100" : "bg-[#F9FCFF] text-[#1E293B]"
        }
        boxShadow={modeTheme.modalShadow}
      >
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 pb-[max(1rem,env(safe-area-inset-bottom,0px))] flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className={`text-[10px] font-bold uppercase tracking-widest ${darkMode ? "text-[#38BDF8]" : "text-[#2B8CEE]"}`}>
                Block Sync
              </p>
              <h2 className="text-lg font-black tracking-tight">{t("blocks_statistics")}</h2>
            </div>
            <button
              type="button"
              aria-label={t("closeBtn")}
              onPointerDown={onZonePointerDown("zone2-close")}
              onClick={() => {
                ensureKeyboardZoneAudio("zone2-close");
                setShowStatsSheet(false);
              }}
              className={modeTheme.closeButton}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className={`p-3 rounded-2xl flex flex-col gap-1 ${darkMode ? "bg-[#202B38]" : "bg-[#EBF4FC]"}`}>
              <span className={`text-[10px] font-bold uppercase ${mutedTextCls}`}>{t("blocks_best_score_label")}</span>
              <span className="font-black text-base tabular-nums">{vault.bestScore.toLocaleString()}</span>
            </div>
            <div className={`p-3 rounded-2xl flex flex-col gap-1 ${darkMode ? "bg-[#202B38]" : "bg-[#EBF4FC]"}`}>
              <span className={`text-[10px] font-bold uppercase ${mutedTextCls}`}>{t("blocks_played_label")}</span>
              <span className="font-black text-base tabular-nums">{vault.gamesPlayed || 0}</span>
            </div>
            <div className={`p-3 rounded-2xl flex flex-col gap-1 ${darkMode ? "bg-[#202B38]" : "bg-[#EBF4FC]"}`}>
              <span className={`text-[10px] font-bold uppercase ${mutedTextCls}`}>{t("blocks_average_label")}</span>
              <span className="font-black text-base tabular-nums">{averageScore.toLocaleString()}</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedTextCls}`}>
              {t("blocks_personal_top_runs")}
            </span>
            {(vault.topRuns || []).length === 0 ? (
              <div className={`p-4 rounded-2xl text-center text-xs ${darkMode ? "bg-[#141A21] text-slate-400" : "bg-[#EFF6FD] text-[#587089]"}`}>
                {t("blocks_complete_to_rank")}
              </div>
            ) : (
              <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pr-1">
                {(vault.topRuns || []).slice(0, 8).map((run, idx) => (
                  <div
                    key={run.id}
                    className={`px-3 py-2.5 rounded-2xl flex items-center justify-between text-xs ${darkMode ? "bg-[#202B38]" : "bg-[#EFF6FD]"
                      }`}
                  >
                    <div className="flex items-center gap-2">
                      {idx === 0 ? (
                        <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 opacity-55 shrink-0" />
                      )}
                      <span className="font-bold">#{idx + 1}</span>
                    </div>
                    <span className="font-black tabular-nums">{run.score.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </MoModal>

      {/* Bottom-Sheet Daily Info Sheet (Top Daily Card when completed) */}
      <MoModal
        isOpen={Boolean(showDailySheet && dailyRecord)}
        onClose={() => {
          setShowDailySheet(false);
          playBlocksSignatureModalCue(false, soundEffects);
        }}
        variant="bottom-sheet"
        dialogRef={dailySheetRef}
        id="blocks-daily-result-modal"
        ariaLabel={t("blocks_daily_official_result")}
        maxWidthClass="max-w-sm"
        backdropClassName="bg-black/45 backdrop-blur-[2px]"
        surfaceClassName={
          darkMode ? "bg-[#18202B] text-slate-100" : "bg-[#F9FCFF] text-[#1E293B]"
        }
        boxShadow={modeTheme.modalShadow}
      >
        {dailyRecord && (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 pb-[max(1rem,env(safe-area-inset-bottom,0px))] flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className={`text-[10px] font-bold uppercase tracking-widest ${darkMode ? "text-[#38BDF8]" : "text-[#2B8CEE]"}`}>
                  {t("blocks_daily_seed")} · {todayKey}
                </p>
                <h2 className="text-xl font-black tracking-tight mt-0.5">
                  {t("blocks_daily_official_result")}
                </h2>
              </div>
              <button
                type="button"
                aria-label={t("closeBtn")}
                onPointerDown={onZonePointerDown("zone2-close")}
                onClick={() => {
                  ensureKeyboardZoneAudio("zone2-close");
                  setShowDailySheet(false);
                }}
                className={modeTheme.closeButton}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className={`p-4 rounded-2xl text-center ${darkMode ? "bg-[#202B38]" : "bg-[#EBF4FC]"}`}>
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest opacity-70">
                <Award className="w-3.5 h-3.5" /> {t("blocks_daily_official_score")}
              </span>
              <p className="text-3xl font-black tabular-nums mt-0.5">
                {dailyRecord.score.toLocaleString()}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className={`p-3 rounded-2xl ${darkMode ? "bg-[#202B38]" : "bg-[#EFF6FD]"}`}>
                <span className="opacity-65 font-semibold block">{t("blocks_daily_lines")}</span>
                <span className="text-base font-black tabular-nums">{dailyRecord.linesCleared}</span>
              </div>
              <div className={`p-3 rounded-2xl ${darkMode ? "bg-[#202B38]" : "bg-[#EFF6FD]"}`}>
                <span className="opacity-65 font-semibold block">{t("blocks_daily_best_combo")}</span>
                <span className="text-base font-black tabular-nums">{dailyRecord.bestCombo}×</span>
              </div>
              <div className={`p-3 rounded-2xl ${darkMode ? "bg-[#202B38]" : "bg-[#EFF6FD]"}`}>
                <span className="opacity-65 font-semibold block">{t("blocks_daily_streak")}</span>
                <span className="text-base font-black tabular-nums">{dailyState.dailyStreak || 1}d</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onPointerDown={onZonePointerDown("zone2-open")}
                onClick={handlePracticeDaily}
                className={`py-3 px-3 rounded-2xl border-0 font-bold text-xs uppercase tracking-wider cursor-pointer ${darkMode ? "bg-[#202B38] text-[#7DD3FC]" : "bg-[#E6F2FC] text-[#1D74C8]"
                  }`}
              >
                {t("blocks_daily_practice_replay")}
              </button>
              <button
                type="button"
                onPointerDown={onZonePointerDown("zone1")}
                onClick={() => {
                  ensureKeyboardZoneAudio("zone1");
                  setShowDailySheet(false);
                }}
                className={`py-3 px-3 rounded-2xl border-0 font-bold text-xs uppercase tracking-wider cursor-pointer ${darkMode ? "bg-[#38BDF8] text-[#082032]" : "bg-[#2B8CEE] text-white"
                  }`}
              >
                {t("blocks_confirm")}
              </button>
            </div>
          </div>
        )}
      </MoModal>
    </main>
  );
};
