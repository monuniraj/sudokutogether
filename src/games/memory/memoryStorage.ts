import type {
  FlashSpeedMs,
  MemoryCategoryId,
  MemoryMode,
  MemoryModeBestRecord,
  MemoryPendingRoomSession,
  MemoryRunStats,
  MemorySavedSoloSession,
  MemorySettingsData,
  MemoryVaultData,
  WavePeekDurationMs,
} from "./memoryTypes";

const MEMORY_GUEST_VAULT_KEY = "memory_guest_vault";
const MEMORY_GUEST_SETTINGS_KEY = "memory_guest_settings";
const MEMORY_GUEST_TUTORIAL_KEY = "memory_guest_how_to_play_seen";
const MEMORY_GUEST_RESET_AT_KEY = "memory_guest_reset_at";
const MEMORY_USER_VAULT_PREFIX = "memory_user_";
const MEMORY_USER_VAULT_SUFFIX = "_vault";
const MEMORY_USER_SETTINGS_SUFFIX = "_settings";
const MEMORY_USER_TUTORIAL_SUFFIX = "_how_to_play_seen";
const MEMORY_USER_RESET_AT_SUFFIX = "_reset_at";

export const MEMORY_STORAGE_EVENT = "mo_logic_memory_storage_updated";

export type MemoryStorageSyncSource = "local" | "cloud" | "reset";

export interface MemoryStorageSaveOptions {
  source?: MemoryStorageSyncSource;
  skipCloudSync?: boolean;
  preserveUpdatedAt?: boolean;
}

const MAX_RECENT_RUNS = 50;

const ALL_MEMORY_CATEGORIES: readonly MemoryCategoryId[] = [
  "nature",
  "animals",
  "food",
  "space",
  "flags",
  "everyday",
];

function isMemoryGuestIdentity(uid?: string | null): boolean {
  if (!uid) return true;
  const trimmed = String(uid).trim();
  if (
    !trimmed ||
    trimmed === "guest" ||
    trimmed === "GUEST" ||
    trimmed === "GUEST_ANON" ||
    trimmed.startsWith("GUEST_")
  ) {
    return true;
  }
  return false;
}

export function getMemoryVaultKey(uid?: string | null): string {
  if (isMemoryGuestIdentity(uid)) {
    return MEMORY_GUEST_VAULT_KEY;
  }
  return `${MEMORY_USER_VAULT_PREFIX}${String(uid).trim()}${MEMORY_USER_VAULT_SUFFIX}`;
}

export function getMemorySettingsKey(uid?: string | null): string {
  if (isMemoryGuestIdentity(uid)) {
    return MEMORY_GUEST_SETTINGS_KEY;
  }
  return `${MEMORY_USER_VAULT_PREFIX}${String(uid).trim()}${MEMORY_USER_SETTINGS_SUFFIX}`;
}

export function getMemoryTutorialSeenKey(uid?: string | null): string {
  if (isMemoryGuestIdentity(uid)) {
    return MEMORY_GUEST_TUTORIAL_KEY;
  }
  return `${MEMORY_USER_VAULT_PREFIX}${String(uid).trim()}${MEMORY_USER_TUTORIAL_SUFFIX}`;
}

export function getMemoryResetAtKey(uid?: string | null): string {
  if (isMemoryGuestIdentity(uid)) {
    return MEMORY_GUEST_RESET_AT_KEY;
  }
  return `${MEMORY_USER_VAULT_PREFIX}${String(uid).trim()}${MEMORY_USER_RESET_AT_SUFFIX}`;
}

export function getLocalMemoryResetAt(uid?: string | null): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = Number(localStorage.getItem(getMemoryResetAtKey(uid)) || "0");
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  } catch {
    return 0;
  }
}

function setLocalMemoryResetAt(uid: string | null | undefined, ts: number): void {
  if (typeof window === "undefined") return;
  try {
    if (ts > 0) {
      localStorage.setItem(getMemoryResetAtKey(uid), String(Math.floor(ts)));
    } else {
      localStorage.removeItem(getMemoryResetAtKey(uid));
    }
  } catch {
    // Ignore storage write failures
  }
}

function notifyMemoryStorageUpdated(
  uid: string | null | undefined,
  options?: MemoryStorageSaveOptions
): void {
  if (typeof window === "undefined") return;
  try {
    const resolvedUid = isMemoryGuestIdentity(uid) ? null : String(uid).trim();
    window.dispatchEvent(
      new CustomEvent(MEMORY_STORAGE_EVENT, {
        detail: {
          uid: resolvedUid,
          source: options?.source || "local",
          skipCloudSync: Boolean(options?.skipCloudSync),
        },
      })
    );
  } catch {
    // Ignore CustomEvent failures on constrained hosts
  }
}

