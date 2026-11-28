import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Clock,
  Copy,
  Crown,
  Share2,
  UserPlus,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import { useTranslation } from "../../i18n/useTranslation";
import { getGameTheme } from "../../utils/gameThemeRegistry";
import { playModalCue, triggerMemoryHaptic } from "./memoryAudio";
import type {
  ClassicGridSize,
  FlashTileCount,
  MemoryMode,
  MemoryRoomConfig,
  MemoryRoomStandingEntry,
} from "./memoryTypes";
import { useTopmostModalKeyboardLayer } from "../../utils/keyboardControls";
import { MoModal } from "../../core/ui/MoModal";

export interface MemoryMultiplayerModalProps {
  isOpen: boolean;
  modalMode: "inroom" | "results";
  isOnline?: boolean;
  darkMode: boolean;
  soundEffects: boolean;
  vibrations: boolean;
  playerName: string;
  activeRoom?: MemoryRoomConfig | null;
  standings?: MemoryRoomStandingEntry[];
  resultsState?: {
    roomCode: string;
    mode: MemoryMode;
    gridSize: ClassicGridSize | FlashTileCount;
    standings: MemoryRoomStandingEntry[];
    isLoading?: boolean;
    currentUserCompleted?: boolean;
  } | null;
  multiplayerPlayers?: Array<{ id: string; name: string; status?: string }>;
  getInviteCooldownState?: (playerId: string) => {
    disabled?: boolean;
    secondsLeft?: number;
    isJoined?: boolean;
    isPendingSent?: boolean;
    isDeclined?: boolean;
    isLeft?: boolean;
    remainingSeconds?: number;
    joinedAt?: number;
  };
  onClose: () => void;
  onInvitePlayer?: (playerId: string, room: MemoryRoomConfig) => Promise<void> | void;
  onShareRoomLink?: (room: MemoryRoomConfig) => void;
  onPlayFromResults?: (roomCode: string) => void;
  onSwitchRoomLobby?: () => void;
}

/**
 * Lightweight Memory Sync Room Standings & In-Room Share/Invite modal.
 * Room Creation & Joining use the unified shared MultiplayerForkModal / CreateChallengeModal / JoinRoomModal.
 */
