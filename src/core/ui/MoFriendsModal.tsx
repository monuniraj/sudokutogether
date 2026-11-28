import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Check,
  Ghost,
  Plus,
  UserMinus,
  UserPlus,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import { useFriendPresence } from "../../hooks/useFriendPresence";
import { useTranslation } from "../../i18n/useTranslation";
import { formatActiveStatus } from "../../utils/formatTimestamp";
import { getGameTheme, type MoLogicGameId } from "../../utils/gameThemeRegistry";
import {
  getFocusableElements,
  handleRovingMenuArrowKey,
  isEditableEventTarget,
  useTopmostModalKeyboardLayer,
} from "../../utils/keyboardControls";
import { isGenericDisplayName } from "../../utils/storageEngine";

export function formatDeterministicGuestName(playerId?: string | null): string {
  const raw = String(playerId || "").trim();
  const guestMatch = raw.match(/GUEST_(\d{4})/i);
  if (guestMatch) return `Guest_${guestMatch[1]}`;
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash * 31 + raw.charCodeAt(i)) % 9000;
  }
  const suffix = String(1000 + Math.abs(hash)).slice(-4);
  return `Guest_${suffix}`;
}

export function resolveSafePlayerDisplayName(
  rawName?: string | null,
  playerId?: string | null
): string {
  const trimmed = (rawName || "").trim();
  if (trimmed && !isGenericDisplayName(trimmed)) {
    return trimmed;
  }
  return formatDeterministicGuestName(playerId);
}

export interface MoFriendRecord {
  id: string;
  authUid?: string;
  name: string;
  isFriend?: boolean;
  status?: "online" | "offline" | string;
  inviteStatus?: "idle" | "sent" | "joined" | "declined";
  inviteSentTimestamp?: number;
  lastActive?: any;
  lastPlayedAt?: number;
}

export interface MoFriendsModalProps {
  isOpen: boolean;
  gameId: MoLogicGameId;
  darkMode: boolean;
  players: MoFriendRecord[];
  currentUserId?: string;
  requestedFriendIds?: string[];
  isGhostMode?: boolean;
  isOnline?: boolean;
  onAddFriend: (player: MoFriendRecord) => void;
  onRemoveFriend: (playerId: string, playerName?: string) => void;
  onInviteFriend?: (playerId: string) => void;
  getInviteCooldownState?: (playerId: string) => {
    disabled?: boolean;
    secondsLeft?: number;
  };
  onClose: () => void;
  playClickSound?: () => void;
}

const GAME_WORDMARK_LABELS: Record<
  MoLogicGameId,
  { primary: string; accent: string; accentLightCls: string; accentDarkCls: string }
> = {
  sudoku: {
    primary: "SUDOKU",
    accent: "SYNC",
    accentLightCls: "text-[#059669]",
    accentDarkCls: "text-[#34D399]",
  },
  blocks: {
    primary: "BLOCK",
    accent: "SYNC",
    accentLightCls: "text-[#2B8CEE]",
    accentDarkCls: "text-[#38BDF8]",
  },
  memory: {
    primary: "MEMORY",
    accent: "SYNC",
    accentLightCls: "text-[#7C3AED]",
    accentDarkCls: "text-[#A78BFA]",
  },
};