export function hasSeenMemoryTutorial(uid?: string | null): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(getMemoryTutorialSeenKey(uid)) === "1";
  } catch {
    return false;
  }
}

export function markMemoryTutorialSeen(
  uid?: string | null,
  options?: MemoryStorageSaveOptions
): void {
  if (typeof window === "undefined") return;
  try {
    const key = getMemoryTutorialSeenKey(uid);
    if (localStorage.getItem(key) === "1") return;
    localStorage.setItem(key, "1");
    notifyMemoryStorageUpdated(uid, options);
  } catch {
    // Ignore storage write failures
  }
}

export function resetMemoryLocalData(uid?: string | null): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(getMemoryVaultKey(uid));
    localStorage.removeItem(getMemorySettingsKey(uid));
    localStorage.removeItem(getMemoryTutorialSeenKey(uid));
    setLocalMemoryResetAt(uid, Date.now());
  } catch {
    // Ignore storage write failures
  }
  notifyMemoryStorageUpdated(uid, { source: "reset", skipCloudSync: true });
}

function createEmptyModeRecord(): MemoryModeBestRecord {
  return {
    bestScore: 0,
    bestTimeSec: null,
    bestAccuracyPct: 0,
    bestStreak: 0,
    gamesPlayed: 0,
    gamesWon: 0,
  };
}

export function createDefaultMemoryVault(): MemoryVaultData {
  return {
    version: 1,
    bestByMode: {
      classic: createEmptyModeRecord(),
      smart: createEmptyModeRecord(),
      flash: createEmptyModeRecord(),
    },
    bestByConfig: {},
    recentRuns: [],
    dailyCompleted: {},
    dailyStreak: 0,
    lastDailyCompletedDate: null,
    inProgressSolo: null,
    updatedAt: 0,
  };
}

function sanitizeWavePeekDurationMs(raw: any): WavePeekDurationMs {
  return raw === 1500 || raw === 3000 || raw === 5000 ? raw : 3000;
}

function sanitizeFlashSpeedMs(raw: any): FlashSpeedMs {
  return raw === 1500 || raw === 2500 || raw === 4000 ? raw : 2500;
}

export function createDefaultMemorySettings(): MemorySettingsData {
  return {
    preferredMode: "classic",
    classicGridSize: "4x4",
    flashTileCount: 6,
    selectedCategories: [...ALL_MEMORY_CATEGORIES],
    showLabelsClassic: false,
    wavePeekEnabled: true,
    wavePeekDurationMs: 3000,
    flashSpeedMs: 2500,
    timeRushEnabled: false,
    updatedAt: 0,
  };
}

function normalizeModeRecord(raw: any): MemoryModeBestRecord {
  const bestScore = Number(raw?.bestScore);
  const bestTimeSec = raw?.bestTimeSec === null ? null : Number(raw?.bestTimeSec);
  const bestAccuracyPct = Number(raw?.bestAccuracyPct);
  const bestStreak = Number(raw?.bestStreak);
  const gamesPlayed = Number(raw?.gamesPlayed);
  const gamesWon = Number(raw?.gamesWon);

  return {
    bestScore: Number.isFinite(bestScore) && bestScore > 0 ? Math.floor(bestScore) : 0,
    bestTimeSec:
      bestTimeSec !== null && Number.isFinite(bestTimeSec) && bestTimeSec > 0
        ? Math.floor(bestTimeSec)
        : null,
    bestAccuracyPct:
      Number.isFinite(bestAccuracyPct) && bestAccuracyPct >= 0
        ? Math.min(100, Math.round(bestAccuracyPct))
        : 0,
    bestStreak: Number.isFinite(bestStreak) && bestStreak > 0 ? Math.floor(bestStreak) : 0,
    gamesPlayed: Number.isFinite(gamesPlayed) && gamesPlayed > 0 ? Math.floor(gamesPlayed) : 0,
    gamesWon: Number.isFinite(gamesWon) && gamesWon > 0 ? Math.floor(gamesWon) : 0,
  };
}

function sanitizeCategories(raw: any): MemoryCategoryId[] {
  if (!Array.isArray(raw)) return [...ALL_MEMORY_CATEGORIES];
  const valid = new Set<MemoryCategoryId>();
  for (const item of raw) {
    if (ALL_MEMORY_CATEGORIES.includes(item as MemoryCategoryId)) {
      valid.add(item as MemoryCategoryId);
    }
  }
  return valid.size > 0 ? Array.from(valid) : [...ALL_MEMORY_CATEGORIES];
}

