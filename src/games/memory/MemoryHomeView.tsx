import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { animate, AnimatePresence, motion, useMotionValue, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  Award,
  BarChart2,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Users,
  X,
} from "lucide-react";
import { MEMORY_CATEGORIES, MEMORY_CARD_ITEMS } from "./cardPacks";
import {
  playMemoryGameStart,
  playMemorySignatureModalCue,
  playMemoryTumblerWhoosh,
  triggerMemoryHaptic,
} from "./memoryAudio";
import {
  fetchMemoryDailyTop20,
  type MemoryDailyLeaderboardEntry,
} from "./memoryDailyCloud";
import { MemoryDailyLeaderboard } from "./MemoryDailyLeaderboard";
import {
  getMostRecentPendingMemoryRoom,
  loadMemorySettings,
  loadMemoryVault,
  MEMORY_STORAGE_EVENT,
  saveMemorySettings,
} from "./memoryStorage";
import type {
  ClassicGridSize,
  FlashSpeedMs,
  FlashTileCount,
  MemoryCardItem,
  MemoryCategoryId,
  MemoryMode,
  MemoryPendingRoomSession,
  MemoryRoomConfig,
  MemorySavedSoloSession,
  MemorySettingsData,
  MemoryVaultData,
  WavePeekDurationMs,
} from "./memoryTypes";
import { getPastelHaloBackground, MemoryVectorIcon } from "./MemoryVectorIcon";
import { useMemoryEngine } from "./useMemoryEngine";
import { MoLogicGamesShelf } from "../../core/ui/MoLogicGamesShelf";
import { MoModal } from "../../core/ui/MoModal";
import type { MoLogicGameId } from "../../utils/gameThemeRegistry";
import {
  handleRovingMenuArrowKey,
  hasActiveModalKeyboardLayer,
  isEditableEventTarget,
  useTopmostModalKeyboardLayer,
} from "../../utils/keyboardControls";
import { playMoAirDewClick } from "../../utils/soundEffects";
import { useTranslation } from "../../i18n/useTranslation";

export interface MemoryLaunchConfig {
  mode: MemoryMode;
  gridSize: ClassicGridSize | FlashTileCount;
  categories: MemoryCategoryId[];
  seed: number | string;
  showLabelsClassic: boolean;
  wavePeekEnabled: boolean;
  wavePeekDurationMs?: WavePeekDurationMs;
  flashSpeedMs?: FlashSpeedMs;
  timeRushEnabled: boolean;
  isDaily?: boolean;
  dailyDateKey?: string;
  resumeSession?: MemorySavedSoloSession | null;
  multiplayerRoom?: MemoryRoomConfig | null;
  pendingRoomSession?: MemoryPendingRoomSession | null;
}

export interface MemoryHomeViewProps {
  uid?: string | null;
  darkMode: boolean;
  soundEffects: boolean;
  vibrations: boolean;
  onStartGame: (config: MemoryLaunchConfig) => void;
  onOpenMultiplayer?: () => void;
  onSelectShelfGame?: (targetGame: MoLogicGameId) => void;
  shelfTitle?: string;
  shelfResetKey?: number | string;
  onModalOpenChange?: (isOpen: boolean) => void;
  closeModalRef?: React.MutableRefObject<(() => boolean) | null>;
}

const MEMORY_PACK_ARTWORK_STYLES: Record<
  MemoryCategoryId,
  {
    gradientLight: string;
    gradientDark: string;
    inkLight: string;
    inkDark: string;
    ringLight: string;
    ringDark: string;
  }
> = {
  nature: {
    gradientLight: "linear-gradient(150deg, #D1FAE5 0%, #6EE7B7 100%)",
    gradientDark: "linear-gradient(150deg, #123629 0%, #0D503A 100%)",
    inkLight: "#064E3B",
    inkDark: "#ECFDF5",
    ringLight: "#059669",
    ringDark: "#34D399",
  },
  animals: {
    gradientLight: "linear-gradient(150deg, #FEF3C7 0%, #FCD34D 100%)",
    gradientDark: "linear-gradient(150deg, #3A2910 0%, #593B13 100%)",
    inkLight: "#78350F",
    inkDark: "#FEF3C7",
    ringLight: "#D97706",
    ringDark: "#FBBF24",
  },
  food: {
    gradientLight: "linear-gradient(150deg, #FFE4E6 0%, #FDA4AF 100%)",
    gradientDark: "linear-gradient(150deg, #3B1623 0%, #5E1E33 100%)",
    inkLight: "#881337",
    inkDark: "#FFE4E6",
    ringLight: "#E11D48",
    ringDark: "#FB7185",
  },
  space: {
    gradientLight: "linear-gradient(150deg, #EDE9FE 0%, #C4B5FD 100%)",
    gradientDark: "linear-gradient(150deg, #251B42 0%, #3E296D 100%)",
    inkLight: "#4C1D95",
    inkDark: "#F3E8FF",
    ringLight: "#7C3AED",
    ringDark: "#A78BFA",
  },
  flags: {
    gradientLight: "linear-gradient(150deg, #E0F2FE 0%, #7DD3FC 100%)",
    gradientDark: "linear-gradient(150deg, #112C42 0%, #164467 100%)",
    inkLight: "#0C4A6E",
    inkDark: "#E0F2FE",
    ringLight: "#0284C7",
    ringDark: "#38BDF8",
  },
  everyday: {
    gradientLight: "linear-gradient(150deg, #CCFBF1 0%, #5EEAD4 100%)",
    gradientDark: "linear-gradient(150deg, #103231 0%, #154E4B 100%)",
    inkLight: "#134E4A",
    inkDark: "#CCFBF1",
    ringLight: "#0D9488",
    ringDark: "#2DD4BF",
  },
};

function getLocalizedCategoryLabel(
  catId: MemoryCategoryId,
  t: (key: any, vars?: any) => string,
  fallback: string
): string {
  switch (catId) {
    case "nature":
      return t("memory_cat_nature");
    case "animals":
      return t("memory_cat_animals");
    case "food":
      return t("memory_cat_food");
    case "space":
      return t("memory_cat_space");
    case "flags":
      return t("memory_cat_flags");
    case "everyday":
      return t("memory_cat_everyday");
    default:
      return fallback;
  }
}

function getPackPreviewItems(
  categoryId: MemoryCategoryId
): readonly [MemoryCardItem, MemoryCardItem, MemoryCardItem] {
  const pool = MEMORY_CARD_ITEMS.filter((item) => item.category === categoryId);
  const safePool = pool.length > 0 ? pool : MEMORY_CARD_ITEMS;
  const hero = safePool[0];
  const left = safePool[1] ?? hero;
  const right = safePool[2] ?? left;
  return [hero, left, right];
}

const CLASSIC_SIZES: readonly ClassicGridSize[] = ["4x4", "4x5", "6x6"];
const FLASH_SIZES: readonly FlashTileCount[] = [6, 8, 10];
const MEMORY_SHOWCASE_MODES: readonly MemoryMode[] = ["classic", "smart", "flash"];

