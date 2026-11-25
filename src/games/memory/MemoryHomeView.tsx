import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Award,
  BarChart2,
  Calendar,
  Check,
  ChevronDown,
  Clock,
  Eye,
  Flame,
  Palette,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Users,
  X,
  Zap,
} from "lucide-react";
import { MEMORY_CATEGORIES, MEMORY_CARD_BACK_DIAMOND_PATH, MEMORY_CARD_ITEMS } from "./cardPacks";
import { playModalCue, triggerMemoryHaptic } from "./memoryAudio";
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
  FlashTileCount,
  MemoryCategoryId,
  MemoryMode,
  MemoryPendingRoomSession,
  MemoryRoomConfig,
  MemorySavedSoloSession,
  MemorySettingsData,
  MemoryVaultData,
} from "./memoryTypes";
import { getPastelHaloBackground, MemoryVectorIcon } from "./MemoryVectorIcon";
import { useMemoryEngine } from "./useMemoryEngine";
import { MoLogicGamesShelf } from "../../core/ui/MoLogicGamesShelf";
import type { MoLogicGameId } from "../../utils/gameThemeRegistry";
import { useTopmostModalKeyboardLayer } from "../../utils/keyboardControls";
import { useTranslation } from "../../i18n/useTranslation";

export interface MemoryLaunchConfig {
  mode: MemoryMode;
  gridSize: ClassicGridSize | FlashTileCount;
  categories: MemoryCategoryId[];
  seed: number | string;
  showLabelsClassic: boolean;
  wavePeekEnabled: boolean;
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

const CLASSIC_SIZES: readonly ClassicGridSize[] = ["4x4", "4x5", "6x6"];
const FLASH_SIZES: readonly FlashTileCount[] = [6, 8, 10];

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
  const [showCategorySheet, setShowCategorySheet] = useState<boolean>(false);
  const [showStatsModal, setShowStatsModal] = useState<boolean>(false);
  const [showDailySummaryModal, setShowDailySummaryModal] = useState<boolean>(false);
  const [dailyTop20, setDailyTop20] = useState<MemoryDailyLeaderboardEntry[]>([]);
  const [dailyTop20Loading, setDailyTop20Loading] = useState<boolean>(false);
  const [multiplayerNotice, setMultiplayerNotice] = useState<boolean>(false);

  const todayKey = useMemo(() => getTodayDateKey(), []);
  const dailySeed = useMemo(() => `memory-daily-${todayKey}`, [todayKey]);