function sanitizeMemoryRunStats(raw: any): MemoryRunStats | null {
  if (!raw || typeof raw !== "object") return null;
  const run = raw as Partial<MemoryRunStats>;
  const boardPairs = Array.isArray(run.boardPairs)
    ? run.boardPairs
        .filter((p) => p && typeof p === "object" && typeof p.pairId === "string" && typeof p.label === "string")
        .map((p) => ({
          pairId: String(p.pairId),
          label: String(p.label),
          ...(typeof p.iconKey === "string" && p.iconKey ? { iconKey: p.iconKey } : {}),
          ...(typeof p.accentColor === "string" && p.accentColor ? { accentColor: p.accentColor } : {}),
          ...(p.isSmartPair ? { isSmartPair: true } : {}),
        }))
    : undefined;
  const roomCode =
    typeof run.roomCode === "string" && run.roomCode.trim().length > 0
      ? run.roomCode.trim()
      : undefined;
  const playerRankNum = Number(run.playerRank);
  const playerRank =
    Number.isFinite(playerRankNum) && playerRankNum >= 1 ? Math.floor(playerRankNum) : undefined;
  const roomStandings = Array.isArray(run.roomStandings)
    ? run.roomStandings
        .filter((s) => s && typeof s === "object" && typeof s.name === "string")
        .map((s, idx) => ({
          uid: typeof s.uid === "string" ? s.uid : "",
          name: String(s.name),
          score: Math.max(0, Math.floor(Number(s.score) || 0)),
          rank: Number.isFinite(Number(s.rank)) && Number(s.rank) >= 1 ? Math.floor(Number(s.rank)) : idx + 1,
          ...(s.isCurrentUser ? { isCurrentUser: true } : {}),
        }))
    : undefined;

  const flashCorrectRaw = Number(run.flashCorrectCount);
  const flashMissedRaw = Number(run.flashMissedCount);
  const flashTotalRaw = Number(run.flashTotalCount);
  const maxPossibleRaw = Number(run.maxPossibleScore);

  return {
    ...(run as MemoryRunStats),
    ...(Number.isFinite(flashCorrectRaw) && flashCorrectRaw >= 0
      ? { flashCorrectCount: Math.floor(flashCorrectRaw) }
      : {}),
    ...(Number.isFinite(flashMissedRaw) && flashMissedRaw >= 0
      ? { flashMissedCount: Math.floor(flashMissedRaw) }
      : {}),
    ...(Number.isFinite(flashTotalRaw) && flashTotalRaw > 0
      ? { flashTotalCount: Math.floor(flashTotalRaw) }
      : {}),
    ...(Number.isFinite(maxPossibleRaw) && maxPossibleRaw > 0
      ? { maxPossibleScore: Math.floor(maxPossibleRaw) }
      : {}),
    ...(boardPairs && boardPairs.length > 0 ? { boardPairs } : {}),
    ...(roomCode ? { roomCode } : {}),
    ...(playerRank !== undefined ? { playerRank } : {}),
    ...(roomStandings && roomStandings.length > 0 ? { roomStandings } : {}),
  };
}

