import {
  clearBlocksSavedSession,
  getBlocksSavedSessionKey,
  getBlocksVaultKey,
  loadBlocksSavedSession,
  loadBlocksVault,
  saveBlocksSavedSession,
  saveBlocksVault,
  type BlocksMatchRecord,
  type BlocksRunEntry,
  type BlocksSavedSession,
  type BlocksVault,
} from "../../utils/storageEngine";
import type { BlockSyncRoomConfig, BlockSyncRoomTimeLimitSec } from "./blocksRoomEngine";

export type BlocksSoloMode = "classic" | "rush";

export interface BlockSyncLaunchConfig {
  mode: BlocksSoloMode;
  timeLimitSec?: BlockSyncRoomTimeLimitSec;
  undoAllowed: boolean;
  seed?: number;
  isDaily?: boolean;
  dailyDateKey?: string;
  resumeSession?: BlocksSavedSession | null;
  multiplayerRoom?: BlockSyncRoomConfig | null;
}

export interface BlocksSettingsData {
  preferredMode: BlocksSoloMode;
  rushTimeLimitSec: BlockSyncRoomTimeLimitSec;
  undoAllowed: boolean;
  updatedAt: number;
}

export interface BlocksDailyRecord {
  score: number;
  linesCleared: number;
  bestCombo: number;
  mode: BlocksSoloMode;
  completedAt: string;
}

export interface BlocksDailyState {
  dailyCompleted: Record<string, BlocksDailyRecord>;
  dailyStreak: number;
  lastDailyCompletedDate: string | null;
  updatedAt: number;
}

export interface BlocksCloudVaultPayload extends BlocksVault {
  version: 1;
  dailyCompleted: Record<string, BlocksDailyRecord>;
  dailyStreak: number;
  lastDailyCompletedDate: string | null;
}

export type BlocksStorageSyncSource = "local" | "cloud" | "reset";

export interface BlocksStorageSaveOptions {
  source?: BlocksStorageSyncSource;
  skipCloudSync?: boolean;
}

export const BLOCKS_STORAGE_EVENT = "mo_logic_blocks_storage_updated";

const BLOCKS_GUEST_SETTINGS_KEY = "blocks_guest_settings";
const BLOCKS_GUEST_DAILY_KEY = "blocks_guest_daily";
const BLOCKS_GUEST_TUTORIAL_KEY = "blocks_guest_how_to_play_seen";
const BLOCKS_GUEST_RESET_AT_KEY = "blocks_guest_reset_at";
const BLOCKS_USER_PREFIX = "blocks_user_";
const BLOCKS_USER_SETTINGS_SUFFIX = "_settings";
const BLOCKS_USER_DAILY_SUFFIX = "_daily";
const BLOCKS_USER_TUTORIAL_SUFFIX = "_how_to_play_seen";
const BLOCKS_USER_RESET_AT_SUFFIX = "_reset_at";
const LEGACY_TUTORIAL_KEY = "blocks_hasSeenHowToPlay";

const VALID_TIME_LIMITS = new Set<BlockSyncRoomTimeLimitSec>([120, 180, 300, 600]);

export function isBlocksGuestIdentity(uid?: string | null): boolean {
  if (!uid) return true;
  const trimmed = String(uid).trim();
  return (
    !trimmed ||
    trimmed === "guest" ||
    trimmed === "GUEST" ||
    trimmed === "GUEST_ANON" ||
    trimmed.startsWith("GUEST_")
  );
}

export function getBlocksSettingsKey(uid?: string | null): string {
  if (isBlocksGuestIdentity(uid)) {
    return BLOCKS_GUEST_SETTINGS_KEY;
  }
  return `${BLOCKS_USER_PREFIX}${String(uid).trim()}${BLOCKS_USER_SETTINGS_SUFFIX}`;
}

export function getBlocksDailyKey(uid?: string | null): string {
  if (isBlocksGuestIdentity(uid)) {
    return BLOCKS_GUEST_DAILY_KEY;
  }
  return `${BLOCKS_USER_PREFIX}${String(uid).trim()}${BLOCKS_USER_DAILY_SUFFIX}`;
}