  // Reload isolated vault/settings cleanly on account switch, cloud hydration, or scoped reset
  useEffect(() => {
    setSettings(loadMemorySettings(uid));
    setVault(loadMemoryVault(uid));
    setShowPlaySheet(false);
    setShowCategorySheet(false);
    setShowStatsModal(false);
    setShowDailySummaryModal(false);
  }, [uid]);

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
      showPlaySheet || showCategorySheet || showStatsModal || showDailySummaryModal
    );
  }, [
    showPlaySheet,
    showCategorySheet,
    showStatsModal,
    showDailySummaryModal,
    onModalOpenChange,
  ]);

  useEffect(() => {
    if (!closeModalRef) return;
    closeModalRef.current = () => {
      if (showCategorySheet) {
        setShowCategorySheet(false);
        playModalCue(false, soundEffects);
        return true;
      }
      if (showPlaySheet) {
        setShowPlaySheet(false);
        playModalCue(false, soundEffects);
        return true;
      }
      if (showDailySummaryModal) {
        setShowDailySummaryModal(false);
        playModalCue(false, soundEffects);
        return true;
      }
      if (showStatsModal) {
        setShowStatsModal(false);
        playModalCue(false, soundEffects);
        return true;
      }
      return false;
    };
    return () => {
      if (closeModalRef) closeModalRef.current = null;
    };
  }, [
    closeModalRef,
    showPlaySheet,
    showCategorySheet,
    showStatsModal,
    showDailySummaryModal,
    soundEffects,
  ]);

  const playSheetRef = useRef<HTMLDivElement | null>(null);
  const categoryModalRef = useRef<HTMLDivElement | null>(null);
  const statsModalRef = useRef<HTMLDivElement | null>(null);
  const dailySummaryModalRef = useRef<HTMLDivElement | null>(null);

  useTopmostModalKeyboardLayer(showCategorySheet, {
    id: "memory-home-category-sheet",
    priority: 47,
    containerRef: categoryModalRef,
    onEscape: () => {
      setShowCategorySheet(false);
      playModalCue(false, soundEffects);
    },
    onBackspace: () => {
      setShowCategorySheet(false);
      playModalCue(false, soundEffects);
    },
  });

  useTopmostModalKeyboardLayer(showPlaySheet, {
    id: "memory-home-play-sheet",
    priority: 45,
    containerRef: playSheetRef,
    onEscape: () => {
      setShowPlaySheet(false);
      playModalCue(false, soundEffects);
    },
    onBackspace: () => {
      setShowPlaySheet(false);
      playModalCue(false, soundEffects);
    },
  });

  useTopmostModalKeyboardLayer(showDailySummaryModal, {
    id: "memory-home-daily-summary-modal",
    priority: 45,
    containerRef: dailySummaryModalRef,
    onEscape: () => {
      setShowDailySummaryModal(false);
      playModalCue(false, soundEffects);
    },
    onBackspace: () => {
      setShowDailySummaryModal(false);
      playModalCue(false, soundEffects);
    },
  });

  useTopmostModalKeyboardLayer(showStatsModal, {
    id: "memory-home-stats-modal",
    priority: 44,
    containerRef: statsModalRef,
    onEscape: () => {
      setShowStatsModal(false);
      playModalCue(false, soundEffects);
    },
    onBackspace: () => {
      setShowStatsModal(false);
      playModalCue(false, soundEffects);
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
      saveMemorySettings(next, uid);
      return next;
    });
  };

  const toggleCategory = (catId: MemoryCategoryId) => {
    const exists = settings.selectedCategories.includes(catId);
    if (exists && settings.selectedCategories.length <= 1) {
      triggerMemoryHaptic("mismatch", vibrations);
      return;
    }
    const nextCats = exists
      ? settings.selectedCategories.filter((c) => c !== catId)
      : [...settings.selectedCategories, catId];
    triggerMemoryHaptic("flip", vibrations);
    updateSettings({ selectedCategories: nextCats });
  };

  const selectAllCategories = () => {
    triggerMemoryHaptic("flip", vibrations);
    updateSettings({
      selectedCategories: MEMORY_CATEGORIES.map((c) => c.id),
    });
  };

  const selectSingleCategory = (catId: MemoryCategoryId) => {
    triggerMemoryHaptic("flip", vibrations);
    updateSettings({ selectedCategories: [catId] });
  };

  const activeCategorySummary = useMemo(() => {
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
      : settings.classicGridSize.replace("x", " × ");

  const showcaseItem = useMemo(() => {
    const firstCat = settings.selectedCategories[0] || "nature";
    return (
      MEMORY_CARD_ITEMS.find((item) => item.category === firstCat) || MEMORY_CARD_ITEMS[0]
    );
  }, [settings.selectedCategories]);

  const activeModeRecord = vault.bestByMode[settings.preferredMode];
  const dailyRecord = vault.dailyCompleted[todayKey];

  const handleOpenPlaySheet = () => {
    playModalCue(true, soundEffects);
    triggerMemoryHaptic("flip", vibrations);
    setShowPlaySheet(true);
  };

  const handleStartFromSheet = () => {
    triggerMemoryHaptic("flip", vibrations);
    setShowPlaySheet(false);
    onStartGame({
      mode: settings.preferredMode,
      gridSize: activeGridSize,
      categories: settings.selectedCategories,
      seed: `${settings.preferredMode}-${Date.now()}-${Math.floor(Math.random() * 100000)}`,
      showLabelsClassic: false,
      wavePeekEnabled:
        settings.preferredMode === "flash" ? true : settings.wavePeekEnabled,
      timeRushEnabled:
        settings.preferredMode === "classic" ? settings.timeRushEnabled : false,
    });
  };

  const handlePlayDaily = () => {
    if (dailyRecord) {
      playModalCue(true, soundEffects);
      triggerMemoryHaptic("flip", vibrations);
      setShowDailySummaryModal(true);
      return;
    }
    triggerMemoryHaptic("flip", vibrations);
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
    triggerMemoryHaptic("flip", vibrations);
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
    triggerMemoryHaptic("flip", vibrations);
    onStartGame({
      mode: savedSolo.mode,
      gridSize: savedSolo.gridSize,
      categories: savedSolo.categories,
      seed: savedSolo.seed,
      showLabelsClassic: savedSolo.showLabelsClassic,
      wavePeekEnabled: savedSolo.wavePeekEnabled,
      timeRushEnabled: savedSolo.timeRushEnabled,
      resumeSession: savedSolo,
    });
  };

  const handleOpenMultiplayerClick = () => {
    triggerMemoryHaptic("flip", vibrations);
    if (onOpenMultiplayer) {
      onOpenMultiplayer();
      return;
    }
    playModalCue(true, soundEffects);
    setMultiplayerNotice(true);
  };

  const surfaceCls = darkMode
    ? "bg-[#1C1829] text-slate-100 shadow-[0_8px_28px_rgba(0,0,0,0.34)]"
    : "bg-white/95 text-[#241B35] shadow-[0_8px_28px_rgba(124,58,237,0.06)]";

  const mutedTextCls = darkMode ? "text-slate-400" : "text-[#6B5B8A]";

  const showcaseAccentHex = darkMode ? showcaseItem.hexDark : showcaseItem.hexLight;

  return (
    <main
      id="memory-home-view"
      className={`flex-1 min-h-0 h-full w-full overflow-y-auto overscroll-y-contain flex flex-col items-center px-3 sm:px-6 pt-[calc(98px+env(safe-area-inset-top,0px))] pb-[env(safe-area-inset-bottom,0px)] select-none transition-colors duration-300 ${
        darkMode ? "bg-[#13111C] text-slate-100" : "bg-[#F7F5FC] text-[#241B35]"
      }`}
    >
      <div className="w-full max-w-md mx-auto flex-1 min-h-full flex flex-col justify-between gap-3 sm:gap-4 pt-4 pb-5 sm:pt-5 sm:pb-8">
        {/* 1. TOP ANCHOR (Directly Under Header): DAILY & BEST RECORD */}
        <div className="grid grid-cols-2 gap-3 shrink-0">
          <button
            id="memory-home-daily-card"
            type="button"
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
            onClick={() => {
              playModalCue(true, soundEffects);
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
        </div>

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

        {/* 3. LIFTED BOTTOM ACTION STACK: Showcase + Action Row + Play CTA + Mo Logic Shelf */}
        <div className="flex flex-col gap-2.5 sm:gap-3 w-full shrink-0">
          {/* Restored Large Centered Hero Showcase Card */}
          <button
            id="memory-home-showcase-card"
            type="button"
            onClick={handleOpenPlaySheet}
            className={`w-full p-4 sm:p-5 rounded-3xl border-0 flex flex-col items-center justify-center text-center gap-3 sm:gap-3.5 cursor-pointer transition-all active:scale-[0.99] ${surfaceCls}`}
          >
            {/* Large Centered Silk-Matte Porcelain Pair Fan */}
            <div className="relative w-28 h-20 sm:w-32 sm:h-24 flex items-center justify-center pointer-events-none">
              <div
                style={{ transform: "rotate(-11deg) translate(-18px, 4px)" }}
                className={`absolute w-16 h-20 rounded-[24%] flex items-center justify-center ${
                  darkMode
                    ? "bg-[#2A2242] shadow-[0_8px_18px_rgba(0,0,0,0.45)]"
                    : "bg-[#EAE0FE] shadow-[0_8px_16px_rgba(124,58,237,0.12)]"
                }`}
              >
                <svg viewBox="0 0 24 24" className="w-7 h-7" fill="none">
                  <path
                    d={MEMORY_CARD_BACK_DIAMOND_PATH}
                    fill={darkMode ? "#A78BFA" : "#7C3AED"}
                    opacity={0.62}
                  />
                </svg>
              </div>

              <div
                style={{ transform: "rotate(8deg) translate(16px, -2px)" }}
                className={`relative w-[70px] h-[86px] rounded-[24%] p-2 flex items-center justify-center ${
                  darkMode
                    ? "bg-[#241E38] shadow-[0_12px_26px_rgba(0,0,0,0.52)]"
                    : "bg-white shadow-[0_12px_26px_rgba(124,58,237,0.14)]"
                }`}
              >
                <div
                  className="w-full h-full rounded-[22%] flex items-center justify-center"
                  style={{ backgroundColor: getPastelHaloBackground(showcaseAccentHex, 0.18) }}
                >
                  <MemoryVectorIcon
                    item={showcaseItem}
                    darkMode={darkMode}
                    className="w-[74%] h-[74%]"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center gap-1.5">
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
            </div>
          </button>

          {/* Equal Action Row: [ ↻ RESUME ] + [ 👥 MULTIPLAYER ] */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              id="memory-home-resume-btn"
              type="button"
              disabled={!savedSolo}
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
          </div>

          {/* Primary CTA -> Opens Compact Play Sheet */}
          <button
            id="memory-play-cta"
            type="button"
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
            <MoLogicGamesShelf
              currentGameId="memory"
              darkMode={darkMode}
              shelfTitle={shelfTitle}
              onSelectGame={onSelectShelfGame}
              resetKey={shelfResetKey}
            />
          )}
        </div>
      </div>

      {/* Compact Mode-Specific Play Sheet */}
      {showPlaySheet && (
        <div className="fixed inset-0 z-[10000] flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4">
          <div
            className="absolute inset-0"
            onClick={() => {
              setShowPlaySheet(false);
              playModalCue(false, soundEffects);
            }}
          />
          <div
            ref={playSheetRef}
            id="memory-play-sheet"
            role="dialog"
            aria-modal="true"
            aria-label="Memory Sync Play Setup"
            className={`relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl border-0 p-5 flex flex-col gap-4 max-h-[88dvh] overflow-y-auto ${
              darkMode
                ? "bg-[#1C1829] text-slate-100 shadow-[0_-8px_36px_rgba(0,0,0,0.52)]"
                : "bg-[#FDFCFE] text-[#241B35] shadow-[0_-8px_36px_rgba(30,27,75,0.14)]"
            }`}
          >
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
                onClick={() => {
                  setShowPlaySheet(false);
                  playModalCue(false, soundEffects);
                }}
                className={`w-9 h-9 rounded-full border-0 flex items-center justify-center cursor-pointer ${
                  darkMode ? "bg-white/10 text-slate-200" : "bg-[#EFEAFF] text-[#5B21B6]"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* 3 Mode Tabs */}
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
                    onClick={() => {
                      triggerMemoryHaptic("flip", vibrations);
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

            {/* Size / Tile Count */}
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
                          onClick={() => {
                            triggerMemoryHaptic("flip", vibrations);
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
                          onClick={() => {
                            triggerMemoryHaptic("flip", vibrations);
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
                          {size.replace("x", " × ")}
                        </button>
                      );
                    })}
              </div>
            </div>

            {/* Card Pack Row */}
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedTextCls}`}>
                {t("memory_card_pack")}
              </span>
              <button
                id="memory-category-picker-btn"
                type="button"
                onClick={() => {
                  playModalCue(true, soundEffects);
                  setShowCategorySheet(true);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl border-0 text-xs font-bold cursor-pointer transition-all active:scale-95 ${
                  darkMode
                    ? "bg-[#2A243D] text-[#DDD6FE] hover:bg-[#332B4A]"
                    : "bg-[#EFEAFF] text-[#5B21B6] hover:bg-[#E5DCFE]"
                }`}
              >
                <Palette className="w-3.5 h-3.5 shrink-0" />
                <span>{activeCategorySummary}</span>
                <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-75" />
              </button>
            </div>

            {/* Strict Mode-Specific Rules Toggles */}
            {settings.preferredMode !== "flash" && (
              <div className="flex flex-col gap-2">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedTextCls}`}>
                  {t("memory_rules_label")}
                </span>
                <div className="flex gap-2">
                  <button
                    id="memory-toggle-wave-peek"
                    type="button"
                    aria-pressed={settings.wavePeekEnabled}
                    onClick={() => {
                      triggerMemoryHaptic("flip", vibrations);
                      updateSettings({ wavePeekEnabled: !settings.wavePeekEnabled });
                    }}
                    className={`flex-1 px-3 py-2.5 rounded-2xl border-0 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer transition-all ${
                      settings.wavePeekEnabled
                        ? darkMode
                          ? "bg-[#2B2344] text-[#DDD6FE]"
                          : "bg-[#EFEAFF] text-[#5B21B6]"
                        : darkMode
                          ? "bg-[#181523] text-slate-400"
                          : "bg-[#F6F4FA] text-stone-500"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 shrink-0" />
                      {t("memory_wave_peek")}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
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

                  {settings.preferredMode === "classic" && (
                    <button
                      id="memory-toggle-time-rush"
                      type="button"
                      aria-pressed={settings.timeRushEnabled}
                      onClick={() => {
                        triggerMemoryHaptic("flip", vibrations);
                        updateSettings({ timeRushEnabled: !settings.timeRushEnabled });
                      }}
                      className={`flex-1 px-3 py-2.5 rounded-2xl border-0 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer transition-all ${
                        settings.timeRushEnabled
                          ? darkMode
                            ? "bg-amber-500/20 text-amber-200"
                            : "bg-amber-100/90 text-amber-900"
                          : darkMode
                            ? "bg-[#181523] text-slate-400"
                            : "bg-[#F6F4FA] text-stone-500"
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 shrink-0" />
                        {t("memory_time_rush")}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                          settings.timeRushEnabled
                            ? darkMode
                              ? "bg-amber-400 text-slate-950"
                              : "bg-amber-500 text-white"
                            : darkMode
                              ? "bg-white/10 text-slate-400"
                              : "bg-black/10 text-stone-500"
                        }`}
                      >
                        {settings.timeRushEnabled ? "+2s" : t("blocks_off")}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Primary Sheet CTA: START GAME */}
            <button
              id="memory-sheet-start-btn"
              type="button"
              onClick={handleStartFromSheet}
              className={`w-full mt-1 py-3.5 px-6 rounded-2xl border-0 font-black text-sm tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] ${
                darkMode
                  ? "bg-[#A78BFA] hover:bg-[#B8A2FF] text-[#13111C] shadow-[0_8px_22px_rgba(167,139,250,0.3)]"
                  : "bg-[#7C3AED] hover:bg-[#6D28D9] text-white shadow-[0_8px_22px_rgba(124,58,237,0.28)]"
              }`}
            >
              <Play className="w-4 h-4 fill-current stroke-[2.2]" />
              <span>{t("memory_start_game")}</span>
            </button>
          </div>
        </div>
      )}

      {/* Category Bottom Sheet (Single-Select or Multi-Select Mix >= 1) */}
      {showCategorySheet && (
        <div className="fixed inset-0 z-[10001] flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-[2px] p-0 sm:p-4">
          <div
            className="absolute inset-0"
            onClick={() => {
              setShowCategorySheet(false);
              playModalCue(false, soundEffects);
            }}
          />
          <div
            ref={categoryModalRef}
            role="dialog"
            aria-modal="true"
            aria-label="Choose Memory Card Categories"
            className={`relative z-10 w-full max-w-md rounded-t-3xl sm:rounded-3xl border-0 p-5 flex flex-col gap-4 max-h-[85dvh] overflow-y-auto ${
              darkMode
                ? "bg-[#1C1829] text-slate-100 shadow-[0_-8px_36px_rgba(0,0,0,0.5)]"
                : "bg-[#FDFCFE] text-[#241B35] shadow-[0_-8px_36px_rgba(30,27,75,0.14)]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <p
                  className={`text-[10px] font-bold uppercase tracking-widest ${
                    darkMode ? "text-[#A78BFA]" : "text-[#7C3AED]"
                  }`}
                >
                  {t("memory_card_packs_title")}
                </p>
                <h2 className="text-base font-black tracking-tight">{t("memory_choose_categories")}</h2>
              </div>
              <button
                type="button"
                aria-label="Close Category Picker"
                onClick={() => {
                  setShowCategorySheet(false);
                  playModalCue(false, soundEffects);
                }}
                className={`w-9 h-9 rounded-full border-0 flex items-center justify-center cursor-pointer ${
                  darkMode ? "bg-white/10 text-slate-200" : "bg-[#EFEAFF] text-[#5B21B6]"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className={`text-xs ${mutedTextCls}`}>
                {t("memory_categories_hint")}
              </span>
              <button
                type="button"
                onClick={selectAllCategories}
                className={`px-3 py-1 rounded-full border-0 text-[11px] font-bold cursor-pointer shrink-0 ${
                  darkMode ? "bg-[#A78BFA]/20 text-[#DDD6FE]" : "bg-[#EDE9FE] text-[#6D28D9]"
                }`}
              >
                {t("memory_all_mix")}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {MEMORY_CATEGORIES.map((cat) => {
                const isSelected = settings.selectedCategories.includes(cat.id);
                const sampleItem = MEMORY_CARD_ITEMS.find((i) => i.category === cat.id);
                return (
                  <div
                    key={cat.id}
                    className={`p-3 rounded-2xl border-0 flex flex-col gap-2 transition-all ${
                      isSelected
                        ? darkMode
                          ? "bg-[#2C2446] ring-2 ring-inset ring-[#A78BFA]"
                          : "bg-[#F2ECFE] ring-2 ring-inset ring-[#7C3AED]"
                        : darkMode
                          ? "bg-[#231E33] opacity-70"
                          : "bg-[#F6F4FC] opacity-80"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleCategory(cat.id)}
                      className="w-full flex items-center justify-between gap-2 bg-transparent border-0 p-0 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: darkMode ? cat.surfaceDark : cat.surfaceLight,
                          }}
                        >
                          {sampleItem && (
                            <MemoryVectorIcon
                              item={sampleItem}
                              darkMode={darkMode}
                              className="w-5 h-5"
                            />
                          )}
                        </span>
                        <span className="font-bold text-xs truncate">{getLocalizedCategoryLabel(cat.id, t, cat.label)}</span>
                      </span>
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                          isSelected
                            ? darkMode
                              ? "bg-[#A78BFA] text-[#13111C]"
                              : "bg-[#7C3AED] text-white"
                            : darkMode
                              ? "bg-white/10"
                              : "bg-black/10"
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                    </button>
                    <div className="flex items-center justify-between text-[10px]">
                      <span className={mutedTextCls}>{t("memory_cards_18")}</span>
                      <button
                        type="button"
                        onClick={() => selectSingleCategory(cat.id)}
                        className={`px-2 py-0.5 rounded-full border-0 font-bold cursor-pointer ${
                          darkMode ? "bg-white/10 text-slate-200" : "bg-white text-[#5B21B6]"
                        }`}
                      >
                        {t("memory_solo_only")}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => {
                setShowCategorySheet(false);
                playModalCue(false, soundEffects);
              }}
              className={`w-full py-3 rounded-2xl border-0 font-bold text-xs uppercase tracking-wider cursor-pointer ${
                darkMode ? "bg-[#A78BFA] text-[#13111C]" : "bg-[#7C3AED] text-white"
              }`}
            >
              {t("memory_done_selected", { count: settings.selectedCategories.length })}
            </button>
          </div>
        </div>
      )}

      {/* Pastel Stats Modal */}
      {showStatsModal && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4">
          <div
            className="absolute inset-0"
            onClick={() => {
              setShowStatsModal(false);
              playModalCue(false, soundEffects);
            }}
          />
          <div
            ref={statsModalRef}
            role="dialog"
            aria-modal="true"
            aria-label="Memory Sync Statistics"
            className={`relative z-10 w-full max-w-md rounded-3xl border-0 p-5 flex flex-col gap-4 max-h-[85dvh] overflow-y-auto ${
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
                  Memory Sync
                </p>
                <h2 className="text-lg font-black tracking-tight">{t("memory_performance_records")}</h2>
              </div>
              <button
                type="button"
                aria-label="Close Statistics"
                onClick={() => {
                  setShowStatsModal(false);
                  playModalCue(false, soundEffects);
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
        </div>
      )}
      {/* Official Locked Daily Result Summary Modal */}
      {showDailySummaryModal && dailyRecord && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/45 backdrop-blur-[2px] p-4">
          <div
            className="absolute inset-0"
            onClick={() => {
              setShowDailySummaryModal(false);
              playModalCue(false, soundEffects);
            }}
          />
          <div
            ref={dailySummaryModalRef}
            id="memory-daily-result-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Official Daily Challenge Result"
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
                  {t("memory_daily_seed")} · {todayKey}
                </p>
                <h2 className="text-xl font-black tracking-tight mt-0.5">
                  {t("memory_official_result")}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close Daily Result"
                onClick={() => {
                  setShowDailySummaryModal(false);
                  playModalCue(false, soundEffects);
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
                onClick={handlePracticeDailyReplay}
                className={`py-3 px-3 rounded-2xl border-0 font-bold text-xs uppercase tracking-wider cursor-pointer ${
                  darkMode ? "bg-[#262138] text-[#DDD6FE]" : "bg-[#EFEAFF] text-[#5B21B6]"
                }`}
              >
                {t("memory_practice_replay")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDailySummaryModal(false);
                  playModalCue(false, soundEffects);
                }}
                className={`py-3 px-3 rounded-2xl border-0 font-bold text-xs uppercase tracking-wider cursor-pointer ${
                  darkMode ? "bg-[#A78BFA] text-[#13111C]" : "bg-[#7C3AED] text-white"
                }`}
              >
                {t("memory_done")}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