export function sanitizeMemoryVault(raw: any): MemoryVaultData {
  const fallback = createDefaultMemoryVault();
  if (!raw || typeof raw !== "object") return fallback;
  const parsed = raw as Partial<MemoryVaultData>;

  const bestByConfig: Record<string, MemoryModeBestRecord> = {};
  if (parsed.bestByConfig && typeof parsed.bestByConfig === "object") {
    for (const [k, v] of Object.entries(parsed.bestByConfig)) {
      if (k) {
        bestByConfig[k] = normalizeModeRecord(v);
      }
    }
  }

  const dailyCompleted: Record<string, MemoryRunStats> = {};
  if (parsed.dailyCompleted && typeof parsed.dailyCompleted === "object") {
    for (const [k, v] of Object.entries(parsed.dailyCompleted)) {
      if (k && v && typeof v === "object") {
        dailyCompleted[k] = v as MemoryRunStats;
      }
    }
  }

  const recentRuns = Array.isArray(parsed.recentRuns)
    ? parsed.recentRuns
        .map(sanitizeMemoryRunStats)
        .filter((r): r is MemoryRunStats => r !== null)
        .slice(0, MAX_RECENT_RUNS)
    : [];

  const dailyStreakRaw = Number(parsed.dailyStreak);
  const dailyStreak =
    Number.isFinite(dailyStreakRaw) && dailyStreakRaw > 0
      ? Math.floor(dailyStreakRaw)
      : Object.keys(dailyCompleted).length > 0
        ? 1
        : 0;
  const lastDailyCompletedDate =
    typeof parsed.lastDailyCompletedDate === "string" && parsed.lastDailyCompletedDate.trim()
      ? parsed.lastDailyCompletedDate.trim()
      : null;
  const inProgressSolo =
    parsed.inProgressSolo &&
    typeof parsed.inProgressSolo === "object" &&
    Array.isArray((parsed.inProgressSolo as any).tiles) &&
    (parsed.inProgressSolo as any).tiles.length > 0
      ? (parsed.inProgressSolo as MemorySavedSoloSession)
      : null;

  const pendingRoomSessions: MemoryPendingRoomSession[] = Array.isArray(
    parsed.pendingRoomSessions
  )
    ? (parsed.pendingRoomSessions
        .filter(
          (s) =>
            s &&
            typeof s === "object" &&
            s.config &&
            typeof s.config.roomCode === "string" &&
            Array.isArray(s.tiles) &&
            s.tiles.length > 0
        )
        .slice(0, 5) as MemoryPendingRoomSession[])
    : [];

  return {
    version: 1,
    bestByMode: {
      classic: normalizeModeRecord(parsed.bestByMode?.classic),
      smart: normalizeModeRecord(parsed.bestByMode?.smart),
      flash: normalizeModeRecord(parsed.bestByMode?.flash),
    },
    bestByConfig,
    recentRuns,
    dailyCompleted,
    dailyStreak,
    lastDailyCompletedDate,
    inProgressSolo,
    pendingRoomSessions,
    updatedAt: Number(parsed.updatedAt) || 0,
  };
}

export function loadMemoryVault(uid?: string | null): MemoryVaultData {
  const fallback = createDefaultMemoryVault();
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(getMemoryVaultKey(uid));
    if (!raw) return fallback;
    return sanitizeMemoryVault(JSON.parse(raw));
  } catch {
    return fallback;
  }
}