export function getBlocksTutorialSeenKey(uid?: string | null): string {
  if (isBlocksGuestIdentity(uid)) {
    return BLOCKS_GUEST_TUTORIAL_KEY;
  }
  return `${BLOCKS_USER_PREFIX}${String(uid).trim()}${BLOCKS_USER_TUTORIAL_SUFFIX}`;
}

export function getBlocksResetAtKey(uid?: string | null): string {
  if (isBlocksGuestIdentity(uid)) {
    return BLOCKS_GUEST_RESET_AT_KEY;
  }
  return `${BLOCKS_USER_PREFIX}${String(uid).trim()}${BLOCKS_USER_RESET_AT_SUFFIX}`;
}

export function notifyBlocksStorageUpdated(
  uid: string | null | undefined,
  options?: BlocksStorageSaveOptions
): void {
  if (typeof window === "undefined") return;
  try {
    const resolvedUid = isBlocksGuestIdentity(uid) ? null : String(uid).trim();
    window.dispatchEvent(
      new CustomEvent(BLOCKS_STORAGE_EVENT, {
        detail: {
          uid: resolvedUid,
          source: options?.source || "local",
          skipCloudSync: Boolean(options?.skipCloudSync),
        },
      })
    );
  } catch {
    // Ignore CustomEvent failures on constrained webviews
  }
}

export function getLocalBlocksResetAt(uid?: string | null): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = Number(localStorage.getItem(getBlocksResetAtKey(uid)) || "0");
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  } catch {
    return 0;
  }
}

function setLocalBlocksResetAt(uid: string | null | undefined, ts: number): void {
  if (typeof window === "undefined") return;
  try {
    if (ts > 0) {
      localStorage.setItem(getBlocksResetAtKey(uid), String(Math.floor(ts)));
    } else {
      localStorage.removeItem(getBlocksResetAtKey(uid));
    }
  } catch {
    // Ignore storage failures
  }
}

export function createDefaultBlocksSettings(): BlocksSettingsData {
  return {
    preferredMode: "classic",
    rushTimeLimitSec: 180,
    undoAllowed: true,
    updatedAt: 0,
  };
}

export function sanitizeBlocksSettings(raw: any): BlocksSettingsData {
  const defaults = createDefaultBlocksSettings();
  if (!raw || typeof raw !== "object") return defaults;
  const preferredMode: BlocksSoloMode = raw.preferredMode === "rush" ? "rush" : "classic";
  const rawLimit = Number(raw.rushTimeLimitSec) as BlockSyncRoomTimeLimitSec;
  const rushTimeLimitSec: BlockSyncRoomTimeLimitSec = VALID_TIME_LIMITS.has(rawLimit)
    ? rawLimit
    : 180;
  const undoAllowed = typeof raw.undoAllowed === "boolean" ? raw.undoAllowed : true;
  const updatedAt = Math.max(0, Number(raw.updatedAt) || 0);
  return {
    preferredMode,
    rushTimeLimitSec,
    undoAllowed,
    updatedAt,
  };
}

export function loadBlocksSettings(uid?: string | null): BlocksSettingsData {
  if (typeof window === "undefined") return createDefaultBlocksSettings();
  try {
    const raw = localStorage.getItem(getBlocksSettingsKey(uid));
    if (!raw) return createDefaultBlocksSettings();
    return sanitizeBlocksSettings(JSON.parse(raw));
  } catch {
    return createDefaultBlocksSettings();
  }
}

export function saveBlocksSettings(
  settings: BlocksSettingsData,
  uid?: string | null,
  options?: BlocksStorageSaveOptions & { preserveUpdatedAt?: boolean }
): void {
  if (typeof window === "undefined") return;
  try {
    const sanitized = sanitizeBlocksSettings(settings);
    if (!options?.preserveUpdatedAt) {
      sanitized.updatedAt = Date.now();
    }
    localStorage.setItem(getBlocksSettingsKey(uid), JSON.stringify(sanitized));
    notifyBlocksStorageUpdated(uid, options);
  } catch {
    // Ignore storage write failures
  }
}

export function createDefaultBlocksDailyState(): BlocksDailyState {
  return {
    dailyCompleted: {},
    dailyStreak: 0,
    lastDailyCompletedDate: null,
    updatedAt: 0,
  };
}

