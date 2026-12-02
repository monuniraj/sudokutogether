import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  FileText,
  Ghost,
  Info,
  Loader2,
  LogOut,
  RefreshCw,
  RotateCcw,
  Scale,
  Shield,
  Trash2,
  WifiOff,
  X,
} from "lucide-react";
import { openAdPrivacyOptions, type AdPrivacyOptionsResult } from "../../services/adMobService";
import { useTranslation } from "../../i18n/useTranslation";
import { getGameTheme, type MoLogicGameId } from "../../utils/gameThemeRegistry";
import {
  getFocusableElements,
  handleRovingMenuArrowKey,
  isEditableEventTarget,
  useTopmostModalKeyboardLayer,
} from "../../utils/keyboardControls";
import { isGenericDisplayName } from "../../utils/storageEngine";
import { MoModal } from "./MoModal";

export type MoLegalDocPage = "privacy" | "terms" | "about" | "contact";

export interface MoAccountAndLegalSheetProps {
  isOpen?: boolean;
  embedded?: boolean;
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
  isConnectingGoogle?: boolean;
  isGhostMode: boolean;
  appVersion?: string;
  onToggleGhostMode: () => void;
  onConnectGoogle: () => void;
  onCancelConnectGoogle?: () => void;
  onLogout: () => void;
  onResetGameProgress: () => void;
  onDeleteMoLogicAccount: () => Promise<void> | void;
  isDeletingAccount?: boolean;
  onOpenLegalPage: (page: MoLegalDocPage) => void;
  onBack?: () => void;
  onClose?: () => void;
  playClickSound?: () => void;
}

const DEFAULT_GAME_NAMES: Record<MoLogicGameId, string> = {
  sudoku: "Sudoku Sync",
  blocks: "Block Sync",
  memory: "Memory Sync",
};