export function saveMemoryVault(
  vault: MemoryVaultData,
  uid?: string | null,
  options?: MemoryStorageSaveOptions
): void {
  if (typeof window === "undefined") return;
  try {
    const sanitized: MemoryVaultData = {
      ...vault,
      version: 1,
      recentRuns: Array.isArray(vault.recentRuns)
        ? vault.recentRuns.slice(0, MAX_RECENT_RUNS)
        : [],
      pendingRoomSessions: Array.isArray(vault.pendingRoomSessions)
        ? vault.pendingRoomSessions.slice(0, 5)
        : [],
      updatedAt: options?.preserveUpdatedAt ? Number(vault.updatedAt) || 0 : Date.now(),
    };
    localStorage.setItem(getMemoryVaultKey(uid), JSON.stringify(sanitized));
    notifyMemoryStorageUpdated(uid, options);
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

function getPreviousDateKey(dateKey: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) return null;
  const dt = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  dt.setUTCDate(dt.getUTCDate() - 1);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function computeNextDailyStreak(
  currentStreak: number,
  lastDateKey: string | null,
  newDateKey: string
): number {
  if (lastDateKey === newDateKey) {
    return Math.max(1, currentStreak || 1);
  }
  const yesterday = getPreviousDateKey(newDateKey);
  if (yesterday && lastDateKey === yesterday) {
    return Math.max(1, (currentStreak || 0) + 1);
  }
  return 1;
}

export function hasCompletedMemoryDaily(
  uid: string | null | undefined,
  dateKey: string
): boolean {
  if (!dateKey) return false;
  return Boolean(loadMemoryVault(uid).dailyCompleted[dateKey]);
}

export function loadInProgressMemorySolo(
  uid?: string | null
): MemorySavedSoloSession | null {
  return loadMemoryVault(uid).inProgressSolo ?? null;
}

export function saveInProgressMemorySolo(
  uid: string | null | undefined,
  session: MemorySavedSoloSession
): void {
  if (!session || session.moves <= 0) return;
  const vault = loadMemoryVault(uid);
  saveMemoryVault(
    {
      ...vault,
      inProgressSolo: { ...session, updatedAt: Date.now() },
    },
    uid,
    { skipCloudSync: true }
  );
}

export function clearInProgressMemorySolo(uid?: string | null): void {
  const vault = loadMemoryVault(uid);
  if (!vault.inProgressSolo) return;
  saveMemoryVault(
    {
      ...vault,
      inProgressSolo: null,
    },
    uid,
    { skipCloudSync: true }
  );
}

export function loadPendingMemoryRoomSessions(
  uid?: string | null
): MemoryPendingRoomSession[] {
  return loadMemoryVault(uid).pendingRoomSessions ?? [];
}

export function getPendingMemoryRoomSession(
  uid: string | null | undefined,
  roomCode: string
): MemoryPendingRoomSession | null {
  const cleanCode = String(roomCode || "").trim();
  if (!cleanCode) return null;
  return (
    loadPendingMemoryRoomSessions(uid).find(
      (s) => s.config?.roomCode === cleanCode
    ) ?? null
  );
}

export function getMostRecentPendingMemoryRoom(
  uid?: string | null
): MemoryPendingRoomSession | null {
  const list = loadPendingMemoryRoomSessions(uid);
  if (list.length === 0) return null;
  return [...list].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0] ?? null;
}

export function savePendingMemoryRoomSession(
  uid: string | null | undefined,
  session: MemoryPendingRoomSession
): void {
  if (!session || !session.config?.roomCode) return;
  const vault = loadMemoryVault(uid);
  const existing = vault.pendingRoomSessions ?? [];
  const filtered = existing.filter(
    (s) => s.config?.roomCode !== session.config.roomCode
  );
  const nextList = [
    { ...session, updatedAt: Date.now() },
    ...filtered,
  ].slice(0, 5);
  saveMemoryVault(
    {
      ...vault,
      pendingRoomSessions: nextList,
    },
    uid
  );
}

export function clearPendingMemoryRoomSession(
  uid: string | null | undefined,
  roomCode: string
): void {
  const cleanCode = String(roomCode || "").trim();
  if (!cleanCode) return;
  const vault = loadMemoryVault(uid);
  const existing = vault.pendingRoomSessions ?? [];
  const nextList = existing.filter((s) => s.config?.roomCode !== cleanCode);
  if (nextList.length === existing.length) return;
  saveMemoryVault(
    {
      ...vault,
      pendingRoomSessions: nextList,
    },
    uid
  );
}

function mergeBestRecord(
  current: MemoryModeBestRecord,
  stats: MemoryRunStats
): { next: MemoryModeBestRecord; isNewBest: boolean } {
  const isFlashAttemptComplete =
    stats.mode === "flash" &&
    typeof stats.flashTotalCount === "number" &&
    stats.flashTotalCount > 0 &&
    (stats.flashCorrectCount ?? 0) + (stats.flashMissedCount ?? 0) >= stats.flashTotalCount &&
    (stats.flashCorrectCount ?? 0) > 0;
  const didWin =
    isFlashAttemptComplete || (stats.matchedPairs >= stats.totalPairs && stats.totalPairs > 0);
  const isNewBest = didWin && stats.score > current.bestScore;
  const nextBestTime =
    didWin && stats.elapsedSeconds > 0
      ? current.bestTimeSec === null
        ? stats.elapsedSeconds
        : Math.min(current.bestTimeSec, stats.elapsedSeconds)
      : current.bestTimeSec;

  return {
    isNewBest,
    next: {
      bestScore: isNewBest ? stats.score : current.bestScore,
      bestTimeSec: nextBestTime,
      bestAccuracyPct: didWin
        ? Math.max(current.bestAccuracyPct, stats.accuracyPct)
        : current.bestAccuracyPct,
      bestStreak: Math.max(current.bestStreak, stats.maxStreak),
      gamesPlayed: current.gamesPlayed + 1,
      gamesWon: current.gamesWon + (didWin ? 1 : 0),
    },
  };
}

export function recordMemoryRun(
  uid: string | null | undefined,
  runStats: MemoryRunStats,
  options?: { rankedCompetitive?: boolean }
): { vault: MemoryVaultData; isNewBest: boolean; isExhibition: boolean } {
  // Never corrupt vault stats on empty or zero-move mounts
  if (!runStats || runStats.moves <= 0) {
    return { vault: loadMemoryVault(uid), isNewBest: false, isExhibition: Boolean(runStats?.isExhibition) };
  }

  const currentVault = loadMemoryVault(uid);

  if (options?.rankedCompetitive) {
    const competitiveRun: MemoryRunStats = {
      ...runStats,
      isExhibition: false,
      isNewBest: false,
    };
    const nextVault: MemoryVaultData = {
      ...currentVault,
      recentRuns: [competitiveRun, ...currentVault.recentRuns].slice(0, MAX_RECENT_RUNS),
      updatedAt: Date.now(),
    };
    saveMemoryVault(nextVault, uid);
    return { vault: nextVault, isNewBest: false, isExhibition: false };
  }

  // Strict Write-Once Daily Lock: any replay of an already-completed daily seed is Practice / Unranked
  const alreadyCompletedDaily = Boolean(
    runStats.isDaily &&
      runStats.dailyDateKey &&
      currentVault.dailyCompleted[runStats.dailyDateKey]
  );
  const isExhibition = Boolean(runStats.isExhibition || alreadyCompletedDaily);

  if (isExhibition) {
    return {
      vault: currentVault,
      isNewBest: false,
      isExhibition: true,
    };
  }

  const modeMerge = mergeBestRecord(currentVault.bestByMode[runStats.mode], runStats);
  const configKey = `${runStats.mode}:${String(runStats.gridSize)}`;
  const existingConfig = currentVault.bestByConfig[configKey] || createEmptyModeRecord();
  const configMerge = mergeBestRecord(existingConfig, runStats);

  const enrichedRun: MemoryRunStats = {
    ...runStats,
    isExhibition: false,
    isNewBest: modeMerge.isNewBest,
  };

  const nextDaily = { ...currentVault.dailyCompleted };
  let nextDailyStreak = currentVault.dailyStreak || 0;
  let nextLastDailyDate = currentVault.lastDailyCompletedDate || null;

  if (
    runStats.isDaily &&
    runStats.dailyDateKey &&
    runStats.matchedPairs >= runStats.totalPairs &&
    !nextDaily[runStats.dailyDateKey]
  ) {
    nextDaily[runStats.dailyDateKey] = enrichedRun;
    nextDailyStreak = computeNextDailyStreak(
      nextDailyStreak,
      nextLastDailyDate,
      runStats.dailyDateKey
    );
    nextLastDailyDate = runStats.dailyDateKey;
  }

  const nextVault: MemoryVaultData = {
    version: 1,
    bestByMode: {
      ...currentVault.bestByMode,
      [runStats.mode]: modeMerge.next,
    },
    bestByConfig: {
      ...currentVault.bestByConfig,
      [configKey]: configMerge.next,
    },
    recentRuns: [enrichedRun, ...currentVault.recentRuns].slice(0, MAX_RECENT_RUNS),
    dailyCompleted: nextDaily,
    dailyStreak: nextDailyStreak,
    lastDailyCompletedDate: nextLastDailyDate,
    inProgressSolo: runStats.isDaily ? currentVault.inProgressSolo : null,
    updatedAt: Date.now(),
  };

  saveMemoryVault(nextVault, uid);
  return { vault: nextVault, isNewBest: modeMerge.isNewBest, isExhibition: false };
}

/**
 * Enriches an already-recorded multiplayer run in `recentRuns` once async room standings resolve.
 */
export function enrichMemoryRunWithRoomStandings(
  uid: string | null | undefined,
  completedAt: string,
  roomCode: string,
  playerRank: number | undefined,
  roomStandings: NonNullable<MemoryRunStats["roomStandings"]>
): void {
  if (!completedAt || !roomCode || roomStandings.length === 0) return;
  const currentVault = loadMemoryVault(uid);
  let didPatch = false;
  const nextRuns = currentVault.recentRuns.map((run) => {
    if (
      !didPatch &&
      run.completedAt === completedAt &&
      run.roomCode === roomCode
    ) {
      didPatch = true;
      return {
        ...run,
        ...(playerRank !== undefined ? { playerRank } : {}),
        roomStandings,
      };
    }
    return run;
  });
  if (!didPatch) return;
  saveMemoryVault(
    {
      ...currentVault,
      recentRuns: nextRuns.slice(0, MAX_RECENT_RUNS),
      updatedAt: Date.now(),
    },
    uid
  );
}

export function sanitizeMemorySettings(raw: any): MemorySettingsData {
  const fallback = createDefaultMemorySettings();
  if (!raw || typeof raw !== "object") return fallback;
  const parsed = raw as Partial<MemorySettingsData>;

  const preferredMode: MemoryMode =
    parsed.preferredMode === "smart" || parsed.preferredMode === "flash"
      ? parsed.preferredMode
      : "classic";
  const classicGridSize =
    parsed.classicGridSize === "4x5" || parsed.classicGridSize === "6x6"
      ? parsed.classicGridSize
      : "4x4";
  const flashTileCount =
    parsed.flashTileCount === 8 || parsed.flashTileCount === 10
      ? parsed.flashTileCount
      : 6;

  return {
    preferredMode,
    classicGridSize,
    flashTileCount,
    selectedCategories: sanitizeCategories(parsed.selectedCategories),
    showLabelsClassic: Boolean(parsed.showLabelsClassic),
    wavePeekEnabled: parsed.wavePeekEnabled !== undefined ? Boolean(parsed.wavePeekEnabled) : true,
    wavePeekDurationMs: sanitizeWavePeekDurationMs(parsed.wavePeekDurationMs),
    flashSpeedMs: sanitizeFlashSpeedMs(parsed.flashSpeedMs),
    timeRushEnabled: Boolean(parsed.timeRushEnabled),
    updatedAt: Number(parsed.updatedAt) || 0,
  };
}

export function loadMemorySettings(uid?: string | null): MemorySettingsData {
  const fallback = createDefaultMemorySettings();
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(getMemorySettingsKey(uid));
    if (!raw) return fallback;
    return sanitizeMemorySettings(JSON.parse(raw));
  } catch {
    return fallback;
  }
}

