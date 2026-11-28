import React, { useCallback, useEffect, useRef, useState } from "react";
import { MoModal } from "../../core/ui/MoModal";
import { X, Users, ChevronRight, Grid3X3, WifiOff, Clock } from "lucide-react";
import { useTranslation } from "../../i18n/useTranslation";
import { BlockSyncLogo } from "../../games/blocks/BlockSyncLogo";
import type { BlockSyncPendingRoomSession } from "../../games/blocks/blocksRoomEngine";
import { MemorySyncLogo } from "../../games/memory/MemorySyncLogo";
import type { MemoryPendingRoomSession } from "../../games/memory/memoryTypes";
import { getGameTheme, type MoLogicGameId } from "../../utils/gameThemeRegistry";
import {
  getFocusableElements,
  handleRovingMenuArrowKey,
  useTopmostModalKeyboardLayer,
} from "../../utils/keyboardControls";

export interface MultiplayerForkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateRoom: () => void;
  onOpenJoinRoom: () => void;
  isOnline: boolean;
  darkMode: boolean;
  playClickSound: () => void;
  activeGame?: MoLogicGameId;
  pendingBlocksRoom?: BlockSyncPendingRoomSession | null;
  onResumePendingBlocksRoom?: (session: BlockSyncPendingRoomSession) => void;
  pendingMemoryRoom?: MemoryPendingRoomSession | null;
  onResumePendingMemoryRoom?: (session: MemoryPendingRoomSession) => void;
}