export const MoFriendsModal: React.FC<MoFriendsModalProps> = ({
  isOpen,
  gameId,
  darkMode,
  players,
  currentUserId,
  requestedFriendIds = [],
  isGhostMode,
  isOnline = true,
  onAddFriend,
  onRemoveFriend,
  onInviteFriend,
  getInviteCooldownState,
  onClose,
  playClickSound,
}) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<"recent" | "friends">("recent");
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const gameTheme = getGameTheme(gameId);
  const modeTheme = darkMode ? gameTheme.dark : gameTheme.light;
  const wordmark = GAME_WORDMARK_LABELS[gameId] ?? GAME_WORDMARK_LABELS.sudoku;

  const sanitizedPlayers = useMemo(() => {
    return (players || [])
      .filter((p) => {
        if (!p || !p.id) return false;
        if (currentUserId && (p.id === currentUserId || p.authUid === currentUserId)) {
          return false;
        }
        if (p.id === "GUEST_ANON" || p.id === "me") return false;
        return true;
      })
      .map((p) => ({
        ...p,
        name: resolveSafePlayerDisplayName(p.name, p.authUid || p.id),
      }));
  }, [players, currentUserId]);

  const playerIds = useMemo(
    () => sanitizedPlayers.map((p) => p.id),
    [sanitizedPlayers]
  );

  const {
    isIncognito,
    getFriendStatus,
    getFriendLastActive,
  } = useFriendPresence(currentUserId, playerIds);

  const effectiveGhostMode = isGhostMode ?? isIncognito;

  useEffect(() => {
    if (!isOpen) {
      setActiveTab("recent");
    }
  }, [isOpen]);

  useTopmostModalKeyboardLayer(isOpen, {
    id: "mo-friends-modal",
    priority: 44,
    containerRef: dialogRef,
    restoreFocus: true,
    trapFocus: true,
    onEscape: () => {
      playClickSound?.();
      onCloseRef.current();
      return true;
    },
    onBackspace: () => {
      playClickSound?.();
      onCloseRef.current();
      return true;
    },
    onKeyDown: (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isEditableEventTarget(e.target)) {
        return false;
      }
      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "Home" ||
        e.key === "End"
      ) {
        const focusables = getFocusableElements(dialogRef.current);
        return handleRovingMenuArrowKey(e, focusables, "vertical");
      }
      return false;
    },
  });

  const sortedRecentPlayers = useMemo(() => {
    return [...sanitizedPlayers].sort((a, b) => {
      const statusA = getFriendStatus(
        a.id,
        a.status === "online" ? "online" : "offline",
        a.lastActive ?? a.lastPlayedAt,
        a.authUid
      );
      const statusB = getFriendStatus(
        b.id,
        b.status === "online" ? "online" : "offline",
        b.lastActive ?? b.lastPlayedAt,
        b.authUid
      );
      if (statusA !== statusB) return statusA === "online" ? -1 : 1;
      if ((a.lastPlayedAt || 0) !== (b.lastPlayedAt || 0)) {
        return (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0);
      }
      return (a.name || "").localeCompare(b.name || "");
    });
  }, [sanitizedPlayers, getFriendStatus]);

  const sortedFriends = useMemo(
    () => sortedRecentPlayers.filter((p) => Boolean(p.isFriend)),
    [sortedRecentPlayers]
  );

  if (!isOpen) return null;

  const visibleList = activeTab === "friends" ? sortedFriends : sortedRecentPlayers;

  const tabContainerCls =
    gameId === "memory"
      ? darkMode
        ? "bg-[#252038]"
        : "bg-[#EFEAFF]"
      : gameId === "blocks"
        ? darkMode
          ? "bg-[#1B242E]"
          : "bg-[#E6F1F8]"
        : darkMode
          ? "bg-zinc-900"
          : "bg-stone-200/70";

  const activeTabBtnCls =
    gameId === "memory"
      ? darkMode
        ? "bg-[#342B50] text-slate-100 shadow-xs"
        : "bg-white text-[#5B21B6] shadow-xs"
      : gameId === "blocks"
        ? darkMode
          ? "bg-[#243242] text-slate-100 shadow-xs"
          : "bg-white text-[#1E3A5F] shadow-xs"
        : darkMode
          ? "bg-zinc-800 text-stone-100 shadow-xs"
          : "bg-white text-stone-900 shadow-xs";

  const rowSurfaceCls =
    gameId === "memory"
      ? darkMode
        ? "bg-[#252038]/90 text-slate-100"
        : "bg-white/95 text-[#241B35] shadow-[0_2px_10px_rgba(124,58,237,0.05)]"
      : gameId === "blocks"
        ? darkMode
          ? "bg-[#1B242E] text-slate-100"
          : "bg-white text-[#1E293B] shadow-[0_2px_10px_rgba(15,23,42,0.04)]"
        : darkMode
          ? "bg-zinc-900/80 text-stone-100"
          : "bg-white text-stone-850 shadow-[0_2px_10px_rgba(15,23,42,0.04)]";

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

  return (
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 pt-[calc(80px+env(safe-area-inset-top,0px))] pb-[max(16px,env(safe-area-inset-bottom,0px))]">
      <div
        className="absolute inset-0 cursor-pointer"
        onClick={() => {
          playClickSound?.();
          onCloseRef.current();
        }}
      />
      <div
        ref={dialogRef}
        id="mo-friends-modal"
        role="dialog"
        aria-modal="true"
        aria-label={t("friendsTabTitle")}
        data-block-sync-dialog={gameId === "blocks" ? "true" : undefined}
        className={`relative z-10 w-full max-w-[420px] max-h-[calc(100dvh-108px-env(safe-area-inset-top,0px)-env(safe-area-inset-bottom,0px))] rounded-3xl p-5 flex flex-col gap-4 select-none overflow-hidden ${modeTheme.modalSurface}`}
        style={{ boxShadow: modeTheme.modalShadow }}
      >
        {/* Symmetric Header */}
        <div className="grid grid-cols-[36px_1fr_auto] items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label={t("backAction")}
            onClick={() => {
              playClickSound?.();
              onCloseRef.current();
            }}
            className={`${modeTheme.closeButton} w-9 h-9 flex items-center justify-center shrink-0 ${focusRingCls}`}
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0 flex flex-col items-center text-center">
            <span
              className={`text-[10px] font-sans font-black tracking-[0.18em] uppercase ${modeTheme.eyebrowText}`}
            >
              MO LOGIC · {wordmark.primary}{" "}
              <span
                className={
                  darkMode ? wordmark.accentDarkCls : wordmark.accentLightCls
                }
              >
                {wordmark.accent}
              </span>
            </span>
            <h2
              className={`text-lg font-sans font-black tracking-tight leading-tight mt-0.5 flex items-center justify-center gap-1.5 max-w-full ${modeTheme.titleText}`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span className="truncate">{t("friendsTabTitle")}</span>
            </h2>
          </div>

          <div className="flex items-center justify-end gap-1.5 shrink-0">
            {effectiveGhostMode && (
              <span
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  darkMode
                    ? "bg-purple-950/60 text-purple-200"
                    : "bg-purple-100 text-purple-800"
                }`}
                title={t("incognitoMode")}
              >
                <Ghost className="w-3 h-3 shrink-0" />
                <span>{t("mo_ghost_pill")}</span>
              </span>
            )}
            <button
              type="button"
              aria-label={t("closeTooltip")}
              onClick={() => {
                playClickSound?.();
                onCloseRef.current();
              }}
              className={`${modeTheme.closeButton} w-9 h-9 flex items-center justify-center shrink-0 ${focusRingCls}`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Offline Notice */}
        {!isOnline && (
          <div
            role="status"
            className={`w-full py-2 px-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 shrink-0 ${modeTheme.offlineBanner}`}
          >
            <WifiOff
              className={`w-4 h-4 shrink-0 ${modeTheme.offlineIconText}`}
            />
            <span>{t("noInternetConnection") || "No internet connection"}</span>
          </div>
        )}

        {/* Segmented Control: RECENT / FRIENDS */}
        <div className={`grid grid-cols-2 gap-1 p-1 rounded-2xl shrink-0 ${tabContainerCls}`}>
          <button
            type="button"
            id="mo-friends-tab-recent"
            onClick={() => {
              playClickSound?.();
              setActiveTab("recent");
            }}
            className={`py-2 px-3 rounded-xl border-0 text-[11px] font-sans font-black uppercase tracking-wider cursor-pointer transition-all truncate ${focusRingCls} ${
              activeTab === "recent"
                ? activeTabBtnCls
                : `bg-transparent ${modeTheme.mutedText}`
            }`}
          >
            {t("recentTab", { count: sortedRecentPlayers.length })}
          </button>
          <button
            type="button"
            id="mo-friends-tab-friends"
            onClick={() => {
              playClickSound?.();
              setActiveTab("friends");
            }}
            className={`py-2 px-3 rounded-xl border-0 text-[11px] font-sans font-black uppercase tracking-wider cursor-pointer transition-all truncate ${focusRingCls} ${
              activeTab === "friends"
                ? activeTabBtnCls
                : `bg-transparent ${modeTheme.mutedText}`
            }`}
          >
            {t("friendsTab", { count: sortedFriends.length })}
          </button>
        </div>

        {/* Scrollable Roster with Focus-Ring Safe Breathing Room */}
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2 p-1.5 -mx-1.5">
          {visibleList.length === 0 ? (
            <div
              className={`py-8 px-4 rounded-2xl text-center text-xs font-medium ${modeTheme.mutedText}`}
            >
              {activeTab === "friends"
                ? t("noFriendsAdded")
                : t("noRecentOpponents")}
            </div>
          ) : (
            visibleList.map((player) => {
              const effectiveStatus = getFriendStatus(
                player.id,
                player.status === "online" ? "online" : "offline",
                player.lastActive ?? player.lastPlayedAt,
                player.authUid
              );
              const isOnlinePlayer = effectiveStatus === "online";
              const statusLabel = isOnlinePlayer
                ? t("mo_active_now")
                : formatActiveStatus(
                    effectiveStatus,
                    getFriendLastActive(
                      player.id,
                      player.lastActive ?? player.lastPlayedAt,
                      player.authUid
                    )
                  );
              const isPendingRequest = requestedFriendIds.includes(player.id);
              const inviteCooldown = getInviteCooldownState?.(player.id);

              return (
                <div
                  key={player.id}
                  className={`px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-3 shrink-0 ${rowSurfaceCls}`}
                >
                  {/* Left Rail: Unified Vertical Axis (Status Dot + Name + Status Label) */}
                  <div className="flex items-center gap-2.5 min-w-0 flex-1 text-left">
                    <span
                      aria-hidden="true"
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        isOnlinePlayer
                          ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                          : darkMode
                            ? "bg-zinc-700"
                            : "bg-stone-300"
                      }`}
                    />
                    <div className="min-w-0 flex flex-col">
                      <span className="font-sans font-bold text-xs sm:text-sm truncate leading-tight">
                        {player.name}
                      </span>
                      <span
                        className={`text-[10.5px] font-sans font-medium truncate leading-tight mt-0.5 ${
                          isOnlinePlayer
                            ? darkMode
                              ? "text-emerald-400"
                              : "text-emerald-700"
                            : modeTheme.mutedText
                        }`}
                      >
                        {statusLabel}
                      </span>
                    </div>
                  </div>

                  {/* Right Rail: Aligned Action Badges & Buttons */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onInviteFriend && (
                      <button
                        type="button"
                        disabled={!isOnline || Boolean(inviteCooldown?.disabled)}
                        onClick={() => {
                          if (!isOnline) return;
                          playClickSound?.();
                          onInviteFriend(player.id);
                        }}
                        className={`px-2.5 py-1.5 rounded-xl border-0 text-[10.5px] font-sans font-black uppercase tracking-wider inline-flex items-center gap-1 transition-all active:scale-95 ${focusRingCls} ${
                          !isOnline || inviteCooldown?.disabled
                            ? "opacity-45 cursor-not-allowed"
                            : "cursor-pointer"
                        } ${modeTheme.primaryButton}`}
                      >
                        <UserPlus className="w-3 h-3 shrink-0" />
                        <span>
                          {inviteCooldown?.disabled && inviteCooldown.secondsLeft
                            ? `${inviteCooldown.secondsLeft}s`
                            : t("inviteAction")}
                        </span>
                      </button>
                    )}

                    {activeTab === "recent" ? (
                      player.isFriend ? (
                        <span
                          aria-label={t("friendBadge")}
                          title={t("friendBadge")}
                          className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                            darkMode
                              ? "bg-emerald-950/70 text-emerald-300"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isPendingRequest}
                          aria-label={t("addFriend")}
                          title={t("addFriend")}
                          onClick={() => {
                            if (isPendingRequest) return;
                            playClickSound?.();
                            onAddFriend(player);
                          }}
                          className={`w-7 h-7 rounded-full border-0 flex items-center justify-center shrink-0 transition-all active:scale-95 ${focusRingCls} ${
                            isPendingRequest
                              ? darkMode
                                ? "bg-white/5 text-slate-500 cursor-not-allowed"
                                : "bg-stone-100 text-stone-400 cursor-not-allowed"
                              : `${modeTheme.gotItButton} cursor-pointer`
                          }`}
                        >
                          {isPendingRequest ? (
                            <Check className="w-3.5 h-3.5 stroke-[2.4]" />
                          ) : (
                            <Plus className="w-4 h-4 stroke-[2.5]" />
                          )}
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          playClickSound?.();
                          onRemoveFriend(player.id, player.name);
                        }}
                        className={`px-2.5 py-1.5 rounded-xl border-0 text-[10.5px] font-sans font-bold inline-flex items-center gap-1 cursor-pointer transition-all active:scale-95 ${focusRingCls} ${
                          darkMode
                            ? "bg-rose-950/45 hover:bg-rose-950/75 text-rose-300"
                            : "bg-rose-50 hover:bg-rose-100 text-rose-600"
                        }`}
                      >
                        <UserMinus className="w-3 h-3 shrink-0" />
                        <span>{t("removeAction")}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