export function saveMemorySettings(
  settings: MemorySettingsData,
  uid?: string | null,
  options?: MemoryStorageSaveOptions
): void {
  if (typeof window === "undefined") return;
  try {
    const sanitized: MemorySettingsData = {
      ...settings,
      selectedCategories: sanitizeCategories(settings.selectedCategories),
      wavePeekDurationMs: sanitizeWavePeekDurationMs(settings.wavePeekDurationMs),
      flashSpeedMs: sanitizeFlashSpeedMs(settings.flashSpeedMs),
      updatedAt: options?.preserveUpdatedAt ? Number(settings.updatedAt) || 0 : Date.now(),
    };
    localStorage.setItem(getMemorySettingsKey(uid), JSON.stringify(sanitized));
    notifyMemoryStorageUpdated(uid, options);
  } catch {
    // Ignore storage failures
  }
}

function combineModeBestRecords(
  a: MemoryModeBestRecord,
  b: MemoryModeBestRecord
): MemoryModeBestRecord {
  const bestTimeSec =
    a.bestTimeSec !== null && b.bestTimeSec !== null
      ? Math.min(a.bestTimeSec, b.bestTimeSec)
      : a.bestTimeSec ?? b.bestTimeSec ?? null;
  return {
    bestScore: Math.max(a.bestScore || 0, b.bestScore || 0),
    bestTimeSec,
    bestAccuracyPct: Math.max(a.bestAccuracyPct || 0, b.bestAccuracyPct || 0),
    bestStreak: Math.max(a.bestStreak || 0, b.bestStreak || 0),
    gamesPlayed: Math.max(a.gamesPlayed || 0, b.gamesPlayed || 0),
    gamesWon: Math.max(a.gamesWon || 0, b.gamesWon || 0),
  };
}

