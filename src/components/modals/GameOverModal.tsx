import React, { useState, useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Trophy,
  Award,
  Clock,
  XCircle,
  RotateCcw,
  Sparkles,
  Copy,
  Lock,
  Unlock,
  Plus,
  Check,
  Users,
  Share2,
  ArrowLeft,
  Play,
  Pin
} from "lucide-react";
import { useTranslation } from "../../i18n/useTranslation";
import { useFriendPresence } from "../../hooks/useFriendPresence";
import { formatActiveStatus } from "../../utils/formatTimestamp";
import { auth } from "../../firebase";
import { getActiveAuthUid, loadVault } from "../../utils/storageEngine";
import {
  getFocusableElements,
  handleNumericInputKeyDown,
  handleRovingMenuArrowKey,
  isEditableEventTarget,
  useTopmostModalKeyboardLayer,
} from "../../utils/keyboardControls";
import { ShareActionWrapper } from "../share/ShareActionWrapper";

export interface GameOverModalProps {
  isOpen: boolean;
  onClose: () => void;
  darkMode: boolean;
  difficulty: string;
  boardState: any;
  mistakeLimitEnabled: boolean;
  sessionSeconds: number;
  syncedLeaderboard: any[];
  userProfile: any;
  checkIsDisplayNameConfigured: () => boolean;
  getActiveDisplayName: () => string;
  isNewRecordAchieved: boolean;
  formatTimer: (seconds: number) => string;
  playClickSound: () => void;
  isMultiplayer?: boolean;
  completedGames?: any[];

  // Step 1 Actions
  onSameGameReplay: () => Promise<void>;
  onNewGameClick: () => void;

  // Step 2 Rematch & Room State
  endGameStep: 1 | 2;
  setEndGameStep: (step: 1 | 2) => void;
  rematchGameId: string;
  challengeSeed: number;
  isRoomLocked: boolean;
  setIsRoomLocked: (locked: boolean) => void;
  roomPin: string;
  setRoomPin: (pin: string) => void;
  updateRoomSettingsInFirestore: (settings: { isLocked: boolean; pin: string }) => void;
  copyToClipboard: (text: string) => void;
  showCopiedToast: (text: string) => void;
  onOfflineToast?: () => void;
  multiplayerPlayers: any[];
  getInviteCooldownState: (playerId: string) => any;
  handleToggleFriend: (playerId: string, playerName: string) => void;
  handleInviteFriend: (playerId: string) => void;
  handleReinviteAll: () => void;
  isInvitingAll: boolean;
  shareChallengeLink: (roomCode: string, msg: string) => Promise<void>;
  onStartRematchGame: () => void;