export function sanitizeBlocksDailyState(raw: any): BlocksDailyState {
  const defaults = createDefaultBlocksDailyState();
  if (!raw || typeof raw !== "object") return defaults;
  const dailyCompleted: Record<string, BlocksDailyRecord> = {};
  if (raw.dailyCompleted && typeof raw.dailyCompleted === "object") {
    for (const [dateKey, entry] of Object.entries(raw.dailyCompleted as Record<string, any>)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !entry || typeof entry !== "object") continue;
      dailyCompleted[dateKey] = {
        score: Math.max(0, Math.floor(Number(entry.score) || 0)),
        linesCleared: Math.max(0, Math.floor(Number(entry.linesCleared) || 0)),
        bestCombo: Math.max(0, Math.floor(Number(entry.bestCombo) || 0)),
        mode: entry.mode === "rush" ? "rush" : "classic",
        completedAt:
          typeof entry.completedAt === "string" && !Number.isNaN(Date.parse(entry.completedAt))
            ? entry.completedAt
            : new Date().toISOString(),
      };
    }
  }
  const dailyDates = Object.keys(dailyCompleted).sort();
  const lastDailyCompletedDate =
    typeof raw.lastDailyCompletedDate === "string" && dailyCompleted[raw.lastDailyCompletedDate]
      ? raw.lastDailyCompletedDate
      : dailyDates[dailyDates.length - 1] || null;
  const dailyStreak = Math.max(
    0,
    Math.floor(Number(raw.dailyStreak) || 0),
    dailyDates.length > 0 ? 1 : 0
  );
  const updatedAt = Math.max(0, Number(raw.updatedAt) || 0);
  return {
    dailyCompleted,
    dailyStreak,
    lastDailyCompletedDate,
    updatedAt,
  };
}

export function loadBlocksDailyState(uid?: string | null): BlocksDailyState {
  if (typeof window === "undefined") return createDefaultBlocksDailyState();
  try {
    const raw = localStorage.getItem(getBlocksDailyKey(uid));
    if (!raw) return createDefaultBlocksDailyState();
    return sanitizeBlocksDailyState(JSON.parse(raw));
  } catch {
    return createDefaultBlocksDailyState();
  }
}

export function saveBlocksDailyState(
  state: BlocksDailyState,
  uid?: string | null,
  options?: BlocksStorageSaveOptions & { preserveUpdatedAt?: boolean }
): void {
  if (typeof window === "undefined") return;
  try {
    const sanitized = sanitizeBlocksDailyState(state);
    if (!options?.preserveUpdatedAt) {
      sanitized.updatedAt = Date.now();
    }
    localStorage.setItem(getBlocksDailyKey(uid), JSON.stringify(sanitized));
    notifyBlocksStorageUpdated(uid, options);
  } catch {
    // Ignore storage write failures
  }
}

function getPreviousDateKey(dateKey: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const [y, m, d] = dateKey.split("-").map((n) => parseInt(n, 10));
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().slice(0, 10);
}

/**
 * Write-once Daily Challenge completion recorder for Block Sync.
 */
export function recordBlocksDailyCompletion(
  uid: string | null | undefined,
  dateKey: string,
  entry: Omit<BlocksDailyRecord, "completedAt">
): { recorded: boolean; state: BlocksDailyState } {
  const current = loadBlocksDailyState(uid);
  if (current.dailyCompleted[dateKey]) {
    return { recorded: false, state: current };
  }
  const prevDay = getPreviousDateKey(dateKey);
  const nextStreak =
    prevDay && current.lastDailyCompletedDate === prevDay
      ? Math.max(1, current.dailyStreak + 1)
      : Math.max(1, current.dailyStreak > 0 && current.lastDailyCompletedDate === dateKey ? current.dailyStreak : 1);

  const nextState: BlocksDailyState = {
    dailyCompleted: {
      ...current.dailyCompleted,
      [dateKey]: {
        score: Math.max(0, Math.floor(Number(entry.score) || 0)),
        linesCleared: Math.max(0, Math.floor(Number(entry.linesCleared) || 0)),
        bestCombo: Math.max(0, Math.floor(Number(entry.bestCombo) || 0)),
        mode: entry.mode === "rush" ? "rush" : "classic",
        completedAt: new Date().toISOString(),
      },
    },
    dailyStreak: nextStreak,
    lastDailyCompletedDate: dateKey,
    updatedAt: Date.now(),
  };
  saveBlocksDailyState(nextState, uid, { source: "local" });
  return { recorded: true, state: nextState };
}