export function toMemoryCloudPayload(vault: MemoryVaultData) {
  return {
    version: 1,
    bestByMode: vault.bestByMode,
    bestByConfig: vault.bestByConfig,
    recentRuns: (vault.recentRuns || []).slice(0, MAX_RECENT_RUNS),
    dailyCompleted: vault.dailyCompleted || {},
    dailyStreak: vault.dailyStreak || 0,
    lastDailyCompletedDate: vault.lastDailyCompletedDate || null,
    updatedAt: vault.updatedAt || Date.now(),
  };
}

export function mergeMemoryVaults(
  localVault: MemoryVaultData,
  cloudVaultRaw: any,
  cloudResetAt: number = 0,
  localResetAt: number = 0
): { merged: MemoryVaultData; needsCloudPush: boolean } {
  const safeLocal = sanitizeMemoryVault(localVault);
  const safeCloud = sanitizeMemoryVault(cloudVaultRaw);

  // If user reset Memory Sync locally (even while offline) after cloud data was written,
  // never resurrect pre-reset cloud runs/stats; preserve any post-reset offline progress or stay clean.
  if (localResetAt > cloudResetAt && localResetAt >= (safeCloud.updatedAt || 0)) {
    if ((safeLocal.updatedAt || 0) > localResetAt) {
      return { merged: safeLocal, needsCloudPush: true };
    }
    return {
      merged: {
        ...sanitizeMemoryVault(null),
        updatedAt: localResetAt,
      },
      needsCloudPush: true,
    };
  }

  // Respect explicit cloud reset that occurred after local data was written
  if (cloudResetAt > (safeLocal.updatedAt || 0)) {
    return {
      merged: {
        ...safeCloud,
        inProgressSolo: null,
        pendingRoomSessions: [],
      },
      needsCloudPush: false,
    };
  }

  const bestByMode = {
    classic: combineModeBestRecords(safeLocal.bestByMode.classic, safeCloud.bestByMode.classic),
    smart: combineModeBestRecords(safeLocal.bestByMode.smart, safeCloud.bestByMode.smart),
    flash: combineModeBestRecords(safeLocal.bestByMode.flash, safeCloud.bestByMode.flash),
  };

  const configKeys = new Set([
    ...Object.keys(safeLocal.bestByConfig || {}),
    ...Object.keys(safeCloud.bestByConfig || {}),
  ]);
  const bestByConfig: Record<string, MemoryModeBestRecord> = {};
  for (const key of configKeys) {
    bestByConfig[key] = combineModeBestRecords(
      safeLocal.bestByConfig[key] || createEmptyModeRecord(),
      safeCloud.bestByConfig[key] || createEmptyModeRecord()
    );
  }

  const seenRunKeys = new Set<string>();
  const combinedRuns: MemoryRunStats[] = [];
  for (const run of [...safeLocal.recentRuns, ...safeCloud.recentRuns]) {
    if (!run || typeof run !== "object") continue;
    const dedupeKey = `${run.completedAt || ""}|${run.mode}|${String(run.gridSize)}|${run.score}`;
    if (seenRunKeys.has(dedupeKey)) continue;
    seenRunKeys.add(dedupeKey);
    combinedRuns.push(run);
  }
  combinedRuns.sort(
    (a, b) => (Date.parse(b.completedAt) || 0) - (Date.parse(a.completedAt) || 0)
  );
  const recentRuns = combinedRuns.slice(0, MAX_RECENT_RUNS);

  const dailyCompleted = {
    ...safeCloud.dailyCompleted,
    ...safeLocal.dailyCompleted,
  };
  const dailyDates = Object.keys(dailyCompleted).sort();
  const latestDailyDate =
    dailyDates[dailyDates.length - 1] ||
    safeLocal.lastDailyCompletedDate ||
    safeCloud.lastDailyCompletedDate ||
    null;
  const dailyStreak = Math.max(
    safeLocal.dailyStreak || 0,
    safeCloud.dailyStreak || 0,
    dailyDates.length > 0 ? 1 : 0
  );

  const merged: MemoryVaultData = {
    version: 1,
    bestByMode,
    bestByConfig,
    recentRuns,
    dailyCompleted,
    dailyStreak,
    lastDailyCompletedDate: latestDailyDate,
    inProgressSolo: safeLocal.inProgressSolo,
    pendingRoomSessions: safeLocal.pendingRoomSessions,
    updatedAt: Math.max(safeLocal.updatedAt || 0, safeCloud.updatedAt || 0),
  };

  const hasLocalAhead =
    !cloudVaultRaw ||
    (safeLocal.updatedAt || 0) > (safeCloud.updatedAt || 0) ||
    recentRuns.length > safeCloud.recentRuns.length ||
    Object.keys(dailyCompleted).length > Object.keys(safeCloud.dailyCompleted).length ||
    (["classic", "smart", "flash"] as const).some(
      (m) =>
        bestByMode[m].bestScore > safeCloud.bestByMode[m].bestScore ||
        bestByMode[m].gamesPlayed > safeCloud.bestByMode[m].gamesPlayed
    );

  return { merged, needsCloudPush: hasLocalAhead };
}