export const MoAccountAndLegalSheet: React.FC<MoAccountAndLegalSheetProps> = ({
  isOpen = true,
  embedded = false,
  gameId,
  gameDisplayName,
  darkMode,
  isOnline = true,
  userProfile,
  isConnectingGoogle = false,
  isGhostMode,
  appVersion = "1.0.1",
  onToggleGhostMode,
  onConnectGoogle,
  onCancelConnectGoogle,
  onLogout,
  onResetGameProgress,
  onDeleteMoLogicAccount,
  isDeletingAccount = false,
  onOpenLegalPage,
  onBack,
  onClose,
  playClickSound,
}) => {
  const { t } = useTranslation();
  const [confirmingGameReset, setConfirmingGameReset] = useState<boolean>(false);
  const [confirmingAccountDelete, setConfirmingAccountDelete] =
    useState<boolean>(false);
  const [isCheckingAdPrivacy, setIsCheckingAdPrivacy] = useState<boolean>(false);
  const [adPrivacyNotice, setAdPrivacyNotice] =
    useState<AdPrivacyOptionsResult | null>(null);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const onDismissRef = useRef(onBack ?? onClose);
  onDismissRef.current = onBack ?? onClose;

  const gameTheme = getGameTheme(gameId);
  const modeTheme = darkMode ? gameTheme.dark : gameTheme.light;
  const resolvedGameName =
    gameDisplayName || DEFAULT_GAME_NAMES[gameId] || "Sudoku Sync";

  useEffect(() => {
    if (!isOpen) {
      setConfirmingGameReset(false);
      setConfirmingAccountDelete(false);
      setAdPrivacyNotice(null);
    }
  }, [isOpen]);

  const handleOpenAdPrivacyPreferences = async () => {
    if (isCheckingAdPrivacy) return;
    playClickSound?.();
    setIsCheckingAdPrivacy(true);
    setAdPrivacyNotice(null);
    try {
      const result = await openAdPrivacyOptions();
      setAdPrivacyNotice(result);
    } finally {
      setIsCheckingAdPrivacy(false);
    }
  };

  useTopmostModalKeyboardLayer(
    Boolean(isOpen && (onClose || onBack)),
    {
      id: "mo-account-legal-sheet",
      priority: 45,
      containerRef: sheetRef,
      restoreFocus: true,
      trapFocus: true,
      onEscape: () => {
        playClickSound?.();
        onDismissRef.current?.();
        return true;
      },
      onBackspace: () => {
        playClickSound?.();
        onDismissRef.current?.();
        return true;
      },
      onKeyDown: (e) => {
        if (
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          isEditableEventTarget(e.target)
        ) {
          return false;
        }
        if (
          e.key === "ArrowUp" ||
          e.key === "ArrowDown" ||
          e.key === "Home" ||
          e.key === "End"
        ) {
          const focusables = getFocusableElements(sheetRef.current);
          return handleRovingMenuArrowKey(e, focusables, "vertical");
        }
        return false;
      },
    }
  );

  if (embedded && !isOpen) return null;

  const isSyncedUser = Boolean(userProfile?.isSynced);
  const hasRealName = Boolean(
    userProfile?.name && !isGenericDisplayName(userProfile.name)
  );
  const displayName = hasRealName
    ? userProfile!.name!
    : t("anonymousVoyager");
  const avatarInitial = hasRealName
    ? String(Array.from(displayName)[0]).toUpperCase()
    : "V";

  const cardBgCls =
    gameId === "memory"
      ? darkMode
        ? "bg-[#252038]"
        : "bg-white/95 shadow-[0_4px_16px_rgba(124,58,237,0.06)]"
      : gameId === "blocks"
        ? darkMode
          ? "bg-[#1B242E]"
          : "bg-white/95 shadow-[0_4px_16px_rgba(15,23,42,0.05)]"
        : darkMode
          ? "bg-zinc-900/90"
          : "bg-white/95 shadow-[0_4px_16px_rgba(15,23,42,0.04)]";

  const focusRingCls =
    gameId === "memory"
      ? darkMode
        ? "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#A78BFA]"
        : "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#7C3AED]"
      : gameId === "blocks"
        ? darkMode
          ? "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#38BDF8]"
          : "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#2B8CEE]"
        : darkMode
          ? "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400"
          : "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600";

  const handleConfirmDeleteAccount = async () => {
    if (isDeletingAccount) return;
    await onDeleteMoLogicAccount();
    setConfirmingAccountDelete(false);
  };

  const content = (
    <div
      ref={embedded ? sheetRef : undefined}
      id={embedded ? "mo-account-legal-sheet" : undefined}
      className={
        embedded
          ? "w-full flex flex-col gap-3.5 select-none text-left"
          : "flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 pb-[max(1rem,env(safe-area-inset-bottom,0px))] flex flex-col gap-3.5 select-none text-left"
      }
    >
      {/* Top Bar (Standalone only — GameSettingsShell renders the persistent outer header when embedded) */}
      {!embedded && (onBack || onClose) && (
        <div className="grid grid-cols-[36px_1fr_36px] items-center gap-2">
          {onBack ? (
            <button
              type="button"
              aria-label={t("backAction")}
              onClick={() => {
                playClickSound?.();
                onBack();
              }}
              className={`${modeTheme.closeButton} ${focusRingCls}`}
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <span />
          )}

          <div className="min-w-0 text-center">
            <span
              className={`block text-[10px] font-sans font-black uppercase tracking-[0.2em] ${modeTheme.mutedText}`}
            >
              MO LOGIC
            </span>
            <h3
              className={`text-sm sm:text-base font-sans font-black tracking-tight truncate ${modeTheme.titleText}`}
            >
              {t("mo_account_legal")}
            </h3>
          </div>

          {onClose ? (
            <button
              type="button"
              aria-label={t("closeTooltip")}
              onClick={() => {
                playClickSound?.();
                onClose();
              }}
              className={`${modeTheme.closeButton} ${focusRingCls}`}
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <span />
          )}
        </div>
      )}

      {/* Account Status & Auth Transition Card */}
      <div className={`p-4 rounded-2xl flex flex-col gap-3 ${cardBgCls}`}>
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
              {isConnectingGoogle && !hasRealName ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                avatarInitial
              )}
            </div>
            <div className="min-w-0 flex flex-col">
              <span
                className={`font-sans font-bold text-sm truncate ${modeTheme.titleText}`}
              >
                {displayName}
              </span>
              <span className={`text-[11px] truncate ${modeTheme.mutedText}`}>
                {isSyncedUser && userProfile?.email
                  ? userProfile.email
                  : isSyncedUser
                    ? t("syncedSecurely")
                    : t("mo_guest_session")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {!isOnline && (
              <span
                className="p-1 flex items-center justify-center text-red-600 dark:text-red-400"
                title={t("noInternetConnection") || "No internet connection"}
                aria-label={t("noInternetConnection") || "No internet connection"}
              >
                <WifiOff className="w-4 h-4 shrink-0" />
              </span>
            )}
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-black uppercase tracking-wider ${
                isSyncedUser
                  ? darkMode
                    ? "bg-emerald-950/70 text-emerald-300"
                    : "bg-emerald-100 text-emerald-800"
                  : darkMode
                    ? "bg-white/10 text-slate-300"
                    : "bg-stone-100 text-stone-600"
              }`}
            >
              {isSyncedUser ? t("mo_synced_badge") : t("mo_guest_badge")}
            </span>
          </div>
        </div>

        {isSyncedUser ? (
          <button
            type="button"
            id="mo-account-logout-btn"
            onClick={() => {
              playClickSound?.();
              onLogout();
            }}
            className={`w-full py-2.5 px-4 rounded-xl border-0 font-sans text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] ${focusRingCls} ${
              !isOnline ? "opacity-75" : ""
            } ${
              darkMode
                ? "bg-rose-950/45 hover:bg-rose-900/60 text-rose-300"
                : "bg-rose-50 hover:bg-rose-100 text-rose-700"
            }`}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span>{t("logOut")}</span>
            {!isOnline && (
              <WifiOff className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
            )}
          </button>
        ) : (
          <div className="flex flex-col items-center gap-1.5">
            {isConnectingGoogle ? (
              <div className="w-full flex items-center gap-2">
                <div
                  className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 opacity-75 ${
                    darkMode
                      ? "bg-white text-stone-900"
                      : "bg-white text-stone-850 border border-stone-200"
                  }`}
                >
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>{t("connectingToArena")}</span>
                </div>
                {onCancelConnectGoogle && (
                  <button
                    type="button"
                    onClick={() => {
                      playClickSound?.();
                      onCancelConnectGoogle();
                    }}
                    className={`px-3.5 py-2.5 rounded-xl border-0 text-xs font-black uppercase tracking-wider cursor-pointer ${focusRingCls} ${
                      darkMode
                        ? "bg-rose-950/60 text-rose-200"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {t("cancel")}
                  </button>
                )}
              </div>
            ) : (
              <button
                type="button"
                id="mo-account-connect-google-btn"
                onClick={() => {
                  playClickSound?.();
                  onConnectGoogle();
                }}
                className={`w-full py-2.5 px-4 rounded-xl font-sans text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] ${focusRingCls} ${
                  !isOnline ? "opacity-75" : ""
                } ${
                  darkMode
                    ? "bg-white text-stone-900 hover:bg-stone-100 border-0"
                    : "bg-white text-stone-900 hover:bg-stone-50 border border-stone-200 shadow-xs"
                }`}
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>{t("connectGoogle")}</span>
                {!isOnline && (
                  <WifiOff
                    className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            )}
            <span className={`text-[11px] font-medium text-center ${modeTheme.mutedText}`}>
              {t("syncDevicesSaveProgress")}
            </span>
          </div>
        )}
      </div>

      {/* Synced Global Ghost Mode Toggle */}
      <button
        type="button"
        role="switch"
        aria-checked={isGhostMode}
        id="mo-account-ghost-mode-toggle"
        onClick={() => {
          playClickSound?.();
          onToggleGhostMode();
        }}
        className={`w-full p-3.5 rounded-2xl border-0 flex items-center justify-between gap-3 cursor-pointer transition-all active:scale-[0.99] text-left ${cardBgCls} ${focusRingCls}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              isGhostMode
                ? darkMode
                  ? "bg-purple-900/50 text-purple-200"
                  : "bg-purple-100 text-purple-800"
                : darkMode
                  ? "bg-white/[0.06] text-slate-300"
                  : "bg-black/[0.05] text-stone-600"
            }`}
          >
            <Ghost className="w-4 h-4 shrink-0" />
          </div>
          <div className="min-w-0 flex flex-col">
            <span className={`text-xs sm:text-sm font-bold truncate ${modeTheme.titleText}`}>
              {t("incognitoMode")}
            </span>
            <span className={`text-[11px] truncate ${modeTheme.mutedText}`}>
              {t("incognitoDesc")}
            </span>
          </div>
        </div>
        <div
          className={`w-11 h-6 rounded-full p-0.5 flex items-center transition-colors shrink-0 ${
            isGhostMode
              ? "bg-purple-600"
              : darkMode
                ? "bg-zinc-700"
                : "bg-stone-300"
          }`}
        >
          <span
            className={`w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${
              isGhostMode ? "translate-x-5" : "translate-x-0"
            }`}
          />
        </div>
      </button>

      {/* Legal & About Mo Logic Links */}
      <div className={`p-2 rounded-2xl flex flex-col gap-1 ${cardBgCls}`}>
        <button
          type="button"
          onClick={() => {
            playClickSound?.();
            onOpenLegalPage("privacy");
          }}
          className={`w-full px-3 py-2.5 rounded-xl border-0 bg-transparent flex items-center justify-between gap-2 cursor-pointer text-left transition-colors ${
            darkMode ? "hover:bg-white/[0.05]" : "hover:bg-black/[0.04]"
          } ${focusRingCls}`}
        >
          <span className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
            <FileText className={`w-4 h-4 shrink-0 ${modeTheme.mutedText}`} />
            <span className={modeTheme.titleText}>{t("privacyPolicy")}</span>
          </span>
          <ChevronRight className={`w-4 h-4 shrink-0 opacity-60 ${modeTheme.mutedText}`} />
        </button>

        <button
          type="button"
          onClick={() => {
            playClickSound?.();
            onOpenLegalPage("terms");
          }}
          className={`w-full px-3 py-2.5 rounded-xl border-0 bg-transparent flex items-center justify-between gap-2 cursor-pointer text-left transition-colors ${
            darkMode ? "hover:bg-white/[0.05]" : "hover:bg-black/[0.04]"
          } ${focusRingCls}`}
        >
          <span className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
            <Scale className={`w-4 h-4 shrink-0 ${modeTheme.mutedText}`} />
            <span className={modeTheme.titleText}>{t("termsOfService")}</span>
          </span>
          <ChevronRight className={`w-4 h-4 shrink-0 opacity-60 ${modeTheme.mutedText}`} />
        </button>

        <button
          type="button"
          onClick={() => {
            playClickSound?.();
            onOpenLegalPage("about");
          }}
          className={`w-full px-3 py-2.5 rounded-xl border-0 bg-transparent flex items-center justify-between gap-2 cursor-pointer text-left transition-colors ${
            darkMode ? "hover:bg-white/[0.05]" : "hover:bg-black/[0.04]"
          } ${focusRingCls}`}
        >
          <span className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
            <Info className={`w-4 h-4 shrink-0 ${modeTheme.mutedText}`} />
            <span className={modeTheme.titleText}>{t("mo_about_mo_logic")}</span>
          </span>
          <ChevronRight className={`w-4 h-4 shrink-0 opacity-60 ${modeTheme.mutedText}`} />
        </button>

        <div className="space-y-1.5">
          <button
            type="button"
            id="mo-ad-privacy-btn"
            onClick={() => void handleOpenAdPrivacyPreferences()}
            disabled={isCheckingAdPrivacy}
            aria-busy={isCheckingAdPrivacy}
            className={`w-full px-3 py-2.5 rounded-xl border-0 bg-transparent flex items-center justify-between gap-2 cursor-pointer text-left transition-colors disabled:opacity-70 ${
              darkMode ? "hover:bg-white/[0.05]" : "hover:bg-black/[0.04]"
            } ${focusRingCls}`}
          >
            <span className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold min-w-0">
              <Shield className={`w-4 h-4 shrink-0 ${modeTheme.mutedText}`} />
              <span className={`truncate ${modeTheme.titleText}`}>
                {isCheckingAdPrivacy ? t("adPrivacyChecking") : t("adPrivacyPreferences")}
              </span>
            </span>
            {isCheckingAdPrivacy ? (
              <Loader2 aria-hidden="true" className={`w-4 h-4 shrink-0 animate-spin opacity-75 ${modeTheme.mutedText}`} />
            ) : (
              <ChevronRight className={`w-4 h-4 shrink-0 opacity-60 ${modeTheme.mutedText}`} />
            )}
          </button>

          {adPrivacyNotice && (
            <div
              role="status"
              className={`mx-1 p-3 rounded-2xl border-0 text-xs leading-relaxed space-y-2 ${
                adPrivacyNotice === "opened"
                  ? darkMode
                    ? "bg-emerald-500/15 text-emerald-100"
                    : "bg-emerald-50/90 text-emerald-950"
                  : darkMode
                    ? "bg-white/[0.06] text-slate-200"
                    : "bg-black/[0.04] text-stone-700"
              }`}
            >
              <div className="flex items-start gap-2">
                <Info aria-hidden="true" className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${modeTheme.mutedText}`} />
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
                      playClickSound?.();
                      onOpenLegalPage("privacy");
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border-0 text-[11px] font-bold transition-all cursor-pointer ${
                      darkMode
                        ? "bg-white/10 text-white hover:bg-white/15"
                        : "bg-white text-stone-800 hover:bg-stone-100 shadow-xs"
                    } ${focusRingCls}`}
                  >
                    <Shield aria-hidden="true" className="w-3 h-3 shrink-0" />
                    <span>{t("viewPrivacyPolicyLink")}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="px-3 py-1.5 flex items-center justify-between text-[11px] font-medium">
          <span className={modeTheme.mutedText}>{t("versionLabel")}</span>
          <span className={`font-mono font-bold tabular-nums ${modeTheme.titleText}`}>
            v{appVersion}
          </span>
        </div>
      </div>

      {/* Scoped Game Reset vs Multi-Game Account Deletion */}
      <div className="flex flex-col gap-2">
        {confirmingGameReset ? (
          <div
            className={`p-3 rounded-2xl flex flex-col gap-2 ${
              darkMode
                ? "bg-amber-950/35 text-amber-200"
                : "bg-amber-50 text-amber-900"
            }`}
          >
            <p className="text-xs font-semibold leading-snug m-0">
              {t("mo_reset_game_confirm", { game: resolvedGameName })}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  playClickSound?.();
                  setConfirmingGameReset(false);
                }}
                className={`py-2 px-3 rounded-xl border-0 text-xs font-bold cursor-pointer ${modeTheme.gotItButton} ${focusRingCls}`}
              >
                {t("cancel")}
              </button>
              <button
                type="button"
                id="mo-confirm-scoped-reset-btn"
                onClick={() => {
                  playClickSound?.();
                  setConfirmingGameReset(false);
                  onResetGameProgress();
                }}
                className={`py-2 px-3 rounded-xl border-0 text-xs font-black uppercase tracking-wider cursor-pointer ${
                  darkMode
                    ? "bg-amber-500 text-zinc-950 hover:bg-amber-400"
                    : "bg-amber-600 text-white hover:bg-amber-700"
                } ${focusRingCls}`}
              >
                {t("mo_reset_game_btn", { game: resolvedGameName })}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            id="mo-scoped-reset-btn"
            onClick={() => {
              playClickSound?.();
              setConfirmingAccountDelete(false);
              setConfirmingGameReset(true);
            }}
            className={`w-full py-2.5 px-4 rounded-xl border-0 text-xs sm:text-sm font-semibold flex items-center justify-between cursor-pointer transition-all active:scale-[0.98] ${
              darkMode
                ? "bg-white/[0.06] hover:bg-white/[0.1] text-slate-200"
                : "bg-stone-100 hover:bg-stone-200 text-stone-800"
            } ${focusRingCls}`}
          >
            <span className="inline-flex items-center gap-2 truncate">
              <RotateCcw className="w-4 h-4 shrink-0 opacity-75" />
              <span className="truncate">{t("mo_reset_game_progress", { game: resolvedGameName })}</span>
            </span>
            <ChevronRight className="w-4 h-4 shrink-0 opacity-60" />
          </button>
        )}

        {confirmingAccountDelete ? (
          <div
            role="alert"
            className={`p-3.5 rounded-2xl flex flex-col gap-2.5 ${
              darkMode
                ? "bg-rose-950/60 text-rose-100 border border-rose-500/35"
                : "bg-rose-50 text-rose-950 border border-rose-200"
            }`}
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1">
                <span className="text-xs font-black uppercase tracking-wide">
                  {t("deleteAccountTitle")}
                </span>
                <p className="text-[11px] leading-relaxed m-0 opacity-90">
                  {t("mo_delete_account_all_confirm")}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => {
                  playClickSound?.();
                  setConfirmingAccountDelete(false);
                }}
                className={`py-2 px-3 rounded-xl border-0 text-xs font-bold cursor-pointer ${modeTheme.gotItButton} ${focusRingCls}`}
              >
                {t("cancel")}
              </button>
              <button
                type="button"
                id="mo-confirm-delete-account-btn"
                disabled={isDeletingAccount}
                onClick={() => {
                  playClickSound?.();
                  void handleConfirmDeleteAccount();
                }}
                className={`py-2 px-3 rounded-xl border-0 text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-60 ${
                  darkMode
                    ? "bg-rose-600 hover:bg-rose-500 text-white"
                    : "bg-rose-600 hover:bg-rose-700 text-white"
                } ${focusRingCls}`}
              >
                {isDeletingAccount ? "..." : t("deleteAccountConfirm")}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            id="mo-delete-account-all-games-btn"
            onClick={() => {
              playClickSound?.();
              setConfirmingGameReset(false);
              setConfirmingAccountDelete(true);
            }}
            className={`w-full py-2.5 px-4 rounded-xl border-0 text-xs sm:text-sm font-bold flex items-center justify-between cursor-pointer transition-all active:scale-[0.98] ${
              darkMode
                ? "bg-rose-950/50 hover:bg-rose-950/80 text-rose-300"
                : "bg-rose-50 hover:bg-rose-100 text-rose-700"
            } ${focusRingCls}`}
          >
            <span className="inline-flex items-center gap-2 truncate">
              <Trash2 className="w-4 h-4 shrink-0" />
              <span className="truncate">{t("mo_delete_account_all_games")}</span>
            </span>
            <ChevronRight className="w-4 h-4 shrink-0 opacity-65" />
          </button>
        )}
      </div>
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <MoModal
      isOpen={isOpen}
      onClose={onClose}
      variant="bottom-sheet"
      dialogRef={sheetRef}
      id="mo-account-legal-sheet"
      ariaLabel={t("mo_account_legal")}
      maxWidthClass="max-w-[440px]"
      surfaceClassName={modeTheme.modalSurface}
      boxShadow={modeTheme.modalShadow}
    >
      {content}
    </MoModal>
  );
};
