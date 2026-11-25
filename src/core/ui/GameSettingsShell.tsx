import React, { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  BarChart3,
  Bell,
  BellOff,
  Check,
  ChevronRight,
  Clock,
  Gamepad2,
  Ghost,
  Globe,
  History,
  Home,
  Music,
  Pencil,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Users,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from "lucide-react";
import { MO_LOGIC_SHELF_GAMES } from "../../config/moLogicHost";
import { BlockSyncLogo } from "../../games/blocks/BlockSyncLogo";
import { MemorySyncLogo } from "../../games/memory/MemorySyncLogo";
import { useFriendPresence } from "../../hooks/useFriendPresence";
import { LANGUAGES, type Language } from "../../i18n/translations";
import { useTranslation } from "../../i18n/useTranslation";
import { getGameTheme, type MoLogicGameId } from "../../utils/gameThemeRegistry";
import {
  getFocusableElements,
  handleRovingMenuArrowKey,
  isEditableEventTarget,
  useTopmostModalKeyboardLayer,
} from "../../utils/keyboardControls";
import { isGenericDisplayName } from "../../utils/storageEngine";
import { MoAccountAndLegalSheet, type MoLegalDocPage } from "./MoAccountAndLegalSheet";
import { MoFriendsModal, type MoFriendRecord } from "./MoFriendsModal";

export interface GameSettingsHistoryItem {
  id: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  timestamp?: number;
  isWin?: boolean;
}

export interface GameSettingsStatCard {
  id: string;
  label: string;
  value: string | number;
  subLabel?: string;
}

export interface GameSettingsShellProps {
  isOpen: boolean;
  gameId: MoLogicGameId;
  gameDisplayName?: string;
  darkMode: boolean;
  isOnline?: boolean;
  userProfile?: {
    id?: string;
    name?: string;
    email?: string;
    isSynced?: boolean;
  } | null;
  displayName: string;
  isConnectingGoogle?: boolean;
  soundEffects: boolean;
  onToggleSoundEffects: (val: boolean) => void;
  vibrations: boolean;
  onToggleVibrations: (val: boolean) => void;
  notificationsEnabled: boolean;
  onToggleNotifications: (val: boolean) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onEditDisplayName: () => void;
  onConnectGoogle: () => void;
  onCancelConnectGoogle?: () => void;
  onLogout: () => void;
  onResetGameProgress: () => void;
  onDeleteMoLogicAccount: () => Promise<void> | void;
  isDeletingAccount?: boolean;
  onOpenLegalPage: (page: MoLegalDocPage) => void;
  historyItems?: GameSettingsHistoryItem[];
  statCards?: GameSettingsStatCard[];
  statSummaryRows?: { id: string; label: string; value: string }[];
  players?: MoFriendRecord[];
  currentUserId?: string;
  requestedFriendIds?: string[];
  onAddFriend?: (player: MoFriendRecord) => void;
  onRemoveFriend?: (playerId: string, playerName?: string) => void;
  onInviteFriend?: (playerId: string) => void;
  getInviteCooldownState?: (playerId: string) => {
    disabled?: boolean;
    secondsLeft?: number;
  };
  onSelectGame?: (targetGameId: MoLogicGameId) => void;
  onReplayGame?: () => void;
  onGoHome?: () => void;
  suspendKeyboardLayer?: boolean;
  appVersion?: string;
  onClose: () => void;
  playClickSound?: () => void;
}

type SettingsSubView =
  | "main"
  | "history"
  | "stats"
  | "language"
  | "more-games"
  | "account-legal";

const GAME_WORDMARKS: Record<
  MoLogicGameId,
  {
    primary: string;
    accent: string;
    displayName: string;
    accentLight: string;
    accentDark: string;
    switchBgLight: string;
    switchBgDark: string;
    ringLight: string;
    ringDark: string;
  }
> = {
  sudoku: {
    primary: "SUDOKU",
    accent: "SYNC",
    displayName: "Sudoku Sync",
    accentLight: "text-[#059669]",
    accentDark: "text-[#34D399]",
    switchBgLight: "bg-[#059669]",
    switchBgDark: "bg-[#10B981]",
    ringLight: "focus-visible:ring-emerald-600",
    ringDark: "focus-visible:ring-emerald-400",
  },
  blocks: {
    primary: "BLOCK",
    accent: "SYNC",
    displayName: "Block Sync",
    accentLight: "text-[#2B8CEE]",
    accentDark: "text-[#38BDF8]",
    switchBgLight: "bg-[#2B8CEE]",
    switchBgDark: "bg-[#38BDF8]",
    ringLight: "focus-visible:ring-[#2B8CEE]",
    ringDark: "focus-visible:ring-[#38BDF8]",
  },
  memory: {
    primary: "MEMORY",
    accent: "SYNC",
    displayName: "Memory Sync",
    accentLight: "text-[#7C3AED]",
    accentDark: "text-[#A78BFA]",
    switchBgLight: "bg-[#7C3AED]",
    switchBgDark: "bg-[#8B5CF6]",
    ringLight: "focus-visible:ring-[#7C3AED]",
    ringDark: "focus-visible:ring-[#A78BFA]",
  },
};

const ToggleSwitch: React.FC<{
  checked: boolean;
  disabled?: boolean;
  darkMode: boolean;
  activeTrackClass: string;
}> = ({ checked, disabled, darkMode, activeTrackClass }) => {
  const offTrackCls = darkMode ? "bg-white/15" : "bg-stone-300";
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors duration-200 ${
        disabled
          ? darkMode
            ? "bg-white/10 opacity-60"
            : "bg-stone-200 opacity-70"
          : checked
            ? activeTrackClass
            : offTrackCls
      }`}
    >
      <span
        className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform duration-200 ${
          checked ? "translate-x-5" : "translate-x-0"
        }`}
      />
    </span>
  );
};