function formatClassicGridLabel(size: ClassicGridSize): string {
  if (size === "6x6") return "4 × 6";
  return size.replace("x", " × ");
}

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export const MemoryHomeView: React.FC<MemoryHomeViewProps> = ({
  uid = null,
  darkMode,
  soundEffects,
  vibrations,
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
  const MODE_TABS: ReadonlyArray<{ id: MemoryMode; label: string; hint: string }> = useMemo(
    () => [
      { id: "classic", label: t("memory_mode_classic"), hint: t("memory_mode_classic_hint") },
      { id: "smart", label: t("memory_mode_smart"), hint: t("memory_mode_smart_hint") },
      { id: "flash", label: t("memory_mode_flash"), hint: t("memory_mode_flash_hint") },
    ],
    [t]
  );
  const [settings, setSettings] = useState<MemorySettingsData>(() => loadMemorySettings(uid));
  const [vault, setVault] = useState<MemoryVaultData>(() => loadMemoryVault(uid));
  const [showPlaySheet, setShowPlaySheet] = useState<boolean>(false);
  const [showAllPacksSubView, setShowAllPacksSubView] = useState<boolean>(false);
  const [showStatsModal, setShowStatsModal] = useState<boolean>(false);
  const [showDailySummaryModal, setShowDailySummaryModal] = useState<boolean>(false);
  const [dailyTop20, setDailyTop20] = useState<MemoryDailyLeaderboardEntry[]>([]);
  const [dailyTop20Loading, setDailyTop20Loading] = useState<boolean>(false);
  const [multiplayerNotice, setMultiplayerNotice] = useState<boolean>(false);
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

  const todayKey = useMemo(() => getTodayDateKey(), []);
  const dailySeed = useMemo(() => `memory-daily-${todayKey}`, [todayKey]);

  const homeRootRef = useRef<HTMLElement | null>(null);
  const shelfContainerRef = useRef<HTMLDivElement | null>(null);
  const lastAudioPointerAtRef = useRef<number>(0);
  const dragRotateY = useMotionValue(0);
  const showcaseSwipeRef = useRef<{
    pointerId: number | null;
    startX: number;
    startY: number;
    dragging: boolean;
    swiped: boolean;
  }>({ pointerId: null, startX: 0, startY: 0, dragging: false, swiped: false });

  const fireZoneFeedback = useCallback(
    (zone: "zone1" | "zone2-open" | "zone2-close" | "zone3" | "game-start") => {
      if (zone === "zone1") {
        playMoAirDewClick(soundEffects);
        triggerMemoryHaptic("flip", vibrations);
      } else if (zone === "zone2-open") {
        playMemorySignatureModalCue(true, soundEffects);
        triggerMemoryHaptic("flip", vibrations);
      } else if (zone === "zone2-close") {
        playMemorySignatureModalCue(false, soundEffects);
      } else if (zone === "game-start") {
        playMemoryGameStart(soundEffects);
        triggerMemoryHaptic("match", vibrations);
      } else {
        playMemoryTumblerWhoosh(soundEffects);
        triggerMemoryHaptic("flip", vibrations);
      }
    },
    [soundEffects, vibrations]
  );

  const onZonePointerDown = useCallback(
    (zone: "zone1" | "zone2-open" | "zone2-close" | "game-start") => () => {
      lastAudioPointerAtRef.current =
        typeof performance !== "undefined" ? performance.now() : Date.now();
      fireZoneFeedback(zone);
    },
    [fireZoneFeedback]
  );

  const ensureKeyboardZoneAudio = useCallback(
    (zone: "zone1" | "zone2-open" | "zone2-close" | "game-start") => {
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      if (now - lastAudioPointerAtRef.current < 320) return;
      fireZoneFeedback(zone);
    },
    [fireZoneFeedback]
  );

  // Reload isolated vault/settings cleanly on account switch, cloud hydration, or scoped reset
  useEffect(() => {
    setSettings(loadMemorySettings(uid));
    setVault(loadMemoryVault(uid));
    setShowPlaySheet(false);
    setShowAllPacksSubView(false);
    setShowStatsModal(false);
    setShowDailySummaryModal(false);
  }, [uid]);

  const closePlaySheetModal = useCallback(() => {
    setShowAllPacksSubView(false);
    setShowPlaySheet(false);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleStorageUpdated = () => {
      setSettings(loadMemorySettings(uid));
      setVault(loadMemoryVault(uid));
    };
    window.addEventListener(MEMORY_STORAGE_EVENT, handleStorageUpdated);
    return () => {
      window.removeEventListener(MEMORY_STORAGE_EVENT, handleStorageUpdated);
    };
  }, [uid]);

  useEffect(() => {
    if (!multiplayerNotice || typeof window === "undefined") return;
    const timer = window.setTimeout(() => setMultiplayerNotice(false), 2400);
    return () => window.clearTimeout(timer);
  }, [multiplayerNotice]);

  useEffect(() => {
    if (!showDailySummaryModal) return;
    let cancelled = false;
    setDailyTop20Loading(true);
    void fetchMemoryDailyTop20(todayKey).then((entries) => {
      if (cancelled) return;
      setDailyTop20(entries);
      setDailyTop20Loading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [showDailySummaryModal, todayKey]);

  useEffect(() => {
    onModalOpenChange?.(
      showPlaySheet || showStatsModal || showDailySummaryModal
    );
  }, [
    showPlaySheet,
    showStatsModal,
    showDailySummaryModal,
    onModalOpenChange,
  ]);

  useEffect(() => {
    if (!closeModalRef) return;
    closeModalRef.current = () => {
      if (showPlaySheet) {
        if (showAllPacksSubView) {
          setShowAllPacksSubView(false);
        } else {
          closePlaySheetModal();
        }
        playMemorySignatureModalCue(false, soundEffects);
        return true;
      }
      if (showDailySummaryModal) {
        setShowDailySummaryModal(false);
        playMemorySignatureModalCue(false, soundEffects);
        return true;
      }
      if (showStatsModal) {
        setShowStatsModal(false);
        playMemorySignatureModalCue(false, soundEffects);
        return true;
      }
      return false;
    };
    return () => {
      if (closeModalRef) closeModalRef.current = null;
    };
  }, [
    closeModalRef,
    closePlaySheetModal,
    showAllPacksSubView,
    showPlaySheet,
    showStatsModal,
    showDailySummaryModal,
    soundEffects,
  ]);

  const playSheetRef = useRef<HTMLDivElement | null>(null);
  const statsModalRef = useRef<HTMLDivElement | null>(null);
  const dailySummaryModalRef = useRef<HTMLDivElement | null>(null);

  useTopmostModalKeyboardLayer(showPlaySheet, {
    id: "memory-home-play-sheet",
    priority: 45,
    containerRef: playSheetRef,
    onEscape: () => {
      if (showAllPacksSubView) {
        setShowAllPacksSubView(false);
      } else {
        closePlaySheetModal();
      }
      playMemorySignatureModalCue(false, soundEffects);
    },
    onBackspace: () => {
      if (showAllPacksSubView) {
        setShowAllPacksSubView(false);
      } else {
        closePlaySheetModal();
      }
      playMemorySignatureModalCue(false, soundEffects);
    },
  });

  useTopmostModalKeyboardLayer(showDailySummaryModal, {
    id: "memory-home-daily-summary-modal",
    priority: 45,
    containerRef: dailySummaryModalRef,
    onEscape: () => {
      setShowDailySummaryModal(false);
      playMemorySignatureModalCue(false, soundEffects);
    },
    onBackspace: () => {
      setShowDailySummaryModal(false);
      playMemorySignatureModalCue(false, soundEffects);
    },
  });

  useTopmostModalKeyboardLayer(showStatsModal, {
    id: "memory-home-stats-modal",
    priority: 44,
    containerRef: statsModalRef,
    onEscape: () => {
      setShowStatsModal(false);
      playMemorySignatureModalCue(false, soundEffects);
    },
    onBackspace: () => {
      setShowStatsModal(false);
      playMemorySignatureModalCue(false, soundEffects);
    },
  });

  // Passive Daily Challenge preview (enableTimer: false — zero background ticking or zero-move saves)
  const dailyPreview = useMemoryEngine({
    uid,
    mode: "smart",
    gridSize: "4x4",
    categories: ["nature", "animals", "food", "space", "flags", "everyday"],
    seed: dailySeed,
    enableTimer: false,
    soundEffects: false,
    vibrations: false,
  });

  const updateSettings = (patch: Partial<MemorySettingsData>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch, updatedAt: Date.now() };
      // Only persist non-empty card pack sets so unselecting all cards cleanly disables Start without reverting via sanitizer
      if (next.selectedCategories.length > 0) {
        saveMemorySettings(next, uid);
      }
      return next;
    });
  };

  const rotateShowcaseMode = useCallback(
    (direction: 1 | -1, targetMode?: MemoryMode) => {
      const currentIdx = MEMORY_SHOWCASE_MODES.indexOf(settings.preferredMode);
      const nextMode =
        targetMode ??
        MEMORY_SHOWCASE_MODES[
          (currentIdx + direction + MEMORY_SHOWCASE_MODES.length) %
            MEMORY_SHOWCASE_MODES.length
        ];
      if (nextMode === settings.preferredMode) return;
      setTumblerDirection(direction);
      fireZoneFeedback("zone3");
      updateSettings({ preferredMode: nextMode });
    },
    [settings.preferredMode, fireZoneFeedback]
  );

  // Home-level 2D Keyboard Navigation (active strictly when zero modals/sheets/overlays are open)
  useEffect(() => {
    if (
      showPlaySheet ||
      showStatsModal ||
      showDailySummaryModal ||
      typeof window === "undefined"
    ) {
      return;
    }

    const getHomeNavRows = (): HTMLElement[][] => {
      const row0 = ["memory-home-daily-card", "memory-home-best-card"]
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => Boolean(el && !el.hasAttribute("disabled")));
      const row1 = ["memory-home-showcase-card"]
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => Boolean(el));
      const row2 = ["memory-home-resume-btn", "memory-home-multiplayer-btn"]
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => Boolean(el && !el.hasAttribute("disabled")));
      const row3 = ["memory-play-cta"]
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => Boolean(el && !el.hasAttribute("disabled")));
      const shelfRow: HTMLElement[] = shelfContainerRef.current
        ? Array.from(shelfContainerRef.current.querySelectorAll<HTMLElement>("button"))
        : [];
      return [row0, row1, row2, row3, shelfRow].filter((r) => r.length > 0);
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

      const externalDialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
      const hasOpenDialog = Array.from(externalDialogs).some((el) => {
        if (el.closest('[aria-hidden="true"]')) return false;
        const style = window.getComputedStyle(el as HTMLElement);
        return style.display !== "none" && style.visibility !== "hidden" && style.opacity !== "0";
      });
      if (hasOpenDialog) return;

      const activeEl = document.activeElement as HTMLElement | null;
      const isInsideHome = activeEl && homeRootRef.current?.contains(activeEl);

      if (
        (e.key === "ArrowLeft" || e.key === "ArrowRight") &&
        (activeEl?.id === "memory-home-showcase-card" ||
          activeEl?.id === "memory-showcase-prev-mode" ||
          activeEl?.id === "memory-showcase-next-mode")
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
    showStatsModal,
    showDailySummaryModal,
    prefersReducedMotion,
    rotateShowcaseMode,
  ]);

  const toggleCategory = (catId: MemoryCategoryId) => {
    const exists = settings.selectedCategories.includes(catId);
    const nextCats = exists
      ? settings.selectedCategories.filter((c) => c !== catId)
      : [...settings.selectedCategories, catId];
    ensureKeyboardZoneAudio("zone1");
    updateSettings({ selectedCategories: nextCats });
  };

  const toggleAllCategories = () => {
    ensureKeyboardZoneAudio("zone1");
    const allSelected = settings.selectedCategories.length >= MEMORY_CATEGORIES.length;
    updateSettings({
      selectedCategories: allSelected ? [] : MEMORY_CATEGORIES.map((c) => c.id),
    });
  };

  const selectOnlyCategory = (catId: MemoryCategoryId) => {
    ensureKeyboardZoneAudio("zone1");
    updateSettings({ selectedCategories: [catId] });
  };

  const activeCategorySummary = useMemo(() => {
    if (settings.selectedCategories.length === 0) {
      return t("memory_select_pack_prompt");
    }
    if (settings.selectedCategories.length >= MEMORY_CATEGORIES.length) {
      return t("memory_all_mix");
    }
    const first = MEMORY_CATEGORIES.find((c) => c.id === settings.selectedCategories[0]);
    const firstLabel = first ? getLocalizedCategoryLabel(first.id, t, first.label) : t("memory_all_mix");
    if (settings.selectedCategories.length === 1) {
      return firstLabel;
    }
    return `${firstLabel} + ${settings.selectedCategories.length - 1}`;
  }, [settings.selectedCategories, t]);

  const activeGridSize =
    settings.preferredMode === "flash" ? settings.flashTileCount : settings.classicGridSize;

  const activeModeMeta =
    MODE_TABS.find((t) => t.id === settings.preferredMode) ?? MODE_TABS[0];

  const activeSizeLabel =
    settings.preferredMode === "flash"
      ? t("memory_tiles_suffix", { count: settings.flashTileCount })
      : formatClassicGridLabel(settings.classicGridSize);

  const showcaseItems = useMemo<
    readonly [MemoryCardItem, MemoryCardItem, MemoryCardItem]
  >(() => {
    const activeCats =
      settings.selectedCategories.length > 0
        ? settings.selectedCategories
        : (["nature"] as const);
    if (activeCats.length === 1) {
      return getPackPreviewItems(activeCats[0]);
    }
    if (activeCats.length === 2) {
      const firstPack = getPackPreviewItems(activeCats[0]);
      const secondPack = getPackPreviewItems(activeCats[1]);
      return [firstPack[0], secondPack[0], firstPack[1]];
    }
    return [
      getPackPreviewItems(activeCats[0])[0],
      getPackPreviewItems(activeCats[1])[0],
      getPackPreviewItems(activeCats[2])[0],
    ];
  }, [settings.selectedCategories]);

  const activeModeRecord = vault.bestByMode[settings.preferredMode];
  const dailyRecord = vault.dailyCompleted[todayKey];

  const handleOpenPlaySheet = () => {
    ensureKeyboardZoneAudio("zone2-open");
    setShowAllPacksSubView(false);
    setShowPlaySheet(true);
  };

  const handleStartFromSheet = () => {
    if (settings.selectedCategories.length === 0) {
      triggerMemoryHaptic("mismatch", vibrations);
      return;
    }
    const unifiedPeekMs = settings.wavePeekDurationMs ?? 3000;
    ensureKeyboardZoneAudio("game-start");
    closePlaySheetModal();
    onStartGame({
      mode: settings.preferredMode,
      gridSize: activeGridSize,
      categories: settings.selectedCategories,
      seed: `${settings.preferredMode}-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
      showLabelsClassic: false,
      wavePeekEnabled:
        settings.preferredMode === "flash" ? true : settings.wavePeekEnabled,
      wavePeekDurationMs: unifiedPeekMs,
      flashSpeedMs: unifiedPeekMs,
      timeRushEnabled: false,
    });
  };

  const handlePlayDaily = () => {
    if (dailyRecord) {
      ensureKeyboardZoneAudio("zone2-open");
      setShowDailySummaryModal(true);
      return;
    }
    ensureKeyboardZoneAudio("game-start");
    onStartGame({
      mode: "smart",
      gridSize: "4x4",
      categories: MEMORY_CATEGORIES.map((c) => c.id),
      seed: dailySeed,
      showLabelsClassic: false,
      wavePeekEnabled: true,
      timeRushEnabled: false,
      isDaily: true,
      dailyDateKey: todayKey,
    });
  };

  const handlePracticeDailyReplay = () => {
    ensureKeyboardZoneAudio("game-start");
    setShowDailySummaryModal(false);
    onStartGame({
      mode: "smart",
      gridSize: "4x4",
      categories: MEMORY_CATEGORIES.map((c) => c.id),
      seed: dailySeed,
      showLabelsClassic: false,
      wavePeekEnabled: true,
      timeRushEnabled: false,
      isDaily: true,
      dailyDateKey: todayKey,
    });
  };

  const savedSolo = vault.inProgressSolo ?? null;
  const pendingMemoryRoom = useMemo(
    () => getMostRecentPendingMemoryRoom(uid),
    [uid, vault]
  );

  const handleResumeSolo = () => {
    if (!savedSolo) return;
    ensureKeyboardZoneAudio("game-start");
    onStartGame({
      mode: savedSolo.mode,
      gridSize: savedSolo.gridSize,
      categories: savedSolo.categories,
      seed: savedSolo.seed,
      showLabelsClassic: savedSolo.showLabelsClassic,
      wavePeekEnabled: savedSolo.wavePeekEnabled,
      wavePeekDurationMs: savedSolo.wavePeekDurationMs ?? 3000,
      flashSpeedMs: savedSolo.flashSpeedMs ?? 2500,
      timeRushEnabled: savedSolo.timeRushEnabled,
      resumeSession: savedSolo,
    });
  };

  const handleOpenMultiplayerClick = () => {
    ensureKeyboardZoneAudio("zone2-open");
    if (onOpenMultiplayer) {
      onOpenMultiplayer();
      return;
    }
    setMultiplayerNotice(true);
  };

  const surfaceCls = darkMode
    ? "bg-[#1C1829] text-slate-100 shadow-[0_8px_28px_rgba(0,0,0,0.34)]"
    : "bg-white/95 text-[#241B35] shadow-[0_8px_28px_rgba(124,58,237,0.06)]";

  const mutedTextCls = darkMode ? "text-slate-400" : "text-[#6B5B8A]";

  const showcaseHeroItem = showcaseItems[0];
  const showcaseCompanionA = showcaseItems[1];
  const showcaseCompanionB = showcaseItems[2];
  const showcaseHeroHex = darkMode ? showcaseHeroItem.hexDark : showcaseHeroItem.hexLight;
  const showcaseCompAHex = darkMode ? showcaseCompanionA.hexDark : showcaseCompanionA.hexLight;
  const showcaseCompBHex = darkMode ? showcaseCompanionB.hexDark : showcaseCompanionB.hexLight;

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

  const handleShelfKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight" && e.key !== "Home" && e.key !== "End") {
      return;
    }
    const buttons: HTMLButtonElement[] = shelfContainerRef.current
      ? Array.from(shelfContainerRef.current.querySelectorAll<HTMLButtonElement>("button"))
      : [];
    if (buttons.length === 0) return;
    handleRovingMenuArrowKey(e.nativeEvent, buttons, "horizontal");
  };

  const shouldFloatIdle = !prefersReducedMotion && isPageVisible;

  return (
    <main
      ref={homeRootRef}
      id="memory-home-view"
      className={`flex-1 min-h-0 h-full w-full overflow-y-auto overscroll-y-contain flex flex-col items-center px-3 sm:px-6 pt-[calc(98px+env(safe-area-inset-top,0px))] pb-[env(safe-area-inset-bottom,0px)] select-none transition-colors duration-300 ${
        darkMode ? "bg-[#13111C] text-slate-100" : "bg-[#F7F5FC] text-[#241B35]"
      }`}
    >
      <style>{`
        @keyframes memHomeFloatUp {
          0%, 100% { transform: translate3d(0, -3px, 0); }
          50% { transform: translate3d(0, 3px, 0); }
        }
        @keyframes memHomeFloatDown {
          0%, 100% { transform: translate3d(0, 3px, 0); }
          50% { transform: translate3d(0, -3px, 0); }
        }
        .mem-home-float-up {
          animation: memHomeFloatUp 3.6s ease-in-out infinite;
          will-change: transform;
        }
        .mem-home-float-down {
          animation: memHomeFloatDown 3.6s ease-in-out infinite;
          will-change: transform;
        }
        @media (prefers-reduced-motion: reduce) {
          .mem-home-float-up,
          .mem-home-float-down {
            animation: none !important;
          }
        }
      `}</style>
      <div className="w-full max-w-md mx-auto flex-1 min-h-full flex flex-col justify-between gap-3 sm:gap-4 pt-4 pb-5 sm:pt-5 sm:pb-8">
        {/* 1. TOP ANCHOR (0ms Staggered GPU Entrance): DAILY & BEST RECORD */}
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
            id="memory-home-daily-card"
            type="button"
            onPointerDown={onZonePointerDown(dailyRecord ? "zone2-open" : "game-start")}
            onClick={handlePlayDaily}
            className={`p-3.5 rounded-3xl border-0 text-left flex flex-col justify-between gap-2 cursor-pointer transition-all active:scale-[0.98] ${
              darkMode
                ? "bg-[#221D35] hover:bg-[#292340] shadow-[0_8px_24px_rgba(0,0,0,0.32)]"
                : "bg-[#EFEAFF] hover:bg-[#E7DFFE] shadow-[0_8px_24px_rgba(124,58,237,0.08)]"
            }`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest ${
                  darkMode ? "text-[#C4B5FD]" : "text-[#6D28D9]"
                }`}
              >
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                {t("memory_daily_label")}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  dailyRecord
                    ? darkMode
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-emerald-100 text-emerald-800"
                    : darkMode
                      ? "bg-[#A78BFA]/20 text-[#DDD6FE]"
                      : "bg-white/90 text-[#7C3AED]"
                }`}
              >
                {dailyRecord ? `${dailyRecord.accuracyPct}%` : t("memory_pairs_count", { count: dailyPreview.totalPairs })}
              </span>
            </div>
            <div>
              <p className="font-black text-sm tracking-tight leading-snug">{t("memory_daily_seed")}</p>
              <p className={`text-[11px] font-medium mt-0.5 ${mutedTextCls}`}>
                {dailyRecord ? t("memory_completed_view_stats") : t("memory_daily_ready")}
              </p>
            </div>
          </button>

          <button
            id="memory-home-best-card"
            type="button"
            onPointerDown={onZonePointerDown("zone2-open")}
            onClick={() => {
              ensureKeyboardZoneAudio("zone2-open");
              setShowStatsModal(true);
            }}
            className={`p-3.5 rounded-3xl border-0 text-left flex flex-col justify-between gap-2 cursor-pointer transition-all active:scale-[0.98] ${surfaceCls}`}
          >
            <div className="flex items-center justify-between gap-1.5">
              <span
                className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest ${
                  darkMode ? "text-[#A78BFA]" : "text-[#7C3AED]"
                }`}
              >
                <BarChart2 className="w-3.5 h-3.5 shrink-0" />
                {t("memory_best_record")}
              </span>
              <span className={`text-[10px] font-semibold uppercase ${mutedTextCls}`}>
                {activeModeMeta.label}
              </span>
            </div>
            <div>
              <p className="font-black text-lg tabular-nums leading-none">
                {activeModeRecord.bestScore > 0
                  ? activeModeRecord.bestScore.toLocaleString()
                  : "--"}
              </p>
              <p className={`text-[11px] font-medium mt-1 ${mutedTextCls}`}>
                {activeModeRecord.bestAccuracyPct > 0
                  ? t("memory_accuracy_pct", { pct: activeModeRecord.bestAccuracyPct })
                  : t("memory_tap_for_stats")}
              </p>
            </div>
          </button>
        </motion.div>

        {/* 2. MIDDLE NEGATIVE SPACE: Compressed Breathing Room */}
        <div className="flex-1 min-h-[4px] max-h-[20px] flex flex-col items-center justify-center">
          {multiplayerNotice && (
            <div
              role="status"
              className={`px-3.5 py-2 rounded-full text-xs font-bold shadow-sm transition-opacity ${
                darkMode
                  ? "bg-[#26203A] text-[#DDD6FE]"
                  : "bg-white text-[#5B21B6] shadow-[0_6px_18px_rgba(124,58,237,0.08)]"
              }`}
            >
              Connect to open Memory Sync Multiplayer
            </div>
          )}
        </div>

        {/* 3. LIFTED BOTTOM ACTION STACK: Interactive 3D Tumbler Showcase + Action Row + Play CTA + Mo Logic Shelf */}
        <div className="flex flex-col gap-2.5 sm:gap-3 w-full shrink-0">
          {/* Interactive 3D Silk-Porcelain Tumbler Showcase (45ms staggered GPU entrance + Live Finger Drag Tilt) */}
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
            id="memory-home-showcase-card"
            role="button"
            tabIndex={0}
            aria-label={`${activeModeMeta.label} · ${activeSizeLabel}. ${t("memory_tap_to_customize")}`}
            onPointerDown={(e) => {
              showcaseSwipeRef.current = {
                pointerId: e.pointerId,
                startX: e.clientX,
                startY: e.clientY,
                dragging: false,
                swiped: false,
              };
            }}
            onPointerMove={(e) => {
              const st = showcaseSwipeRef.current;
              if (st.pointerId !== e.pointerId) return;
              const dx = e.clientX - st.startX;
              const dy = e.clientY - st.startY;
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
            className={`relative overflow-hidden touch-pan-y w-full pt-6 pb-4 sm:pt-7 sm:pb-5 px-8 rounded-3xl border-0 flex flex-col items-center justify-center text-center gap-3 cursor-pointer transition-all active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${
              darkMode
                ? "focus-visible:ring-[#A78BFA]"
                : "focus-visible:ring-[#7C3AED]"
            } ${surfaceCls}`}
          >
            {/* Seamless Edge-Aligned Borderless Chevrons */}
            <button
              type="button"
              id="memory-showcase-prev-mode"
              aria-label={t("memory_mode_classic")}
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
              id="memory-showcase-next-mode"
              aria-label={t("memory_mode_flash")}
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

            {/* In-Place 3D Silk-Porcelain Cylinder Stage with Live Finger-Tracking Tilt & Pop-Out */}
            <div
              className="relative w-full h-[120px] sm:h-[132px] flex items-center justify-center pointer-events-none overflow-visible"
              style={{ perspective: "900px" }}
              aria-hidden="true"
            >
              <motion.div
                style={{
                  transformStyle: "preserve-3d",
                  rotateY: dragRotateY,
                }}
                className="relative flex items-center justify-center transform-gpu overflow-visible"
              >
                <AnimatePresence mode="popLayout" custom={tumblerDirection} initial={false}>
                  <motion.div
                    key={`${settings.preferredMode}-${activeSizeLabel}`}
                    custom={tumblerDirection}
                    variants={tumblerVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={
                      prefersReducedMotion
                        ? { duration: 0.14 }
                        : { type: "spring", duration: 0.3, bounce: 0.22 }
                    }
                    style={{ transformStyle: "preserve-3d" }}
                    className="relative w-52 sm:w-56 h-[112px] sm:h-[124px] flex items-center justify-center transform-gpu overflow-visible"
                  >
                    {settings.preferredMode === "classic" ? (
                      /* Classic (Icon Pairs): 3 layered tactile cards with oversized Pop-Out front hero */
                      <>
                        <div className={`absolute ${shouldFloatIdle ? "mem-home-float-down" : ""}`}>
                          <div
                            style={{
                              transform: "rotate(-12deg) translate(-34px, 6px) translateZ(6px)",
                              backgroundColor: getPastelHaloBackground(
                                showcaseCompAHex,
                                darkMode ? 0.22 : 0.16
                              ),
                            }}
                            className={`w-[68px] h-[84px] rounded-[24%] p-1.5 flex items-center justify-center ${
                              darkMode
                                ? "border border-violet-300/20 shadow-[inset_0_2px_3px_rgba(255,255,255,0.2),inset_0_-3px_5px_rgba(0,0,0,0.45),0_10px_20px_rgba(0,0,0,0.48)]"
                                : "bg-white border border-white shadow-[inset_0_2px_3px_rgba(255,255,255,0.9),inset_0_-2px_4px_rgba(124,58,237,0.14),0_8px_18px_rgba(124,58,237,0.12)]"
                            }`}
                          >
                            <MemoryVectorIcon
                              item={showcaseCompanionA}
                              darkMode={darkMode}
                              className="w-[86%] h-[86%]"
                            />
                          </div>
                        </div>

                        <div className={`absolute ${shouldFloatIdle ? "mem-home-float-down" : ""}`}>
                          <div
                            style={{
                              transform: "rotate(10deg) translate(32px, 5px) translateZ(10px)",
                            }}
                            className={`w-[68px] h-[84px] rounded-[24%] p-1.5 flex items-center justify-center opacity-95 ${
                              darkMode
                                ? "bg-gradient-to-b from-[#28223E] to-[#1E1932] border border-violet-300/22 shadow-[inset_0_2px_3px_rgba(255,255,255,0.22),inset_0_-3px_5px_rgba(12,9,22,0.68),0_10px_22px_rgba(0,0,0,0.5)]"
                                : "bg-gradient-to-b from-white to-[#F3F0FF] border border-[#DDD6FE] shadow-[inset_0_2px_3px_rgba(255,255,255,0.92),inset_0_-2px_4px_rgba(124,58,237,0.16),0_10px_22px_rgba(124,58,237,0.14)]"
                            }`}
                          >
                            <svg
                              viewBox="0 0 24 24"
                              aria-hidden="true"
                              className={`w-[54%] h-[54%] ${
                                darkMode ? "text-[#C4B5FD]" : "text-[#6D5BD0]"
                              }`}
                              fill="none"
                            >
                              <path
                                d="M8.8 9.1a3.2 3.2 0 0 1 6.1 1.35c0 1.95-2.9 2.55-2.9 4.25"
                                stroke="currentColor"
                                strokeWidth="2.8"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                              <circle cx="12" cy="18.25" r="1.55" fill="currentColor" />
                            </svg>
                          </div>
                        </div>

                        <div className={`relative ${shouldFloatIdle ? "mem-home-float-up" : ""}`}>
                          <div
                            style={{
                              transform: "rotate(-2deg) translateY(2px) translateZ(22px)",
                              backgroundColor: getPastelHaloBackground(
                                showcaseHeroHex,
                                darkMode ? 0.28 : 0.20
                              ),
                            }}
                            className={`w-[78px] h-[94px] rounded-[24%] p-1.5 flex items-center justify-center overflow-visible ${
                              darkMode
                                ? "bg-[#1E2533] border border-violet-200/30 border-t-white/40 shadow-[inset_0_2px_3px_rgba(255,255,255,0.28),inset_0_-3px_5px_rgba(15,23,42,0.55),0_16px_30px_rgba(0,0,0,0.58)]"
                                : "bg-white border border-white shadow-[inset_0_2px_4px_rgba(255,255,255,0.96),inset_0_-3px_5px_rgba(124,58,237,0.16),0_16px_30px_rgba(124,58,237,0.18)]"
                            }`}
                          >
                            <MemoryVectorIcon
                              item={showcaseHeroItem}
                              darkMode={darkMode}
                              className="w-[90%] h-[90%] scale-[1.12] -translate-y-2.5 drop-shadow-[0_10px_14px_rgba(0,0,0,0.32)]"
                            />
                          </div>
                        </div>
                      </>
                    ) : settings.preferredMode === "smart" ? (
                      /* Smart (Icon ↔ Name): Fanned companion + Pop-Out Hero Card paired with Bold Word + Accent Bar Card */
                      <>
                        <div className={`absolute ${shouldFloatIdle ? "mem-home-float-down" : ""}`}>
                          <div
                            style={{
                              transform: "rotate(-14deg) translate(-42px, 6px) translateZ(4px)",
                              backgroundColor: getPastelHaloBackground(
                                showcaseCompAHex,
                                darkMode ? 0.20 : 0.14
                              ),
                            }}
                            className={`w-[60px] h-[76px] rounded-[24%] p-1.5 flex items-center justify-center opacity-85 ${
                              darkMode
                                ? "border border-violet-300/18 shadow-[0_8px_18px_rgba(0,0,0,0.45)]"
                                : "bg-white border border-white shadow-[0_8px_18px_rgba(124,58,237,0.12)]"
                            }`}
                          >
                            <MemoryVectorIcon
                              item={showcaseCompanionA}
                              darkMode={darkMode}
                              className="w-[84%] h-[84%]"
                            />
                          </div>
                        </div>

                        <div className={`relative ${shouldFloatIdle ? "mem-home-float-up" : ""}`}>
                          <div
                            style={{
                              transform: "rotate(-6deg) translate(-16px, 2px) translateZ(18px)",
                              backgroundColor: getPastelHaloBackground(
                                showcaseHeroHex,
                                darkMode ? 0.26 : 0.19
                              ),
                            }}
                            className={`w-[74px] h-[90px] rounded-[24%] p-1.5 flex items-center justify-center overflow-visible ${
                              darkMode
                                ? "bg-[#1E2533] border border-violet-200/28 border-t-white/40 shadow-[inset_0_2px_3px_rgba(255,255,255,0.28),inset_0_-3px_5px_rgba(15,23,42,0.52),0_14px_28px_rgba(0,0,0,0.56)]"
                                : "bg-white border border-white shadow-[inset_0_2px_4px_rgba(255,255,255,0.95),inset_0_-3px_4px_rgba(124,58,237,0.15),0_14px_26px_rgba(124,58,237,0.16)]"
                            }`}
                          >
                            <MemoryVectorIcon
                              item={showcaseHeroItem}
                              darkMode={darkMode}
                              className="w-[90%] h-[90%] scale-[1.12] -translate-y-2.5 drop-shadow-[0_10px_14px_rgba(0,0,0,0.32)]"
                            />
                          </div>
                        </div>

                        <div className={`relative ${shouldFloatIdle ? "mem-home-float-down" : ""}`}>
                          <div
                            style={{ transform: "rotate(6deg) translate(16px, 0px) translateZ(20px)" }}
                            className={`w-[82px] h-[90px] rounded-[24%] px-2 py-3 flex flex-col items-center justify-center gap-1.5 ${
                              darkMode
                                ? "bg-[#1E2533] border border-violet-300/25 shadow-[inset_0_2px_3px_rgba(255,255,255,0.24),inset_0_-3px_5px_rgba(76,29,149,0.48),0_14px_28px_rgba(0,0,0,0.56)]"
                                : "bg-white border border-violet-100 shadow-[inset_0_2px_3px_rgba(255,255,255,0.95),inset_0_-3px_4px_rgba(124,58,237,0.14),0_12px_26px_rgba(124,58,237,0.16)]"
                            }`}
                          >
                            <span
                              className={`text-xs font-extrabold tracking-tight truncate max-w-full ${
                                darkMode ? "text-slate-100" : "text-[#1E1633]"
                              }`}
                            >
                              {showcaseHeroItem.label}
                            </span>
                            <span
                              className="w-8 h-[3px] rounded-full"
                              style={{ backgroundColor: showcaseHeroHex }}
                            />
                          </div>
                        </div>
                      </>
                    ) : (
                      /* Flash Match (3 Waves): Dynamic 3-item multi-pack fan + Pop-Out Center Hero + In-Theme 👁 Peek Pill */
                      <>
                        <div className={`absolute ${shouldFloatIdle ? "mem-home-float-down" : ""}`}>
                          <div
                            style={{
                              transform: "rotate(-11deg) translate(-38px, 6px) translateZ(8px)",
                              backgroundColor: getPastelHaloBackground(
                                showcaseCompAHex,
                                darkMode ? 0.22 : 0.16
                              ),
                            }}
                            className={`w-[66px] h-[82px] rounded-[24%] p-1.5 flex items-center justify-center ${
                              darkMode
                                ? "border border-violet-300/20 shadow-[inset_0_2px_3px_rgba(255,255,255,0.2),0_10px_20px_rgba(0,0,0,0.48)]"
                                : "bg-white border border-white shadow-[inset_0_2px_3px_rgba(255,255,255,0.92),0_10px_20px_rgba(124,58,237,0.14)]"
                            }`}
                          >
                            <MemoryVectorIcon
                              item={showcaseCompanionA}
                              darkMode={darkMode}
                              className="w-[86%] h-[86%]"
                            />
                          </div>
                        </div>

                        <div className={`absolute ${shouldFloatIdle ? "mem-home-float-down" : ""}`}>
                          <div
                            style={{
                              transform: "rotate(11deg) translate(38px, 6px) translateZ(8px)",
                              backgroundColor: getPastelHaloBackground(
                                showcaseCompBHex,
                                darkMode ? 0.22 : 0.16
                              ),
                            }}
                            className={`w-[66px] h-[82px] rounded-[24%] p-1.5 flex items-center justify-center ${
                              darkMode
                                ? "border border-violet-300/20 shadow-[inset_0_2px_3px_rgba(255,255,255,0.2),0_10px_20px_rgba(0,0,0,0.48)]"
                                : "bg-white border border-white shadow-[inset_0_2px_3px_rgba(255,255,255,0.92),0_10px_20px_rgba(124,58,237,0.14)]"
                            }`}
                          >
                            <MemoryVectorIcon
                              item={showcaseCompanionB}
                              darkMode={darkMode}
                              className="w-[86%] h-[86%]"
                            />
                          </div>
                        </div>

                        <div className={`relative ${shouldFloatIdle ? "mem-home-float-up" : ""}`}>
                          <div
                            style={{
                              transform: "translateY(2px) translateZ(22px)",
                              backgroundColor: getPastelHaloBackground(
                                showcaseHeroHex,
                                darkMode ? 0.28 : 0.20
                              ),
                            }}
                            className={`relative w-[78px] h-[94px] rounded-[24%] p-1.5 flex items-center justify-center overflow-visible ${
                              darkMode
                                ? "bg-[#1E2533] border border-violet-200/30 border-t-white/40 shadow-[inset_0_2px_3px_rgba(255,255,255,0.28),inset_0_-3px_5px_rgba(15,23,42,0.55),0_16px_30px_rgba(0,0,0,0.6)]"
                                : "bg-white border border-white shadow-[inset_0_2px_4px_rgba(255,255,255,0.96),inset_0_-3px_5px_rgba(124,58,237,0.16),0_16px_30px_rgba(124,58,237,0.2)]"
                            }`}
                          >
                            <span
                              className={`absolute -top-2.5 right-[-14px] z-20 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black tabular-nums shadow-md ${
                                darkMode
                                  ? "bg-gradient-to-r from-[#5B35D5] to-[#7C3AED] text-white ring-1 ring-[#C4B5FD]/70"
                                  : "bg-gradient-to-r from-[#EDE9FE] to-[#DDD6FE] text-[#4C1D95] ring-1 ring-[#7C3AED]/55"
                              }`}
                            >
                              <Eye className="w-2.5 h-2.5 shrink-0" />
                              {settings.flashTileCount}×3
                            </span>
                            <MemoryVectorIcon
                              item={showcaseHeroItem}
                              darkMode={darkMode}
                              className="w-[90%] h-[90%] scale-[1.12] -translate-y-2.5 drop-shadow-[0_10px_14px_rgba(0,0,0,0.32)]"
                            />
                          </div>
                        </div>
                      </>
                    )}
                  </motion.div>
                </AnimatePresence>
              </motion.div>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`memory-meta-${settings.preferredMode}`}
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: 0.18 }}
                className="flex flex-col items-center gap-1.5 pointer-events-none"
              >
                <h2 className="font-black text-lg tracking-tight">
                  <span>{activeModeMeta.label}</span>{" "}
                  <span className={darkMode ? "text-[#A78BFA]" : "text-[#7C3AED]"}>
                    · {activeSizeLabel}
                  </span>
                </h2>
                <div
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${
                    darkMode
                      ? "bg-[#26203A] text-[#DDD6FE]"
                      : "bg-[#F3EEFF] text-[#5B21B6]"
                  }`}
                >
                  <span>{activeCategorySummary}</span>
                  <span className="opacity-45">•</span>
                  <span>{t("memory_tap_to_customize")}</span>
                </div>
              </motion.div>
            </AnimatePresence>

            {/* Pagination Indicator Dots */}
            <div className="flex items-center justify-center gap-1.5 pt-0.5 z-20">
              {MEMORY_SHOWCASE_MODES.map((m, idx) => {
                const isActive = settings.preferredMode === m;
                const currentIdx = MEMORY_SHOWCASE_MODES.indexOf(settings.preferredMode);
                const meta = MODE_TABS.find((tab) => tab.id === m);
                return (
                  <button
                    key={m}
                    type="button"
                    aria-label={meta?.label || m}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      lastAudioPointerAtRef.current =
                        typeof performance !== "undefined" ? performance.now() : Date.now();
                      rotateShowcaseMode(idx > currentIdx ? 1 : -1, m);
                    }}
                    onClick={(e) => e.stopPropagation()}
                    className={`h-1.5 rounded-full border-0 p-0 cursor-pointer transition-all duration-200 ${
                      isActive
                        ? darkMode
                          ? "w-5 bg-[#A78BFA]"
                          : "w-5 bg-[#7C3AED]"
                        : darkMode
                          ? "w-1.5 bg-white/25 hover:bg-white/45"
                          : "w-1.5 bg-[#DDD6FE] hover:bg-[#C4B5FD]"
                    }`}
                  />
                );
              })}
            </div>
          </div>
          </motion.div>

          {/* Equal Action Row (90ms staggered GPU entrance): [ ↻ RESUME ] + [ 👥 MULTIPLAYER ] */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.1 }
                : { type: "spring", stiffness: 360, damping: 28, mass: 0.8, delay: 0.09 }
            }
            className="grid grid-cols-2 gap-2.5 transform-gpu"
          >
            <button
              id="memory-home-resume-btn"
              type="button"
              disabled={!savedSolo}
              onPointerDown={() => {
                if (!savedSolo) return;
                onZonePointerDown("game-start")();
              }}
              onClick={handleResumeSolo}
              className={`h-11 px-3 rounded-2xl border-0 text-xs font-extrabold tracking-wide uppercase flex items-center justify-center gap-1.5 transition-all ${
                savedSolo
                  ? darkMode
                    ? "bg-[#231E36] hover:bg-[#2C2545] text-[#DDD6FE] shadow-[0_6px_16px_rgba(0,0,0,0.28)] cursor-pointer active:scale-[0.98]"
                    : "bg-white/95 hover:bg-white text-[#5B21B6] shadow-[0_6px_16px_rgba(124,58,237,0.08)] cursor-pointer active:scale-[0.98]"
                  : darkMode
                    ? "bg-[#1A1626] text-slate-500 opacity-50 cursor-not-allowed"
                    : "bg-white/60 text-[#9B8FB5] opacity-60 cursor-not-allowed"
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>{t("memory_resume_btn")}</span>
            </button>

            <button
              id="memory-home-multiplayer-btn"
              type="button"
              onPointerDown={onZonePointerDown("zone2-open")}
              onClick={handleOpenMultiplayerClick}
              className={`relative h-11 px-3 rounded-2xl border-0 text-xs font-extrabold tracking-wide uppercase flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-[0.98] ${
                darkMode
                  ? "bg-[#231E36] hover:bg-[#2C2545] text-[#DDD6FE] shadow-[0_6px_16px_rgba(0,0,0,0.28)]"
                  : "bg-white/95 hover:bg-white text-[#5B21B6] shadow-[0_6px_16px_rgba(124,58,237,0.08)]"
              }`}
            >
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span>{t("memory_multiplayer_btn")}</span>
              {pendingMemoryRoom && (
                <span
                  id="memory-home-multiplayer-pending-dot"
                  aria-hidden="true"
                  className="absolute top-2 right-2 inline-flex h-2.5 w-2.5 items-center justify-center"
                >
                  <span
                    className={`absolute inset-0 rounded-full animate-ping motion-reduce:animate-none ${
                      darkMode ? "bg-[#A78BFA]/60" : "bg-[#7C3AED]/55"
                    }`}
                  />
                  <span
                    className={`relative h-2 w-2 rounded-full ${
                      darkMode ? "bg-[#A78BFA]" : "bg-[#7C3AED]"
                    }`}
                  />
                </span>
              )}
            </button>
          </motion.div>

          {/* Primary CTA & Mo Logic Shelf (135ms staggered GPU entrance) */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0.1 }
                : { type: "spring", stiffness: 360, damping: 28, mass: 0.8, delay: 0.135 }
            }
            className="flex flex-col gap-2.5 sm:gap-3 transform-gpu"
          >
            <button
              id="memory-play-cta"
              type="button"
              onPointerDown={onZonePointerDown("zone2-open")}
              onClick={handleOpenPlaySheet}
              className={`w-full py-3.5 sm:py-4 px-6 rounded-2xl border-0 font-black text-sm tracking-wider uppercase flex items-center justify-center gap-2.5 cursor-pointer transition-all active:scale-[0.98] ${
                darkMode
                  ? "bg-[#A78BFA] hover:bg-[#B8A2FF] text-[#13111C] shadow-[0_8px_24px_rgba(167,139,250,0.3)]"
                  : "bg-[#7C3AED] hover:bg-[#6D28D9] text-white shadow-[0_8px_24px_rgba(124,58,237,0.28)]"
              }`}
            >
              <Play className="w-5 h-5 fill-current stroke-[2.2]" />
              <span>{t("memory_play_cta")}</span>
            </button>

            {onSelectShelfGame && (
              <div ref={shelfContainerRef} onKeyDown={handleShelfKeyDown}>
                <MoLogicGamesShelf
                  currentGameId="memory"
                  darkMode={darkMode}
                  shelfTitle={shelfTitle}
                  onSelectGame={onSelectShelfGame}
                  resetKey={shelfResetKey}
                />
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* Compact Mode-Specific Play Sheet + Future-Proof Pack Library Sub-View */}
      <MoModal
        isOpen={showPlaySheet}
        onClose={() => {
          closePlaySheetModal();
          playMemorySignatureModalCue(false, soundEffects);
        }}
        variant="bottom-sheet"
        dialogRef={playSheetRef}
        id="memory-play-sheet"
        ariaLabel="Memory Sync Play Setup"
        maxWidthClass="max-w-md"
        backdropClassName="bg-black/40 backdrop-blur-[2px]"
        surfaceClassName={
          darkMode
            ? "bg-[#1C1829] text-slate-100"
            : "bg-[#FDFCFE] text-[#241B35]"
        }
        boxShadow={
          darkMode
            ? "0 -8px 36px rgba(0,0,0,0.52)"
            : "0 -8px 36px rgba(30,27,75,0.14)"
        }
      >
        {(() => {
          const renderCardPackTile = (cat: (typeof MEMORY_CATEGORIES)[number]) => {
            const isSelected = settings.selectedCategories.includes(cat.id);
            const [heroItem, leftCompanion, rightCompanion] = getPackPreviewItems(cat.id);
            const artStyle = MEMORY_PACK_ARTWORK_STYLES[cat.id];
            const inkColor = darkMode ? artStyle.inkDark : artStyle.inkLight;
            const ringColor = darkMode ? artStyle.ringDark : artStyle.ringLight;

            return (
              <div
                key={cat.id}
                className={`relative rounded-2xl overflow-hidden transition-all ${
                  isSelected
                    ? "opacity-100 scale-100"
                    : "opacity-60 saturate-75 hover:opacity-90"
                }`}
                style={{
                  backgroundImage: darkMode ? artStyle.gradientDark : artStyle.gradientLight,
                  boxShadow: isSelected
                    ? `inset 0 0 0 2px ${ringColor}, 0 6px 14px rgba(15,23,42,${darkMode ? "0.35" : "0.10"})`
                    : `inset 0 0 0 1px ${darkMode ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.06)"}`,
                }}
              >
                <button
                  id={`memory-pack-${cat.id}`}
                  type="button"
                  aria-pressed={isSelected}
                  onPointerDown={onZonePointerDown("zone1")}
                  onClick={() => toggleCategory(cat.id)}
                  className="w-full min-h-[106px] sm:min-h-[114px] px-1.5 pt-2 pb-2 rounded-2xl border-0 bg-transparent flex flex-col items-center justify-between text-center cursor-pointer transition-transform active:scale-[0.97] overflow-hidden"
                  style={{ color: inkColor }}
                >
                  {/* Large Unburied 3-Icon Edge-Spread Pack Stage */}
                  <div className="relative w-full h-[60px] sm:h-[66px] mt-3 mb-1 flex items-center justify-center overflow-visible pointer-events-none">
                    <span
                      aria-hidden="true"
                      className="absolute w-14 h-14 sm:w-16 sm:h-16 rounded-full blur-md opacity-45"
                      style={{
                        background: darkMode
                          ? "radial-gradient(circle, rgba(255,255,255,0.18) 0%, transparent 72%)"
                          : "radial-gradient(circle, rgba(255,255,255,0.65) 0%, transparent 72%)",
                      }}
                    />
                    <MemoryVectorIcon
                      item={leftCompanion}
                      darkMode={darkMode}
                      className="absolute left-[3%] top-1/2 -translate-y-[44%] -rotate-[14deg] w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] opacity-90 z-0 drop-shadow-[0_4px_8px_rgba(0,0,0,0.28)] pointer-events-none"
                    />
                    <MemoryVectorIcon
                      item={rightCompanion}
                      darkMode={darkMode}
                      className="absolute right-[3%] top-1/2 -translate-y-[44%] rotate-[14deg] w-[38px] h-[38px] sm:w-[42px] sm:h-[42px] opacity-90 z-0 drop-shadow-[0_4px_8px_rgba(0,0,0,0.28)] pointer-events-none"
                    />
                    <MemoryVectorIcon
                      item={heroItem}
                      darkMode={darkMode}
                      className="relative z-10 w-[56px] h-[56px] sm:w-[62px] sm:h-[62px] translate-y-[2px] drop-shadow-[0_8px_14px_rgba(0,0,0,0.36)] pointer-events-none"
                    />
                  </div>
                  <span className="relative z-20 font-extrabold text-[11px] leading-tight truncate w-full tracking-tight">
                    {getLocalizedCategoryLabel(cat.id, t, cat.label)}
                  </span>
                </button>

                {/* Top-Left Compact Translucent "Only" Pill */}
                <button
                  id={`memory-pack-only-${cat.id}`}
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    onZonePointerDown("zone1")();
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    selectOnlyCategory(cat.id);
                  }}
                  className={`absolute top-1.5 left-1.5 z-20 px-2 py-0.5 rounded-full border-0 text-[9.5px] font-black tracking-tight backdrop-blur-md cursor-pointer transition-transform active:scale-95 ${
                    darkMode
                      ? "bg-black/40 text-white/95 hover:bg-black/55"
                      : "bg-white/80 text-[#241B35] hover:bg-white shadow-sm"
                  }`}
                >
                  {t("memory_pack_only")}
                </button>

                {/* Top-Right Checkmark Badge When Selected */}
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1.5 right-1.5 z-20 w-5 h-5 rounded-full flex items-center justify-center shadow-sm"
                    style={{
                      backgroundColor: ringColor,
                      color: darkMode ? "#13111C" : "#FFFFFF",
                    }}
                  >
                    <Check className="w-3 h-3 stroke-[3]" />
                  </span>
                )}
              </div>
            );
          };

          const hasOverflowPacks = MEMORY_CATEGORIES.length > 6;
          const visibleSheetPacks = hasOverflowPacks
            ? MEMORY_CATEGORIES.slice(0, 5)
            : MEMORY_CATEGORIES;
          const overflowPacks = hasOverflowPacks ? MEMORY_CATEGORIES.slice(5) : [];
          const selectedOverflowCount = overflowPacks.filter((c) =>
            settings.selectedCategories.includes(c.id)
          ).length;

          if (showAllPacksSubView) {
            return (
              <div className="flex-1 min-h-0 flex flex-col p-5 pb-[max(1rem,env(safe-area-inset-bottom,0px))] gap-3">
                {/* Symmetric 3-Column Sub-View Header: [36px ←] [Title + Count] [36px ×] */}
                <div className="grid grid-cols-[36px_1fr_36px] items-center gap-2 shrink-0">
                  <button
                    id="memory-packs-subview-back-btn"
                    type="button"
                    aria-label={t("back")}
                    onPointerDown={onZonePointerDown("zone2-close")}
                    onClick={() => {
                      ensureKeyboardZoneAudio("zone2-close");
                      setShowAllPacksSubView(false);
                    }}
                    className={`w-9 h-9 rounded-full border-0 flex items-center justify-center cursor-pointer transition-transform active:scale-95 ${
                      darkMode ? "bg-white/10 text-slate-200" : "bg-[#EFEAFF] text-[#5B21B6]"
                    }`}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0 text-center">
                    <h2 className="text-base font-black tracking-tight truncate">
                      {t("memory_packs_all_title")}
                    </h2>
                    <p className={`text-[11px] font-semibold leading-tight ${mutedTextCls}`}>
                      {t("memory_packs_active_count", {
                        count: settings.selectedCategories.length,
                      })}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={t("close")}
                    onPointerDown={onZonePointerDown("zone2-close")}
                    onClick={() => {
                      ensureKeyboardZoneAudio("zone2-close");
                      closePlaySheetModal();
                    }}
                    className={`w-9 h-9 rounded-full border-0 flex items-center justify-center cursor-pointer transition-transform active:scale-95 ${
                      darkMode ? "bg-white/10 text-slate-200" : "bg-[#EFEAFF] text-[#5B21B6]"
                    }`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 shrink-0">
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedTextCls}`}>
                    {t("memory_card_pack")}
                  </span>
                  <button
                    type="button"
                    aria-pressed={settings.selectedCategories.length >= MEMORY_CATEGORIES.length}
                    onPointerDown={onZonePointerDown("zone1")}
                    onClick={toggleAllCategories}
                    className={`px-3 py-1 rounded-full border-0 text-[11px] font-bold cursor-pointer transition-all active:scale-95 ${
                      settings.selectedCategories.length >= MEMORY_CATEGORIES.length
                        ? darkMode
                          ? "bg-[#A78BFA] text-[#13111C]"
                          : "bg-[#7C3AED] text-white"
                        : darkMode
                          ? "bg-[#2A243D] text-[#DDD6FE] hover:bg-[#332B4A]"
                          : "bg-[#EFEAFF] text-[#5B21B6] hover:bg-[#E5DCFE]"
                    }`}
                  >
                    {t("memory_all_mix")}
                  </button>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-1">
                  <div className="grid grid-cols-3 gap-2.5">
                    {MEMORY_CATEGORIES.map(renderCardPackTile)}
                  </div>
                </div>
              </div>
            );
          }

          return (
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 pb-[max(1rem,env(safe-area-inset-bottom,0px))] flex flex-col gap-4">
            {/* Header: MEMORY SYNC */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex flex-col">
                <span
                  className={`text-[10px] font-bold uppercase tracking-[0.2em] ${
                    darkMode ? "text-slate-400" : "text-[#6D5F8D]"
                  }`}
                >
                  MO LOGIC
                </span>
                <h2 className="text-lg font-black tracking-tight uppercase leading-none mt-0.5">
                  <span>MEMORY</span>{" "}
                  <span className={darkMode ? "text-[#A78BFA]" : "text-[#7C3AED]"}>SYNC</span>
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close Play Sheet"
                onPointerDown={onZonePointerDown("zone2-close")}
                onClick={() => {
                  ensureKeyboardZoneAudio("zone2-close");
                  closePlaySheetModal();
                }}
                className={`w-9 h-9 rounded-full border-0 flex items-center justify-center cursor-pointer ${
                  darkMode ? "bg-white/10 text-slate-200" : "bg-[#EFEAFF] text-[#5B21B6]"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3 Mode Tabs (Zone 1 Air-Dew Micro-Click) */}
            <div
              role="tablist"
              aria-label="Memory Sync Mode"
              className={`p-1 rounded-2xl grid grid-cols-3 gap-1 ${
                darkMode ? "bg-[#13111C]" : "bg-[#F3EFFC]"
              }`}
            >
              {MODE_TABS.map((tab) => {
                const active = settings.preferredMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    id={`memory-mode-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onPointerDown={onZonePointerDown("zone1")}
                    onClick={() => {
                      ensureKeyboardZoneAudio("zone1");
                      updateSettings({ preferredMode: tab.id });
                    }}
                    className={`py-2 px-1.5 rounded-xl border-0 flex flex-col items-center justify-center transition-all cursor-pointer ${
                      active
                        ? darkMode
                          ? "bg-[#A78BFA] text-[#13111C] shadow-[0_4px_14px_rgba(167,139,250,0.28)]"
                          : "bg-[#7C3AED] text-white shadow-[0_4px_14px_rgba(124,58,237,0.25)]"
                        : darkMode
                          ? "bg-transparent text-slate-300 hover:bg-white/5"
                          : "bg-transparent text-[#58467A] hover:bg-white/60"
                    }`}
                  >
                    <span className="font-bold text-xs leading-tight">{tab.label}</span>
                    <span
                      className={`text-[10px] leading-tight mt-0.5 ${
                        active ? "opacity-85" : "opacity-65"
                      }`}
                    >
                      {tab.hint}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Size / Tile Count (Zone 1 Air-Dew Micro-Click) */}
            <div className="flex flex-col gap-2">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedTextCls}`}>
                {settings.preferredMode === "flash" ? t("memory_tile_count") : t("memory_board_size")}
              </span>
              <div className="grid grid-cols-3 gap-2">
                {settings.preferredMode === "flash"
                  ? FLASH_SIZES.map((count) => {
                      const active = settings.flashTileCount === count;
                      return (
                        <button
                          key={count}
                          type="button"
                          onPointerDown={onZonePointerDown("zone1")}
                          onClick={() => {
                            ensureKeyboardZoneAudio("zone1");
                            updateSettings({ flashTileCount: count });
                          }}
                          className={`py-2.5 rounded-2xl border-0 text-xs font-extrabold cursor-pointer transition-all ${
                            active
                              ? darkMode
                                ? "bg-[#A78BFA]/25 text-[#DDD6FE] ring-2 ring-inset ring-[#A78BFA]"
                                : "bg-[#EDE9FE] text-[#6D28D9] ring-2 ring-inset ring-[#7C3AED]"
                              : darkMode
                                ? "bg-[#262138] text-slate-300 hover:bg-[#2E2844]"
                                : "bg-[#F6F3FD] text-[#574973] hover:bg-[#EDE9FE]/70"
                          }`}
                        >
                          {t("memory_tiles_suffix", { count })}
                        </button>
                      );
                    })
                  : CLASSIC_SIZES.map((size) => {
                      const active = settings.classicGridSize === size;
                      return (
                        <button
                          key={size}
                          type="button"
                          onPointerDown={onZonePointerDown("zone1")}
                          onClick={() => {
                            ensureKeyboardZoneAudio("zone1");
                            updateSettings({ classicGridSize: size });
                          }}
                          className={`py-2.5 rounded-2xl border-0 text-xs font-extrabold cursor-pointer transition-all ${
                            active
                              ? darkMode
                                ? "bg-[#A78BFA]/25 text-[#DDD6FE] ring-2 ring-inset ring-[#A78BFA]"
                                : "bg-[#EDE9FE] text-[#6D28D9] ring-2 ring-inset ring-[#7C3AED]"
                              : darkMode
                                ? "bg-[#262138] text-slate-300 hover:bg-[#2E2844]"
                                : "bg-[#F6F3FD] text-[#574973] hover:bg-[#EDE9FE]/70"
                          }`}
                        >
                          {formatClassicGridLabel(size)}
                        </button>
                      );
                    })}
              </div>
            </div>

            {/* Full-Bleed 2×3 Visual Card Pack Grid (Fanned 3-Icon Art + Future-Proof More (+N) Tile) */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedTextCls}`}>
                  {t("memory_card_pack")}
                </span>
                <button
                  id="memory-pack-all-mix-btn"
                  type="button"
                  aria-pressed={settings.selectedCategories.length >= MEMORY_CATEGORIES.length}
                  onPointerDown={onZonePointerDown("zone1")}
                  onClick={toggleAllCategories}
                  className={`px-3 py-1 rounded-full border-0 text-[11px] font-bold cursor-pointer transition-all active:scale-95 ${
                    settings.selectedCategories.length >= MEMORY_CATEGORIES.length
                      ? darkMode
                        ? "bg-[#A78BFA] text-[#13111C]"
                        : "bg-[#7C3AED] text-white"
                      : darkMode
                        ? "bg-[#2A243D] text-[#DDD6FE] hover:bg-[#332B4A]"
                        : "bg-[#EFEAFF] text-[#5B21B6] hover:bg-[#E5DCFE]"
                  }`}
                >
                  {t("memory_all_mix")}
                </button>
              </div>

              <div className="grid grid-cols-3 gap-2.5 p-1">
                {visibleSheetPacks.map(renderCardPackTile)}

                {hasOverflowPacks && (
                  <button
                    id="memory-pack-more-btn"
                    type="button"
                    onPointerDown={onZonePointerDown("zone2-open")}
                    onClick={() => {
                      ensureKeyboardZoneAudio("zone2-open");
                      setShowAllPacksSubView(true);
                    }}
                    className={`relative min-h-[104px] sm:min-h-[112px] pt-5 pb-2.5 px-2 rounded-2xl border-0 flex flex-col items-center justify-between gap-1.5 text-center cursor-pointer transition-all active:scale-[0.97] ${
                      darkMode
                        ? "bg-[#252038] hover:bg-[#2D2644] text-[#DDD6FE] ring-1 ring-white/10"
                        : "bg-[#F3EEFF] hover:bg-[#EAE1FF] text-[#4C1D95] ring-1 ring-[#7C3AED]/15"
                    }`}
                  >
                    {selectedOverflowCount > 0 && (
                      <span
                        aria-hidden="true"
                        className={`absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full ${
                          darkMode ? "bg-[#A78BFA]" : "bg-[#7C3AED]"
                        }`}
                      />
                    )}
                    <div className="grid grid-cols-2 gap-1 w-11 h-11 p-1 rounded-xl bg-black/[0.06] dark:bg-white/[0.06]">
                      {overflowPacks.slice(0, 4).map((extraCat) => {
                        const [extraHero] = getPackPreviewItems(extraCat.id);
                        return (
                          <div key={extraCat.id} className="w-full h-full flex items-center justify-center">
                            <MemoryVectorIcon
                              item={extraHero}
                              darkMode={darkMode}
                              className="w-4 h-4"
                            />
                          </div>
                        );
                      })}
                    </div>
                    <span className="font-extrabold text-[11px] leading-tight truncate w-full tracking-tight">
                      {t("memory_packs_more_btn", { count: overflowPacks.length })}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Unified Single-Row 👁 Card Peek Rule Across All 3 Modes */}
            <div className="flex flex-col gap-2">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedTextCls}`}>
                {t("memory_rules_label")}
              </span>

              {settings.preferredMode !== "flash" ? (
                <div
                  className={`px-3 py-2 rounded-2xl flex items-center justify-between gap-2 ${
                    settings.wavePeekEnabled
                      ? darkMode
                        ? "bg-[#2B2344] text-[#DDD6FE]"
                        : "bg-[#EFEAFF] text-[#5B21B6]"
                      : darkMode
                        ? "bg-[#181523] text-slate-400"
                        : "bg-[#F6F4FA] text-stone-500"
                  }`}
                >
                  <button
                    id="memory-toggle-wave-peek"
                    type="button"
                    aria-pressed={settings.wavePeekEnabled}
                    onPointerDown={onZonePointerDown("zone1")}
                    onClick={() => {
                      ensureKeyboardZoneAudio("zone1");
                      updateSettings({ wavePeekEnabled: !settings.wavePeekEnabled });
                    }}
                    className="flex items-center gap-2 bg-transparent border-0 p-0 text-xs font-bold text-current cursor-pointer min-w-0"
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t("memory_card_peek")}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                        settings.wavePeekEnabled
                          ? darkMode
                            ? "bg-[#A78BFA] text-[#13111C]"
                            : "bg-[#7C3AED] text-white"
                          : darkMode
                            ? "bg-white/10 text-slate-400"
                            : "bg-black/10 text-stone-500"
                      }`}
                    >
                      {settings.wavePeekEnabled ? t("blocks_on") : t("blocks_off")}
                    </span>
                  </button>

                  {settings.wavePeekEnabled && (
                    <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Card Peek Duration">
                      {([1500, 3000, 5000] as const).map((ms) => {
                        const currentMs = settings.wavePeekDurationMs ?? 3000;
                        const activeChip = currentMs === ms;
                        const chipLabel = ms === 1500 ? "1.5s" : ms === 3000 ? "3s" : "5s";
                        return (
                          <button
                            key={ms}
                            id={`memory-wave-peek-${ms}`}
                            type="button"
                            aria-pressed={activeChip}
                            onPointerDown={onZonePointerDown("zone1")}
                            onClick={() => {
                              ensureKeyboardZoneAudio("zone1");
                              updateSettings({ wavePeekDurationMs: ms });
                            }}
                            className={`px-2 py-1 rounded-full border-0 text-[10px] font-black tabular-nums cursor-pointer transition-all ${
                              activeChip
                                ? darkMode
                                  ? "bg-[#A78BFA] text-[#13111C]"
                                  : "bg-[#7C3AED] text-white"
                                : darkMode
                                  ? "bg-white/10 text-slate-300 hover:bg-white/15"
                                  : "bg-white/90 text-[#5B21B6] hover:bg-white"
                            }`}
                          >
                            {chipLabel}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div
                  className={`px-3 py-2 rounded-2xl flex items-center justify-between gap-2 ${
                    darkMode ? "bg-[#2B2344] text-[#DDD6FE]" : "bg-[#EFEAFF] text-[#5B21B6]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 text-xs font-bold min-w-0">
                    <Eye className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t("memory_card_peek")}</span>
                  </span>
                  <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Card Peek Duration">
                    {([1500, 3000, 5000] as const).map((ms) => {
                      const currentMs = settings.wavePeekDurationMs ?? 3000;
                      const activeChip = currentMs === ms;
                      const chipLabel = ms === 1500 ? "1.5s" : ms === 3000 ? "3s" : "5s";
                      return (
                        <button
                          key={ms}
                          id={`memory-wave-peek-${ms}`}
                          type="button"
                          aria-pressed={activeChip}
                          onPointerDown={onZonePointerDown("zone1")}
                          onClick={() => {
                            ensureKeyboardZoneAudio("zone1");
                            updateSettings({ wavePeekDurationMs: ms });
                          }}
                          className={`px-2.5 py-1 rounded-full border-0 text-[10px] font-black tabular-nums cursor-pointer transition-all ${
                            activeChip
                              ? darkMode
                                ? "bg-[#A78BFA] text-[#13111C]"
                                : "bg-[#7C3AED] text-white"
                              : darkMode
                                ? "bg-white/10 text-slate-300 hover:bg-white/15"
                                : "bg-white/90 text-[#5B21B6] hover:bg-white"
                          }`}
                        >
                          {chipLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Primary Sheet CTA: START GAME (softly disabled if 0 packs selected) */}
            <button
              id="memory-sheet-start-btn"
              type="button"
              disabled={settings.selectedCategories.length === 0}
              onPointerDown={() => {
                if (settings.selectedCategories.length === 0) return;
                onZonePointerDown("game-start")();
              }}
              onClick={handleStartFromSheet}
              className={`w-full mt-1 py-3.5 px-6 rounded-2xl border-0 font-black text-sm tracking-wider uppercase flex items-center justify-center gap-2 transition-all ${
                settings.selectedCategories.length === 0
                  ? darkMode
                    ? "bg-[#252036] text-slate-400 opacity-75 cursor-not-allowed"
                    : "bg-[#E9E3F8] text-[#7A6B9B] opacity-80 cursor-not-allowed"
                  : darkMode
                    ? "bg-[#A78BFA] hover:bg-[#B8A2FF] text-[#13111C] shadow-[0_8px_22px_rgba(167,139,250,0.3)] cursor-pointer active:scale-[0.98]"
                    : "bg-[#7C3AED] hover:bg-[#6D28D9] text-white shadow-[0_8px_22px_rgba(124,58,237,0.28)] cursor-pointer active:scale-[0.98]"
              }`}
            >
              {settings.selectedCategories.length > 0 && (
                <Play className="w-4 h-4 fill-current stroke-[2.2]" />
              )}
              <span>
                {settings.selectedCategories.length === 0
                  ? t("memory_select_pack_prompt")
                  : t("memory_start_game")}
              </span>
            </button>
            </div>
          );
        })()}
      </MoModal>

      {/* Pastel Stats Info Sheet (Top Best Record Card) */}
      <MoModal
        isOpen={showStatsModal}
        onClose={() => {
          setShowStatsModal(false);
          playMemorySignatureModalCue(false, soundEffects);
        }}
        variant="bottom-sheet"
        dialogRef={statsModalRef}
        ariaLabel="Memory Sync Statistics"
        maxWidthClass="max-w-md"
        backdropClassName="bg-black/45 backdrop-blur-[2px]"
        surfaceClassName={
          darkMode
            ? "bg-[#1C1829] text-slate-100"
            : "bg-white text-[#241B35]"
        }
        boxShadow={
          darkMode
            ? "0 18px 48px rgba(0,0,0,0.55)"
            : "0 18px 48px rgba(30,27,75,0.14)"
        }
      >
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 pb-[max(1rem,env(safe-area-inset-bottom,0px))] flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p
                  className={`text-[10px] font-bold uppercase tracking-widest ${
                    darkMode ? "text-[#A78BFA]" : "text-[#7C3AED]"
                  }`}
                >
                  Memory Sync
                </p>
                <h2 className="text-lg font-black tracking-tight">{t("memory_performance_records")}</h2>
              </div>
              <button
                type="button"
                aria-label="Close Statistics"
                onPointerDown={onZonePointerDown("zone2-close")}
                onClick={() => {
                  ensureKeyboardZoneAudio("zone2-close");
                  setShowStatsModal(false);
                }}
                className={`w-9 h-9 rounded-full border-0 flex items-center justify-center cursor-pointer ${
                  darkMode ? "bg-white/10 text-slate-200" : "bg-[#EFEAFF] text-[#5B21B6]"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {MODE_TABS.map((m) => {
                const rec = vault.bestByMode[m.id];
                return (
                  <div
                    key={m.id}
                    className={`p-3 rounded-2xl border-0 flex flex-col gap-1 ${
                      darkMode ? "bg-[#252038]" : "bg-[#F5F1FD]"
                    }`}
                  >
                    <span className={`text-[10px] font-bold uppercase ${mutedTextCls}`}>
                      {m.label}
                    </span>
                    <span className="font-black text-base tabular-nums">
                      {rec.bestScore > 0 ? rec.bestScore.toLocaleString() : "--"}
                    </span>
                    <span className={`text-[10px] font-medium ${mutedTextCls}`}>
                      {rec.gamesWon} Won
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div
                className={`p-3 rounded-2xl flex flex-col gap-1 ${
                  darkMode ? "bg-[#252038]" : "bg-[#F5F1FD]"
                }`}
              >
                <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase ${mutedTextCls}`}>
                  <Target className="w-3 h-3" /> {t("memory_accuracy_label")}
                </span>
                <span className="font-black text-sm tabular-nums">
                  {activeModeRecord.bestAccuracyPct > 0
                    ? `${activeModeRecord.bestAccuracyPct}%`
                    : "--"}
                </span>
              </div>
              <div
                className={`p-3 rounded-2xl flex flex-col gap-1 ${
                  darkMode ? "bg-[#252038]" : "bg-[#F5F1FD]"
                }`}
              >
                <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase ${mutedTextCls}`}>
                  <Flame className="w-3 h-3" /> {t("memory_streak_label")}
                </span>
                <span className="font-black text-sm tabular-nums">
                  {activeModeRecord.bestStreak > 0 ? `${activeModeRecord.bestStreak}×` : "--"}
                </span>
              </div>
              <div
                className={`p-3 rounded-2xl flex flex-col gap-1 ${
                  darkMode ? "bg-[#252038]" : "bg-[#F5F1FD]"
                }`}
              >
                <span className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase ${mutedTextCls}`}>
                  <Clock className="w-3 h-3" /> {t("memory_fast_time")}
                </span>
                <span className="font-black text-sm tabular-nums">
                  {activeModeRecord.bestTimeSec !== null
                    ? `${activeModeRecord.bestTimeSec}s`
                    : "--"}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedTextCls}`}>
                {t("memory_recent_runs")}
              </span>
              {vault.recentRuns.length === 0 ? (
                <div
                  className={`p-4 rounded-2xl text-center text-xs ${
                    darkMode ? "bg-[#181523] text-slate-400" : "bg-[#F7F5FC] text-[#6B5B8A]"
                  }`}
                >
                  {t("memory_first_run_prompt")}
                </div>
              ) : (
                <div className="flex flex-col gap-2 max-h-48 overflow-y-auto pr-1">
                  {vault.recentRuns.slice(0, 8).map((run, idx) => (
                    <div
                      key={`${run.completedAt}-${idx}`}
                      className={`px-3 py-2.5 rounded-2xl flex items-center justify-between gap-2 text-xs ${
                        darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            darkMode
                              ? "bg-[#A78BFA]/20 text-[#DDD6FE]"
                              : "bg-white text-[#6D28D9]"
                          }`}
                        >
                          {run.mode}
                        </span>
                        <span className="font-bold tabular-nums">
                          {run.score.toLocaleString()}
                        </span>
                        {run.isNewBest && (
                          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        )}
                      </div>
                      <span className={`text-[11px] tabular-nums shrink-0 ${mutedTextCls}`}>
                        {run.accuracyPct}% · {run.moves}m · {run.elapsedSeconds}s
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
        </div>
      </MoModal>

      {/* Official Locked Daily Result Info Sheet (Top Daily Card) */}
      <MoModal
        isOpen={Boolean(showDailySummaryModal && dailyRecord)}
        onClose={() => {
          setShowDailySummaryModal(false);
          playMemorySignatureModalCue(false, soundEffects);
        }}
        variant="bottom-sheet"
        dialogRef={dailySummaryModalRef}
        id="memory-daily-result-modal"
        ariaLabel="Official Daily Challenge Result"
        maxWidthClass="max-w-sm"
        backdropClassName="bg-black/45 backdrop-blur-[2px]"
        surfaceClassName={
          darkMode
            ? "bg-[#1C1829] text-slate-100"
            : "bg-white text-[#241B35]"
        }
        boxShadow={
          darkMode
            ? "0 18px 48px rgba(0,0,0,0.6)"
            : "0 18px 48px rgba(30,27,75,0.16)"
        }
      >
        {dailyRecord && (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 pb-[max(1rem,env(safe-area-inset-bottom,0px))] flex flex-col gap-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p
                  className={`text-[10px] font-bold uppercase tracking-widest ${
                    darkMode ? "text-[#A78BFA]" : "text-[#7C3AED]"
                  }`}
                >
                  {t("memory_daily_seed")} · {todayKey}
                </p>
                <h2 className="text-xl font-black tracking-tight mt-0.5">
                  {t("memory_official_result")}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close Daily Result"
                onPointerDown={onZonePointerDown("zone2-close")}
                onClick={() => {
                  ensureKeyboardZoneAudio("zone2-close");
                  setShowDailySummaryModal(false);
                }}
                className={`w-9 h-9 rounded-full border-0 flex items-center justify-center cursor-pointer ${
                  darkMode ? "bg-white/10 text-slate-200" : "bg-[#EFEAFF] text-[#5B21B6]"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div
              className={`p-4 rounded-2xl text-center ${
                darkMode ? "bg-[#252038]" : "bg-[#F4EFFD]"
              }`}
            >
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-widest opacity-70">
                <Award className="w-3.5 h-3.5" /> {t("memory_official_daily_score")}
              </span>
              <p className="text-3xl font-black tabular-nums mt-0.5">
                {dailyRecord.score.toLocaleString()}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className={`p-3 rounded-2xl ${darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"}`}>
                <span className="opacity-65 font-semibold block">{t("memory_moves_label")}</span>
                <span className="text-base font-black tabular-nums">{dailyRecord.moves}</span>
              </div>
              <div className={`p-3 rounded-2xl ${darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"}`}>
                <span className="opacity-65 font-semibold block">{t("timeLabel")}</span>
                <span className="text-base font-black tabular-nums">{dailyRecord.elapsedSeconds}s</span>
              </div>
              <div className={`p-3 rounded-2xl ${darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"}`}>
                <span className="opacity-65 font-semibold block">{t("memory_accuracy_label")}</span>
                <span className="text-base font-black tabular-nums">{dailyRecord.accuracyPct}%</span>
              </div>
              <div className={`p-3 rounded-2xl ${darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"}`}>
                <span className="opacity-65 font-semibold block">{t("memory_daily_streak")}</span>
                <span className="text-base font-black tabular-nums">{vault.dailyStreak || 1}d</span>
              </div>
            </div>

            <MemoryDailyLeaderboard
              entries={dailyTop20}
              loading={dailyTop20Loading}
              darkMode={darkMode}
            />

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onPointerDown={onZonePointerDown("game-start")}
                onClick={handlePracticeDailyReplay}
                className={`py-3 px-3 rounded-2xl border-0 font-bold text-xs uppercase tracking-wider cursor-pointer ${
                  darkMode ? "bg-[#262138] text-[#DDD6FE]" : "bg-[#EFEAFF] text-[#5B21B6]"
                }`}
              >
                {t("memory_practice_replay")}
              </button>
              <button
                type="button"
                onPointerDown={onZonePointerDown("zone1")}
                onClick={() => {
                  ensureKeyboardZoneAudio("zone1");
                  setShowDailySummaryModal(false);
                }}
                className={`py-3 px-3 rounded-2xl border-0 font-bold text-xs uppercase tracking-wider cursor-pointer ${
                  darkMode ? "bg-[#A78BFA] text-[#13111C]" : "bg-[#7C3AED] text-white"
                }`}
              >
                {t("memory_done")}
              </button>
            </div>
          </div>
        )}
      </MoModal>
    </main>
  );
};