  // Standings Pagination & End-Game Share/Resume (Optional)
  onLoadMoreStandings?: () => void;
  hasMoreStandings?: boolean;
  isLoadingMoreStandings?: boolean;
  solutionGrid?: number[][];
  roomCode?: string;
  onEnsureRoomCreated?: () => Promise<string | null>;
  language?: string;
  onContinueSolving?: () => void;
  isOnline?: boolean;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isOpen,
  onClose,
  darkMode,
  difficulty,
  boardState,
  mistakeLimitEnabled,
  sessionSeconds,
  syncedLeaderboard,
  userProfile,
  checkIsDisplayNameConfigured,
  getActiveDisplayName,
  isNewRecordAchieved,
  formatTimer,
  playClickSound,
  onSameGameReplay,
  onNewGameClick,
  endGameStep,
  setEndGameStep,
  rematchGameId,
  challengeSeed,
  isRoomLocked,
  setIsRoomLocked,
  roomPin,
  setRoomPin,
  updateRoomSettingsInFirestore,
  copyToClipboard,
  showCopiedToast,
  onOfflineToast,
  multiplayerPlayers,
  getInviteCooldownState,
  handleToggleFriend,
  handleInviteFriend,
  handleReinviteAll,
  isInvitingAll,
  shareChallengeLink,
  onStartRematchGame,
  isMultiplayer,
  completedGames,
  onLoadMoreStandings,
  hasMoreStandings = false,
  isLoadingMoreStandings = false,
  solutionGrid,
  roomCode,
  onEnsureRoomCreated,
  language,
  onContinueSolving,
  isOnline: isOnlineProp = true,
}) => {
  const { t, language: hookLanguage } = useTranslation();
  const activeLang = language || hookLanguage || "en";
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  const setEndGameStepRef = useRef(setEndGameStep);
  onCloseRef.current = onClose;
  setEndGameStepRef.current = setEndGameStep;

  useTopmostModalKeyboardLayer(isOpen, {
    id: "game-over-modal",
    priority: 26,
    containerRef: dialogRef,
    restoreFocus: true,
    trapFocus: true,
    onEscape: () => {
      if (endGameStep === 2) {
        playClickSound();
        setEndGameStepRef.current(1);
        return true;
      }
      if (onCloseRef.current) {
        playClickSound();
        onCloseRef.current();
        return true;
      }
      return true;
    },
    onBackspace: () => {
      if (endGameStep === 2) {
        playClickSound();
        setEndGameStepRef.current(1);
        return true;
      }
      // Step 1: guard terminal Game Over against accidental dismissal on Backspace
      return true;
    },
    onKeyDown: (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isEditableEventTarget(e.target)) {
        return false;
      }
      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight" ||
        e.key === "Home" ||
        e.key === "End"
      ) {
        const focusables = getFocusableElements(dialogRef.current);
        if (handleRovingMenuArrowKey(e, focusables, "both")) {
          const nextEl = document.activeElement as HTMLElement | null;
          nextEl?.scrollIntoView({ block: "nearest", behavior: "smooth" });
          return true;
        }
      }
      return false;
    },
  });
  const [activeListTab, setActiveListTab] = useState<'recent' | 'friends'>('recent');
  const sanitizedPlayers = useMemo(() => {
    const myId: string | null = userProfile?.id || auth.currentUser?.uid || getActiveAuthUid() || loadVault("guest").profile?.id;

    return (multiplayerPlayers || []).filter((p: any) => {
      if (!p || !p.id) return false;
      if (myId && p.id === myId) return false;
      if (p.id === "GUEST_ANON" || p.id === "me") return false;
      return true;
    });
  }, [multiplayerPlayers, userProfile?.id]);

  const playerIds = sanitizedPlayers.map((p: any) => p.id);
  const effectiveUserId = userProfile?.id || auth.currentUser?.uid || getActiveAuthUid() || loadVault("guest").profile?.id;
  const { getFriendStatus, getFriendLastActive } = useFriendPresence(effectiveUserId, playerIds);

  const results = useMemo(() => {
    const didCurrentPlayerFail =
      mistakeLimitEnabled &&
      (boardState?.maxMistakesLimit === 0
        ? (boardState?.currentMistakesCount ?? 0) > 0
        : (boardState?.currentMistakesCount ?? 0) >= (boardState?.maxMistakesLimit ?? 3));

    const resultsMap = new Map<string, any>();

    const isConfigured = checkIsDisplayNameConfigured();
    const currentLocalName = (userProfile?.name && userProfile.name.trim()) || getActiveDisplayName();
    const isCurrentPlayerWon = Boolean(boardState?.isGameOver && !didCurrentPlayerFail);
    const isCurrentPlayerPending = !isCurrentPlayerWon && !didCurrentPlayerFail;

    const localMeId = auth.currentUser?.uid || userProfile?.id || "me";
    const localMe = {
      id: localMeId,
      name: currentLocalName,
      time: didCurrentPlayerFail ? 9999 : (isCurrentPlayerPending ? 9999 : sessionSeconds),
      elapsedTime: sessionSeconds,
      mistakes: boardState?.currentMistakesCount || 0,
      hints: boardState?.hintsCount || 0,
      hintsUsed: boardState?.hintsCount || 0,
      isWon: isCurrentPlayerWon,
      failed: didCurrentPlayerFail,
      isAbandoned: false,
      status: didCurrentPlayerFail ? "mistake_game_over" : (isCurrentPlayerWon ? "completed" : "solving"),
      isMe: true,
      isReal: true,
      isPending: isCurrentPlayerPending
    };
    resultsMap.set(localMe.id, localMe);

    const myAuthUid = auth.currentUser?.uid;
    (syncedLeaderboard || []).forEach((r: any) => {
      const uId = r.userId || r.uid || r.id;
      if (!uId) return;
      const isCurrentUser = Boolean(
        (myAuthUid && uId === myAuthUid) ||
        (userProfile?.id && uId === userProfile.id) ||
        (effectiveUserId && uId === effectiveUserId) ||
        (r.authUid && (r.authUid === myAuthUid || r.authUid === effectiveUserId)) ||
        (r.guestId && userProfile?.id && r.guestId === userProfile.id) ||
        uId === localMe.id
      );
      let aliasHintsFallback: number | undefined;
      if (isCurrentUser) {
        if (localMe.id !== uId) {
          const prev = resultsMap.get(localMe.id);
          if (prev?.hints !== undefined) aliasHintsFallback = Number(prev.hints);
          resultsMap.delete(localMe.id);
        }
        if (myAuthUid && myAuthUid !== uId) {
          const prev = resultsMap.get(myAuthUid);
          if (prev?.hints !== undefined && aliasHintsFallback === undefined) aliasHintsFallback = Number(prev.hints);
          resultsMap.delete(myAuthUid);
        }
        if (userProfile?.id && userProfile.id !== uId) {
          const prev = resultsMap.get(userProfile.id);
          if (prev?.hints !== undefined && aliasHintsFallback === undefined) aliasHintsFallback = Number(prev.hints);
          resultsMap.delete(userProfile.id);
        }
      }
      const existingEntry = resultsMap.get(uId);
      const playerMistakes = r.mistakes !== undefined
        ? Number(r.mistakes)
        : (existingEntry?.mistakes ?? (isCurrentUser ? (boardState?.currentMistakesCount ?? 0) : 0));
      const playerHints = r.hints !== undefined
        ? Number(r.hints)
        : (r.hintsUsed !== undefined
          ? Number(r.hintsUsed)
          : (existingEntry?.hints ?? (isCurrentUser ? (boardState?.hintsCount ?? aliasHintsFallback ?? 0) : 0)));

      const maxMistakeCap = boardState?.maxMistakesLimit ?? 3;
      const rawStatus = String(r.status || "").toLowerCase();
      const isExceededMistakes = Boolean(
        mistakeLimitEnabled && maxMistakeCap < 999 && (
          maxMistakeCap === 0 ? playerMistakes > 0 : playerMistakes >= maxMistakeCap
        )
      );
      const isMistakeFailed = Boolean(
        isExceededMistakes ||
        rawStatus === "mistake_game_over" ||
        rawStatus === "failed" ||
        (Boolean(r.failed) && rawStatus !== "abandoned" && rawStatus !== "left" && rawStatus !== "forfeited" && rawStatus !== "disconnected") ||
        (isCurrentUser && didCurrentPlayerFail)
      );
      const isAbandoned = !isMistakeFailed && Boolean(
        rawStatus === "abandoned" ||
        rawStatus === "left" ||
        rawStatus === "forfeited" ||
        rawStatus === "disconnected" ||
        Boolean(r.isAbandoned)
      );
      const isWon = !isMistakeFailed && !isAbandoned && (
        rawStatus === "won" ||
        rawStatus === "completed" ||
        rawStatus === "victory" ||
        Boolean(r.isWon) ||
        (isCurrentUser && isCurrentPlayerWon)
      );
      const isPending = !isWon && !isMistakeFailed && !isAbandoned;

      resultsMap.set(uId, {
        id: uId,
        name: isCurrentUser
          ? (r.playerName || r.name || r.displayName || currentLocalName)
          : (r.playerName || r.name || r.displayName || "Player"),
        time: isAbandoned || isMistakeFailed ? 99999 : !isWon ? 9999 : (isCurrentUser && Number(r.timeSec) === 0 ? localMe.time : Number(r.timeSec)),
        elapsedTime:
          Number(r.timeSec) > 0 && Number(r.timeSec) < 9999
            ? Number(r.timeSec)
            : Number(r.elapsedTime) || 0,
        mistakes: playerMistakes,
        hints: playerHints,
        hintsUsed: playerHints,
        isWon: isWon,
        failed: isMistakeFailed,
        isAbandoned: isAbandoned,
        status: isMistakeFailed ? "mistake_game_over" : (isAbandoned ? "left" : isWon ? "completed" : "solving"),
        isMe: isCurrentUser,
        isReal: true,
        isPending: isPending
      });
    });

    const getRankTier = (entry: any): number => {
      if (entry.isWon && !entry.failed && !entry.isAbandoned && !entry.isPending) return 0; // Won
      if (entry.isPending) return 1; // Solving...
      if (entry.failed) return 2; // Failed
      return 3; // Left
    };

    const list = Array.from(resultsMap.values());
    list.sort((a, b) => {
      const tierA = getRankTier(a);
      const tierB = getRankTier(b);
      if (tierA !== tierB) return tierA - tierB;
      if (tierA === 0) {
        if (a.time !== b.time) return a.time - b.time;
        if (a.mistakes !== b.mistakes) return a.mistakes - b.mistakes;
        if ((a.hints ?? 0) !== (b.hints ?? 0)) return (a.hints ?? 0) - (b.hints ?? 0);
        return (a.elapsedTime || 0) - (b.elapsedTime || 0);
      }
      if (a.mistakes !== b.mistakes) return a.mistakes - b.mistakes;
      return (a.hints ?? 0) - (b.hints ?? 0);
    });
    return list;
  }, [
    boardState,
    checkIsDisplayNameConfigured,
    getActiveDisplayName,
    mistakeLimitEnabled,
    sessionSeconds,
    syncedLeaderboard,
    userProfile
  ]);

  const isMultiplayerCompetitive = isMultiplayer ?? (challengeSeed !== undefined || results.length >= 2);
  const localLowerRankRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const myCardRef = useRef<HTMLDivElement | null>(null);
  const [stickyAnchor, setStickyAnchor] = useState<'none' | 'top' | 'bottom'>('none');

  const myPlayerIndex = useMemo(() => results.findIndex(p => p.isMe), [results]);
  const myPlayer = useMemo(() => (myPlayerIndex >= 0 ? results[myPlayerIndex] : null), [results, myPlayerIndex]);
  const myRankNum = myPlayerIndex >= 0 ? myPlayerIndex + 1 : null;
  const [visibleLimit, setVisibleLimit] = useState<number>(10);

  useEffect(() => {
    if (!isOpen || endGameStep !== 1) {
      setVisibleLimit(10);
    }
  }, [isOpen, endGameStep, roomCode]);

  const cappedTotalResults = Math.min(50, results.length);
  const effectiveVisibleLimit = Math.min(visibleLimit, 50);
  const visibleResults = useMemo(
    () => results.slice(0, effectiveVisibleLimit),
    [results, effectiveVisibleLimit]
  );
  const isMyPlayerOutsideSlice = Boolean(
    isMultiplayerCompetitive && myPlayer && myPlayerIndex >= visibleResults.length
  );

  const checkStickyAnchor = () => {
    const container = scrollContainerRef.current;
    if (!container || !isMultiplayerCompetitive) {
      setStickyAnchor('none');
      return;
    }

    if (isMyPlayerOutsideSlice) {
      // User rank is outside the currently visible slice (e.g. #40 while Top 10 is shown) -> Pin footer cleanly
      setStickyAnchor('bottom');
      return;
    }

    // Small-match invariance: when scrollHeight <= clientHeight + 4, keep sticky anchors completely hidden
    if (container.scrollHeight <= container.clientHeight + 4) {
      setStickyAnchor('none');
      return;
    }

    const myCard = myCardRef.current;
    if (!myCard) {
      setStickyAnchor('bottom');
      return;
    }

    const containerRect = container.getBoundingClientRect();
    const cardRect = myCard.getBoundingClientRect();

    // 8px tolerance buffer
    if (cardRect.bottom < containerRect.top + 8) {
      // Case C: User has scrolled past their rank towards lower ranks -> Sticky header at top
      setStickyAnchor('top');
    } else if (cardRect.top > containerRect.bottom - 8) {
      // Case A: User rank is below current scroll viewport -> Sticky footer at bottom
      setStickyAnchor('bottom');
    } else {
      // Case B: User card is within visible viewport -> In-flow inline render (hide floating overlay)
      setStickyAnchor('none');
    }
  };

  useEffect(() => {
    if (!isOpen || endGameStep !== 1) return;
    checkStickyAnchor();
    const container = scrollContainerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver(() => {
      checkStickyAnchor();
    });
    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, [isOpen, endGameStep, visibleResults.length, isMyPlayerOutsideSlice]);

  const handleExpandStandings = () => {
    if (effectiveVisibleLimit < cappedTotalResults) {
      setVisibleLimit((prev) => Math.min(50, prev + 10));
      return;
    }
    if (visibleResults.length < 50 && onLoadMoreStandings && hasMoreStandings && !isLoadingMoreStandings) {
      setVisibleLimit((prev) => Math.min(50, prev + 10));
      onLoadMoreStandings();
    }
  };

  const handleListScroll = (e: React.UIEvent<HTMLDivElement>) => {
    checkStickyAnchor();

    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - scrollTop - clientHeight < 120) {
      handleExpandStandings();
    }
  };

  const renderMistakesAndHints = (
    mistakesCount: number,
    hintsCount: number,
    extraTextClass = "text-stone-500 dark:text-zinc-400",
    hintsTextClass = "text-amber-600/85 dark:text-amber-400/85"
  ) => (
    <span className={`font-sans text-[9px] inline-flex items-center justify-end gap-1 ${extraTextClass}`}>
      <span>
        {mistakesCount === 0
          ? t("zeroErrorsCount")
          : mistakesCount === 1
          ? t("singleErrorCount")
          : t("multiErrorsCount", { count: mistakesCount })}
      </span>
      <span className="opacity-45">•</span>
      <span className={hintsTextClass}>
        {hintsCount === 0
          ? t("zeroHintsCount")
          : hintsCount === 1
          ? t("singleHintCount")
          : t("multiHintsCount", { count: hintsCount })}
      </span>
    </span>
  );

  const renderStickySelfAnchor = (position: 'top' | 'bottom') => {
    if (!myPlayer) return null;
    const isPending = !!myPlayer.isPending;
    const isMyWinner = Boolean(myPlayer.isWon && !myPlayer.failed && !myPlayer.isAbandoned && !isPending);
    const rankStr = isMyWinner && myRankNum
      ? myRankNum === 1
        ? t("podium1st")
        : myRankNum === 2
        ? t("podium2nd")
        : myRankNum === 3
        ? t("podium3rd")
        : `${myRankNum}th`
      : null;

    return (
      <div
        className={`p-2.5 sm:p-3 rounded-2xl flex items-center justify-between gap-2.5 sm:gap-3 shadow-[0_10px_25px_rgba(0,0,0,0.12)] border-none select-none transition-all ${
          darkMode
            ? "bg-zinc-800/95 backdrop-blur-md text-stone-100 shadow-purple-950/30"
            : "bg-[#FFFBF5]/95 backdrop-blur-md text-stone-900 shadow-amber-900/15"
        }`}
      >
        {/* Left: Rank/Status Icon + Name + You Badge */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span
            className={`font-mono text-xs font-black px-2 py-0.5 rounded-lg flex items-center gap-1 shrink-0 ${
              myPlayer.failed || myPlayer.isAbandoned
                ? darkMode ? "bg-rose-500/15 text-rose-300" : "bg-rose-100 text-rose-600"
                : isPending
                ? darkMode ? "bg-amber-400/15 text-amber-300" : "bg-amber-100 text-amber-700"
                : isMyWinner && myRankNum === 1
                ? darkMode ? "bg-amber-400/20 text-amber-300" : "bg-amber-100 text-amber-700"
                : isMyWinner && myRankNum === 2
                ? darkMode ? "bg-sky-400/20 text-sky-300" : "bg-sky-100 text-sky-700"
                : isMyWinner && myRankNum === 3
                ? darkMode ? "bg-orange-400/20 text-orange-300" : "bg-orange-100 text-orange-700"
                : darkMode ? "bg-zinc-700/60 text-zinc-300" : "bg-stone-200/80 text-stone-700"
            }`}
          >
            {myPlayer.failed || myPlayer.isAbandoned ? (
              <XCircle className="w-3.5 h-3.5 stroke-[2.5]" />
            ) : isPending ? (
              <Clock className="w-3.5 h-3.5 stroke-[2.5] animate-spin" />
            ) : isMyWinner && myRankNum === 1 ? (
              <>
                <Trophy className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>{rankStr}</span>
              </>
            ) : (
              <>
                <Pin className="w-3 h-3 stroke-[2.5]" />
                {rankStr && <span>{rankStr}</span>}
              </>
            )}
          </span>

          <span className="font-sans font-bold text-sm truncate">
            {myPlayer.name}
          </span>

          <span className="text-[9px] px-1.5 py-0.5 rounded font-sans font-bold uppercase tracking-wider shrink-0 bg-purple-500/15 text-purple-700 dark:text-purple-300">
            {t("youBadge")}
          </span>

          {/* Direction Indicator Hint */}
          <span className="text-[9px] font-mono text-stone-400 dark:text-zinc-500 hidden sm:inline-block">
            {position === 'top' ? "▲ above" : "▼ below"}
          </span>
        </div>

        {/* Right: Status (Failed -> Solving -> Left -> Won Time) + Mistakes & Hints */}
        <div className="flex flex-col items-end shrink-0 text-right">
          {myPlayer.failed ? (
            <span className="font-mono font-semibold text-xs text-rose-500">{t("statusFailed")}</span>
          ) : isPending ? (
            <span className="font-mono text-xs text-amber-500 dark:text-amber-400 flex items-center gap-1 font-bold">
              <span>{t("statusSolving")}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block animate-pulse" />
            </span>
          ) : myPlayer.isAbandoned ? (
            <span className="font-mono text-xs font-semibold text-rose-500">{t("statusLeft")}</span>
          ) : (
            <span className="font-mono font-bold text-sm sm:text-base text-purple-700 dark:text-purple-300">
              {formatTimer(myPlayer.time < 9999 ? myPlayer.time : myPlayer.elapsedTime || 0)}
            </span>
          )}

          {renderMistakesAndHints(
            myPlayer.mistakes ?? 0,
            myPlayer.hints ?? 0,
            "text-stone-400 dark:text-zinc-500"
          )}
        </div>
      </div>
    );
  };

  useEffect(() => {
    if (isOpen && endGameStep === 1 && localLowerRankRef.current) {
      const timer = setTimeout(() => {
        localLowerRankRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 750);
      return () => clearTimeout(timer);
    }
  }, [isOpen, endGameStep]);

  const winnerTime = useMemo(() => {
    if (results.length > 0 && results[0].isWon && !results[0].failed && !results[0].isAbandoned && !results[0].isPending && results[0].time < 9999) {
      return results[0].time;
    }
    return null;
  }, [results]);

  const formatGapDelta = (playerTime: number) => {
    if (winnerTime === null || !playerTime || playerTime <= winnerTime || playerTime >= 9999) return null;
    const deltaSec = Math.round(playerTime - winnerTime);
    if (deltaSec <= 0 || deltaSec > 7200) return null;
    const mins = Math.floor(deltaSec / 60);
    const secs = deltaSec % 60;
    return `+${mins}:${String(secs).padStart(2, "0")}s`;
  };

  if (!isOpen || !boardState) return null;

  const isOnline = isOnlineProp && (typeof navigator !== "undefined" ? navigator.onLine : true);
  const rawCodeSource = rematchGameId || challengeSeed || (boardState?.seed ? String(boardState.seed) : null);
  const activeRematchRoomCode = !isOnline
    ? "OFFLINE"
    : rawCodeSource
    ? String(rawCodeSource).replace(/\D/g, "").padStart(6, "0").slice(-6)
    : "849201";

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {/* Backdrop click dismisser — closes overlay and reveals the board beneath (disabled in Step 2 Rematch/PIN screen to prevent accidental closure) */}
      <div
        className={`absolute inset-0 ${endGameStep === 2 ? "pointer-events-none" : "cursor-pointer"}`}
        onClick={() => {
          if (endGameStep === 2) return;
          playClickSound();
          onClose();
        }}
      />
      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t("multiplayerLobbyTitle")}
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.50, ease: [0.16, 1, 0.3, 1] }}
        className={`modal card p-4 sm:p-6 md:p-8 w-[92%] sm:w-full max-w-lg max-h-[85vh] sm:max-h-[88vh] my-auto mx-auto relative flex flex-col gap-3 sm:gap-4 rounded-[28px] shadow-[0_24px_50px_rgba(0,0,0,0.2)] overflow-hidden ${
          darkMode ? "bg-zinc-900 border border-zinc-700/50" : "bg-[#FDFBF7] border border-stone-200"
        }`}
      >
        {/* ── 2-STEP END-GAME FLOW ── */}
        {endGameStep === 1 ? (
          <>
            {/* Header Strip for Step 1: MATCH RESULTS + X button */}
            <div className="flex items-center justify-between shrink-0 select-none">
              <div className="flex items-center gap-2">
                <h3
                  className={`text-lg sm:text-xl font-sans font-black tracking-tight uppercase leading-normal overflow-visible ${
                    darkMode ? "text-white" : "text-[#1C1917]"
                  }`}
                >
                  {t("multiplayerLobbyTitle")}
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider leading-normal overflow-visible ${
                    darkMode ? "bg-purple-900/40 text-purple-300" : "bg-[#F3E8FF] text-[#6B21A8]"
                  }`}
                >
                  {t(difficulty.toLowerCase() as any)}
                </span>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2">
                {boardState?.grid && (
                  <ShareActionWrapper
                    boardState={boardState}
                    solutionGrid={solutionGrid}
                    difficulty={boardState?.difficulty || difficulty}
                    time={formatTimer(
                      myPlayer?.isWon && myPlayer.time < 9999 ? myPlayer.time : sessionSeconds
                    )}
                    sessionSeconds={
                      myPlayer?.isWon && myPlayer.time < 9999 ? myPlayer.time : sessionSeconds
                    }
                    playerName={myPlayer?.name || getActiveDisplayName()}
                    isNewRecord={Boolean(isNewRecordAchieved && myPlayer?.isWon && !myPlayer?.failed)}
                    isWon={Boolean(myPlayer?.isWon && !myPlayer?.failed && !myPlayer?.isAbandoned)}
                    darkMode={darkMode}
                    roomCode={
                      activeRematchRoomCode !== "OFFLINE"
                        ? activeRematchRoomCode
                        : roomCode
                    }
                    onEnsureRoomCreated={onEnsureRoomCreated}
                    playClickSound={playClickSound}
                    language={activeLang}
                  />
                )}
                <button
                  onClick={() => {
                    playClickSound();
                    onClose();
                  }}
                  className={`p-1.5 rounded-full border-none cursor-pointer transition-all hover:scale-110 active:scale-95 ${
                    darkMode ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-300" : "bg-stone-100 hover:bg-stone-200 text-stone-600"
                  }`}
                  title={t("closeTooltip")}
                >
                  <X className="w-4 h-4" strokeWidth={2.5} />
                </button>
              </div>
            </div>

            <div className={`w-full h-px shrink-0 ${darkMode ? "bg-zinc-800" : "bg-stone-200"}`} />

            {/* SCREEN 1: Middle Leaderboard Player List with Bi-Directional Sticky Self-Anchor */}
            <div className="relative flex flex-col flex-1 min-h-0 overflow-hidden">
              {/* Sticky Header Anchor (Case C: User scrolled past their rank towards lower ranks) */}
              <AnimatePresence>
                {stickyAnchor === 'top' && myPlayer && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                    className="pointer-events-none absolute top-1 left-1.5 right-1.5 z-20"
                  >
                    {renderStickySelfAnchor('top')}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Scrollable list container */}
              <div
                ref={scrollContainerRef}
                onScroll={handleListScroll}
                className="max-h-[48vh] sm:max-h-[52vh] overflow-y-auto overscroll-contain p-1.5 custom-scrollbar flex flex-col gap-2.5"
              >
              {visibleResults.map((player, idx) => {
                const isPending = !!player.isPending;
                const isWinner = Boolean(player.isWon && !player.failed && !player.isAbandoned && !isPending);
                const isPodium1 = isMultiplayerCompetitive && isWinner && idx === 0;
                const isPodium2 = isMultiplayerCompetitive && isWinner && idx === 1;
                const isPodium3 = isMultiplayerCompetitive && isWinner && idx === 2;
                const isLowerRank = isMultiplayerCompetitive && isWinner && idx >= 3;
                const positionStr = isMultiplayerCompetitive && isWinner
                  ? idx === 0
                    ? t("podium1st")
                    : idx === 1
                    ? t("podium2nd")
                    : idx === 2
                    ? t("podium3rd")
                    : `${idx + 1}th`
                  : "";
                const isMeNewPB = Boolean(player.isMe && isNewRecordAchieved && isWinner);
                const gapDelta = (isPodium2 || isPodium3)
                  ? formatGapDelta(player.time)
                  : null;

                // Hierarchy Styling based on BORDERLESS Design Language
                let containerClass = "flex items-center justify-between p-3.5 rounded-2xl gap-3 transition-all border-none border-0 ";
                let containerStyle: React.CSSProperties = { transformOrigin: "center" };

                if (isMultiplayerCompetitive) {
                  if (isPodium1) {
                    // RANK 1 — Soft warm honey champagne with subtle diffuse glow
                    containerClass += `animate-podium-rank-1 ${isMeNewPB ? "animate-radiant-sheen" : ""} ${
                      darkMode ? "bg-amber-400/20 text-amber-200 shadow-lg shadow-amber-500/10" : "bg-amber-100/70 text-amber-900"
                    }`;
                    containerStyle = {
                      boxShadow: darkMode ? "0 10px 25px -5px rgba(245, 158, 11, 0.1)" : "0 12px 32px -8px rgba(245, 195, 110, 0.15)",
                      transform: "scale(1.03)",
                      transformOrigin: "center"
                    };
                  } else if (isPodium2) {
                    // RANK 2 — Cool ice-platinum / crisp mist
                    containerClass += `animate-podium-rank-2 shadow-none ${
                      darkMode ? "bg-sky-400/15 text-sky-200" : "bg-sky-100/60 text-sky-900"
                    }`;
                    containerStyle = {
                      boxShadow: "none",
                      transform: "scale(1.0)",
                      transformOrigin: "center"
                    };
                  } else if (isPodium3) {
                    // RANK 3 — Soft pastel sandstone / warm muted terracotta
                    containerClass += `animate-podium-rank-3 shadow-none ${
                      darkMode ? "bg-orange-400/15 text-orange-200" : "bg-orange-100/60 text-orange-900"
                    }`;
                    containerStyle = {
                      boxShadow: "none",
                      transform: "scale(0.96)",
                      transformOrigin: "center"
                    };
                  } else {
                    // Lower ranks (4+)
                    containerClass += `animate-podium-lower shadow-none ${
                      player.isMe
                        ? darkMode
                          ? "bg-white/[0.08] text-stone-100"
                          : "bg-black/[0.06] text-stone-900"
                        : darkMode
                        ? "bg-white/[0.04] text-stone-400"
                        : "bg-black/[0.03] text-stone-600"
                    }`;
                    containerStyle = {
                      animationDelay: `${700 + (idx - 3) * 60}ms`,
                      transform: "scale(1.0)",
                      transformOrigin: "center"
                    };
                  }
                } else {
                  // Solo fallback
                  containerClass += `animate-podium-reveal ${isMeNewPB ? "animate-radiant-sheen" : ""} ${
                    idx === 0
                      ? darkMode
                        ? "bg-[#4c0519]/70 text-[#fecdd3] shadow-[0_2px_12px_rgba(0,0,0,0.25)]"
                        : "bg-[#FFE4E6] text-[#9D174D] shadow-[0_2px_12px_rgba(244,63,94,0.08)]"
                      : darkMode
                      ? "bg-zinc-800/40 text-zinc-400"
                      : "bg-stone-100/80 text-stone-500"
                  }`;
                  containerStyle = {
                    animationDelay: `${idx * 80}ms`,
                    transform: isMeNewPB ? "scale(1.02)" : undefined
                  };
                }

                return (
                  <div
                    key={player.id}
                    ref={(el) => {
                      if (player.isMe) {
                        myCardRef.current = el;
                        if (isLowerRank) {
                          localLowerRankRef.current = el;
                        }
                      }
                    }}
                    style={containerStyle}
                    className={containerClass}
                  >
                    {/* Left: Rank Medal/Trophy icon + Player Name + subtle badges */}
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 relative z-10">
                      <span
                        className={`font-mono text-sm sm:text-base font-black w-7 sm:w-8 text-center flex items-center justify-center shrink-0 ${
                          player.failed || player.isAbandoned
                            ? "text-rose-500"
                            : isPending
                            ? "text-amber-500 animate-pulse"
                            : isPodium1
                            ? darkMode
                              ? "text-amber-300"
                              : "text-amber-600"
                            : isPodium2
                            ? darkMode
                              ? "text-sky-300"
                              : "text-sky-600"
                            : isPodium3
                            ? darkMode
                              ? "text-orange-300"
                              : "text-orange-600"
                            : darkMode
                            ? "text-zinc-500 text-xs font-bold"
                            : "text-stone-400 text-xs font-bold"
                        }`}
                      >
                        {player.failed || player.isAbandoned ? (
                          <XCircle className="w-4 h-4 text-rose-500 stroke-[2.5]" />
                        ) : isPending ? (
                          <Clock className="w-4 h-4 text-amber-500 animate-spin" />
                        ) : isPodium1 ? (
                          <Trophy
                            className={`w-5 h-5 stroke-[2.5] shrink-0 ${
                              darkMode ? "text-amber-300 fill-amber-400/20" : "text-amber-600 fill-amber-400/30"
                            }`}
                          />
                        ) : isPodium2 ? (
                          <Award className={`w-4.5 h-4.5 stroke-[2.5] shrink-0 ${darkMode ? "text-sky-300" : "text-sky-600"}`} />
                        ) : isPodium3 ? (
                          <Award className={`w-4.5 h-4.5 stroke-[2.5] shrink-0 ${darkMode ? "text-orange-300" : "text-orange-600"}`} />
                        ) : isWinner && positionStr ? (
                          positionStr
                        ) : (
                          <Trophy className={`w-4 h-4 stroke-[2.5] shrink-0 ${darkMode ? "text-amber-300" : "text-amber-600"}`} />
                        )}
                      </span>

                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        <span
                          className={`font-sans font-bold text-sm leading-normal truncate ${
                            isPodium1
                              ? darkMode
                                ? "text-amber-200"
                                : "text-amber-950 font-black"
                              : isPodium2
                              ? darkMode
                                ? "text-sky-200 font-bold"
                                : "text-sky-950 font-bold"
                              : isPodium3
                              ? darkMode
                                ? "text-orange-200 font-bold"
                                : "text-orange-950 font-bold"
                              : player.isMe
                              ? darkMode
                                ? "text-stone-100 font-bold"
                                : "text-stone-900 font-bold"
                              : darkMode
                              ? "text-zinc-400 font-medium"
                              : "text-stone-600 font-medium"
                          }`}
                        >
                          {player.name}
                        </span>

                        {/* Top 3 'YOU' badge */}
                        {player.isMe && !isLowerRank && (
                          <span
                            className={`text-[9px] px-1.5 py-0.5 rounded font-sans font-bold uppercase tracking-wider shrink-0 leading-normal overflow-visible ${
                              isPodium1
                                ? "bg-amber-500/20 text-amber-700 dark:text-amber-300"
                                : "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300"
                            }`}
                          >
                            {t("youBadge")}
                          </span>
                        )}

                        {/* Lower Rank 4+ 'YOU • #X' badge */}
                        {player.isMe && isLowerRank && (
                          <span className="text-[9px] bg-stone-500/20 text-stone-700 dark:text-stone-300 px-2 py-0.5 rounded-full font-mono font-bold uppercase tracking-wider shrink-0 leading-normal">
                            YOU • #{idx + 1}
                          </span>
                        )}

                        {player.isMe && isNewRecordAchieved && isWinner && (
                          <span className="text-[8.5px] bg-amber-400/20 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded-full font-sans font-medium uppercase tracking-wider flex items-center gap-1 shrink-0 animate-pulse">
                            <Sparkles className="w-2.5 h-2.5 text-amber-500" />
                            <span>{t("newPersonalBestBadge")}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Right: Clean Status (Failed -> Solving -> Left -> Won Time) + error/hints count */}
                    <div className="flex flex-col items-end justify-center shrink-0 whitespace-nowrap text-right relative z-10">
                      {player.failed ? (
                        <>
                          <span className="font-mono font-semibold text-xs sm:text-sm text-rose-500">{t("statusFailed")}</span>
                          {renderMistakesAndHints(player.mistakes ?? 0, player.hints ?? 0)}
                        </>
                      ) : isPending ? (
                        <div className="flex flex-col items-end">
                          <span className="font-mono text-xs sm:text-sm text-amber-500 dark:text-amber-400 flex items-center gap-1 font-bold">
                            <span>{t("statusSolving")}</span>
                            <span className="inline-flex items-center gap-0.5 ml-0.5">
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block animate-pulse-dots"
                                style={{ animationDelay: "0s" }}
                              />
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block animate-pulse-dots"
                                style={{ animationDelay: "0.2s" }}
                              />
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block animate-pulse-dots"
                                style={{ animationDelay: "0.4s" }}
                              />
                            </span>
                          </span>
                          {renderMistakesAndHints(player.mistakes ?? 0, player.hints ?? 0)}
                        </div>
                      ) : player.isAbandoned ? (
                        <div className="flex flex-col items-end">
                          <span className="font-mono text-xs font-semibold text-rose-500">
                            {t("statusLeft")}
                          </span>
                          {renderMistakesAndHints(player.mistakes ?? 0, player.hints ?? 0)}
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5">
                            {gapDelta && (
                              <span
                                className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md border-none tracking-tight leading-none ${
                                  isPodium2
                                    ? darkMode
                                      ? "bg-sky-500/20 text-sky-200"
                                      : "bg-sky-500/15 text-sky-800"
                                    : darkMode
                                    ? "bg-orange-500/20 text-orange-200"
                                    : "bg-orange-500/15 text-orange-800"
                                }`}
                              >
                                {gapDelta}
                              </span>
                            )}
                            <span
                              className={`font-mono font-bold text-sm sm:text-base ${
                                isPodium1
                                  ? darkMode
                                    ? "text-amber-200"
                                    : "text-amber-950 font-black"
                                  : isPodium2
                                  ? darkMode
                                    ? "text-sky-200"
                                    : "text-sky-900"
                                  : isPodium3
                                  ? darkMode
                                    ? "text-orange-200"
                                    : "text-orange-900"
                                  : player.isMe
                                  ? darkMode
                                    ? "text-indigo-300 font-bold"
                                    : "text-indigo-950 font-bold"
                                  : darkMode
                                  ? "text-zinc-300 font-bold"
                                  : "text-stone-700 font-bold"
                              }`}
                            >
                              {formatTimer(player.time < 9999 ? player.time : player.elapsedTime || 0)}
                            </span>
                          </div>
                          {renderMistakesAndHints(
                            player.mistakes ?? 0,
                            player.hints ?? 0,
                            isPodium1
                              ? darkMode ? "text-amber-300/70" : "text-amber-900/70"
                              : isPodium2
                              ? darkMode ? "text-sky-300/70" : "text-sky-800/70"
                              : isPodium3
                              ? darkMode ? "text-orange-300/70" : "text-orange-800/70"
                              : darkMode ? "text-zinc-400" : "text-stone-500",
                            isPodium1
                              ? darkMode ? "text-amber-200/85" : "text-amber-900/85"
                              : "text-amber-600/85 dark:text-amber-400/85"
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Load More (+10 up to 50 max) */}
              {((effectiveVisibleLimit < cappedTotalResults) || (visibleResults.length < 50 && hasMoreStandings && Boolean(onLoadMoreStandings))) && !isLoadingMoreStandings && (
                <button
                  type="button"
                  onClick={() => {
                    playClickSound();
                    handleExpandStandings();
                  }}
                  className={`w-full py-2 px-3 rounded-xl border-none cursor-pointer text-[11px] font-sans font-bold uppercase tracking-wider transition-colors shrink-0 ${
                    darkMode
                      ? "bg-white/[0.06] hover:bg-white/[0.11] text-zinc-200"
                      : "bg-black/[0.04] hover:bg-black/[0.08] text-stone-700"
                  }`}
                >
                  {t("loadMoreStandings", {
                    count:
                      effectiveVisibleLimit < cappedTotalResults
                        ? Math.min(10, cappedTotalResults - effectiveVisibleLimit)
                        : 10,
                  })}
                </button>
              )}

              {/* Loading indicator for on-demand pagination */}
              {isLoadingMoreStandings && (
                <div className="flex items-center justify-center py-2 text-xs text-stone-400 dark:text-zinc-500 gap-1.5 select-none shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse" />
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse" style={{ animationDelay: "0.2s" }} />
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-500 animate-pulse" style={{ animationDelay: "0.4s" }} />
                </div>
              )}
            </div>

            {/* Pinned / Sticky Footer Anchor (when outside rendered slice OR scrolled above) */}
            <AnimatePresence>
              {(stickyAnchor === 'bottom' || isMyPlayerOutsideSlice) && myPlayer && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.2 }}
                  className={`${isMyPlayerOutsideSlice ? "pt-1.5 shrink-0" : "pointer-events-none absolute bottom-1 left-1.5 right-1.5 z-20"}`}
                >
                  {renderStickySelfAnchor('bottom')}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

            {/* SCREEN 1: Action buttons — Continue Solving (incomplete notification) OR SAME GAME | NEW GAME */}
            <div className="flex gap-2.5 w-full pt-3 border-t border-stone-200/50 dark:border-zinc-800/50 shrink-0">
              {myPlayer?.isPending && onContinueSolving ? (
                <button
                  onClick={() => {
                    playClickSound();
                    onContinueSolving();
                  }}
                  className={`w-full py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2 text-xs sm:text-sm font-sans font-black uppercase tracking-wider transition-all shadow-xs active:scale-95 border-none cursor-pointer ${
                    darkMode
                      ? "bg-[#022c22] hover:bg-[#064e3b] text-[#d1fae5]"
                      : "bg-[#D1FAE5] hover:bg-[#A7F3D0] text-[#065F46]"
                  }`}
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{t("continueSolvingAction")}</span>
                </button>
              ) : (
                <>
                  {/* [ SAME GAME ] — Replay same board and parameters */}
                  <button
                    onClick={async () => {
                      playClickSound();
                      await onSameGameReplay();
                    }}
                    className={`flex-1 py-3 px-2 rounded-2xl flex items-center justify-center gap-1.5 text-xs font-mono font-black uppercase tracking-wider transition-all shadow-xs active:scale-95 border-none cursor-pointer ${
                      darkMode
                        ? "bg-[#022c22] hover:bg-[#022c22]/80 text-[#d1fae5]"
                        : "bg-[#D1FAE5] hover:bg-[#A7F3D0] text-[#065F46]"
                    }`}
                  >
                    <RotateCcw className="w-4 h-4 stroke-[2.5]" />
                    <span>{t("sameGame")}</span>
                  </button>

                  {/* [ NEW GAME ] — Fresh board seed and parameters via full Create Room modal */}
                  <button
                    onClick={() => {
                      playClickSound();
                      onNewGameClick();
                    }}
                    className={`flex-1 py-3 px-2 rounded-2xl flex items-center justify-center gap-1.5 text-xs font-mono font-black uppercase tracking-wider transition-all shadow-xs active:scale-95 border-none cursor-pointer ${
                      darkMode
                        ? "bg-[#2e1065] hover:bg-[#2e1065]/80 text-[#e9d5ff]"
                        : "bg-[#F3E8FF] hover:bg-[#E9D5FF] text-[#6B21A8]"
                    }`}
                  >
                    <Sparkles className="w-4 h-4 stroke-[2.5]" />
                    <span>{t("newGame")}</span>
                  </button>
                </>
              )}
            </div>
          </>
        ) : (
          <>
            {/* SCREEN 2: REMATCH LOBBY & INVITATIONS */}
            <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-hidden">
              {/* HEADER BAR: CODE & LOCK TOGGLE + CLOSE BUTTON */}
              <div className="flex flex-col gap-2 shrink-0 select-none">
                <div className="flex items-center justify-between">
                  {/* Left: 6-digit room code */}
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs sm:text-sm font-sans font-black tracking-wider text-stone-850 dark:text-stone-100 flex items-center gap-1.5">
                      <span className="text-stone-400 dark:text-stone-500 text-2xs uppercase font-bold">{t("codeLabel")}</span>
                      {activeRematchRoomCode === "OFFLINE" ? (
                        <span className="px-2 py-0.5 rounded-full text-2xs font-sans font-bold uppercase tracking-wider bg-stone-200 dark:bg-zinc-800 text-stone-500">
                          {t("offline")}
                        </span>
                      ) : (
                        <span className="font-mono tracking-widest text-sm sm:text-base select-all">{activeRematchRoomCode}</span>
                      )}
                    </span>
                    {activeRematchRoomCode !== "OFFLINE" && (
                      <button
                        onClick={() => {
                          playClickSound();
                          copyToClipboard(activeRematchRoomCode);
                          showCopiedToast(t("roomCodeCopied"));
                        }}
                        title={t("copyRoomCode")}
                        className="p-1 rounded-lg text-stone-400 hover:text-stone-600 dark:text-stone-500 dark:hover:text-stone-300 hover:bg-stone-150 dark:hover:bg-zinc-800 transition-colors border-none cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Right: Lock toggle & Close button securely pinned */}
                  <div className="flex items-center gap-1.5 sm:gap-2 pr-1">
                    <button
                      onClick={() => {
                        playClickSound();
                        const next = !isRoomLocked;
                        setIsRoomLocked(next);
                        const cleanPin = roomPin.trim().replace(/[^0-9]/g, "").slice(0, 4);
                        if (next && cleanPin.length >= 1 && cleanPin.length <= 4) {
                          updateRoomSettingsInFirestore({ isLocked: true, pin: cleanPin });
                        } else {
                          updateRoomSettingsInFirestore({ isLocked: false, pin: "" });
                        }
                      }}
                      title={isRoomLocked ? (t("locked") || "Locked") : (t("unlocked") || "Unlocked")}
                      aria-label={isRoomLocked ? "Room Locked" : "Room Unlocked"}
                      className={`p-2 rounded-xl transition-all duration-150 cursor-pointer border-none active:scale-95 flex items-center justify-center select-none ${
                        isRoomLocked
                          ? darkMode
                            ? "bg-[#4c0519] text-[#fecdd3] shadow-[0_4px_12px_rgba(0,0,0,0.4)]"
                            : "bg-[#FFE4E6] text-[#9D174D] shadow-[0_8px_16px_rgba(157,23,77,0.06),_0_2px_4px_rgba(0,0,0,0.02)]"
                          : darkMode
                          ? "bg-[#022c22] text-[#d1fae5] shadow-[0_4px_12px_rgba(0,0,0,0.4)]"
                          : "bg-[#D1FAE5] text-[#065F46] shadow-[0_8px_16px_rgba(6,95,70,0.06),_0_2px_4px_rgba(0,0,0,0.02)]"
                      }`}
                    >
                      {isRoomLocked ? (
                        <Lock className="w-3.5 h-3.5 stroke-[2.5]" />
                      ) : (
                        <Unlock className="w-3.5 h-3.5 stroke-[2.5]" />
                      )}
                    </button>

                    <button
                      onClick={() => {
                        playClickSound();
                        onClose();
                      }}
                      className={`p-1.5 rounded-full border-none cursor-pointer transition-all hover:scale-110 active:scale-95 shrink-0 ${
                        darkMode ? "bg-zinc-800 hover:bg-zinc-700 text-zinc-300" : "bg-stone-100 hover:bg-stone-200 text-stone-600"
                      }`}
                      title={t("closeTooltip")}
                    >
                      <X className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </div>
                </div>

                {/* Room lock status banner & inline PIN input when locked */}
                <AnimatePresence mode="wait" initial={false}>
                  {isRoomLocked ? (
                    <motion.div
                      key="rematch-room-locked-pin"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden -mx-1.5 px-1.5"
                    >
                      <div
                        className={`flex items-center justify-between gap-2 px-3 py-2 my-1.5 rounded-xl border-none ${
                          darkMode
                            ? "bg-[#4c0519]/40 text-[#fecdd3] shadow-[0_4px_12px_rgba(0,0,0,0.3)]"
                            : "bg-[#FFE4E6]/65 text-[#9D174D] shadow-[0_4px_14px_rgba(157,23,77,0.05)]"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Lock className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
                          <span className="font-sans font-bold text-[10px] sm:text-xs uppercase tracking-wider shrink-0">
                            {t("setPin")}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-sans font-semibold truncate ${
                              darkMode ? "bg-[#4c0519] text-[#fecdd3]" : "bg-white/80 text-[#9D174D]"
                            }`}
                          >
                            {t("pinRequired")}
                          </span>
                        </div>
                        <input
                          type="tel"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={4}
                          placeholder="_ _ _ _"
                          value={roomPin}
                          aria-label={t("pinRequired")}
                          onKeyDown={(e) => {
                            handleNumericInputKeyDown(e, roomPin, 4, (cleaned) => {
                              setRoomPin(cleaned);
                              updateRoomSettingsInFirestore(
                                cleaned.length >= 1
                                  ? { isLocked: true, pin: cleaned }
                                  : { isLocked: false, pin: "" }
                              );
                            });
                          }}
                          onChange={(e) => {
                            const cleaned = e.target.value.replace(/[^0-9]/g, "").slice(0, 4);
                            setRoomPin(cleaned);
                            updateRoomSettingsInFirestore(
                              cleaned.length >= 1
                                ? { isLocked: true, pin: cleaned }
                                : { isLocked: false, pin: "" }
                            );
                          }}
                          className="w-24 px-2 py-1 text-center font-mono font-black text-xs sm:text-sm tracking-widest rounded-lg border-none bg-white/95 dark:bg-zinc-950/90 text-stone-850 dark:text-stone-100 shadow-xs focus:outline-none focus:ring-2 focus:ring-rose-300"
                        />
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="rematch-room-unlocked-status"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden -mx-1.5 px-1.5"
                    >
                      <div
                        className={`flex items-center gap-2 px-3 py-1.5 my-1.5 rounded-xl border-none text-[11px] font-sans font-bold ${
                          darkMode
                            ? "bg-[#022c22]/55 text-[#d1fae5] shadow-[0_4px_12px_rgba(0,0,0,0.3)]"
                            : "bg-[#D1FAE5]/70 text-[#065F46] shadow-[0_4px_14px_rgba(6,95,70,0.05)]"
                        }`}
                      >
                        <Unlock className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
                        <span>{t("roomIsUnlocked")}</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {(() => {
                const sortPlayers = (list: any[]) => {
                  return [...list].sort((a, b) => {
                    const statusA = getFriendStatus(a.id, a.status);
                    const statusB = getFriendStatus(b.id, b.status);
                    const isOnlineA = statusA === "online";
                    const isOnlineB = statusB === "online";
                    if (isOnlineA !== isOnlineB) {
                      return isOnlineA ? -1 : 1;
                    }
                    if (a.lastPlayedAt !== b.lastPlayedAt) return (b.lastPlayedAt || 0) - (a.lastPlayedAt || 0);
                    return a.name.localeCompare(b.name);
                  });
                };

                const friends = sortPlayers(sanitizedPlayers.filter((p) => p.isFriend));
                const recentPlayers = sortPlayers(sanitizedPlayers.filter((p) => !p.isFriend));

                const renderRow = (player: any, index: number) => {
                  const { isJoined, isPendingSent, isDeclined, isLeft, remainingSeconds } = getInviteCooldownState(
                    player.id
                  );
                  const effectiveStatus = getFriendStatus(player.id, player.status);
                  const isAnimated = index < 5;

                  const cardContent = (
                    <div
                      className={`flex items-center justify-between p-2.5 px-3 rounded-xl transition-all duration-200 shrink-0 w-full ${
                        darkMode
                          ? "bg-zinc-900/60 border border-zinc-800/60 text-stone-200"
                          : "bg-white border border-stone-200/60 text-stone-850 shadow-xs"
                      }`}
                    >
                      {/* Left: Status Dot (omitted if offline/incognito), Add Friend Icon, Username */}
                      <div className="flex items-center gap-2 min-w-0">
                        {effectiveStatus === "online" && (
                          <span className="w-2 h-2 rounded-full shrink-0 bg-emerald-400 animate-pulse-gentle" />
                        )}
                        {player.isFriend ? (
                          <span
                            className={`text-[8.5px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-md shrink-0 ${
                              darkMode ? "bg-[#022c22] text-[#d1fae5]" : "bg-[#D1FAE5] text-[#065F46]"
                            }`}
                          >
                            ✓
                          </span>
                        ) : (
                          <button
                            onClick={() => handleToggleFriend(player.id, player.name)}
                            className={`w-7 h-7 rounded-lg border-none cursor-pointer shrink-0 transition-all active:scale-95 flex items-center justify-center ${
                              darkMode
                                ? "bg-zinc-800 hover:bg-zinc-750 text-stone-300 hover:text-white"
                                : "bg-stone-150 hover:bg-stone-200 text-stone-700 hover:text-stone-900"
                            }`}
                            title="Add Friend"
                          >
                            <Plus className="w-5 h-5 stroke-[2.5]" />
                          </button>
                        )}
                        <div className="flex flex-col min-w-0">
                          <span className="font-bold text-xs font-sans truncate">{player.name}</span>
                          <span className="text-[9.5px] text-stone-400 capitalize">
                            {formatActiveStatus(effectiveStatus, getFriendLastActive(player.id, player.lastActive || player.lastPlayedAt))}
                          </span>
                        </div>
                      </div>

                      {/* Right: Dedicated match invite button */}
                      <div className="shrink-0 ml-2">
                        {isJoined ? (
                          <span
                            className={`text-[10px] font-black uppercase tracking-wider px-3 py-1.5 rounded-xl flex items-center gap-1 ${
                              darkMode ? "bg-[#022c22] text-[#d1fae5]" : "bg-[#D1FAE5] text-[#065F46]"
                            }`}
                          >
                            <Check className="w-3 h-3 stroke-[3]" />
                            JOINED
                          </span>
                        ) : isLeft ? (
                          <button
                            disabled
                            className={`text-[9.5px] font-mono font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-xl border-none opacity-90 cursor-not-allowed ${
                              darkMode ? "bg-zinc-800 text-stone-400" : "bg-stone-200 text-stone-600"
                            }`}
                          >
                            LEFT ({remainingSeconds}s)
                          </button>
                        ) : isPendingSent ? (
                          <button
                            disabled
                            className={`text-[9.5px] font-mono font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-xl border-none opacity-90 cursor-not-allowed ${
                              darkMode ? "bg-[#451a03] text-[#fef08a]" : "bg-[#FFF99D] text-[#854D0E]"
                            }`}
                          >
                            SENT ({remainingSeconds}s)...
                          </button>
                        ) : isDeclined ? (
                          <button
                            disabled
                            className={`text-[9.5px] font-mono font-bold uppercase tracking-wider px-2.5 py-1.5 rounded-xl border-none opacity-90 cursor-not-allowed ${
                              darkMode ? "bg-[#4c0519] text-[#fecdd3]" : "bg-[#FFE4E6] text-[#9D174D]"
                            }`}
                          >
                            DECLINED ({remainingSeconds}s)
                          </button>
                        ) : (
                          <button
                            onClick={() => {
                              playClickSound();
                              handleInviteFriend(player.id);
                            }}
                            className={`text-[9.5px] font-mono font-black uppercase tracking-wider px-3.5 py-1.5 rounded-xl border-none cursor-pointer transition-all active:scale-95 shadow-xs leading-normal overflow-visible ${
                              darkMode
                                ? "bg-[#4c0519] hover:bg-[#831843] text-[#fecdd3]"
                                : "bg-[#FFE4E6] hover:bg-[#FBCFE8] text-[#9D174D]"
                            }`}
                          >
                            <span className="leading-normal overflow-visible">{t("inviteBtn")}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );

                  if (isAnimated) {
                    return (
                      <div
                        key={player.id}
                        className="w-full shrink-0 animate-cascade-drop"
                        style={{ animationDelay: `${index * 45}ms` }}
                      >
                        {cardContent}
                      </div>
                    );
                  }

                  return (
                    <div key={player.id} className="w-full shrink-0">
                      {cardContent}
                    </div>
                  );
                };

                return (
                  <>
                    {/* TABS: RECENT (count) | FRIENDS (count) */}
                    <div className="flex items-center justify-center px-0.5 shrink-0 select-none">
                      <div className={`flex w-full rounded-lg p-1 ${darkMode ? "bg-zinc-900/60" : "bg-stone-200/50"}`}>
                        <button
                          type="button"
                          onClick={() => {
                            playClickSound();
                            setActiveListTab('recent');
                          }}
                          className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all border-none cursor-pointer truncate ${
                            activeListTab === 'recent'
                              ? (darkMode ? "bg-zinc-800 text-stone-100 shadow-sm" : "bg-white text-stone-800 shadow-sm")
                              : (darkMode ? "bg-transparent text-stone-500 hover:text-stone-300" : "bg-transparent text-stone-500 hover:text-stone-700")
                          }`}
                        >
                          {t("recentTab")} ({recentPlayers.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playClickSound();
                            setActiveListTab('friends');
                          }}
                          className={`flex-1 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-md transition-all border-none cursor-pointer truncate ${
                            activeListTab === 'friends'
                              ? (darkMode ? "bg-zinc-800 text-stone-100 shadow-sm" : "bg-white text-stone-800 shadow-sm")
                              : (darkMode ? "bg-transparent text-stone-500 hover:text-stone-300" : "bg-transparent text-stone-500 hover:text-stone-700")
                          }`}
                        >
                          {t("friendsTab")} ({friends.length})
                        </button>
                      </div>
                    </div>

                    {/* PLAYER ROSTER & INLINE ACTIONS */}
                    <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar flex flex-col gap-4 max-h-[190px] my-1 p-2 -mx-2">
                      {sanitizedPlayers.length === 0 ? (
                        <span className="text-xs italic text-stone-500 py-4 text-center">
                          {t("noPastPlayersNotice")}
                        </span>
                      ) : (
                        <>
                          {activeListTab === 'recent' && (
                            recentPlayers.length > 0 ? (
                              <div className="flex flex-col gap-2">
                                {recentPlayers.map((player, idx) => renderRow(player, idx))}
                              </div>
                            ) : (
                              <span className="text-xs italic text-stone-500 py-4 text-center block">
                                {t("noRecentOpponents")}
                              </span>
                            )
                          )}
                          {activeListTab === 'friends' && (
                            friends.length > 0 ? (
                              <div className="flex flex-col gap-2">
                                {friends.map((player, idx) => renderRow(player, idx))}
                              </div>
                            ) : (
                              <span className="text-xs italic text-stone-500 py-4 text-center block">
                                {t("noFriendsAdded")}
                              </span>
                            )
                          )}
                        </>
                      )}
                    </div>
                  </>
                );
              })()}

              {/* ACTION ROW: RE-INVITE ALL & SHARE LINK */}
              <div className="grid grid-cols-2 gap-2.5 w-full shrink-0 mt-2 mb-1">
                {/* Left: RE-INVITE ALL / STOP */}
                <button
                  onClick={() => {
                    if (!isOnline) {
                      if (onOfflineToast) {
                        onOfflineToast();
                      } else {
                        showCopiedToast(t("noInternetConnection") || "Offline");
                      }
                      return;
                    }
                    handleReinviteAll();
                  }}
                  disabled={!isInvitingAll && sanitizedPlayers.length === 0}
                  className={`w-full py-2.5 px-2 text-xs font-mono font-black uppercase tracking-wider rounded-xl border-none transition-all duration-150 cursor-pointer text-center flex items-center justify-center gap-1.5 active:scale-95 shadow-xs leading-normal overflow-visible ${
                    isInvitingAll
                      ? "bg-rose-500 hover:bg-rose-600 text-white animate-pulse"
                      : darkMode
                      ? "bg-[#2e1065]/60 hover:bg-[#2e1065] text-[#e9d5ff]"
                      : "bg-[#F3E8FF] hover:bg-[#E9D5FF] text-[#6B21A8]"
                  }`}
                >
                  {isInvitingAll ? (
                    <>
                      <XCircle className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
                      <span className="leading-normal overflow-visible">{t("stopAction")}</span>
                    </>
                  ) : (
                    <>
                      <Users className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
                      <span className="leading-normal overflow-visible">{t("reinviteAll")}</span>
                    </>
                  )}
                </button>

                {/* Right: SHARE LINK */}
                <button
                  onClick={async () => {
                    playClickSound();
                    if (activeRematchRoomCode === "OFFLINE") {
                      if (onOfflineToast) {
                        onOfflineToast();
                      } else {
                        showCopiedToast(t("noInternetConnection") || "Offline");
                      }
                      return;
                    }
                    await shareChallengeLink(activeRematchRoomCode, t("shareInviteMessage"));
                  }}
                  style={{ animationDelay: "0.4s" }}
                  className={`animate-shimmer-sweep w-full py-2.5 px-2 text-xs font-mono font-black uppercase tracking-wider rounded-xl border-none transition-all duration-150 cursor-pointer text-center flex items-center justify-center gap-1.5 active:scale-95 shadow-xs leading-normal overflow-visible ${
                    darkMode
                      ? "bg-[#0c4a6e]/50 hover:bg-[#0c4a6e]/80 text-[#bae6fd]"
                      : "bg-[#E0F2FE] hover:bg-[#BAE6FD] text-[#0369A1]"
                  }`}
                >
                  <Share2 className="w-3.5 h-3.5 stroke-[2.5] shrink-0" />
                  <span className="leading-normal overflow-visible">{t("shareLink")}</span>
                </button>
              </div>

              {/* BOTTOM ROW: Back (Left) | START GAME (Right / Primary) */}
              <div className="flex items-center gap-3 w-full pt-2 border-t border-stone-200/50 dark:border-zinc-800/50 shrink-0">
                {/* Left: Back to Step 1 */}
                <button
                  onClick={() => {
                    playClickSound();
                    setEndGameStep(1);
                  }}
                  className={`p-3 rounded-2xl flex items-center justify-center transition-all shadow-xs active:scale-95 border-none cursor-pointer shrink-0 ${
                    darkMode ? "bg-zinc-850 hover:bg-zinc-800 text-stone-300" : "bg-stone-100 hover:bg-stone-200 text-stone-700"
                  }`}
                  title={t("backToLeaderboardTooltip")}
                >
                  <ArrowLeft className="w-5 h-5" strokeWidth={2} />
                </button>

                {/* Right / Primary: START GAME */}
                <button
                  onClick={() => {
                    playClickSound();
                    onStartRematchGame();
                  }}
                  className={`flex-1 py-3 px-6 rounded-2xl flex items-center justify-center gap-2 font-mono font-black text-sm tracking-wider uppercase transition-all shadow-md active:scale-98 border-none cursor-pointer text-white ${
                    darkMode
                      ? "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-950/40"
                      : "bg-emerald-600 hover:bg-emerald-550 shadow-emerald-600/30"
                  }`}
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>{t("startGameAction")}</span>
                </button>
              </div>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
};