export function hasSeenBlocksTutorial(uid?: string | null): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (localStorage.getItem(getBlocksTutorialSeenKey(uid)) === "1") {
      return true;
    }
    // Preserve pre-existing guest tutorial completion unless explicitly reset
    if (
      isBlocksGuestIdentity(uid) &&
      getLocalBlocksResetAt(uid) === 0 &&
      localStorage.getItem(LEGACY_TUTORIAL_KEY) === "1"
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function markBlocksTutorialSeen(
  uid?: string | null,
  options?: BlocksStorageSaveOptions
): void {
  if (typeof window === "undefined") return;
  try {
    const key = getBlocksTutorialSeenKey(uid);
    if (localStorage.getItem(key) === "1") return;
    localStorage.setItem(key, "1");
    notifyBlocksStorageUpdated(uid, options);
  } catch {
    // Ignore storage write failures
  }
}

/**
 * Persists an in-progress solo Block Sync board locally while explicitly skipping cloud pushes.
 */
export function saveBlocksSoloSessionLocalOnly(
  session: BlocksSavedSession,
  uid?: string | null
): void {
  saveBlocksSavedSession(session, uid);
  notifyBlocksStorageUpdated(uid, { source: "local", skipCloudSync: true });
}

export function clearBlocksSoloSessionLocalOnly(uid?: string | null): void {
  clearBlocksSavedSession(uid);
  notifyBlocksStorageUpdated(uid, { source: "local", skipCloudSync: true });
}

export function getBlocksSavedSoloSession(uid?: string | null): BlocksSavedSession | null {
  return loadBlocksSavedSession(uid);
}

/**
 * Resets strictly Block Sync local state for the active UID (vault, saved solo session,
 * daily challenge records, settings, tutorial flag, and blocksResetAt). Never touches
 * Friends, Ghost Mode, Sudoku Sync, or Memory Sync.
 */
export function resetBlocksLocalData(uid?: string | null): number {
  const resetTs = Date.now();
  if (typeof window === "undefined") return resetTs;
  try {
    localStorage.removeItem(getBlocksVaultKey(uid));
    localStorage.removeItem(getBlocksSavedSessionKey(uid));
    localStorage.removeItem(getBlocksDailyKey(uid));
    localStorage.removeItem(getBlocksSettingsKey(uid));
    localStorage.removeItem(getBlocksTutorialSeenKey(uid));
    localStorage.removeItem(LEGACY_TUTORIAL_KEY);
    setLocalBlocksResetAt(uid, resetTs);
  } catch {
    // Ignore storage write failures
  }
  notifyBlocksStorageUpdated(uid, { source: "reset", skipCloudSync: true });
  return resetTs;
}

export function toBlocksCloudPayload(uid?: string | null): BlocksCloudVaultPayload {
  const vault = loadBlocksVault(uid);
  const daily = loadBlocksDailyState(uid);
  return {
    version: 1,
    bestScore: vault.bestScore,
    gamesPlayed: vault.gamesPlayed ?? 0,
    topRuns: vault.topRuns ?? [],
    recentMatches: vault.recentMatches ?? [],
    dailyCompleted: daily.dailyCompleted,
    dailyStreak: daily.dailyStreak,
    lastDailyCompletedDate: daily.lastDailyCompletedDate,
    updatedAt: Math.max(vault.updatedAt || 0, daily.updatedAt || 0, Date.now()),
  };
}

export function mergeBlocksVaults(
  uid: string | null | undefined,
  cloudVaultRaw: any,
  cloudResetAt: number = 0,
  localResetAt: number = 0
): { merged: BlocksCloudVaultPayload; needsCloudPush: boolean } {
  const localVault = loadBlocksVault(uid);
  const localDaily = loadBlocksDailyState(uid);
  const localUpdatedAt = Math.max(localVault.updatedAt || 0, localDaily.updatedAt || 0);

  const cloudBest = Math.max(0, Math.floor(Number(cloudVaultRaw?.bestScore) || 0));
  const cloudGamesPlayed = Math.max(0, Math.floor(Number(cloudVaultRaw?.gamesPlayed) || 0));
  const cloudTopRuns: BlocksRunEntry[] = Array.isArray(cloudVaultRaw?.topRuns)
    ? cloudVaultRaw.topRuns
    : [];
  const cloudRecentMatches: BlocksMatchRecord[] = Array.isArray(cloudVaultRaw?.recentMatches)
    ? cloudVaultRaw.recentMatches
    : [];
  const cloudDaily = sanitizeBlocksDailyState(cloudVaultRaw);
  const cloudUpdatedAt = Math.max(0, Number(cloudVaultRaw?.updatedAt) || 0);

  // Offline local reset happened more recently than cloud data -> preserve wiped/post-reset local state
  if (localResetAt > cloudResetAt && localResetAt >= cloudUpdatedAt) {
    if (localUpdatedAt > localResetAt) {
      return {
        merged: {
          version: 1,
          bestScore: localVault.bestScore,
          gamesPlayed: localVault.gamesPlayed ?? 0,
          topRuns: localVault.topRuns ?? [],
          recentMatches: localVault.recentMatches ?? [],
          dailyCompleted: localDaily.dailyCompleted,
          dailyStreak: localDaily.dailyStreak,
          lastDailyCompletedDate: localDaily.lastDailyCompletedDate,
          updatedAt: localUpdatedAt,
        },
        needsCloudPush: true,
      };
    }
    const emptyVault: BlocksVault = {
      bestScore: 0,
      updatedAt: localResetAt,
      gamesPlayed: 0,
      topRuns: [],
      recentMatches: [],
    };
    const emptyDaily: BlocksDailyState = {
      ...createDefaultBlocksDailyState(),
      updatedAt: localResetAt,
    };
    saveBlocksVault(emptyVault, uid);
    saveBlocksDailyState(emptyDaily, uid, { source: "cloud", preserveUpdatedAt: true, skipCloudSync: true });
    return {
      merged: {
        version: 1,
        ...emptyVault,
        dailyCompleted: {},
        dailyStreak: 0,
        lastDailyCompletedDate: null,
      },
      needsCloudPush: true,
    };
  }

  // Cloud reset occurred after local data -> adopt clean/newer cloud state
  if (cloudResetAt > localUpdatedAt) {
    const cleanVault: BlocksVault = {
      bestScore: cloudBest,
      updatedAt: cloudUpdatedAt || cloudResetAt,
      gamesPlayed: cloudGamesPlayed,
      topRuns: cloudTopRuns,
      recentMatches: cloudRecentMatches,
    };
    clearBlocksSavedSession(uid);
    saveBlocksVault(cleanVault, uid);
    saveBlocksDailyState(
      {
        ...cloudDaily,
        updatedAt: cloudUpdatedAt || cloudResetAt,
      },
      uid,
      { source: "cloud", preserveUpdatedAt: true, skipCloudSync: true }
    );
    return {
      merged: {
        version: 1,
        bestScore: cleanVault.bestScore,
        gamesPlayed: cleanVault.gamesPlayed ?? 0,
        topRuns: cloudTopRuns,
        recentMatches: cloudRecentMatches,
        dailyCompleted: cloudDaily.dailyCompleted,
        dailyStreak: cloudDaily.dailyStreak,
        lastDailyCompletedDate: cloudDaily.lastDailyCompletedDate,
        updatedAt: cloudUpdatedAt || cloudResetAt,
      },
      needsCloudPush: false,
    };
  }

  // Merge topRuns deduplicated
  const seenRunIds = new Set<string>();
  const combinedRuns: BlocksRunEntry[] = [];
  for (const run of [...(localVault.topRuns || []), ...cloudTopRuns]) {
    if (!run || typeof run !== "object" || !run.id) continue;
    if (seenRunIds.has(run.id)) continue;
    seenRunIds.add(run.id);
    combinedRuns.push({
      id: String(run.id),
      score: Math.max(0, Math.floor(Number(run.score) || 0)),
      achievedAt: Math.max(0, Number(run.achievedAt) || 0),
    });
  }
  combinedRuns.sort((a, b) => b.score - a.score || b.achievedAt - a.achievedAt);
  const topRuns = combinedRuns.slice(0, 15);

  // Merge recentMatches deduplicated reverse-chronological
  const seenMatchIds = new Set<string>();
  const combinedMatches: BlocksMatchRecord[] = [];
  for (const m of [...(localVault.recentMatches || []), ...cloudRecentMatches]) {
    if (!m || typeof m !== "object" || !m.id) continue;
    if (seenMatchIds.has(m.id)) continue;
    seenMatchIds.add(m.id);
    combinedMatches.push(m);
  }
  combinedMatches.sort(
    (a, b) => (Date.parse(b.playedAt) || 0) - (Date.parse(a.playedAt) || 0)
  );
  const recentMatches = combinedMatches.slice(0, 50);

  const mergedDailyCompleted: Record<string, BlocksDailyRecord> = {
    ...cloudDaily.dailyCompleted,
    ...localDaily.dailyCompleted,
  };
  const dailyDates = Object.keys(mergedDailyCompleted).sort();
  const lastDailyCompletedDate =
    dailyDates[dailyDates.length - 1] ||
    localDaily.lastDailyCompletedDate ||
    cloudDaily.lastDailyCompletedDate ||
    null;
  const dailyStreak = Math.max(
    localDaily.dailyStreak || 0,
    cloudDaily.dailyStreak || 0,
    dailyDates.length > 0 ? 1 : 0
  );

  const bestScore = Math.max(
    localVault.bestScore || 0,
    cloudBest,
    topRuns[0]?.score || 0
  );
  const gamesPlayed = Math.max(
    localVault.gamesPlayed || 0,
    cloudGamesPlayed,
    recentMatches.length
  );
  const mergedUpdatedAt = Math.max(localUpdatedAt, cloudUpdatedAt);

  saveBlocksVault(
    {
      bestScore,
      updatedAt: mergedUpdatedAt,
      gamesPlayed,
      topRuns,
      recentMatches,
    },
    uid
  );
  saveBlocksDailyState(
    {
      dailyCompleted: mergedDailyCompleted,
      dailyStreak,
      lastDailyCompletedDate,
      updatedAt: mergedUpdatedAt,
    },
    uid,
    { source: "cloud", preserveUpdatedAt: true, skipCloudSync: true }
  );

  const persistedVault = loadBlocksVault(uid);
  const needsCloudPush =
    !cloudVaultRaw ||
    localUpdatedAt > cloudUpdatedAt ||
    (persistedVault.bestScore || 0) > cloudBest ||
    (persistedVault.gamesPlayed || 0) > cloudGamesPlayed ||
    (persistedVault.recentMatches?.length || 0) > cloudRecentMatches.length ||
    Object.keys(mergedDailyCompleted).length > Object.keys(cloudDaily.dailyCompleted).length;

  return {
    merged: {
      version: 1,
      bestScore: persistedVault.bestScore,
      gamesPlayed: persistedVault.gamesPlayed ?? 0,
      topRuns: persistedVault.topRuns ?? [],
      recentMatches: persistedVault.recentMatches ?? [],
      dailyCompleted: mergedDailyCompleted,
      dailyStreak,
      lastDailyCompletedDate,
      updatedAt: mergedUpdatedAt,
    },
    needsCloudPush,
  };
}

export function mergeBlocksSettings(
  localSettings: BlocksSettingsData,
  cloudSettingsRaw: any,
  cloudResetAt: number = 0,
  localResetAt: number = 0
): { merged: BlocksSettingsData; needsCloudPush: boolean } {
  const safeLocal = sanitizeBlocksSettings(localSettings);
  const safeCloud = sanitizeBlocksSettings(cloudSettingsRaw);

  if (localResetAt > cloudResetAt && localResetAt >= (safeCloud.updatedAt || 0)) {
    if ((safeLocal.updatedAt || 0) > localResetAt) {
      return { merged: safeLocal, needsCloudPush: true };
    }
    return {
      merged: {
        ...createDefaultBlocksSettings(),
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

  if (
    cloudResetAt > (safeLocal.updatedAt || 0) ||
    (safeCloud.updatedAt || 0) >= (safeLocal.updatedAt || 0)
  ) {
    return { merged: safeCloud, needsCloudPush: false };
  }
  return { merged: safeLocal, needsCloudPush: true };
}