export const GameSettingsShell: React.FC<GameSettingsShellProps> = ({
  isOpen,
  gameId,
  gameDisplayName,
  darkMode,
  isOnline = true,
  userProfile,
  displayName,
  isConnectingGoogle = false,
  soundEffects,
  onToggleSoundEffects,
  vibrations,
  onToggleVibrations,
  notificationsEnabled,
  onToggleNotifications,
  language,
  onLanguageChange,
  onEditDisplayName,
  onConnectGoogle,
  onCancelConnectGoogle,
  onLogout,
  onResetGameProgress,
  onDeleteMoLogicAccount,
  isDeletingAccount = false,
  onOpenLegalPage,
  historyItems = [],
  statCards = [],
  statSummaryRows = [],
  players = [],
  currentUserId,
  requestedFriendIds = [],
  onAddFriend,
  onRemoveFriend,
  onInviteFriend,
  getInviteCooldownState,
  onSelectGame,
  onReplayGame,
  onGoHome,
  suspendKeyboardLayer = false,
  appVersion = "1.0.1",
  onClose,
  playClickSound,
}) => {
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const [activeView, setActiveView] = useState<SettingsSubView>("main");
  const [showFriendsModal, setShowFriendsModal] = useState<boolean>(false);
  const [confirmingReplay, setConfirmingReplay] = useState<boolean>(false);

  const panelRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const trackedPlayerIds = useMemo(
    () =>
      Array.from(
        new Set(
          players
            .map((p) => p.authUid || p.id)
            .filter((id): id is string => Boolean(id && id !== currentUserId))
        )
      ),
    [players, currentUserId]
  );

  const { isIncognito, toggleIncognito, getFriendStatus } = useFriendPresence(
    currentUserId,
    trackedPlayerIds
  );

  const acceptedFriends = useMemo(
    () => players.filter((p) => Boolean(p.isFriend) && p.id !== currentUserId),
    [players, currentUserId]
  );

  const activeFriendsCount = useMemo(
    () =>
      acceptedFriends.filter(
        (f) => getFriendStatus(f.authUid || f.id, f.status) === "online"
      ).length,
    [acceptedFriends, getFriendStatus]
  );

  const isSignedIn = Boolean(userProfile?.isSynced);
  const resolvedGameName =
    gameDisplayName || GAME_WORDMARKS[gameId]?.displayName || "Mo Logic";
  const wordmark = GAME_WORDMARKS[gameId] || GAME_WORDMARKS.sudoku;
  const themeTokens = getGameTheme(gameId);
  const modeTheme = darkMode ? themeTokens.dark : themeTokens.light;

  const isMainOrInternalSubViewOpen =
    isOpen && !showFriendsModal && activeView !== "account-legal";

  useTopmostModalKeyboardLayer(
    isMainOrInternalSubViewOpen && !suspendKeyboardLayer,
    {
      id: "game-settings-shell",
      priority: 43,
      containerRef: panelRef,
      autoFocus: false,
      restoreFocus: true,
      onEscape: () => {
        playClickSound?.();
        if (confirmingReplay) {
          setConfirmingReplay(false);
          return;
        }
        if (activeView !== "main") {
          setActiveView("main");
          return;
        }
        onCloseRef.current();
      },
      onKeyDown: (e) => {
        if (isEditableEventTarget(e.target)) return;
        const focusables = getFocusableElements(panelRef.current);
        handleRovingMenuArrowKey(e, focusables, "vertical");
      },
    }
  );

  const renderMoreGameLogo = (entryId: MoLogicGameId | string) => {
    if (entryId === "sudoku") {
      return (
        <span
          className={`w-10 h-10 rounded-xl p-1 overflow-hidden flex items-center justify-center shrink-0 ${
            darkMode
              ? "bg-[#15251F] border border-emerald-400/20"
              : "bg-[#E7F7EF] border border-emerald-500/15 shadow-xs"
          }`}
        >
          <img
            src="/logo.png"
            alt=""
            aria-hidden="true"
            className="w-full h-full rounded-lg object-contain pointer-events-none select-none"
          />
        </span>
      );
    }
    if (entryId === "blocks") {
      return <BlockSyncLogo size={40} isDarkMode={darkMode} />;
    }
    if (entryId === "memory") {
      return <MemorySyncLogo size={40} isDarkMode={darkMode} />;
    }
    return (
      <span
        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${pillSurfaceCls}`}
      >
        <Gamepad2 className="w-5 h-5" />
      </span>
    );
  };

  const cardSurfaceCls =
    gameId === "memory"
      ? darkMode
        ? "bg-[#241E38]/90 text-slate-100"
        : "bg-white/95 text-[#241B35] shadow-[0_2px_10px_rgba(124,58,237,0.06)]"
      : gameId === "blocks"
        ? darkMode
          ? "bg-[#1A242F] text-slate-100"
          : "bg-white text-[#1E293B] shadow-[0_2px_10px_rgba(15,23,42,0.05)]"
        : darkMode
          ? "bg-zinc-900/90 text-stone-100"
          : "bg-white text-stone-850 shadow-[0_2px_10px_rgba(15,23,42,0.05)]";

  const pillSurfaceCls =
    gameId === "memory"
      ? darkMode
        ? "bg-[#2E2747] text-slate-200 hover:bg-[#383056]"
        : "bg-[#F3EEFF] text-[#4C1D95] hover:bg-[#EAE1FF]"
      : gameId === "blocks"
        ? darkMode
          ? "bg-[#22303F] text-slate-200 hover:bg-[#2A3B4D]"
          : "bg-[#E8F2FA] text-[#1E3A5F] hover:bg-[#DCEAF6]"
        : darkMode
          ? "bg-zinc-800 text-stone-200 hover:bg-zinc-700"
          : "bg-stone-100 text-stone-800 hover:bg-stone-200";

  const subtleDividerCls = darkMode ? "border-white/8" : "border-stone-200/70";
  const focusRingCls = `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${
    darkMode ? wordmark.ringDark : wordmark.ringLight
  }`;
  const switchActiveCls = darkMode
    ? wordmark.switchBgDark
    : wordmark.switchBgLight;

  const cleanDisplayName =
    displayName && !isGenericDisplayName(displayName)
      ? displayName
      : t("anonymousVoyager");
  const avatarInitial = (cleanDisplayName.trim()[0] || "M").toUpperCase();
  const activeLanguageOption =
    LANGUAGES.find((entry) => entry.code === language) || LANGUAGES[0];
  const siblingCount = MO_LOGIC_SHELF_GAMES.filter((g) => g.id !== gameId).length;

  const renderToggleRow = (opts: {
    id: string;
    icon: React.ReactNode;
    title: string;
    subtitle?: string;
    checked: boolean;
    disabled?: boolean;
    badgeText?: string;
    onClick?: () => void;
    borderTop?: boolean;
  }) => (
    <button
      key={opts.id}
      type="button"
      disabled={opts.disabled}
      role="switch"
      aria-checked={opts.checked}
      onClick={() => {
        if (opts.disabled || !opts.onClick) return;
        playClickSound?.();
        opts.onClick();
      }}
      className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors ${focusRingCls} ${
        opts.borderTop ? `border-t ${subtleDividerCls}` : ""
      } ${
        opts.disabled
          ? "cursor-not-allowed opacity-70"
          : darkMode
            ? "cursor-pointer hover:bg-white/[0.04]"
            : "cursor-pointer hover:bg-black/[0.025]"
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
            darkMode ? "bg-white/8" : "bg-black/[0.04]"
          }`}
        >
          {opts.icon}
        </span>
        <div className="flex flex-col min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`font-sans font-bold text-xs sm:text-[13px] leading-snug break-words ${modeTheme.titleText}`}>
              {opts.title}
            </span>
            {opts.badgeText && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[9px] font-sans font-black uppercase tracking-wider shrink-0 ${
                  darkMode
                    ? "bg-white/10 text-slate-300"
                    : "bg-stone-200/80 text-stone-600"
                }`}
              >
                {opts.badgeText}
              </span>
            )}
          </div>
          {opts.subtitle && (
            <span className={`text-[11px] leading-snug break-words ${modeTheme.mutedText}`}>
              {opts.subtitle}
            </span>
          )}
        </div>
      </div>

      <ToggleSwitch
        checked={opts.checked}
        disabled={opts.disabled}
        darkMode={darkMode}
        activeTrackClass={switchActiveCls}
      />
    </button>
  );

  const renderNavRow = (opts: {
    id: string;
    icon: React.ReactNode;
    title: string;
    subtitle?: string;
    rightMeta?: React.ReactNode;
    onClick: () => void;
    borderTop?: boolean;
  }) => (
    <button
      key={opts.id}
      type="button"
      onClick={() => {
        playClickSound?.();
        opts.onClick();
      }}
      className={`w-full flex items-center justify-between gap-3 px-3.5 py-3 text-left transition-colors cursor-pointer ${focusRingCls} ${
        opts.borderTop ? `border-t ${subtleDividerCls}` : ""
      } ${darkMode ? "hover:bg-white/[0.04]" : "hover:bg-black/[0.025]"}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <span
          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
            darkMode ? "bg-white/8" : "bg-black/[0.04]"
          }`}
        >
          {opts.icon}
        </span>
        <div className="flex flex-col min-w-0">
          <span className={`font-sans font-bold text-xs sm:text-[13px] leading-snug break-words ${modeTheme.titleText}`}>
            {opts.title}
          </span>
          {opts.subtitle && (
            <span className={`text-[11px] leading-snug break-words ${modeTheme.mutedText}`}>
              {opts.subtitle}
            </span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {opts.rightMeta}
        <ChevronRight className={`w-4 h-4 shrink-0 ${modeTheme.mutedText}`} />
      </div>
    </button>
  );

  const overlayTransition = {
    enter: { duration: prefersReducedMotion ? 0 : 0.23, ease: [0.22, 1, 0.36, 1] as const },
    exit: { duration: prefersReducedMotion ? 0 : 0.17, ease: [0.4, 0, 1, 1] as const },
  };

  const subViewTransition = {
    enter: { duration: prefersReducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] as const },
    exit: { duration: prefersReducedMotion ? 0 : 0.16, ease: [0.4, 0, 1, 1] as const },
  };

  return (
    <>
      <AnimatePresence
        onExitComplete={() => {
          if (!isOpen) {
            setActiveView("main");
            setShowFriendsModal(false);
            setConfirmingReplay(false);
          }
        }}
      >
        {isOpen && !showFriendsModal && (
          <motion.div
            key="game-settings-shell-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: overlayTransition.enter }}
            exit={{ opacity: 0, transition: overlayTransition.exit }}
            className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/55 backdrop-blur-xs px-3 sm:px-4 pt-[max(72px,env(safe-area-inset-top,0px))] pb-[max(14px,env(safe-area-inset-bottom,0px))] select-none"
          >
            <div
              className="absolute inset-0 cursor-pointer"
              onClick={() => {
                playClickSound?.();
                onClose();
              }}
            />

            {activeView === "account-legal" ? (
              <motion.div
                key="game-settings-shell-account-legal"
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.975 }}
                animate={
                  prefersReducedMotion
                    ? { opacity: 1, transition: { duration: 0.08 } }
                    : { opacity: 1, y: 0, scale: 1, transition: overlayTransition.enter }
                }
                exit={
                  prefersReducedMotion
                    ? { opacity: 0, transition: { duration: 0.06 } }
                    : { opacity: 0, y: 10, scale: 0.975, transition: overlayTransition.exit }
                }
                style={{ boxShadow: modeTheme.modalShadow }}
                className="relative z-10 w-full max-w-[440px] max-h-[88dvh] flex flex-col overflow-hidden rounded-3xl"
              >
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain">
                  <MoAccountAndLegalSheet
                    isOpen={isOpen && !showFriendsModal}
                    gameId={gameId}
                    gameDisplayName={resolvedGameName}
                    darkMode={darkMode}
                    isOnline={isOnline}
                    userProfile={userProfile}
                    isConnectingGoogle={isConnectingGoogle}
                    isGhostMode={isIncognito}
                    appVersion={appVersion}
                    onToggleGhostMode={toggleIncognito}
                    onConnectGoogle={onConnectGoogle}
                    onCancelConnectGoogle={onCancelConnectGoogle}
                    onLogout={onLogout}
                    onResetGameProgress={() => {
                      onResetGameProgress();
                      setActiveView("main");
                      onClose();
                    }}
                    onDeleteMoLogicAccount={onDeleteMoLogicAccount}
                    isDeletingAccount={isDeletingAccount}
                    onOpenLegalPage={onOpenLegalPage}
                    onBack={() => setActiveView("main")}
                    onClose={onClose}
                    playClickSound={playClickSound}
                  />
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="game-settings-shell-panel"
                ref={panelRef}
                id="game-settings-shell"
                role="dialog"
                aria-modal="true"
                aria-label={t("settings")}
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.975 }}
                animate={
                  prefersReducedMotion
                    ? { opacity: 1, transition: { duration: 0.08 } }
                    : { opacity: 1, y: 0, scale: 1, transition: overlayTransition.enter }
                }
                exit={
                  prefersReducedMotion
                    ? { opacity: 0, transition: { duration: 0.06 } }
                    : { opacity: 0, y: 10, scale: 0.975, transition: overlayTransition.exit }
                }
                style={{ boxShadow: modeTheme.modalShadow }}
                className={`relative z-10 w-full max-w-[440px] max-h-[88dvh] flex flex-col overflow-hidden rounded-3xl p-4 sm:p-5 gap-3 text-left ${modeTheme.modalSurface}`}
              >
                {/* Header Bar */}
                <div className="grid grid-cols-[36px_1fr_36px] items-center gap-2 shrink-0">
                  {activeView !== "main" ? (
                    <button
                      type="button"
                      aria-label={t("backAction")}
                      onClick={() => {
                        playClickSound?.();
                        setActiveView("main");
                      }}
                      className={`${modeTheme.closeButton} flex items-center justify-center ${focusRingCls}`}
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                  ) : (
                    <span />
                  )}

                  <div className="min-w-0 text-center">
                    <div className="flex items-center justify-center gap-1.5 text-[10px] font-sans font-black uppercase tracking-[0.2em]">
                      <span className={modeTheme.mutedText}>MO LOGIC</span>
                      <span className={modeTheme.mutedText}>·</span>
                      <span>
                        <span className={modeTheme.titleText}>{wordmark.primary}</span>{" "}
                        <span className={darkMode ? wordmark.accentDark : wordmark.accentLight}>
                          {wordmark.accent}
                        </span>
                      </span>
                    </div>
                    <h2 className={`text-base sm:text-lg font-sans font-black tracking-tight truncate ${modeTheme.titleText}`}>
                      {activeView === "history"
                        ? `${resolvedGameName} ${t("historyTabTitle")}`
                        : activeView === "stats"
                          ? `${resolvedGameName} Statistics`
                          : activeView === "language"
                            ? t("selectLanguage")
                            : activeView === "more-games"
                              ? "More Games"
                              : t("settings")}
                    </h2>
                  </div>

                  <button
                    type="button"
                    aria-label={t("closeTooltip")}
                    onClick={() => {
                      playClickSound?.();
                      onClose();
                    }}
                    className={`${modeTheme.closeButton} flex items-center justify-center ${focusRingCls}`}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Scrollable Body with Focus-Ring & Bottom Breathing Room */}
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-2 -mx-2 pt-1.5 pb-4">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeView}
                      initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0, transition: subViewTransition.enter }}
                      exit={
                        prefersReducedMotion
                          ? { opacity: 0, transition: { duration: 0.06 } }
                          : { opacity: 0, y: -6, transition: subViewTransition.exit }
                      }
                      className="flex flex-col gap-3"
                    >
                {activeView === "main" && (
                  <>
                    {/* Top Profile Card (Sudoku-DNA) */}
                    <div className={`p-3.5 rounded-2xl flex flex-col gap-3 ${cardSurfaceCls}`}>
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-sans font-black shrink-0 ${
                              gameId === "memory"
                                ? darkMode
                                  ? "bg-[#A78BFA] text-[#13111C]"
                                  : "bg-[#7C3AED] text-white"
                                : gameId === "blocks"
                                  ? darkMode
                                    ? "bg-[#38BDF8] text-[#082032]"
                                    : "bg-[#2B8CEE] text-white"
                                  : "bg-emerald-600 text-white"
                            }`}
                          >
                            {avatarInitial}
                          </div>

                          <div className="min-w-0 flex flex-col">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className={`font-sans font-bold text-sm truncate ${modeTheme.titleText}`}>
                                {cleanDisplayName}
                              </span>
                              <button
                                type="button"
                                aria-label="Edit display name"
                                onClick={() => {
                                  playClickSound?.();
                                  onEditDisplayName();
                                }}
                                className={`p-1 rounded-lg border-none cursor-pointer transition-colors shrink-0 ${
                                  darkMode
                                    ? "text-slate-400 hover:text-white hover:bg-white/10"
                                    : "text-stone-400 hover:text-stone-700 hover:bg-stone-100"
                                } ${focusRingCls}`}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <span className={`text-[11px] truncate ${modeTheme.mutedText}`}>
                              {isSignedIn
                                ? userProfile?.email || t("syncedSecurely")
                                : t("anonymousVoyager")}
                            </span>
                          </div>
                        </div>

                        {isSignedIn && (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-black uppercase tracking-wider shrink-0 ${
                              darkMode
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            Synced
                          </span>
                        )}
                      </div>

                      {/* Inline Ghost Mode Row (Shared across all Mo Logic games) */}
                      <button
                        type="button"
                        role="switch"
                        aria-checked={isIncognito}
                        onClick={() => {
                          playClickSound?.();
                          toggleIncognito();
                        }}
                        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border-none cursor-pointer transition-colors text-left ${pillSurfaceCls} ${focusRingCls}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Ghost className="w-3.5 h-3.5 shrink-0" />
                          <div className="flex flex-col min-w-0">
                            <span className="font-sans font-bold text-xs truncate">
                              {t("incognitoMode")}
                            </span>
                            <span className={`text-[10px] truncate ${modeTheme.mutedText}`}>
                              Hide your online visibility
                            </span>
                          </div>
                        </div>
                        <ToggleSwitch
                          checked={isIncognito}
                          darkMode={darkMode}
                          activeTrackClass={switchActiveCls}
                        />
                      </button>

                      {/* Prominent White CONNECT GOOGLE CTA (Guest only — Signed-in Log Out lives in Tier 2) */}
                      {!isSignedIn && (
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                playClickSound?.();
                                onConnectGoogle();
                              }}
                              className={`flex-1 py-2.5 px-3.5 rounded-xl font-sans font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-2 border border-stone-200/80 cursor-pointer transition-all active:scale-[0.98] bg-white hover:bg-stone-50 text-stone-900 shadow-xs ${
                                !isOnline ? "opacity-75" : ""
                              } ${focusRingCls}`}
                            >
                              {isConnectingGoogle ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0 text-stone-700" />
                              ) : (
                                <svg
                                  className="w-4 h-4 shrink-0"
                                  viewBox="0 0 24 24"
                                  aria-hidden="true"
                                >
                                  <path
                                    fill="#EA4335"
                                    d="M12 5.04c1.9 0 3.53.65 4.84 1.9l3.6-3.6C18.23 1.29 15.32 0 12 0 7.31 0 3.25 2.69 1.27 6.61l4.2 3.26C6.46 6.89 9 5.04 12 5.04z"
                                  />
                                  <path
                                    fill="#4285F4"
                                    d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.51-1.14 2.79-2.4 3.65l3.87 3c2.26-2.08 3.55-5.15 3.55-8.89z"
                                  />
                                  <path
                                    fill="#FBBC05"
                                    d="M5.47 14.13A7.2 7.2 0 0 1 5.09 12c0-.74.13-1.45.38-2.13L1.27 6.61A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4.2-3.26z"
                                  />
                                  <path
                                    fill="#34A853"
                                    d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3 0-5.54-1.85-6.53-4.47l-4.2 3.26C3.25 21.31 7.31 24 12 24z"
                                  />
                                </svg>
                              )}
                              <span className="truncate">{t("connectGoogle")}</span>
                              {!isOnline && (
                                <WifiOff
                                  className="w-3.5 h-3.5 shrink-0 text-red-600"
                                  aria-label={t("noInternetConnection")}
                                />
                              )}
                            </button>

                            {isConnectingGoogle && onCancelConnectGoogle && (
                              <button
                                type="button"
                                onClick={() => {
                                  playClickSound?.();
                                  onCancelConnectGoogle();
                                }}
                                className={`px-3 py-2.5 rounded-xl text-xs font-sans font-bold border-none cursor-pointer ${pillSurfaceCls} ${focusRingCls}`}
                              >
                                {t("cancel")}
                              </button>
                            )}
                          </div>

                          <span className={`text-[11px] text-center font-medium ${modeTheme.mutedText}`}>
                            {t("syncDevicesSaveProgress")}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Preferences & Audio/Notifications Card */}
                    <div className={`rounded-2xl overflow-hidden ${cardSurfaceCls}`}>
                      {renderToggleRow({
                        id: "sound",
                        icon: soundEffects ? (
                          <Volume2 className="w-4 h-4" />
                        ) : (
                          <VolumeX className={`w-4 h-4 ${modeTheme.mutedText}`} />
                        ),
                        title: t("soundEffects"),
                        checked: soundEffects,
                        onClick: () => onToggleSoundEffects(!soundEffects),
                      })}
                      {renderToggleRow({
                        id: "music",
                        icon: <Music className={`w-4 h-4 ${modeTheme.mutedText}`} />,
                        title: "Music",
                        badgeText: "Soon",
                        checked: false,
                        disabled: true,
                        borderTop: true,
                      })}
                      {renderToggleRow({
                        id: "haptics",
                        icon: <Smartphone className="w-4 h-4" />,
                        title: t("hapticVibrations"),
                        checked: vibrations,
                        onClick: () => onToggleVibrations(!vibrations),
                        borderTop: true,
                      })}
                      {renderToggleRow({
                        id: "push",
                        icon: notificationsEnabled ? (
                          <Bell className="w-4 h-4" />
                        ) : (
                          <BellOff className={`w-4 h-4 ${modeTheme.mutedText}`} />
                        ),
                        title: t("pushNotifications"),
                        subtitle: t("pushNotificationsDesc"),
                        checked: notificationsEnabled,
                        onClick: () => onToggleNotifications(!notificationsEnabled),
                        borderTop: true,
                      })}
                    </div>

                    {/* Game, Social, Language & Account Tier-2 Card */}
                    <div className={`rounded-2xl overflow-hidden ${cardSurfaceCls}`}>
                      {renderNavRow({
                        id: "history",
                        icon: <History className="w-4 h-4" />,
                        title: t("historyTabTitle"),
                        subtitle:
                          historyItems.length > 0
                            ? `${historyItems.length} recent`
                            : resolvedGameName,
                        onClick: () => setActiveView("history"),
                      })}
                      {renderNavRow({
                        id: "stats",
                        icon: <BarChart3 className="w-4 h-4" />,
                        title: "Statistics",
                        subtitle: `${resolvedGameName} records`,
                        onClick: () => setActiveView("stats"),
                        borderTop: true,
                      })}
                      {renderNavRow({
                        id: "friends",
                        icon: <Users className="w-4 h-4" />,
                        title: t("friendsTabTitle"),
                        subtitle:
                          acceptedFriends.length > 0
                            ? `${acceptedFriends.length} added`
                            : "Manage friends & recent",
                        rightMeta:
                          activeFriendsCount > 0 ? (
                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-sans font-bold ${
                                darkMode
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : "bg-emerald-50 text-emerald-700"
                              }`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                              Active Now
                            </span>
                          ) : undefined,
                        onClick: () => setShowFriendsModal(true),
                        borderTop: true,
                      })}
                      {renderNavRow({
                        id: "language",
                        icon: <Globe className="w-4 h-4" />,
                        title: t("selectLanguage"),
                        subtitle: activeLanguageOption.nativeName,
                        onClick: () => setActiveView("language"),
                        borderTop: true,
                      })}
                      {renderNavRow({
                        id: "more-games",
                        icon: <Gamepad2 className="w-4 h-4" />,
                        title: "More Games",
                        subtitle: `${siblingCount} Mo Logic games`,
                        onClick: () => setActiveView("more-games"),
                        borderTop: true,
                      })}
                      {renderNavRow({
                        id: "account-legal",
                        icon: <ShieldCheck className="w-4 h-4" />,
                        title: "Account & Legal",
                        subtitle: "Log out • Reset • Privacy",
                        onClick: () => setActiveView("account-legal"),
                        borderTop: true,
                      })}
                    </div>
                  </>
                )}

                {activeView === "history" && (
                  <div className="flex flex-col gap-2">
                    {historyItems.length === 0 ? (
                      <div className={`p-6 rounded-2xl text-center flex flex-col items-center gap-2 ${cardSurfaceCls}`}>
                        <Clock className={`w-7 h-7 ${modeTheme.mutedText}`} />
                        <p className={`text-xs font-sans font-bold ${modeTheme.titleText}`}>
                          No matches recorded yet
                        </p>
                        <p className={`text-[11px] ${modeTheme.mutedText}`}>
                          Completed {resolvedGameName} games will appear here.
                        </p>
                      </div>
                    ) : (
                      historyItems.map((item) => (
                        <div
                          key={item.id}
                          className={`p-3.5 rounded-2xl flex items-center justify-between gap-3 ${cardSurfaceCls}`}
                        >
                          <div className="min-w-0 flex flex-col">
                            <span className={`font-sans font-bold text-xs sm:text-[13px] truncate ${modeTheme.titleText}`}>
                              {item.title}
                            </span>
                            <span className={`text-[11px] truncate ${modeTheme.mutedText}`}>
                              {item.subtitle}
                            </span>
                          </div>
                          {item.badgeText && (
                            <span
                              className={`px-2 py-1 rounded-xl text-[11px] font-sans font-extrabold shrink-0 ${
                                item.isWin
                                  ? darkMode
                                    ? "bg-emerald-500/20 text-emerald-300"
                                    : "bg-emerald-100 text-emerald-800"
                                  : pillSurfaceCls
                              }`}
                            >
                              {item.badgeText}
                            </span>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                )}

                {activeView === "stats" && (
                  <div className="flex flex-col gap-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      {statCards.map((card) => (
                        <div
                          key={card.id}
                          className={`p-3.5 rounded-2xl flex flex-col gap-1 ${cardSurfaceCls}`}
                        >
                          <span className={`text-[10px] font-sans font-bold uppercase tracking-wider ${modeTheme.mutedText}`}>
                            {card.label}
                          </span>
                          <span className={`text-lg sm:text-xl font-sans font-black tabular-nums ${modeTheme.titleText}`}>
                            {card.value}
                          </span>
                          {card.subLabel && (
                            <span className={`text-[11px] ${modeTheme.mutedText}`}>
                              {card.subLabel}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>

                    {statSummaryRows.length > 0 && (
                      <div className={`rounded-2xl overflow-hidden ${cardSurfaceCls}`}>
                        {statSummaryRows.map((row, idx) => (
                          <div
                            key={row.id}
                            className={`px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                              idx > 0 ? `border-t ${subtleDividerCls}` : ""
                            }`}
                          >
                            <span className={`text-xs font-sans font-semibold ${modeTheme.mutedText}`}>
                              {row.label}
                            </span>
                            <span className={`text-xs font-sans font-black tabular-nums ${modeTheme.titleText}`}>
                              {row.value}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeView === "language" && (
                  <div className="flex flex-col gap-2">
                    {LANGUAGES.map((entry) => {
                      const isSelected = entry.code === language;
                      return (
                        <button
                          key={entry.code}
                          type="button"
                          onClick={() => {
                            playClickSound?.();
                            onLanguageChange(entry.code);
                            setActiveView("main");
                          }}
                          className={`w-full p-3 rounded-2xl flex items-center justify-between gap-3 border-none cursor-pointer transition-all text-left ${cardSurfaceCls} ${focusRingCls}`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={`w-9 h-7 rounded-lg flex items-center justify-center text-[10px] font-sans font-black uppercase shrink-0 ${pillSurfaceCls}`}
                            >
                              {entry.code.toUpperCase()}
                            </span>
                            <div className="min-w-0 flex flex-col">
                              <span className={`font-sans font-bold text-xs sm:text-[13px] truncate ${modeTheme.titleText}`}>
                                {entry.nativeName}
                              </span>
                              <span className={`text-[11px] truncate ${modeTheme.mutedText}`}>
                                {entry.name}
                              </span>
                            </div>
                          </div>
                          {isSelected && (
                            <Check
                              className={`w-4 h-4 shrink-0 ${
                                darkMode ? wordmark.accentDark : wordmark.accentLight
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {activeView === "more-games" && (
                  <div className="flex flex-col gap-2.5">
                    {MO_LOGIC_SHELF_GAMES.map((entry) => {
                      const isCurrent = entry.id === gameId;
                      const entryTheme = GAME_WORDMARKS[entry.id];
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => {
                            playClickSound?.();
                            if (!isCurrent && onSelectGame) {
                              onClose();
                              onSelectGame(entry.id);
                            }
                          }}
                          className={`w-full p-3.5 rounded-2xl flex items-center justify-between gap-3 border-none transition-all text-left ${cardSurfaceCls} ${
                            isCurrent ? "cursor-default" : "cursor-pointer active:scale-[0.99]"
                          } ${focusRingCls}`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {renderMoreGameLogo(entry.id)}
                            <div className="min-w-0 flex flex-col">
                              <span className="font-sans font-black text-xs sm:text-[13px] tracking-wide uppercase leading-tight">
                                <span className={modeTheme.titleText}>
                                  {entryTheme.primary}
                                </span>{" "}
                                <span className={darkMode ? entryTheme.accentDark : entryTheme.accentLight}>
                                  {entryTheme.accent}
                                </span>
                              </span>
                              <span className={`text-[11px] leading-snug ${modeTheme.mutedText}`}>
                                {entry.brand}
                              </span>
                            </div>
                          </div>

                          {isCurrent ? (
                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-sans font-black uppercase shrink-0 ${pillSurfaceCls}`}>
                              Playing
                            </span>
                          ) : (
                            <ChevronRight className={`w-4 h-4 shrink-0 ${modeTheme.mutedText}`} />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Optional Footer Actions (Main Tier-1 View) */}
                {activeView === "main" && (onReplayGame || onGoHome) && (
                  <div className="grid grid-cols-2 gap-2.5 pt-1 shrink-0">
                    {onReplayGame ? (
                      <button
                        type="button"
                        onClick={() => {
                          playClickSound?.();
                          if (!confirmingReplay) {
                            setConfirmingReplay(true);
                            return;
                          }
                          setConfirmingReplay(false);
                          onClose();
                          onReplayGame();
                        }}
                        className={`py-2.5 px-3 rounded-xl font-sans font-bold text-xs flex items-center justify-center gap-1.5 border-none cursor-pointer transition-all ${
                          confirmingReplay
                            ? darkMode
                              ? "bg-amber-500/25 text-amber-200"
                              : "bg-amber-100 text-amber-900"
                            : pillSurfaceCls
                        } ${focusRingCls}`}
                      >
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">
                          {confirmingReplay ? "Tap again to replay" : "Replay"}
                        </span>
                      </button>
                    ) : (
                      <span />
                    )}

                    {onGoHome && (
                      <button
                        type="button"
                        onClick={() => {
                          playClickSound?.();
                          onClose();
                          onGoHome();
                        }}
                        className={`py-2.5 px-3 rounded-xl font-sans font-bold text-xs flex items-center justify-center gap-1.5 border-none cursor-pointer transition-all ${modeTheme.primaryButton} ${focusRingCls}`}
                      >
                        <Home className="w-3.5 h-3.5 shrink-0" />
                        <span>Home</span>
                      </button>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Decoupled Shared Friends Modal */}
      <MoFriendsModal
        isOpen={isOpen && showFriendsModal}
        gameId={gameId}
        darkMode={darkMode}
        players={players}
        currentUserId={currentUserId}
        requestedFriendIds={requestedFriendIds}
        isGhostMode={isIncognito}
        isOnline={isOnline}
        onAddFriend={(player) => onAddFriend?.(player)}
        onRemoveFriend={(id, name) => onRemoveFriend?.(id, name)}
        onInviteFriend={onInviteFriend}
        getInviteCooldownState={getInviteCooldownState}
        onClose={() => setShowFriendsModal(false)}
        playClickSound={playClickSound}
      />
    </>
  );
};
