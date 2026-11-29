import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "../../firebase";
import { getOrCreateGuestIdentity } from "../../utils/storageEngine";
import { resolveCanonicalMemoryAuthUid } from "./memoryMultiplayer";

export interface MemoryDailyCloudPayload {
  guestId?: string;
  name: string;
  score: number;
  moves: number;
  elapsedSeconds: number;
  accuracyPct: number;
  maxStreak: number;
  completedAt: string;
}

export interface MemoryDailyLeaderboardEntry {
  id: string;
  authUid: string;
  guestId?: string;
  name: string;
  score: number;
  moves: number;
  elapsedSeconds: number;
  accuracyPct: number;
  maxStreak: number;
  completedAt: string;
  isSelf: boolean;
}

export interface SubmitMemoryDailyResult {
  saved: boolean;
  alreadySubmitted: boolean;
  entries: MemoryDailyLeaderboardEntry[];
}

export interface MemoryDailySelfStanding {
  dateKey: string;
  userEntry: MemoryDailyLeaderboardEntry | null;
  userRank: number | null;
}

const selfStandingCache = new Map<string, MemoryDailySelfStanding>();
let latestSelfStanding: MemoryDailySelfStanding | null = null;

export function getCachedMemoryDailySelfStanding(
  dateKey?: string
): MemoryDailySelfStanding | null {
  const cleanDate = String(dateKey || "").trim();
  const selfAuthUid = auth.currentUser?.uid || null;
  if (cleanDate && selfAuthUid) {
    const exact = selfStandingCache.get(`${cleanDate}:${selfAuthUid}`);
    if (exact) return exact;
  }
  if (!cleanDate && latestSelfStanding) {
    return latestSelfStanding;
  }
  if (cleanDate && latestSelfStanding && latestSelfStanding.dateKey === cleanDate) {
    return latestSelfStanding;
  }
  return null;
}

/**
 * Fetches the active user's own Memory Daily completion doc and computes their rank
 * using a single getDoc + getCountFromServer(score > userEntry.score).
 */
export async function fetchMemoryDailySelfStanding(
  dateKey: string
): Promise<MemoryDailySelfStanding> {
  const cleanDate = String(dateKey || "").trim();
  const selfAuthUid = auth.currentUser?.uid || null;
  if (!cleanDate || !selfAuthUid || (typeof navigator !== "undefined" && !navigator.onLine)) {
    return { dateKey: cleanDate, userEntry: null, userRank: null };
  }

  try {
    const selfGuestId = getOrCreateGuestIdentity().id;
    const colRef = collection(db, "memory_daily_challenges", cleanDate, "completions");
    const userDocRef = doc(colRef, selfAuthUid);
    const userSnap = await getDoc(userDocRef);
    if (!userSnap.exists() || !userSnap.data()) {
      const emptyStanding: MemoryDailySelfStanding = {
        dateKey: cleanDate,
        userEntry: null,
        userRank: null,
      };
      selfStandingCache.set(`${cleanDate}:${selfAuthUid}`, emptyStanding);
      latestSelfStanding = emptyStanding;
      return emptyStanding;
    }

    const userEntry = mapCompletionDoc(
      userSnap.id,
      userSnap.data() as Record<string, any>,
      selfAuthUid,
      selfGuestId
    );
    let userRank: number | null = null;
    try {
      const higherCountSnap = await getCountFromServer(
        query(colRef, where("score", ">", userEntry.score))
      );
      userRank = (higherCountSnap.data().count || 0) + 1;
    } catch {
      userRank = 21;
    }

    const standing: MemoryDailySelfStanding = {
      dateKey: cleanDate,
      userEntry,
      userRank,
    };
    selfStandingCache.set(`${cleanDate}:${selfAuthUid}`, standing);
    latestSelfStanding = standing;
    return standing;
  } catch {
    return { dateKey: cleanDate, userEntry: null, userRank: null };
  }
}

function compareDailyEntries(
  a: MemoryDailyLeaderboardEntry,
  b: MemoryDailyLeaderboardEntry
): number {
  if (a.score !== b.score) return b.score - a.score;
  if (a.moves !== b.moves) return a.moves - b.moves;
  if (a.elapsedSeconds !== b.elapsedSeconds) return a.elapsedSeconds - b.elapsedSeconds;
  return String(a.completedAt || "").localeCompare(String(b.completedAt || ""));
}

function mapCompletionDoc(
  docId: string,
  data: Record<string, any>,
  selfAuthUid: string | null,
  selfGuestId: string
): MemoryDailyLeaderboardEntry {
  const rowAuthUid = String(data.authUid || docId || "");
  const rowGuestId = data.guestId ? String(data.guestId) : undefined;
  const isSelf = Boolean(
    (selfAuthUid && rowAuthUid === selfAuthUid) ||
      (selfGuestId && rowGuestId && rowGuestId === selfGuestId)
  );
  return {
    id: docId,
    authUid: rowAuthUid,
    guestId: rowGuestId,
    name: String(data.name || "Player").trim().slice(0, 50) || "Player",
    score: Math.max(0, Math.floor(Number(data.score) || 0)),
    moves: Math.max(0, Math.floor(Number(data.moves) || 0)),
    elapsedSeconds: Math.max(0, Math.floor(Number(data.elapsedSeconds) || 0)),
    accuracyPct: Math.min(100, Math.max(0, Math.round(Number(data.accuracyPct) || 0))),
    maxStreak: Math.max(0, Math.floor(Number(data.maxStreak) || 0)),
    completedAt: String(data.completedAt || ""),
    isSelf,
  };
}

