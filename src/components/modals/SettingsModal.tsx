import React, { useEffect, useRef, useState } from "react";
import { Pencil, Lock, Zap, Globe, Moon, Palette, Volume2, Vibrate, Bell, Ghost, ChevronDown, ChevronRight, WifiOff, Check, RefreshCw, Search, Shield, Info, Loader2 } from "lucide-react";
import type { SudokuBoardStyle } from "./SudokuThemeModal";
import { openAdPrivacyOptions, AdPrivacyOptionsResult } from "../../services/adMobService";
import { applyThemeToggle } from "../../utils/themeFeedback";
import { setGlobalHapticsEnabled, triggerHapticTap } from "../../utils/haptics";
import { translateForLanguage, useTranslation } from "../../i18n/useTranslation";
import { Language, TranslationKey } from "../../i18n/translations";
import { useFriendPresence } from "../../hooks/useFriendPresence";
import { isGenericDisplayName } from "../../utils/storageEngine";
import {
  getFocusableElements,
  handleRovingMenuArrowKey,
  isEditableEventTarget,
  useTopmostModalKeyboardLayer,
} from "../../utils/keyboardControls";

export interface SettingsModalProps {
  fromGameplaySettings: boolean;
  darkMode: boolean;
  setDarkMode: (val: boolean) => void;
  boardStyle?: SudokuBoardStyle;
  onOpenThemeModal?: () => void;
  soundEffects: boolean;
  setSoundEffects: (val: boolean) => void;
  vibrations: boolean;
  setVibrations: (val: boolean) => void;
  notificationsEnabled: boolean;
  setNotificationsEnabled: (val: boolean) => void;
  highlightIdentical: boolean;
  setHighlightIdentical: (val: boolean) => void;
  showRemainingNumbers: boolean;
  setShowRemainingNumbers: (val: boolean) => void;
  highlightAreas: boolean;
  setHighlightAreas: (val: boolean) => void;
  isAutoRemoveNotesEnabled: boolean;
  setIsAutoRemoveNotesEnabled: (val: boolean) => void;
  isAutoNotesEnabled: boolean;
  setIsAutoNotesEnabled: (val: boolean) => void;
  isNumberFirstInputMode: boolean;
  setIsNumberFirstInputMode: (val: boolean) => void;
  autoSwitchCompletedNumber: boolean;
  setAutoSwitchCompletedNumber: (val: boolean) => void;
  timerEnabled: boolean;
  setTimerEnabled: (val: boolean) => void;
  mistakeLimitEnabled: boolean;
  setMistakeLimitEnabled: (val: boolean) => void;
  challengeMode: boolean;
  boardState?: { maxMistakesLimit?: number } | null;
  challengeMistakeLimit?: number;
  userProfile?: {
    id: string;
    name: string;
    email?: string;
    phone?: string;
    avatarColor?: string;
    isSynced?: boolean;
  } | null;
  setUserProfile: (profile: any) => void;
  playClickSound: () => void;
  addLog: (msg: string) => void;
  onBackToGame: () => void;
  onClose?: () => void;
  onOpenDisplayNameModal: () => void;
  onOpenHowToPlay: () => void;
  onOpenCompliancePage: (page: "terms" | "privacy" | "about" | "contact") => void;
  onOpenDeleteAccountModal: () => void;
  onOpenResetSettingsModal: () => void;
  onConnectGoogle?: () => void;
  isConnectingGoogle?: boolean;
  isSyncingCloudData?: boolean;
  onCancelConnectGoogle?: () => void;
  onLogout?: () => void;
  onLanguageChange?: (lang: Language) => void;
  language?: Language;
  onOpenSudokuSolver?: () => void;
  scrollToSection?: "delete-account" | null;
  onScrollTargetConsumed?: () => void;
  isOnline?: boolean;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  fromGameplaySettings,
  darkMode,
  setDarkMode,
  boardStyle = "classic",
  onOpenThemeModal,
  soundEffects,
  setSoundEffects,
  vibrations,
  setVibrations,
  notificationsEnabled,
  setNotificationsEnabled,
  highlightIdentical,
  setHighlightIdentical,
  showRemainingNumbers,
  setShowRemainingNumbers,
  highlightAreas,
  setHighlightAreas,
  isAutoRemoveNotesEnabled,
  setIsAutoRemoveNotesEnabled,
  isAutoNotesEnabled,
  setIsAutoNotesEnabled,
  isNumberFirstInputMode,
  setIsNumberFirstInputMode,
  autoSwitchCompletedNumber,
  setAutoSwitchCompletedNumber,
  timerEnabled,
  setTimerEnabled,
  mistakeLimitEnabled,
  setMistakeLimitEnabled,
  challengeMode,
  boardState,
  challengeMistakeLimit = 3,
  userProfile,
  setUserProfile,
  playClickSound,
  addLog,
  onBackToGame,
  onClose,
  onOpenDisplayNameModal,
  onOpenHowToPlay,
  onOpenCompliancePage,
  onOpenDeleteAccountModal,
  onOpenResetSettingsModal,
  onConnectGoogle,
  isConnectingGoogle,
  isSyncingCloudData,
  onCancelConnectGoogle,
  onLogout,
  onLanguageChange,
  language: languageProp,
  onOpenSudokuSolver,
  scrollToSection = null,
  onScrollTargetConsumed,
  isOnline = true
}) => {
  const isConnecting = isSyncingCloudData ?? isConnectingGoogle;
  const { language: hookLanguage, setLanguage, languages } = useTranslation();
  const language = languageProp || hookLanguage;
  const t = (key: TranslationKey | string, params?: Record<string, string | number>) =>
    translateForLanguage(language, key, params);
  const { isIncognito, toggleIncognito } = useFriendPresence(userProfile?.id);
  const [expandedInfo, setExpandedInfo] = useState<Record<string, boolean>>({});
  const [isLangOpen, setIsLangOpen] = useState<boolean>(false);
  const [highlightDeleteAccount, setHighlightDeleteAccount] = useState<boolean>(false);
  const [isCheckingAdPrivacy, setIsCheckingAdPrivacy] = useState<boolean>(false);
  const [adPrivacyNotice, setAdPrivacyNotice] = useState<AdPrivacyOptionsResult | null>(null);
  const rootModalRef = useRef<HTMLDivElement | null>(null);
  const langTriggerRef = useRef<HTMLButtonElement | null>(null);
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const deleteAccountButtonRef = useRef<HTMLButtonElement | null>(null);
  const onBackOrCloseRef = useRef(() => {
    if (fromGameplaySettings) {
      onBackToGame();
    } else if (onClose) {
      onClose();
    } else {
      onBackToGame();
    }
  });
  onBackOrCloseRef.current = () => {
    if (fromGameplaySettings) {
      onBackToGame();
    } else if (onClose) {
      onClose();
    } else {
      onBackToGame();
    }
  };

  const handleOpenAdPrivacyPreferences = async () => {
    if (isCheckingAdPrivacy) return;
    playClickSound();
    setIsCheckingAdPrivacy(true);
    setAdPrivacyNotice(null);
    try {
      const result = await openAdPrivacyOptions();
      setAdPrivacyNotice(result);
    } finally {
      setIsCheckingAdPrivacy(false);
    }
  };

  useEffect(() => {
    if (scrollToSection !== "delete-account") return;
    let highlightTimer: number | undefined;
    const scrollTimer = window.setTimeout(() => {
      const btn = deleteAccountButtonRef.current;
      if (btn) {
        btn.scrollIntoView({ behavior: "smooth", block: "center" });
        btn.focus({ preventScroll: true });
        setHighlightDeleteAccount(true);
        highlightTimer = window.setTimeout(() => setHighlightDeleteAccount(false), 2200);
      }
      onScrollTargetConsumed?.();
    }, 90);
    return () => {
      window.clearTimeout(scrollTimer);
      if (highlightTimer) window.clearTimeout(highlightTimer);
    };
  }, [scrollToSection, onScrollTargetConsumed]);

  useEffect(() => {
    if (!isLangOpen) return;

    const focusTimer = window.setTimeout(() => {
      const items = getFocusableElements(langMenuRef.current);
      const selected = items.find((el) => el.getAttribute("aria-checked") === "true");
      (selected || items[0])?.focus();
    }, 10);

    return () => {
      window.clearTimeout(focusTimer);
    };
  }, [isLangOpen]);

  useTopmostModalKeyboardLayer(true, {
    id: "sudoku-settings-modal",
    priority: fromGameplaySettings ? 26 : 15,
    containerRef: rootModalRef,
    restoreFocus: true,
    trapFocus: fromGameplaySettings,
    onEscape: () => {
      if (isLangOpen) {
        playClickSound();
        setIsLangOpen(false);
        requestAnimationFrame(() => langTriggerRef.current?.focus({ preventScroll: true }));
        return true;
      }
      playClickSound();
      onBackOrCloseRef.current();
      return true;
    },
    onBackspace: () => {
      if (isLangOpen) {
        playClickSound();
        setIsLangOpen(false);
        requestAnimationFrame(() => langTriggerRef.current?.focus({ preventScroll: true }));
        return true;
      }
      playClickSound();
      onBackOrCloseRef.current();
      return true;
    },
    onKeyDown: (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isEditableEventTarget(e.target)) {
        return false;
      }
      if (isLangOpen) {
        const items = getFocusableElements(langMenuRef.current);
        if (handleRovingMenuArrowKey(e, items, "vertical")) {
          const nextEl = document.activeElement as HTMLElement | null;
          nextEl?.scrollIntoView({ block: "nearest", behavior: "smooth" });
          return true;
        }
        if (e.key === "Tab") {
          setIsLangOpen(false);
        }
        return false;
      }
      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "Home" ||
        e.key === "End"
      ) {
        const items = getFocusableElements(rootModalRef.current);
        if (handleRovingMenuArrowKey(e, items, "vertical")) {
          const nextEl = document.activeElement as HTMLElement | null;
          nextEl?.scrollIntoView({ block: "nearest", behavior: "smooth" });
          return true;
        }
      }
      return false;
    },
  });

  const toggleInfo = (id: string) => {
    setExpandedInfo(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div
      ref={rootModalRef}
      role="dialog"
      aria-modal="true"
      aria-label={t("settings")}
      className={`modal ${
        fromGameplaySettings
          ? `fixed inset-0 w-screen h-screen z-50 p-6 flex flex-col items-center justify-start overflow-y-auto pt-[calc(80px+env(safe-area-inset-top,0px))] lg:pt-[85px] ${
              darkMode ? "bg-[#121212] paper-pattern-dark" : "bg-[#FDFBF7] paper-pattern"
            }`
          : "flex-1 w-full flex flex-col items-center justify-start p-4 md:p-6 overflow-y-auto pb-24 pt-[calc(80px+env(safe-area-inset-top,0px))] lg:pt-[85px]"
      } select-none selection:bg-[#E0F2FE]`}
      style={{ minHeight: 0 }}
    >
      {/* Back Tag Arrow Button */}
      {fromGameplaySettings && (
        <button
          onClick={() => {
            playClickSound();
            onBackToGame();
          }}
          className="absolute top-4 left-4 bg-[#FCE7F3] hover:bg-[#FBCFE8] text-[#9D174D] border-none px-4 py-2.5 text-xs font-black uppercase rounded-xl cursor-pointer shadow-[0_4px_12px_rgba(157,23,77,0.06),_0_2px_4px_rgba(0,0,0,0.02)] transition-all active:scale-95 flex items-center justify-center gap-1.5 z-50 mb-6"
        >
          ◀ {t("back")}
        </button>
      )}

      {/* Main container */}
      <div
        className={`w-full max-w-sm lg:max-w-4xl mx-auto flex flex-col lg:grid lg:grid-cols-2 lg:items-start gap-5 lg:gap-6 ${
          fromGameplaySettings ? "mt-3" : ""
        }`}
        id="settings-screen-inner-container"
      >
        {/* PLAYER IDENTITY CARD */}
        <div
          className={`p-5 rounded-2xl flex flex-col gap-4 text-left font-sans border-none shadow-md lg:col-span-2 ${
            darkMode
              ? "bg-[#3b0764]/20 text-[#d8b4fe]"
              : "bg-[#f3e8ff]/60 text-[#6b21a8] shadow-[0_8px_30px_rgba(107,33,168,0.04)]"
          }`}
        >
          <div
            className={`flex items-center justify-between p-3 rounded-xl border-none ${
              darkMode ? "bg-zinc-950/45" : "bg-white/60"
            }`}
          >
            <div className="flex items-center gap-3 min-w-0 flex-1 mr-2">
              <div
                className="w-10 h-10 rounded-full border-none flex items-center justify-center text-md font-sans font-black text-white shrink-0 shadow-sm bg-purple-600 select-none"
              >
                {isConnecting && (!userProfile?.name || isGenericDisplayName(userProfile.name)) ? (
                  <RefreshCw className="w-5 h-5 animate-spin" />
                ) : userProfile?.name && !isGenericDisplayName(userProfile.name) ? (
                  String(Array.from(userProfile.name)[0]).toUpperCase()
                ) : (
                  "V"
                )}
              </div>
              <div className="flex flex-col min-w-0 flex-1">
                <span
                  className={`font-sans font-bold text-sm truncate ${
                    darkMode ? "text-stone-100" : "text-purple-950"
                  }`}
                >
                  {isConnecting && (!userProfile?.name || isGenericDisplayName(userProfile.name)) ? (
                    <span className="inline-block w-24 h-4 bg-purple-300/40 dark:bg-purple-700/40 rounded animate-pulse" />
                  ) : userProfile?.name &&
                  userProfile.name !== "Anonymous Voyager" &&
                  userProfile.name !== "Guest Voyager" &&
                  userProfile.name !== "Guest Solver" &&
                  !isGenericDisplayName(userProfile.name)
                    ? userProfile.name
                    : t("anonymousVoyager")}
                </span>
                {userProfile?.isSynced && userProfile?.email && (
                  <span
                    className={`font-sans text-[11px] leading-snug mt-0.5 truncate ${
                      darkMode ? "text-purple-300/80" : "text-purple-800/80"
                    }`}
                  >
                    {userProfile.email}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {!isOnline && (
                <div
                  className={`p-1.5 flex items-center justify-center shrink-0 ${
                    darkMode ? "text-red-400" : "text-red-600"
                  } animate-pulse`}
                  title="Offline • Playing with local cache"
                  aria-label="Offline • Playing with local cache"
                >
                  <WifiOff className="w-4 h-4 shrink-0" />
                </div>
              )}
              <button
                onClick={() => {
                  playClickSound();
                  onOpenDisplayNameModal();
                }}
                className="p-2 rounded-full border-none cursor-pointer transition-all hover:bg-purple-200/50 dark:hover:bg-purple-950/40 active:scale-95 text-purple-700 dark:text-purple-300 flex items-center justify-center shrink-0"
                title={t("displayName")}
              >
                <Pencil className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Incognito Master Toggle (Ghost Mode) */}
          <div
            role="button"
            tabIndex={0}
            aria-pressed={isIncognito}
            onClick={() => {
              playClickSound();
              toggleIncognito();
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                playClickSound();
                toggleIncognito();
              }
            }}
            className={`p-3.5 rounded-xl border-none flex items-center justify-between cursor-pointer select-none transition-all active:scale-[0.99] ${
              darkMode ? "bg-zinc-950/45 hover:bg-zinc-950/60" : "bg-white/70 hover:bg-white/90"
            }`}
          >
            <div className="flex items-center gap-3 min-w-0 pr-2 pointer-events-none">
              <div
                className={`p-2 rounded-xl border flex items-center justify-center transition-colors duration-200 shrink-0 ${
                  isIncognito
                    ? darkMode
                      ? "bg-purple-900/30 text-purple-300 border-purple-500/20"
                      : "bg-purple-100/70 text-purple-900 border-purple-200/50"
                    : darkMode
                    ? "bg-white/[0.06] text-stone-400 border-transparent"
                    : "bg-black/[0.04] text-stone-600 border-transparent"
                }`}
              >
                <Ghost className="w-5 h-5 shrink-0" strokeWidth={2.2} />
              </div>
              <div className="flex flex-col min-w-0">
                <span
                  className={`font-sans font-bold text-sm truncate ${
                    darkMode ? "text-purple-100" : "text-purple-950"
                  }`}
                >
                  {t("incognitoMode")}
                </span>
                <span
                  className={`text-[11px] leading-snug mt-0.5 truncate ${
                    darkMode ? "text-purple-300/80" : "text-purple-800/80"
                  }`}
                >
                  {t("incognitoDesc")}
                </span>
              </div>
            </div>

            <div
              className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-all duration-200 border-none shrink-0 pointer-events-none ${
                isIncognito
                  ? (darkMode
                      ? "bg-purple-600 shadow-[0_0_12px_rgba(168,85,247,0.4)] ring-2 ring-purple-400/30"
                      : "bg-purple-600 shadow-sm ring-2 ring-purple-500/20")
                  : (darkMode
                      ? "bg-zinc-800 ring-1 ring-zinc-700/50"
                      : "bg-purple-200/70 ring-1 ring-purple-300/50 shadow-xs")
              }`}
            >
              <div
                className={`w-[16px] h-[16px] bg-white rounded-full shadow-md transform transition-all duration-200 border-none ${
                  isIncognito ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </div>
          </div>

          {/* Bottom Action: Log Out (when authenticated) or Connect Google (when unauthenticated) */}
          {userProfile?.isSynced ? (
            <button
              type="button"
              onClick={() => {
                playClickSound();
                if (onLogout) {
                  onLogout();
                } else {
                  setUserProfile((prev: any) => {
                    const updated = {
                      ...(prev || {}),
                      isSynced: false,
                      email: undefined
                    };
                    return updated;
                  });
                  addLog("👤 Profile disconnected from cloud sync.");
                }
              }}
              className={`w-full font-sans text-[10.5px] lg:text-[12.5px] font-black uppercase tracking-wider py-2.5 lg:py-3 border-none rounded-xl active:scale-[0.98] transition-all text-center cursor-pointer shadow-sm flex items-center justify-center gap-2 ${
                darkMode
                  ? "bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/30"
                  : "bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/60"
              } ${!isOnline ? "opacity-75" : ""}`}
            >
              {!isOnline && (
                <WifiOff
                  className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0"
                  aria-label={t("noInternetConnection") || "No internet connection"}
                />
              )}
              <span>{t("logOut")}</span>
            </button>
          ) : (
            <div className="flex flex-col items-center w-full gap-1.5">
              {isConnecting ? (
                <div className="flex items-center gap-2 w-full">
                  <button
                    type="button"
                    disabled
                    className={`flex-1 min-h-[42px] lg:min-h-[48px] flex items-center justify-center gap-2 font-sans text-[10.5px] lg:text-[13px] font-black uppercase tracking-wider py-2.5 lg:py-3.5 px-4 rounded-xl transition-all text-center border-none opacity-70 cursor-wait shadow-sm ${
                      darkMode
                        ? "bg-white text-stone-900"
                        : "bg-white text-stone-850 border border-stone-200 shadow-[0_2px_8px_rgba(0,0,0,0.04)]"
                    }`}
                  >
                    <svg
                      className="w-4 h-4 shrink-0"
                      viewBox="0 0 24 24"
                    >
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                      />
                    </svg>
                    <div className="flex items-center justify-center gap-1.5 h-4 px-2" aria-label="Loading">
                      <span className="w-2 h-2 rounded-full bg-current animate-luxury-dot-wave" style={{ animationDelay: "0ms" }} />
                      <span className="w-2 h-2 rounded-full bg-current animate-luxury-dot-wave" style={{ animationDelay: "160ms" }} />
                      <span className="w-2 h-2 rounded-full bg-current animate-luxury-dot-wave" style={{ animationDelay: "320ms" }} />
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playClickSound();
                      if (onCancelConnectGoogle) onCancelConnectGoogle();
                    }}
                    className={`min-h-[42px] lg:min-h-[48px] px-3.5 rounded-xl font-sans text-[10.5px] lg:text-[13px] font-black uppercase tracking-wider flex items-center justify-center border-none transition-all cursor-pointer active:scale-95 shadow-xs shrink-0 ${
                      darkMode
                        ? "bg-[#4c0519] hover:bg-[#831843] text-[#fecdd3]"
                        : "bg-[#FFE4E6] hover:bg-[#FBCFE8] text-[#9D174D]"
                    }`}
                  >
                    {t("cancel")}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isConnecting}
                  onClick={(e) => {
                    e.stopPropagation();
                    playClickSound();
                    if (onConnectGoogle) onConnectGoogle();
                  }}
                  className={`w-full min-h-[42px] lg:min-h-[48px] flex items-center justify-center gap-2 font-sans text-[10.5px] lg:text-[13px] font-black uppercase tracking-wider py-2.5 lg:py-3.5 px-4 rounded-xl transition-all text-center border-none cursor-pointer active:scale-[0.98] shadow-sm ${
                    isConnecting ? "opacity-70 cursor-wait" : !isOnline ? "opacity-75" : ""
                  } ${
                    darkMode
                      ? "bg-white text-stone-900 hover:bg-stone-100"
                      : "bg-white text-stone-850 hover:bg-stone-50 border border-stone-200 shadow-[0_2px_8px_rgba(0,0,0,0.04)]"
                  }`}
                >
                  <svg
                    className="w-4 h-4 shrink-0"
                    viewBox="0 0 24 24"
                  >
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                  </svg>
                  <span>{t("connectGoogle")}</span>
                  {!isOnline && (
                    <WifiOff
                      className="w-4 h-4 text-red-600 shrink-0"
                      aria-label={t("noInternetConnection") || "No internet connection"}
                    />
                  )}
                </button>
              )}
              <span
                className={`font-sans text-[11px] lg:text-xs tracking-normal text-center select-none font-medium ${
                  darkMode ? "text-stone-400" : "text-stone-500"
                }`}
              >
                {t("syncDevicesSaveProgress")}
              </span>
            </div>
          )}
        </div>

        {/* SUDOKU SOLVER UTILITY ENTRY */}
        {onOpenSudokuSolver && (
          <button
            type="button"
            id="settings-sudoku-solver-btn"
            onClick={() => {
              playClickSound();
              triggerHapticTap(vibrations);
              onOpenSudokuSolver();
            }}
            className={`w-full lg:col-span-2 border-0 outline-none py-3 px-4 rounded-2xl flex items-center justify-center gap-2 transition-all duration-150 cursor-pointer active:scale-[0.98] ${
              darkMode
                ? "bg-[#1e1b4b]/80 hover:bg-[#312e81]/85 text-[#c7d2fe] shadow-[0_6px_18px_rgba(0,0,0,0.35)]"
                : "bg-[#E0E7FF]/90 hover:bg-[#C7D2FE]/90 text-[#3730A3] shadow-[0_6px_18px_rgba(55,48,163,0.06)]"
            }`}
          >
            <Search className="w-4 h-4 shrink-0 stroke-[2.2]" />
            <span className="font-sans font-bold text-xs sm:text-sm tracking-wide truncate leading-none">
              {t("sudokuSolverLabel")}
            </span>
          </button>
        )}

        <div className="flex flex-col gap-5 lg:gap-6">
          {/* CATEGORY 1: GENERAL PREFERENCES */}
          <div
            className={`p-5 rounded-xl flex flex-col gap-4 text-left font-sans border-none shadow-md ${
              darkMode
                ? "bg-[#0c4a6e]/20 text-[#bae6fd]"
                : "bg-[#E0F2FE]/60 text-[#0369A1] shadow-[0_8px_30px_rgba(3,105,161,0.04)]"
            }`}
          >
            <span
              className={`text-[11px] sm:text-xs font-semibold tracking-wider uppercase leading-none ${
                darkMode ? "text-sky-300" : "text-[#0369A1]"
              }`}
            >
              {t("generalPreferences")}
            </span>

            {/* Language Selector */}
            <div className="flex flex-col gap-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Globe className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span className={`text-sm font-medium truncate ${darkMode ? "text-sky-100" : "text-sky-950"}`}>
                    {t("selectLanguage")}
                  </span>
                </div>
                <div className="relative">
                  <button
                    ref={langTriggerRef}
                    type="button"
                    aria-haspopup="menu"
                    onClick={() => {
                      playClickSound();
                      setIsLangOpen((prev) => !prev);
                    }}
                    className={`relative w-fit flex items-center justify-between gap-2.5 px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all shrink-0 border-none outline-none active:scale-95 ${
                      darkMode
                        ? "bg-sky-950/80 text-sky-100 hover:bg-sky-900/80"
                        : "bg-white text-sky-950 hover:bg-sky-50 shadow-xs"
                    }`}
                    aria-label={t("selectLanguage")}
                    aria-expanded={isLangOpen}
                  >
                    <span className="truncate select-none">
                      {languages.find((l) => l.code === language)?.nativeName || language}
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 shrink-0 opacity-70 transition-transform duration-200 ${
                        isLangOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {/* In-DOM Theme-Locked Language Menu */}
                  {isLangOpen && (
                    <>
                      <div
                        className="fixed inset-0 z-40 cursor-default"
                        onClick={() => setIsLangOpen(false)}
                      />
                      <div
                        ref={langMenuRef}
                        className={`absolute right-0 top-full mt-1.5 z-50 w-52 max-h-[320px] overflow-y-auto p-1.5 rounded-2xl shadow-2xl border flex flex-col backdrop-blur-md transition-all ${
                          darkMode
                            ? "bg-zinc-900 text-stone-100 border-zinc-800"
                            : "bg-white text-slate-900 border-slate-200/80"
                        }`}
                        role="menu"
                      >
                        {languages.map((langOpt) => {
                          const isSelected = language === langOpt.code;
                          return (
                            <button
                              key={langOpt.code}
                              type="button"
                              onClick={() => {
                                playClickSound();
                                setLanguage(langOpt.code);
                                if (onLanguageChange) {
                                  onLanguageChange(langOpt.code);
                                }
                                setIsLangOpen(false);
                                requestAnimationFrame(() => langTriggerRef.current?.focus());
                              }}
                              className={`w-full text-left px-3.5 py-2 text-xs transition-colors flex items-center justify-between border-none cursor-pointer ${
                                isSelected
                                  ? darkMode
                                    ? "bg-sky-950/80 text-sky-300 font-bold"
                                    : "bg-sky-100 text-sky-900 font-bold"
                                  : darkMode
                                  ? "text-stone-200 hover:bg-zinc-800"
                                  : "text-slate-800 hover:bg-slate-100/80"
                              }`}
                              role="menuitemradio"
                              aria-checked={isSelected}
                            >
                              <span className="truncate">{langOpt.nativeName}</span>
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 shrink-0 text-sky-500" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              </div>
              <p className="text-xs font-normal leading-relaxed text-stone-500 dark:text-zinc-400 font-sans m-0 truncate whitespace-nowrap">
                English • हिन्दी • 日本語 • 한국어 • Deutsch ...
              </p>
            </div>

            {/* Theme (Color Theme + Board Style) */}
            <button
              type="button"
              id="settings-theme-picker-btn"
              onClick={() => {
                playClickSound();
                triggerHapticTap(vibrations);
                onOpenThemeModal?.();
              }}
              className="w-full flex items-center justify-between gap-2 bg-transparent border-0 p-0 text-left cursor-pointer group active:opacity-80 transition-opacity"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Palette className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <span className={`text-sm font-medium truncate ${darkMode ? "text-sky-100" : "text-sky-950"}`}>
                  {t("themeLabel")}
                </span>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold shrink-0 transition-colors ${
                  darkMode
                    ? "bg-sky-950/80 text-sky-100 group-hover:bg-sky-900/80"
                    : "bg-white text-sky-900 shadow-2xs group-hover:bg-sky-50"
                }`}
              >
                <span className="truncate max-w-[165px]">
                  {darkMode ? t("themeDark") : t("themeLight")} ·{" "}
                  {boardStyle === "molded" ? t("themeBoardMolded") : t("themeBoardClassic")}
                </span>
                <ChevronDown className="w-3.5 h-3.5 opacity-70 shrink-0" />
              </span>
            </button>

            {/* Sound Effects */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Volume2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <span className={`text-sm font-medium ${darkMode ? "text-sky-100" : "text-sky-950"}`}>
                  {t("soundEffects")}
                </span>
              </div>
              <button
                onClick={() => {
                  setSoundEffects(!soundEffects);
                }}
                className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-all duration-200 border-none cursor-pointer active:scale-95 ${
                  soundEffects
                    ? darkMode
                      ? "bg-sky-500"
                      : "bg-[#0369A1] active:bg-[#025a8b] shadow-none"
                    : darkMode
                    ? "bg-zinc-850"
                    : "bg-[#BAE6FD] active:bg-[#90cdf4] shadow-sm active:shadow-none"
                }`}
              >
                <div
                  className={`w-[16px] h-[16px] bg-white rounded-full shadow-md transform transition-all duration-200 border-none ${
                    soundEffects ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {/* Haptic Vibrations */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Vibrate className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <span className={`text-sm font-medium ${darkMode ? "text-sky-100" : "text-sky-950"}`}>
                  {t("hapticVibrations")}
                </span>
              </div>
              <button
                onClick={() => {
                  playClickSound();
                  const nextVal = !vibrations;
                  setVibrations(nextVal);
                  setGlobalHapticsEnabled(nextVal);
                  if (nextVal) {
                    triggerHapticTap(true);
                  }
                }}
                className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-all duration-200 border-none cursor-pointer active:scale-95 ${
                  vibrations
                    ? darkMode
                      ? "bg-sky-500"
                      : "bg-[#0369A1] active:bg-[#025a8b] shadow-none"
                    : darkMode
                    ? "bg-zinc-850"
                    : "bg-[#BAE6FD] active:bg-[#90cdf4] shadow-sm active:shadow-none"
                }`}
              >
                <div
                  className={`w-[16px] h-[16px] bg-white rounded-full shadow-md transform transition-all duration-200 border-none ${
                    vibrations ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            {/* Push Notifications */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span className={`text-sm font-medium ${darkMode ? "text-sky-100" : "text-sky-950"}`}>
                    {t("pushNotifications")}
                  </span>
                </div>
                <button
                  onClick={() => {
                    playClickSound?.();
                    setNotificationsEnabled(!notificationsEnabled);
                  }}
                  title={t("pushNotifications")}
                  className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-all duration-200 border-none cursor-pointer active:scale-95 ${
                    notificationsEnabled
                      ? darkMode
                        ? "bg-sky-500"
                        : "bg-[#0369A1] active:bg-[#025a8b] shadow-none"
                      : darkMode
                      ? "bg-zinc-850"
                      : "bg-[#BAE6FD] active:bg-[#90cdf4] shadow-sm active:shadow-none"
                  }`}
                >
                  <div
                    className={`w-[16px] h-[16px] bg-white rounded-full shadow-md transform transition-all duration-200 border-none ${
                      notificationsEnabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* CATEGORY 2: SMART ASSISTANTS */}
          <div
            className={`p-5 rounded-xl flex flex-col gap-4 text-left font-sans border-none shadow-md ${
              darkMode
                ? "bg-[#4c0519]/25 text-[#fecdd3]"
                : "bg-[#FCE7F3]/60 text-stone-850 shadow-[0_8px_30px_rgba(157,23,77,0.03)]"
            }`}
          >
            <span
              className={`text-[11px] sm:text-xs font-semibold tracking-wider uppercase leading-none ${
                darkMode ? "text-pink-300" : "text-[#9D174D]"
              }`}
            >
              {t("smartAssistants")}
            </span>

            {/* Highlight Identical */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className={`text-sm font-medium ${darkMode ? "text-[#fecdd3]/90" : "text-pink-950"}`}>
                    {t("highlightIdentical")}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playClickSound();
                      toggleInfo("highlight-identical");
                    }}
                    className={`w-4 h-4 text-[10px] rounded-full border-none flex items-center justify-center text-stone-500 hover:text-stone-800 dark:hover:text-stone-300 transition-colors cursor-pointer shrink-0 ml-1.5 ${
                      expandedInfo["highlight-identical"] ? (darkMode ? "bg-white/10 text-stone-200" : "bg-black/5 text-stone-900") : "bg-black/5 dark:bg-white/5"
                    }`}
                    aria-label={t("highlightIdentical")}
                    title="Toggle explanation"
                  >
                    <span className="font-serif italic font-bold leading-none select-none -translate-y-px">i</span>
                  </button>
                </div>
                <button
                  onClick={() => {
                    playClickSound();
                    setHighlightIdentical(!highlightIdentical);
                  }}
                  className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-all duration-200 border-none cursor-pointer active:scale-95 ${
                    highlightIdentical
                      ? darkMode
                        ? "bg-pink-500"
                        : "bg-[#9D174D] active:bg-[#7e123d] shadow-none"
                      : "bg-[#FBCFE8] active:bg-[#f9a8d4] shadow-sm active:shadow-none"
                  }`}
                >
                  <div
                    className={`w-[16px] h-[16px] bg-white rounded-full shadow-md transform transition-all duration-200 border-none ${
                      highlightIdentical ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
              {expandedInfo["highlight-identical"] && (
                <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-1.5 leading-snug bg-black/5 dark:bg-white/5 p-2 rounded-md font-sans">
                  {t("highlightIdenticalInfo")}
                </div>
              )}
            </div>

            {/* Remaining Numbers */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className={`text-sm font-medium ${darkMode ? "text-[#fecdd3]/90" : "text-pink-950"}`}>
                    {t("remainingNumbers")}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playClickSound();
                      toggleInfo("remaining-numbers");
                    }}
                    className={`w-4 h-4 text-[10px] rounded-full border-none flex items-center justify-center text-stone-500 hover:text-stone-800 dark:hover:text-stone-300 transition-colors cursor-pointer shrink-0 ml-1.5 ${
                      expandedInfo["remaining-numbers"] ? (darkMode ? "bg-white/10 text-stone-200" : "bg-black/5 text-stone-900") : "bg-black/5 dark:bg-white/5"
                    }`}
                    aria-label={t("remainingNumbers")}
                    title="Toggle explanation"
                  >
                    <span className="font-serif italic font-bold leading-none select-none -translate-y-px">i</span>
                  </button>
                </div>
                <button
                  onClick={() => {
                    playClickSound();
                    setShowRemainingNumbers(!showRemainingNumbers);
                  }}
                  className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-all duration-200 border-none cursor-pointer active:scale-95 ${
                    showRemainingNumbers
                      ? darkMode
                        ? "bg-pink-500"
                        : "bg-[#9D174D] active:bg-[#7e123d] shadow-none"
                      : "bg-[#FBCFE8] active:bg-[#f9a8d4] shadow-sm active:shadow-none"
                  }`}
                >
                  <div
                    className={`w-[16px] h-[16px] bg-white rounded-full shadow-md transform transition-all duration-200 border-none ${
                      showRemainingNumbers ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
              {expandedInfo["remaining-numbers"] && (
                <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-1.5 leading-snug bg-black/5 dark:bg-white/5 p-2 rounded-md font-sans">
                  {t("remainingNumbersInfo")}
                </div>
              )}
            </div>

            {/* Highlight Area */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className={`text-sm font-medium ${darkMode ? "text-[#fecdd3]/90" : "text-pink-950"}`}>
                    {t("highlightArea")}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playClickSound();
                      toggleInfo("highlight-area");
                    }}
                    className={`w-4 h-4 text-[10px] rounded-full border-none flex items-center justify-center text-stone-500 hover:text-stone-800 dark:hover:text-stone-300 transition-colors cursor-pointer shrink-0 ml-1.5 ${
                      expandedInfo["highlight-area"] ? (darkMode ? "bg-white/10 text-stone-200" : "bg-black/5 text-stone-900") : "bg-black/5 dark:bg-white/5"
                    }`}
                    aria-label={t("highlightArea")}
                    title="Toggle explanation"
                  >
                    <span className="font-serif italic font-bold leading-none select-none -translate-y-px">i</span>
                  </button>
                </div>
                <button
                  onClick={() => {
                    playClickSound();
                    setHighlightAreas(!highlightAreas);
                  }}
                  className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-all duration-200 border-none cursor-pointer active:scale-95 ${
                    highlightAreas
                      ? darkMode
                        ? "bg-pink-500"
                        : "bg-[#9D174D] active:bg-[#7e123d] shadow-none"
                      : "bg-[#FBCFE8] active:bg-[#f9a8d4] shadow-sm active:shadow-none"
                  }`}
                >
                  <div
                    className={`w-[16px] h-[16px] bg-white rounded-full shadow-md transform transition-all duration-200 border-none ${
                      highlightAreas ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
              {expandedInfo["highlight-area"] && (
                <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-1.5 leading-snug bg-black/5 dark:bg-white/5 p-2 rounded-md font-sans">
                  {t("highlightAreaInfo")}
                </div>
              )}
            </div>

            {/* Auto-Remove Notes */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className={`text-sm font-medium ${darkMode ? "text-[#fecdd3]/90" : "text-pink-950"}`}>
                    {t("autoRemoveNotes")}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playClickSound();
                      toggleInfo("auto-remove-notes");
                    }}
                    className={`w-4 h-4 text-[10px] rounded-full border-none flex items-center justify-center text-stone-500 hover:text-stone-800 dark:hover:text-stone-300 transition-colors cursor-pointer shrink-0 ml-1.5 ${
                      expandedInfo["auto-remove-notes"] ? (darkMode ? "bg-white/10 text-stone-200" : "bg-black/5 text-stone-900") : "bg-black/5 dark:bg-white/5"
                    }`}
                    aria-label={t("autoRemoveNotes")}
                    title="Toggle explanation"
                  >
                    <span className="font-serif italic font-bold leading-none select-none -translate-y-px">i</span>
                  </button>
                </div>
                <button
                  onClick={() => {
                    playClickSound();
                    setIsAutoRemoveNotesEnabled(!isAutoRemoveNotesEnabled);
                  }}
                  className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-all duration-200 border-none cursor-pointer active:scale-95 ${
                    isAutoRemoveNotesEnabled
                      ? darkMode
                        ? "bg-pink-500"
                        : "bg-[#9D174D] active:bg-[#7e123d] shadow-none"
                      : "bg-[#FBCFE8] active:bg-[#f9a8d4] shadow-sm active:shadow-none"
                  }`}
                >
                  <div
                    className={`w-[16px] h-[16px] bg-white rounded-full shadow-md transform transition-all duration-200 border-none ${
                      isAutoRemoveNotesEnabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
              {expandedInfo["auto-remove-notes"] && (
                <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-1.5 leading-snug bg-black/5 dark:bg-white/5 p-2 rounded-md font-sans">
                  {t("autoRemoveNotesInfo")}
                </div>
              )}
            </div>

            {/* Auto-Notes */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className={`text-sm font-medium ${darkMode ? "text-[#fecdd3]/90" : "text-pink-950"}`}>
                    {t("autoNotes")}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playClickSound();
                      toggleInfo("auto-notes");
                    }}
                    className={`w-4 h-4 text-[10px] rounded-full border-none flex items-center justify-center text-stone-500 hover:text-stone-800 dark:hover:text-stone-300 transition-colors cursor-pointer shrink-0 ml-1.5 ${
                      expandedInfo["auto-notes"] ? (darkMode ? "bg-white/10 text-stone-200" : "bg-black/5 text-stone-900") : "bg-black/5 dark:bg-white/5"
                    }`}
                    aria-label={t("autoNotes")}
                    title="Toggle explanation"
                  >
                    <span className="font-serif italic font-bold leading-none select-none -translate-y-px">i</span>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setIsAutoNotesEnabled(!isAutoNotesEnabled);
                  }}
                  aria-label={t("autoNotes")}
                  aria-pressed={isAutoNotesEnabled}
                  className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-all duration-200 border-none cursor-pointer active:scale-95 ${
                    isAutoNotesEnabled
                      ? darkMode
                        ? "bg-pink-500"
                        : "bg-[#9D174D] active:bg-[#7e123d] shadow-none"
                      : "bg-[#FBCFE8] active:bg-[#f9a8d4] shadow-sm active:shadow-none"
                  }`}
                >
                  <div
                    className={`w-[16px] h-[16px] bg-white rounded-full shadow-md transform transition-all duration-200 border-none ${
                      isAutoNotesEnabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
              {expandedInfo["auto-notes"] && (
                <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-1.5 leading-snug bg-black/5 dark:bg-white/5 p-2 rounded-md font-sans">
                  {t("autoNotesInfo")}
                </div>
              )}
            </div>

            {/* Fast Fill (Paint Mode) */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Zap className="w-4 h-4 text-pink-600 dark:text-pink-400 fill-current" />
                  <span className={`text-sm font-medium ${darkMode ? "text-[#fecdd3]/90" : "text-pink-950"}`}>
                    {t("fastFill")}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playClickSound();
                      toggleInfo("paint-mode");
                    }}
                    className={`w-4 h-4 text-[10px] rounded-full border-none flex items-center justify-center text-stone-500 hover:text-stone-800 dark:hover:text-stone-300 transition-colors cursor-pointer shrink-0 ml-1.5 ${
                      expandedInfo["paint-mode"] ? (darkMode ? "bg-white/10 text-stone-200" : "bg-black/5 text-stone-900") : "bg-black/5 dark:bg-white/5"
                    }`}
                    aria-label={t("fastFill")}
                    title="Toggle explanation"
                  >
                    <span className="font-serif italic font-bold leading-none select-none -translate-y-px">i</span>
                  </button>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    playClickSound();
                    setIsNumberFirstInputMode(!isNumberFirstInputMode);
                  }}
                  className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-all duration-200 border-none cursor-pointer active:scale-95 ${
                    isNumberFirstInputMode
                      ? darkMode
                        ? "bg-pink-500"
                        : "bg-[#9D174D] active:bg-[#7e123d] shadow-none"
                      : "bg-[#FBCFE8] active:bg-[#f9a8d4] shadow-sm active:shadow-none"
                  }`}
                >
                  <div
                    className={`w-[16px] h-[16px] bg-white rounded-full shadow-md transform transition-all duration-200 border-none ${
                      isNumberFirstInputMode ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
              {expandedInfo["paint-mode"] && (
                <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-1.5 leading-snug bg-black/5 dark:bg-white/5 p-2 rounded-md font-sans">
                  {t("fastFillInfo")}
                </div>
              )}
            </div>

            {/* Auto-Switch Completed Numbers */}
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className={`text-sm font-medium ${darkMode ? "text-[#fecdd3]/90" : "text-pink-950"}`}>
                    {t("autoSwitchCompleted")}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playClickSound();
                      toggleInfo("auto-switch-completed");
                    }}
                    className={`w-4 h-4 text-[10px] rounded-full border-none flex items-center justify-center text-stone-500 hover:text-stone-800 dark:hover:text-stone-300 transition-colors cursor-pointer shrink-0 ml-1.5 ${
                      expandedInfo["auto-switch-completed"] ? (darkMode ? "bg-white/10 text-stone-200" : "bg-black/5 text-stone-900") : "bg-black/5 dark:bg-white/5"
                    }`}
                    aria-label={t("autoSwitchCompleted")}
                    title="Toggle explanation"
                  >
                    <span className="font-serif italic font-bold leading-none select-none -translate-y-px">i</span>
                  </button>
                </div>
                <button
                  onClick={() => {
                    playClickSound();
                    setAutoSwitchCompletedNumber(!autoSwitchCompletedNumber);
                  }}
                  className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-all duration-200 border-none cursor-pointer active:scale-95 ${
                    autoSwitchCompletedNumber
                      ? darkMode
                        ? "bg-pink-500"
                        : "bg-[#9D174D] active:bg-[#7e123d] shadow-none"
                      : "bg-[#FBCFE8] active:bg-[#f9a8d4] shadow-sm active:shadow-none"
                  }`}
                >
                  <div
                    className={`w-[16px] h-[16px] bg-white rounded-full shadow-md transform transition-all duration-200 border-none ${
                      autoSwitchCompletedNumber ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
              {expandedInfo["auto-switch-completed"] && (
                <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-1.5 leading-snug bg-black/5 dark:bg-white/5 p-2 rounded-md font-sans">
                  {t("autoSwitchCompletedInfo")}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:gap-6">
          {/* CATEGORY 3: GAMEPLAY RULES */}
          <div
            className={`p-5 rounded-xl flex flex-col gap-4 text-left font-sans border-none shadow-md ${
              darkMode
                ? "bg-[#064e3b]/25 text-[#a7f3d0]"
                : "bg-[#E6F4EA]/60 text-stone-850 shadow-[0_8px_30px_rgba(3,105,161,0.02)]"
            }`}
          >
            <span
              className={`text-[11px] sm:text-xs font-semibold tracking-wider uppercase leading-none ${
                darkMode ? "text-emerald-300" : "text-[#135236]"
              }`}
            >
              {t("gameplayRules")}
            </span>

            {/* Active Timer Clock */}
            <div className={`flex flex-col gap-1 ${challengeMode ? "opacity-60 select-none" : ""}`}>
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-sm font-medium ${darkMode ? "text-emerald-100" : "text-emerald-950"}`}>
                      {t("activeTimerClock")}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playClickSound();
                        toggleInfo("active-timer-clock");
                      }}
                      className={`w-4 h-4 text-[10px] rounded-full border-none flex items-center justify-center text-stone-500 hover:text-stone-800 dark:hover:text-stone-300 transition-colors cursor-pointer shrink-0 ml-1.5 ${
                        expandedInfo["active-timer-clock"] ? (darkMode ? "bg-white/10 text-stone-200" : "bg-black/5 text-stone-900") : "bg-black/5 dark:bg-white/5"
                      }`}
                      aria-label={t("activeTimerClock")}
                      title="Toggle explanation"
                    >
                      <span className="font-serif italic font-bold leading-none select-none -translate-y-px">i</span>
                    </button>
                  </div>
                  {challengeMode && (
                    <span className="text-[10px] text-red-500 font-black tracking-wide mt-0.5 flex items-center gap-1">
                      <Lock className="w-3 h-3 stroke-[2.5] shrink-0" />
                      <span>{t("lockedByChallenge")}</span>
                    </span>
                  )}
                </div>
                <button
                  onClick={() => {
                    if (challengeMode) return;
                    playClickSound();
                    setTimerEnabled(!timerEnabled);
                  }}
                  disabled={challengeMode}
                  className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-all duration-200 border-none ${
                    challengeMode ? "cursor-not-allowed opacity-80" : "cursor-pointer active:scale-95"
                  } ${
                    timerEnabled
                      ? darkMode
                        ? "bg-emerald-500"
                        : "bg-[#135236] active:bg-[#0e3c28] shadow-none"
                      : "bg-[#D1FAE5] active:bg-[#a7f3d0] shadow-sm active:shadow-none"
                  }`}
                >
                  <div
                    className={`w-[16px] h-[16px] bg-white rounded-full shadow-md transform transition-all duration-200 border-none ${
                      timerEnabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
              {expandedInfo["active-timer-clock"] && (
                <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-1.5 leading-snug bg-black/5 dark:bg-white/5 p-2 rounded-md font-sans">
                  {t("activeTimerClockInfo")}
                </div>
              )}
            </div>

            {/* Strict Mistake Limit */}
            <div className={`flex flex-col gap-1 ${challengeMode ? "opacity-60 select-none" : ""}`}>
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className={`text-sm font-medium ${darkMode ? "text-emerald-100" : "text-emerald-950"}`}>
                      {t("strictMistakeLimit")}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playClickSound();
                        toggleInfo("strict-mistake-limit");
                      }}
                      className={`w-4 h-4 text-[10px] rounded-full border-none flex items-center justify-center text-stone-500 hover:text-stone-800 dark:hover:text-stone-300 transition-colors cursor-pointer shrink-0 ml-1.5 ${
                        expandedInfo["strict-mistake-limit"] ? (darkMode ? "bg-white/10 text-stone-200" : "bg-black/5 text-stone-900") : "bg-black/5 dark:bg-white/5"
                      }`}
                      aria-label={t("strictMistakeLimit")}
                      title="Toggle explanation"
                    >
                      <span className="font-serif italic font-bold leading-none select-none -translate-y-px">i</span>
                    </button>
                  </div>
                  {challengeMode && (
                    <span className="text-[10px] text-red-500 font-black tracking-wide mt-0.5 flex items-center gap-1">
                      <Lock className="w-3 h-3 stroke-[2.5] shrink-0" />
                      <span>{t("lockedByChallenge")}</span>
                    </span>
                  )}
                </div>
                <button
                  onClick={() => {
                    if (challengeMode) return;
                    playClickSound();
                    setMistakeLimitEnabled(!mistakeLimitEnabled);
                  }}
                  disabled={challengeMode}
                  className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-all duration-200 border-none ${
                    challengeMode ? "cursor-not-allowed opacity-80" : "cursor-pointer active:scale-95"
                  } ${
                    mistakeLimitEnabled
                      ? darkMode
                        ? "bg-emerald-500"
                        : "bg-[#135236] active:bg-[#0e3c28] shadow-none"
                      : "bg-[#D1FAE5] active:bg-[#a7f3d0] shadow-sm active:shadow-none"
                  }`}
                >
                  <div
                    className={`w-[16px] h-[16px] bg-white rounded-full shadow-md transform transition-all duration-200 border-none ${
                      mistakeLimitEnabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
              {expandedInfo["strict-mistake-limit"] && (
                <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-1.5 leading-snug bg-black/5 dark:bg-white/5 p-2 rounded-md font-sans">
                  {t("strictMistakeLimitInfo")}
                </div>
              )}
              {!mistakeLimitEnabled && (
                <span className={`text-[11px] leading-tight font-sans ${darkMode ? "text-amber-300/90" : "text-amber-700/90"}`}>
                  {t("unlimitedMistakesWarning")}
                </span>
              )}
            </div>
          </div>

          {/* Support and Info Section */}
          <div
            className={`p-5 rounded-2xl flex flex-col gap-4 text-left font-sans border-none shadow-md ${
              darkMode
                ? "bg-[#78350f]/20 text-[#fde68a]"
                : "bg-[#FEF3C7]/60 text-amber-950 shadow-[0_8px_30px_rgba(180,83,9,0.04)]"
            }`}
          >
            <span
              className={`text-[11px] sm:text-xs font-semibold tracking-wider uppercase leading-none border-b border-none pb-1.5 ${
                darkMode ? "text-amber-300" : "text-amber-800"
              }`}
            >
              {t("supportAndInfo")}
            </span>

            <div className="flex flex-col gap-2 font-sans">
              <button
                onClick={() => {
                  playClickSound();
                  onOpenHowToPlay();
                }}
                className={`w-full py-2.5 px-4 text-sm font-medium text-left rounded-xl border-none shadow-sm active:scale-[0.98] transition-all cursor-pointer flex justify-between items-center ${
                  darkMode
                    ? "bg-amber-950/40 hover:bg-amber-950/60 text-amber-100"
                    : "bg-white hover:bg-amber-50 text-amber-950"
                }`}
              >
                <span>{t("howToPlayTitle")}</span>
                <svg
                  className="w-3.5 h-3.5 opacity-60"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>

              <button
                onClick={() => {
                  playClickSound();
                  onOpenCompliancePage("terms");
                }}
                className={`w-full py-2.5 px-4 text-sm font-medium text-left rounded-xl border-none shadow-sm active:scale-[0.98] transition-all cursor-pointer flex justify-between items-center ${
                  darkMode
                    ? "bg-amber-950/40 hover:bg-amber-950/60 text-amber-100"
                    : "bg-white hover:bg-amber-50 text-amber-950"
                }`}
              >
                <span>{t("termsOfService")}</span>
                <svg
                  className="w-3.5 h-3.5 opacity-60"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>

              <button
                onClick={() => {
                  playClickSound();
                  onOpenCompliancePage("privacy");
                }}
                className={`w-full py-2.5 px-4 text-sm font-medium text-left rounded-xl border-none shadow-sm active:scale-[0.98] transition-all cursor-pointer flex justify-between items-center ${
                  darkMode
                    ? "bg-amber-950/40 hover:bg-amber-950/60 text-amber-100"
                    : "bg-white hover:bg-amber-50 text-amber-950"
                }`}
              >
                <span>{t("privacyPolicy")}</span>
                <svg
                  className="w-3.5 h-3.5 opacity-60"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>

              <button
                onClick={() => {
                  playClickSound();
                  onOpenCompliancePage("about");
                }}
                className={`w-full py-2.5 px-4 text-sm font-medium text-left rounded-xl border-none shadow-sm active:scale-[0.98] transition-all cursor-pointer flex justify-between items-center ${
                  darkMode
                    ? "bg-amber-950/40 hover:bg-amber-950/60 text-amber-100"
                    : "bg-white hover:bg-amber-50 text-amber-950"
                }`}
              >
                <span>{t("aboutUs")}</span>
                <svg
                  className="w-3.5 h-3.5 opacity-60"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>

              <button
                onClick={() => {
                  playClickSound();
                  onOpenCompliancePage("contact");
                }}
                className={`w-full py-2.5 px-4 text-sm font-medium text-left rounded-xl border-none shadow-sm active:scale-[0.98] transition-all cursor-pointer flex justify-between items-center ${
                  darkMode
                    ? "bg-amber-950/40 hover:bg-amber-950/60 text-amber-100"
                    : "bg-white hover:bg-amber-50 text-amber-950"
                }`}
              >
                <span>{t("contactSupport")}</span>
                <svg
                  className="w-3.5 h-3.5 opacity-60"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </button>

              <div className="space-y-2">
                <button
                  type="button"
                  id="settings-ad-privacy-btn"
                  onClick={handleOpenAdPrivacyPreferences}
                  disabled={isCheckingAdPrivacy}
                  aria-busy={isCheckingAdPrivacy}
                  className={`w-full py-2.5 px-4 text-sm font-medium text-left rounded-xl border-0 active:scale-[0.98] transition-all cursor-pointer flex justify-between items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-70 ${
                    darkMode
                      ? "bg-sky-950/40 hover:bg-sky-950/60 text-sky-100 shadow-[0_4px_14px_rgba(0,0,0,0.22)]"
                      : "bg-sky-50/90 hover:bg-sky-100/80 text-sky-950 shadow-[0_4px_14px_rgba(14,116,144,0.06)]"
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Shield aria-hidden="true" className="w-4 h-4 shrink-0 text-sky-600 dark:text-sky-400" />
                    <span className="truncate">
                      {isCheckingAdPrivacy ? t("adPrivacyChecking") : t("adPrivacyPreferences")}
                    </span>
                  </span>
                  {isCheckingAdPrivacy ? (
                    <Loader2 aria-hidden="true" className="w-3.5 h-3.5 shrink-0 animate-spin opacity-75" />
                  ) : (
                    <ChevronRight aria-hidden="true" className="w-3.5 h-3.5 shrink-0 opacity-60" />
                  )}
                </button>

                {adPrivacyNotice && (
                  <div
                    role="status"
                    className={`p-3 rounded-2xl border-0 text-xs leading-relaxed space-y-2 ${
                      adPrivacyNotice === "opened"
                        ? darkMode
                          ? "bg-emerald-500/15 text-emerald-100 shadow-[0_4px_14px_rgba(0,0,0,0.2)]"
                          : "bg-emerald-50/90 text-emerald-950 shadow-[0_4px_14px_rgba(5,150,105,0.06)]"
                        : darkMode
                          ? "bg-zinc-800/80 text-zinc-200 shadow-[0_4px_14px_rgba(0,0,0,0.22)]"
                          : "bg-sky-50/85 text-stone-700 shadow-[0_4px_14px_rgba(14,116,144,0.05)]"
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <Info aria-hidden="true" className="w-3.5 h-3.5 shrink-0 mt-0.5 text-sky-600 dark:text-sky-400" />
                      <p className="m-0">
                        {adPrivacyNotice === "opened"
                          ? t("adPrivacyOpened")
                          : adPrivacyNotice === "not_required"
                            ? t("adPrivacyNotRequired")
                            : t("adPrivacyUnavailable")}
                      </p>
                    </div>
                    {adPrivacyNotice !== "opened" && (
                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            playClickSound();
                            onOpenCompliancePage("privacy");
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border-0 text-[11px] font-bold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                            darkMode
                              ? "bg-sky-500/20 text-sky-200 hover:bg-sky-500/30"
                              : "bg-white text-sky-900 hover:bg-sky-100 shadow-[0_2px_8px_rgba(14,116,144,0.08)]"
                          }`}
                        >
                          <Shield aria-hidden="true" className="w-3 h-3 shrink-0" />
                          <span>{t("viewPrivacyPolicyLink")}</span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                ref={deleteAccountButtonRef}
                id="settings-delete-account-btn"
                onClick={() => {
                  playClickSound();
                  onOpenDeleteAccountModal();
                }}
                className={`w-full mt-2 py-2.5 px-4 text-sm font-medium text-left rounded-xl border-none shadow-sm active:scale-[0.98] transition-all cursor-pointer flex justify-between items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400 ${
                  darkMode
                    ? "bg-red-900/40 hover:bg-red-900/60 text-red-300"
                    : "bg-red-50 hover:bg-red-100 text-red-700"
                } ${highlightDeleteAccount ? "ring-2 ring-red-400/80 shadow-[0_6px_18px_rgba(239,68,68,0.2)]" : ""}`}
              >
                <span>{t("deleteAccountAndData")}</span>
                <svg
                  className="w-3.5 h-3.5 opacity-60"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                  />
                </svg>
              </button>

              <button
                onClick={() => {
                  playClickSound();
                  onOpenResetSettingsModal();
                }}
                className={`w-full mt-2 py-2.5 px-4 text-sm font-medium text-left rounded-xl border-none shadow-sm active:scale-[0.98] transition-all cursor-pointer flex justify-between items-center ${
                  darkMode
                    ? "bg-stone-800/40 hover:bg-stone-800/60 text-amber-100"
                    : "bg-stone-100 hover:bg-stone-200 text-amber-950"
                }`}
              >
                <span>{t("resetSettings")}</span>
                <svg
                  className="w-3.5 h-3.5 opacity-60"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