export const MemoryMultiplayerModal: React.FC<MemoryMultiplayerModalProps> = ({
  isOpen,
  modalMode,
  isOnline = true,
  darkMode,
  soundEffects,
  vibrations,
  playerName,
  activeRoom = null,
  standings = [],
  resultsState = null,
  multiplayerPlayers = [],
  getInviteCooldownState,
  onClose,
  onInvitePlayer,
  onShareRoomLink,
  onPlayFromResults,
  onSwitchRoomLobby,
}) => {
  const { t } = useTranslation();
  const memoryModeTheme = darkMode
    ? getGameTheme("memory").dark
    : getGameTheme("memory").light;
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const [copiedFlag, setCopiedFlag] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen) {
      setCopiedFlag(false);
    }
  }, [isOpen]);

  useTopmostModalKeyboardLayer(isOpen, {
    id: "memory-multiplayer-modal",
    priority: 46,
    containerRef: dialogRef,
    onEscape: () => {
      playModalCue(false, soundEffects);
      onClose();
    },
    onBackspace: () => {
      playModalCue(false, soundEffects);
      onClose();
    },
  });

  const effectiveStandings = useMemo(() => {
    if (modalMode === "results" && resultsState) {
      return resultsState.standings;
    }
    return standings;
  }, [modalMode, resultsState, standings]);

  const surfaceCls = darkMode
    ? "bg-[#1C1829] text-slate-100 shadow-[0_18px_48px_rgba(0,0,0,0.62)]"
    : "bg-[#FDFCFE] text-[#241B35] shadow-[0_18px_48px_rgba(30,27,75,0.16)]";

  const mutedTextCls = darkMode ? "text-slate-400" : "text-[#6B5B8A]";

  const handleCopyCodeOrLink = async (code: string) => {
    triggerMemoryHaptic("flip", vibrations);
    const origin =
      typeof window !== "undefined" && window.location.origin.startsWith("http")
        ? window.location.origin
        : "https://sudokusync.com";
    const shareUrl = `${origin}/?room=${code}&game=memory&sender=${encodeURIComponent(playerName)}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedFlag(true);
      setTimeout(() => setCopiedFlag(false), 1800);
    } catch {
      // Fallback ignored on restricted webviews
    }
  };

  const renderStandingsList = (rows: MemoryRoomStandingEntry[], isLoadingFlag?: boolean) => (
    <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
      {isLoadingFlag ? (
        <div className={`p-4 rounded-2xl text-center text-xs font-semibold ${mutedTextCls}`}>
          Loading room standings...
        </div>
      ) : rows.length === 0 ? (
        <div className={`p-4 rounded-2xl text-center text-xs font-semibold ${mutedTextCls}`}>
          Waiting for players to submit results...
        </div>
      ) : (
        rows.map((row, idx) => (
          <div
            key={row.id}
            className={`px-3 py-2.5 rounded-2xl flex items-center justify-between gap-2 ${
              row.isSelf
                ? darkMode
                  ? "bg-[#2C2446] ring-1 ring-[#A78BFA]/45"
                  : "bg-[#EFEAFF] ring-1 ring-[#7C3AED]/30"
                : darkMode
                  ? "bg-[#252038]"
                  : "bg-[#F6F3FD]"
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`w-6 h-6 rounded-full text-[11px] font-black flex items-center justify-center shrink-0 ${
                  idx === 0 && row.completed
                    ? darkMode
                      ? "bg-amber-400/20 text-amber-300"
                      : "bg-amber-100 text-amber-800"
                    : darkMode
                      ? "bg-white/10 text-slate-300"
                      : "bg-white text-[#5B21B6]"
                }`}
              >
                {idx === 0 && row.completed ? <Crown className="w-3.5 h-3.5" /> : idx + 1}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold truncate">
                  {row.name}
                  {row.isSelf ? " (You)" : ""}
                </p>
                <p className={`text-[10px] font-semibold tabular-nums ${mutedTextCls}`}>
                  {row.completed
                    ? `${row.moves}m · ${row.accuracyPct}% · ${row.elapsedSeconds}s`
                    : row.left
                      ? t("leftStatus", { seconds: "" }).replace(/\(\s*s?\)/i, "").trim() || "Left"
                      : "Playing..."}
                </p>
              </div>
            </div>
            <span className="font-black text-sm tabular-nums shrink-0">
              {row.completed ? (
                row.score.toLocaleString()
              ) : (
                <Clock className="w-4 h-4 opacity-50" />
              )}
            </span>
          </div>
        ))
      )}
    </div>
  );

  return (
    <MoModal
      isOpen={isOpen}
      onClose={() => {
        playModalCue(false, soundEffects);
        onClose();
      }}
      variant="center"
      dialogRef={dialogRef}
      id="memory-multiplayer-modal"
      ariaLabel="Memory Sync Multiplayer"
      maxWidthClass="max-w-md"
      backdropClassName="bg-black/45 backdrop-blur-[2px]"
      surfaceClassName={surfaceCls}
    >
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div>
            <p
              className={`text-[10px] font-bold uppercase tracking-[0.2em] ${
                darkMode ? "text-[#A78BFA]" : "text-[#7C3AED]"
              }`}
            >
              MEMORY SYNC
            </p>
            <h2 className="text-lg font-black tracking-tight">
              {modalMode === "results"
                ? `Room ${resultsState?.roomCode || ""} Standings`
                : "Multiplayer Room"}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close Multiplayer Modal"
            onClick={() => {
              playModalCue(false, soundEffects);
              onClose();
            }}
            className={`w-9 h-9 rounded-full border-0 flex items-center justify-center cursor-pointer ${
              darkMode ? "bg-white/10 text-slate-200" : "bg-[#EFEAFF] text-[#5B21B6]"
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* RESULTS VIEW */}
        {modalMode === "results" && resultsState && (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase ${
                  darkMode ? "bg-[#26203A] text-[#C4B5FD]" : "bg-[#EFEAFF] text-[#6D28D9]"
                }`}
              >
                {resultsState.mode} ·{" "}
                {resultsState.mode === "flash"
                  ? `${resultsState.gridSize} Tiles`
                  : String(resultsState.gridSize).replace("x", "×")}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyCodeOrLink(resultsState.roomCode)}
                className={`px-2.5 py-1 rounded-full border-0 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                  darkMode ? "bg-white/10 text-slate-200" : "bg-[#F3EEFF] text-[#5B21B6]"
                }`}
              >
                <Copy className="w-3 h-3" />
                <span>{copiedFlag ? "Copied" : `ROOM · ${resultsState.roomCode}`}</span>
              </button>
            </div>

            {renderStandingsList(effectiveStandings, resultsState.isLoading)}

            {onPlayFromResults && !resultsState.currentUserCompleted && (
              <button
                type="button"
                onClick={() => onPlayFromResults(resultsState.roomCode)}
                className={`w-full py-3.5 rounded-2xl border-0 font-black text-xs uppercase tracking-wider cursor-pointer ${
                  darkMode ? "bg-[#A78BFA] text-[#13111C]" : "bg-[#7C3AED] text-white"
                }`}
              >
                PLAY THIS ROOM
              </button>
            )}
          </div>
        )}

        {/* IN-ROOM INVITE & LIVE STANDINGS VIEW */}
        {modalMode === "inroom" && activeRoom && (
          <div className="flex flex-col gap-4">
            {!isOnline && (
              <div
                role="status"
                className={`w-full py-2.5 px-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 select-none ${memoryModeTheme.offlineBanner}`}
              >
                <WifiOff
                  className={`w-4 h-4 stroke-[2.2] shrink-0 ${memoryModeTheme.offlineIconText}`}
                />
                <span>{t("noInternetConnection") || "No internet connection"}</span>
              </div>
            )}

            <div
              className={`p-3.5 rounded-2xl flex items-center justify-between gap-2 ${
                darkMode ? "bg-[#252038]" : "bg-[#F3EEFF]"
              }`}
            >
              <div>
                <span className={`text-[10px] font-bold uppercase tracking-widest block ${mutedTextCls}`}>
                  ROOM CODE
                </span>
                <span className="font-mono font-black text-xl tracking-[0.18em] tabular-nums">
                  {activeRoom.roomCode}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleCopyCodeOrLink(activeRoom.roomCode)}
                  className={`px-3 py-2 rounded-xl border-0 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                    darkMode
                      ? "bg-[#31294B] text-[#DDD6FE] hover:bg-[#3A3158]"
                      : "bg-white text-[#5B21B6] shadow-xs"
                  }`}
                >
                  {copiedFlag ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedFlag ? "Copied" : "Copy Link"}</span>
                </button>
                {onShareRoomLink && (
                  <button
                    type="button"
                    aria-label="Share Room Link"
                    disabled={!isOnline}
                    onClick={() => {
                      if (!isOnline) return;
                      onShareRoomLink(activeRoom);
                    }}
                    className={`w-9 h-9 rounded-xl border-0 flex items-center justify-center transition-opacity ${
                      !isOnline
                        ? "opacity-45 cursor-not-allowed"
                        : "cursor-pointer"
                    } ${
                      darkMode
                        ? "bg-[#31294B] text-[#DDD6FE]"
                        : "bg-white text-[#5B21B6] shadow-xs"
                    }`}
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 text-[11px] font-bold">
              <span
                className={`px-2.5 py-1 rounded-full uppercase ${
                  darkMode ? "bg-[#26203A] text-[#C4B5FD]" : "bg-[#EFEAFF] text-[#6D28D9]"
                }`}
              >
                {activeRoom.mode} ·{" "}
                {activeRoom.mode === "flash"
                  ? `${activeRoom.tileCount || activeRoom.gridSize} Tiles`
                  : String(activeRoom.gridSize).replace("x", "×")}
              </span>
              <span
                className={`px-2.5 py-1 rounded-full ${
                  darkMode ? "bg-[#26203A] text-slate-300" : "bg-[#F5F2FC] text-[#5B21B6]"
                }`}
              >
                {activeRoom.initialWavePeek ? "Wave Peek ON" : "No Peek (Fair)"}
              </span>
            </div>

            {onInvitePlayer && multiplayerPlayers.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${mutedTextCls}`}>
                  Invite Players
                </span>
                <div className="max-h-36 overflow-y-auto flex flex-col gap-1.5 pr-1">
                  {multiplayerPlayers.slice(0, 12).map((player) => {
                    const cd = getInviteCooldownState?.(player.id);
                    const isJoined = Boolean(cd?.isJoined);
                    const isLeft = !isJoined && Boolean(cd?.isLeft);
                    const isPendingSent =
                      !isJoined &&
                      !isLeft &&
                      Boolean(cd?.isPendingSent || (cd?.disabled && cd?.secondsLeft));
                    const isDeclined = !isJoined && !isLeft && !isPendingSent && Boolean(cd?.isDeclined);
                    const secs = cd?.remainingSeconds ?? cd?.secondsLeft ?? 0;

                    return (
                      <div
                        key={player.id}
                        className={`px-3 py-2 rounded-2xl flex items-center justify-between gap-2 ${
                          darkMode ? "bg-[#252038]" : "bg-[#F6F3FD]"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              player.status === "online" ? "bg-emerald-400" : "bg-stone-400/50"
                            }`}
                          />
                          <span className="text-xs font-bold truncate">{player.name}</span>
                        </div>
                        {isJoined ? (
                          <span
                            className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-xl inline-flex items-center gap-1 shrink-0 ${
                              darkMode
                                ? "bg-emerald-950/90 text-emerald-200 ring-1 ring-emerald-400/35"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            <Check className="w-3 h-3 stroke-[3]" />
                            {t("joinedStatus")}
                          </span>
                        ) : isLeft ? (
                          <span
                            className={`text-[9.5px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-xl shrink-0 ${
                              darkMode
                                ? "bg-[#31294B] text-slate-300"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {t("leftStatus", { seconds: secs })}
                          </span>
                        ) : isPendingSent ? (
                          <span
                            className={`text-[9.5px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-xl shrink-0 ${
                              darkMode
                                ? "bg-[#451a03] text-[#fef08a]"
                                : "bg-[#FFF99D] text-[#854D0E]"
                            }`}
                          >
                            {t("sentStatus", { seconds: secs })}
                          </span>
                        ) : isDeclined ? (
                          <span
                            className={`text-[9.5px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded-xl shrink-0 ${
                              darkMode
                                ? "bg-[#4c0519] text-[#fecdd3]"
                                : "bg-[#FFE4E6] text-[#9D174D]"
                            }`}
                          >
                            {t("declinedStatus", { seconds: secs })}
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!isOnline}
                            onClick={() => {
                              if (!isOnline) return;
                              void onInvitePlayer(player.id, activeRoom);
                            }}
                            className={`px-2.5 py-1 rounded-xl border-0 text-[11px] font-extrabold inline-flex items-center gap-1 disabled:opacity-50 shrink-0 ${
                              !isOnline
                                ? "cursor-not-allowed"
                                : "cursor-pointer active:scale-95 transition-transform"
                            } ${
                              darkMode
                                ? "bg-[#A78BFA] text-[#13111C] hover:bg-[#B8A2FF]"
                                : "bg-[#7C3AED] text-white hover:bg-[#6D28D9]"
                            }`}
                          >
                            <UserPlus className="w-3 h-3" />
                            <span>{t("inviteAction")}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <span className={`text-[11px] font-bold uppercase tracking-wider ${mutedTextCls}`}>
                Room Standings
              </span>
              {renderStandingsList(effectiveStandings)}
            </div>

            {onSwitchRoomLobby && (
              <button
                type="button"
                onClick={onSwitchRoomLobby}
                className={`w-full py-2.5 rounded-2xl border-0 text-xs font-extrabold uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                  darkMode ? "bg-[#252038] text-[#DDD6FE]" : "bg-[#EFEAFF] text-[#5B21B6]"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Switch Room / Lobby</span>
              </button>
            )}
          </div>
        )}
      </div>
    </MoModal>
  );
};