export function mergeMemorySettings(
  localSettings: MemorySettingsData,
  cloudSettingsRaw: any,
  cloudResetAt: number = 0,
  localResetAt: number = 0
): { merged: MemorySettingsData; needsCloudPush: boolean } {
  const safeLocal = sanitizeMemorySettings(localSettings);
  const safeCloud = sanitizeMemorySettings(cloudSettingsRaw);

  if (localResetAt > cloudResetAt && localResetAt >= (safeCloud.updatedAt || 0)) {
    if ((safeLocal.updatedAt || 0) > localResetAt) {
      return { merged: safeLocal, needsCloudPush: true };
    }
    return {
      merged: {
        ...sanitizeMemorySettings(null),
        updatedAt: localResetAt,
      },
      needsCloudPush: true,
    };
  }

  if (!cloudSettingsRaw || typeof cloudSettingsRaw !== "object") {
    return {
      merged: safeLocal,
      needsCloudPush: (safeLocal.updatedAt || 0) > 0,
    };
  }
  if (cloudResetAt > (safeLocal.updatedAt || 0) || (safeCloud.updatedAt || 0) >= (safeLocal.updatedAt || 0)) {
    return { merged: safeCloud, needsCloudPush: false };
  }
  return { merged: safeLocal, needsCloudPush: true };
}