function formatMmSs(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const MultiplayerForkModal: React.FC<MultiplayerForkModalProps> = ({
  isOpen,
  onClose,
  onCreateRoom,
  onOpenJoinRoom,
  isOnline,
  darkMode,
  playClickSound,
  activeGame = "sudoku",
  pendingBlocksRoom = null,
  onResumePendingBlocksRoom,
  pendingMemoryRoom = null,
  onResumePendingMemoryRoom,
}) => {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const handleDismiss = useCallback(() => {
    onCloseRef.current();
  }, []);

  // Live 1s countdown ticker for pending Time Rush Block Sync rooms
  useEffect(() => {
    if (
      !isOpen ||
      !pendingBlocksRoom ||
      pendingBlocksRoom.config.mode !== "rush" ||
      !pendingBlocksRoom.rushEndAt
    ) {
      return;
    }
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, pendingBlocksRoom?.config.mode, pendingBlocksRoom?.rushEndAt]);

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = window.setTimeout(() => {
      const currentActive = document.activeElement as HTMLElement | null;
      if (currentActive && dialogRef.current?.contains(currentActive)) {
        return;
      }
      const menuButtons = getFocusableElements(menuRef.current);
      if (menuButtons.length > 0) {
        menuButtons[0].focus({ preventScroll: true });
      } else {
        const dialogFocusables = getFocusableElements(dialogRef.current);
        dialogFocusables[0]?.focus({ preventScroll: true });
      }
    }, 30);
    return () => window.clearTimeout(focusTimer);
  }, [isOpen, isOnline, Boolean(pendingBlocksRoom), Boolean(pendingMemoryRoom)]);

  // Shared Topmost Keyboard Stack coordinator (vertical menu roving + Escape/Backspace + Tab trap)
  useTopmostModalKeyboardLayer(isOpen, {
    id: "multiplayer-fork-modal",
    priority: 25,
    containerRef: dialogRef,
    restoreFocus: true,
    trapFocus: true,
    onEscape: () => {
      handleDismiss();
      return true;
    },
    onBackspace: () => {
      handleDismiss();
      return true;
    },
    onKeyDown: (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return false;
      const menuButtons = getFocusableElements(menuRef.current);
      if (
        menuButtons.length > 0 &&
        (e.key === "ArrowUp" ||
          e.key === "ArrowDown" ||
          e.key === "Home" ||
          e.key === "End")
      ) {
        return handleRovingMenuArrowKey(e, menuButtons, "vertical");
      }
      return false;
    },
  });

  const isBlocksTheme = activeGame === "blocks";
  const isMemoryTheme = activeGame === "memory";
  const gameTheme = getGameTheme(activeGame);
  const modeTheme = darkMode ? gameTheme.dark : gameTheme.light;
  const hasResumeRoomCard =
    (isBlocksTheme && Boolean(pendingBlocksRoom && onResumePendingBlocksRoom)) ||
    (!isMemoryTheme && !isBlocksTheme && Boolean(pendingBlocksRoom && onResumePendingBlocksRoom));
  const hasResumeMemoryCard = Boolean(
    isMemoryTheme && pendingMemoryRoom && onResumePendingMemoryRoom
  );
  const isRushRoom = pendingBlocksRoom?.config.mode === "rush";
  const rushRemainingSec =
    isRushRoom && pendingBlocksRoom?.rushEndAt
      ? Math.max(0, Math.ceil((pendingBlocksRoom.rushEndAt - nowMs) / 1000))
      : null;
  const isRushExpired =
    isRushRoom &&
    pendingBlocksRoom?.rushEndAt !== undefined &&
    pendingBlocksRoom.rushEndAt <= nowMs;

  return (
    <MoModal
      isOpen={isOpen}
      onClose={onClose}
      variant="center"
      dialogRef={dialogRef}
      ariaLabel={isOnline ? t("multiplayerLobbyTitle") : t("multiplayerUnavailable")}
      zIndexClass="z-[10000]"
      maxWidthClass="max-w-[400px]"
      backdropClassName="bg-black/60"
      closeOnBackdropClick={true}
      overflowClassName="overflow-y-auto overscroll-contain"
      surfaceClassName={
        isMemoryTheme
          ? darkMode
            ? "bg-[#1C1829] text-slate-100 border-none"
            : "bg-[#F7F5FC] text-[#241B35] border-none"
          : isBlocksTheme
            ? darkMode
              ? "bg-[#141A21] text-slate-100 border border-white/10"
              : "bg-[#F4F8FB] text-slate-900 border border-[#D4E4F0]"
            : darkMode
              ? "bg-[#1A1A1A] text-stone-200 border-none"
              : "bg-[#FDFBF7] text-stone-850 border-none"
      }
      panelClassName="p-6 gap-5"
      boxShadow={
        isMemoryTheme
          ? darkMode
            ? "0 18px 48px rgba(0,0,0,0.62)"
            : "0 14px 40px rgba(124,58,237,0.12)"
          : isBlocksTheme
            ? darkMode
              ? "0 18px 46px rgba(0,0,0,0.58)"
              : "0 14px 40px rgba(15,23,42,0.12)"
            : darkMode
              ? "0 10px 40px rgba(0,0,0,0.6)"
              : "0 4px 20px rgba(0,0,0,0.08)"
      }
      panelProps={{
        "data-block-sync-dialog": isBlocksTheme ? "true" : undefined,
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex flex-col text-left">
          {isMemoryTheme ? (
            <span
              className={`text-[10px] font-sans font-black tracking-widest uppercase ${
                darkMode ? "text-slate-200" : "text-[#241B35]"
              }`}
            >
              MEMORY <span className={darkMode ? "text-[#A78BFA]" : "text-[#7C3AED]"}>SYNC</span>
            </span>
          ) : isBlocksTheme ? (
            <span
              className={`text-[10px] font-sans font-black tracking-widest uppercase ${
                darkMode ? "text-slate-200" : "text-slate-700"
              }`}
            >
              BLOCK <span className={darkMode ? "text-[#38BDF8]" : "text-[#2B8CEE]"}>SYNC</span>
            </span>
          ) : (
            <span className={`text-[10px] font-sans font-black tracking-widest uppercase ${darkMode ? "text-purple-400" : "text-[#6B21A8]"}`}>
              SudokuSync
            </span>
          )}
          <h3
            className={`text-xl font-sans font-black tracking-tight leading-normal overflow-visible mt-0.5 ${
              isMemoryTheme
                ? darkMode
                  ? "text-slate-100"
                  : "text-[#241B35]"
                : isBlocksTheme
                  ? darkMode
                    ? "text-slate-100"
                    : "text-slate-900"
                  : "text-stone-850 dark:text-stone-100"
            }`}
          >
            {isOnline ? t("multiplayerLobbyTitle") : t("multiplayerUnavailable")}
          </h3>
        </div>
        <button
          type="button"
          aria-label={t("closeTooltip")}
          onClick={() => {
            playClickSound();
            handleDismiss();
          }}
          className={
            isMemoryTheme
              ? `w-9 h-9 rounded-full border-none cursor-pointer flex items-center justify-center transition-all active:scale-95 ${
                  darkMode
                    ? "bg-[#252038] hover:bg-[#31294B] text-[#DDD6FE]"
                    : "bg-[#EFEAFF] hover:bg-[#E4DCFF] text-[#5B21B6]"
                }`
              : isBlocksTheme
                ? `w-9 h-9 rounded-full border-none cursor-pointer flex items-center justify-center transition-all active:scale-95 ${
                    darkMode
                      ? "bg-[#1B242E] hover:bg-[#24303D] text-slate-200"
                      : "bg-[#E6F1F8] hover:bg-[#D5E6F3] text-[#49637A]"
                  }`
                : "p-1.5 rounded-full text-stone-400 hover:text-stone-600 dark:text-stone-500 dark:hover:text-stone-300 hover:bg-stone-150 dark:hover:bg-zinc-800 transition-colors border-none cursor-pointer"
          }
        >
          <X className={isBlocksTheme || isMemoryTheme ? "w-4 h-4" : "w-5 h-5"} />
        </button>
      </div>

      {!isOnline ? (
        /* 🚫 OFFLINE STATE: Prominent universal WifiOff notice & theme-adapted contrast-safe messaging */
        <div className="flex flex-col items-center justify-center py-2 px-1 text-center">
          {/* Prominent Wifi-Off Icon (Language-barrier safe) */}
          <div
            className={`p-4 rounded-3xl mb-4 flex items-center justify-center ${modeTheme.offlineEmblemBox}`}
          >
            <WifiOff className="w-14 h-14 stroke-[2]" />
          </div>

          <h4
            className={`text-lg font-sans font-black tracking-tight leading-normal overflow-visible mb-1.5 ${modeTheme.titleText}`}
          >
            {t("youAreOffline")}
          </h4>
          <p
            className={`text-xs sm:text-sm font-sans font-medium max-w-[280px] leading-relaxed mb-5 ${modeTheme.mutedText}`}
          >
            {t("offlineNoticeSub")}
          </p>

          <button
            type="button"
            onClick={() => {
              playClickSound();
              handleDismiss();
            }}
            className={`w-full py-3 px-4 rounded-2xl font-sans font-black text-xs uppercase tracking-wider transition-all duration-150 border-none cursor-pointer shadow-sm active:scale-[0.98] truncate leading-normal overflow-visible ${modeTheme.gotItButton}`}
          >
            {t("gotItAction")}
          </button>
        </div>
      ) : (
        /* 🌐 ONLINE ROUTES: Resume Pending Room (when active) + Create Room & Join Room */
        <div
          ref={menuRef}
          role="menu"
          className="grid grid-cols-1 gap-2.5 overflow-y-auto min-h-0 p-2 -mx-2"
        >
          {hasResumeMemoryCard && pendingMemoryRoom && (
            <button
              type="button"
              role="menuitem"
              id="multiplayer-fork-resume-memory-button"
              onClick={() => {
                playClickSound();
                onResumePendingMemoryRoom?.(pendingMemoryRoom);
              }}
              className={`w-full py-3 px-4 rounded-2xl flex items-center justify-between gap-2.5 cursor-pointer transition-all duration-150 text-left border-0 shadow-xs active:scale-[0.98] ${
                darkMode
                  ? "bg-[#252038] hover:bg-[#2E2746] text-slate-100"
                  : "bg-[#EFEAFF] hover:bg-[#E4DCFF] text-[#241B35]"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <MemorySyncLogo size={32} isDarkMode={darkMode} />
                <div className="min-w-0 flex flex-col">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-sans font-black text-xs uppercase tracking-wider truncate tabular-nums">
                      {t("memory_resume_room", { code: pendingMemoryRoom.config.roomCode })}
                    </span>
                    <span
                      aria-hidden="true"
                      className="relative shrink-0 inline-flex h-2.5 w-2.5 items-center justify-center"
                    >
                      <span
                        className={`absolute inset-0 rounded-full animate-ping motion-reduce:animate-none ${
                          darkMode ? "bg-[#A78BFA]/45" : "bg-[#7C3AED]/45"
                        }`}
                      />
                      <span
                        className={`relative h-2 w-2 rounded-full ${
                          darkMode ? "bg-[#A78BFA]" : "bg-[#7C3AED]"
                        }`}
                      />
                    </span>
                  </div>
                  <span className="mt-0.5 text-[11px] font-sans font-semibold opacity-75 truncate tabular-nums">
                    {(pendingMemoryRoom.config.mode === "smart"
                      ? t("memory_mode_smart")
                      : pendingMemoryRoom.config.mode === "flash"
                        ? t("memory_mode_flash")
                        : t("memory_mode_classic")
                    ).toUpperCase()}{" "}
                    ·{" "}
                    {typeof pendingMemoryRoom.config.gridSize === "number"
                      ? t("memory_tiles_suffix", { count: pendingMemoryRoom.config.gridSize })
                      : String(pendingMemoryRoom.config.gridSize).replace("x", " × ")}{" "}
                    · {pendingMemoryRoom.score.toLocaleString()} pts
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 stroke-[2.5] opacity-60 shrink-0" />
            </button>
          )}
          {hasResumeRoomCard && pendingBlocksRoom && (
            <button
              type="button"
              role="menuitem"
              id="multiplayer-fork-resume-blocks-button"
              onClick={() => {
                playClickSound();
                onResumePendingBlocksRoom?.(pendingBlocksRoom);
              }}
              className={`w-full py-3 px-4 rounded-2xl flex items-center justify-between gap-2.5 cursor-pointer transition-all duration-150 text-left shadow-xs active:scale-[0.98] ${
                darkMode
                  ? "bg-[#1B242E] hover:bg-[#222E3B] text-slate-100 border border-[#38BDF8]/45"
                  : "bg-[#E6F1F8] hover:bg-[#DCEAF5] text-[#2C3E50] border border-[#2B8CEE]/40"
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <BlockSyncLogo size={32} isDarkMode={darkMode} />
                <div className="min-w-0 flex flex-col">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-sans font-black text-xs uppercase tracking-wider truncate tabular-nums">
                      {t("blocks_resume_room", { code: pendingBlocksRoom.config.roomCode })}
                    </span>
                    {isRushExpired ? (
                      <span
                        className={`shrink-0 px-1.5 py-0.5 rounded-full text-[9px] font-mono font-black uppercase tracking-wider ${
                          darkMode
                            ? "bg-[#4c0519] text-[#fda4af]"
                            : "bg-[#FFE4E6] text-[#9D174D]"
                        }`}
                      >
                        {t("blocks_time_up_badge")}
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="relative shrink-0 inline-flex h-2.5 w-2.5 items-center justify-center"
                      >
                        <span
                          className={`absolute inset-0 rounded-full animate-ping motion-reduce:animate-none ${
                            darkMode ? "bg-[#38BDF8]/40" : "bg-[#2B8CEE]/40"
                          }`}
                        />
                        <span
                          className={`relative h-2 w-2 rounded-full ${
                            darkMode ? "bg-[#38BDF8]" : "bg-[#2B8CEE]"
                          }`}
                        />
                      </span>
                    )}
                  </div>
                  <span className="mt-0.5 text-[11px] font-sans font-semibold opacity-75 truncate tabular-nums inline-flex items-center gap-1">
                    {isRushRoom && <Clock className="w-3 h-3 shrink-0" />}
                    {isRushRoom
                      ? isRushExpired
                        ? t("blocks_time_up_submit", { score: pendingBlocksRoom.score.toLocaleString() })
                        : t("blocks_rush_progress", {
                            time: formatMmSs(rushRemainingSec ?? 0),
                            score: pendingBlocksRoom.score.toLocaleString(),
                          })
                      : t("blocks_classic_progress", { score: pendingBlocksRoom.score.toLocaleString() })}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 stroke-[2.5] opacity-60 shrink-0" />
            </button>
          )}

          {/* Route 1: Create Room */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              playClickSound();
              onCreateRoom();
            }}
            className={`w-full py-3 px-4 rounded-2xl flex items-center justify-between cursor-pointer transition-all duration-150 text-left shadow-xs active:scale-[0.98] ${
              isMemoryTheme
                ? darkMode
                  ? "bg-[#2B2344] hover:bg-[#352A54] text-[#EDE9FE] border-0"
                  : "bg-[#EFEAFF] hover:bg-[#E4DCFF] text-[#5B21B6] border-0"
                : isBlocksTheme
                  ? darkMode
                    ? "bg-[#1B242E] hover:bg-[#222E3B] text-slate-100 border border-[#38BDF8]/25"
                    : "bg-[#E6F1F8] hover:bg-[#DCEAF5] active:bg-[#D0E5F5] text-[#1E3A5F] border border-[#C7DDEF]"
                  : darkMode
                    ? "bg-[#2e1065]/40 hover:bg-[#2e1065]/60 text-purple-200 border border-purple-900/40"
                    : "bg-[#F3E8FF] hover:bg-[#e9d5ff] active:bg-[#d8b4fe] text-[#6B21A8] border-none"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-xl flex items-center justify-center ${
                  isMemoryTheme
                    ? darkMode
                      ? "bg-[#A78BFA]/20 text-[#DDD6FE]"
                      : "bg-white/90 text-[#7C3AED] shadow-xs"
                    : isBlocksTheme
                      ? darkMode
                        ? "bg-[#0EA5E9]/20 text-[#38BDF8]"
                        : "bg-white/85 text-[#2B8CEE] shadow-xs"
                      : darkMode
                        ? "bg-purple-900/60 text-purple-300"
                        : "bg-white/80 text-[#6B21A8] shadow-xs"
                }`}
              >
                <Users className="w-5 h-5 stroke-[2.5]" />
              </div>
              <span className="font-sans font-black text-sm uppercase tracking-wider leading-normal overflow-visible truncate py-0.5">
                {t("createRoomTitle")}
              </span>
            </div>
            <ChevronRight className="w-5 h-5 stroke-[2.5] opacity-60 shrink-0" />
          </button>

          {/* Route 2: Join Room */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              playClickSound();
              onOpenJoinRoom();
            }}
            className={`w-full py-3 px-4 rounded-2xl flex items-center justify-between cursor-pointer transition-all duration-150 text-left shadow-xs active:scale-[0.98] ${
              isMemoryTheme
                ? darkMode
                  ? "bg-[#252038]/85 hover:bg-[#2E2746] text-slate-100 border-0"
                  : "bg-white/95 hover:bg-white text-[#241B35] border-0"
                : isBlocksTheme
                  ? darkMode
                    ? "bg-[#1B242E]/75 hover:bg-[#222E3B] text-slate-100 border border-white/10"
                    : "bg-white/90 hover:bg-white active:bg-[#E6F1F8] text-[#2C3E50] border border-[#D4E4F0]"
                  : darkMode
                    ? "bg-[#0c4a6e]/40 hover:bg-[#0c4a6e]/60 text-sky-200 border border-sky-900/40"
                    : "bg-[#E0F2FE] hover:bg-[#bae6fd] active:bg-[#7dd3fc] text-[#0369a1] border-none"
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`p-2 rounded-xl flex items-center justify-center ${
                  isMemoryTheme
                    ? darkMode
                      ? "bg-white/[0.07] text-[#C4B5FD]"
                      : "bg-[#EFEAFF] text-[#7C3AED] shadow-xs"
                    : isBlocksTheme
                      ? darkMode
                        ? "bg-white/[0.06] text-slate-300"
                        : "bg-[#E6F1F8] text-[#2B8CEE] shadow-xs"
                      : darkMode
                        ? "bg-sky-900/60 text-sky-300"
                        : "bg-white/80 text-[#0369a1] shadow-xs"
                }`}
              >
                <Grid3X3 className="w-5 h-5 stroke-[2.5]" />
              </div>
              <span className="font-sans font-black text-sm uppercase tracking-wider leading-normal overflow-visible truncate py-0.5">
                {t("joinRoomTitle")}
              </span>
            </div>
            <ChevronRight className="w-5 h-5 stroke-[2.5] opacity-60 shrink-0" />
          </button>
        </div>
      )}
    </MoModal>
  );
};