/**
 * Queries top 20 official Memory Sync daily completions for `dateKey`,
 * ordered by score desc, moves asc, elapsedSeconds asc.
 * Gracefully falls back to [] offline or if permissions/indexes fail.
 */
export async function fetchMemoryDailyTop20(
  dateKey: string
): Promise<MemoryDailyLeaderboardEntry[]> {
  const cleanDate = String(dateKey || "").trim();
  if (!cleanDate || (typeof navigator !== "undefined" && !navigator.onLine)) {
    return [];
  }

  const selfAuthUid = auth.currentUser?.uid || null;
  const selfGuestId = getOrCreateGuestIdentity().id;
  const colRef = collection(db, "memory_daily_challenges", cleanDate, "completions");

  let docsSnap;
  try {
    docsSnap = await Promise.race([
      getDocs(
        query(
          colRef,
          orderBy("score", "desc"),
          orderBy("moves", "asc"),
          orderBy("elapsedSeconds", "asc"),
          limit(20)
        )
      ),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("daily-top20-timeout")), 3500)
      ),
    ]);
  } catch {
    // Bounded fallback if composite index is missing: fetch top 50 by score (never unbounded col scan)
    try {
      docsSnap = await Promise.race([
        getDocs(query(colRef, orderBy("score", "desc"), limit(50))),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("daily-top20-fallback-timeout")), 3500)
        ),
      ]);
    } catch {
      return [];
    }
  }

  const entries: MemoryDailyLeaderboardEntry[] = [];
  docsSnap.forEach((docSnap) => {
    const data = docSnap.data() as Record<string, any> | undefined;
    if (!data) return;
    entries.push(mapCompletionDoc(docSnap.id, data, selfAuthUid, selfGuestId));
  });

  const sortedTop20 = entries.sort(compareDailyEntries).slice(0, 20);
  const selfIdx = sortedTop20.findIndex((e) => e.isSelf);
  if (selfIdx !== -1 && selfAuthUid) {
    const inTopStanding: MemoryDailySelfStanding = {
      dateKey: cleanDate,
      userEntry: sortedTop20[selfIdx],
      userRank: selfIdx + 1,
    };
    selfStandingCache.set(`${cleanDate}:${selfAuthUid}`, inTopStanding);
    latestSelfStanding = inTopStanding;
  } else if (selfAuthUid) {
    await Promise.race([
      fetchMemoryDailySelfStanding(cleanDate),
      new Promise<void>((resolve) => setTimeout(resolve, 2500)),
    ]);
  }

  return sortedTop20;
}

export async function fetchMemoryDailyLeaderboardWithRank(dateKey: string): Promise<{
  entries: MemoryDailyLeaderboardEntry[];
  userEntry: MemoryDailyLeaderboardEntry | null;
  userRank: number | null;
}> {
  const entries = await fetchMemoryDailyTop20(dateKey);
  const selfIdx = entries.findIndex((e) => e.isSelf);
  if (selfIdx !== -1) {
    return { entries, userEntry: entries[selfIdx], userRank: selfIdx + 1 };
  }
  const standing =
    getCachedMemoryDailySelfStanding(dateKey) ||
    (await fetchMemoryDailySelfStanding(dateKey));
  return {
    entries,
    userEntry: standing.userEntry,
    userRank: standing.userRank,
  };
}

/**
 * Write-once cloud submission for Memory Sync Daily Challenge (`!isExhibition`).
 * Never overwrites an existing `/memory_daily_challenges/{dateKey}/completions/{authUid}` doc.
 */
export async function submitMemoryDailyCompletion(
  dateKey: string,
  payload: MemoryDailyCloudPayload
): Promise<SubmitMemoryDailyResult> {
  const cleanDate = String(dateKey || "").trim();
  if (!cleanDate || (typeof navigator !== "undefined" && !navigator.onLine)) {
    return { saved: false, alreadySubmitted: false, entries: [] };
  }

  try {
    const authUid = await resolveCanonicalMemoryAuthUid();
    if (!authUid) {
      return { saved: false, alreadySubmitted: false, entries: [] };
    }

    const guestIdentity = getOrCreateGuestIdentity();
    const safeName =
      String(payload.name || guestIdentity.displayName || "Player")
        .trim()
        .slice(0, 50) || "Player";

    const completionRef = doc(
      db,
      "memory_daily_challenges",
      cleanDate,
      "completions",
      authUid
    );

    const existingSnap = await getDoc(completionRef);
    if (existingSnap.exists()) {
      const entries = await fetchMemoryDailyTop20(cleanDate);
      return { saved: false, alreadySubmitted: true, entries };
    }

    await setDoc(completionRef, {
      authUid,
      guestId: payload.guestId || guestIdentity.id,
      name: safeName,
      score: Math.max(0, Math.floor(payload.score)),
      moves: Math.max(0, Math.floor(payload.moves)),
      elapsedSeconds: Math.max(0, Math.floor(payload.elapsedSeconds)),
      accuracyPct: Math.min(100, Math.max(0, Math.round(payload.accuracyPct))),
      maxStreak: Math.max(0, Math.floor(payload.maxStreak)),
      completedAt: payload.completedAt || new Date().toISOString(),
      createdAt: serverTimestamp(),
    });

    const entries = await fetchMemoryDailyTop20(cleanDate);
    return { saved: true, alreadySubmitted: false, entries };
  } catch (err) {
    console.warn("[MemoryDailyCloud] Write-once daily sync deferred/offline:", err);
    return { saved: false, alreadySubmitted: false, entries: [] };
  }
}
