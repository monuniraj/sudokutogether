import { signInAnonymously } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  serverTimestamp,
  setDoc,
} from "firebase/firestore";
import { auth, db } from "../../firebase";
import type {
  ClassicGridSize,
  FlashTileCount,
  MemoryCategoryId,
  MemoryMode,
  MemoryParticipantResult,
  MemoryRoomConfig,
  MemoryRoomStandingEntry,
} from "./memoryTypes";

const ALL_MEMORY_CATEGORIES: readonly MemoryCategoryId[] = [
  "nature",
  "animals",
  "food",
  "space",
  "flags",
  "everyday",
];

function sanitizeRoomCategories(raw: unknown): MemoryCategoryId[] {
  if (!Array.isArray(raw)) return [...ALL_MEMORY_CATEGORIES];
  const valid = raw.filter((c): c is MemoryCategoryId =>
    ALL_MEMORY_CATEGORIES.includes(c as MemoryCategoryId)
  );
  return valid.length > 0 ? Array.from(new Set(valid)) : [...ALL_MEMORY_CATEGORIES];
}

export function getMemorySeedDocId(roomCode: string): string {
  return String(roomCode || "").trim().replace(/\//g, "_");
}

/** Ensures a Firebase Auth UID is active before writing to /rooms or /challenge_results. */
export async function resolveCanonicalMemoryAuthUid(): Promise<string | null> {
  if (auth.currentUser?.uid) {
    return auth.currentUser.uid;
  }
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return null;
  }
  try {
    const cred = await Promise.race([
      signInAnonymously(auth),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 3500)),
    ]);
    return (cred as any)?.user?.uid || auth.currentUser?.uid || null;
  } catch {
    return auth.currentUser?.uid || null;
  }
}

export async function hashMemoryRoomPin(pin: string, salt: string): Promise<string> {
  const cleanPin = String(pin || "").trim();
  if (!cleanPin) return "";
  try {
    const data = new TextEncoder().encode(
      cleanPin.toLowerCase() + ":" + String(salt || "").trim()
    );
    const hashBuffer = await crypto.subtle.digest("SHA-256", data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return cleanPin;
  }
}

/**
 * Personal Best Score Retention comparator for Memory Sync multiplayer rooms:
 * win/completed > higher score > fewer moves > lower elapsedSeconds.
 */
export function isBetterMemoryResult(
  next: Pick<MemoryParticipantResult, "completed" | "score" | "moves" | "elapsedSeconds">,
  prev: Pick<MemoryParticipantResult, "completed" | "score" | "moves" | "elapsedSeconds"> | null | undefined
): boolean {
  if (!prev) return true;
  const nextDone = Boolean(next.completed);
  const prevDone = Boolean(prev.completed);
  if (nextDone !== prevDone) {
    return nextDone;
  }
  if (next.score !== prev.score) {
    return next.score > prev.score;
  }
  if (next.moves > 0 && prev.moves > 0 && next.moves !== prev.moves) {
    return next.moves < prev.moves;
  }
  if (next.elapsedSeconds !== prev.elapsedSeconds) {
    return next.elapsedSeconds < prev.elapsedSeconds;
  }
  return false;
}

export function parseMemoryRoomConfigFromDoc(
  roomCode: string,
  rData: Record<string, any> | null | undefined,
  selfCandidateIds?: Set<string>
): MemoryRoomConfig {
  const mode: MemoryMode =
    rData?.mode === "smart" || rData?.memoryMode === "smart"
      ? "smart"
      : rData?.mode === "flash" || rData?.memoryMode === "flash"
        ? "flash"
        : "classic";

  const rawTileCount = Number(rData?.tileCount ?? rData?.memoryTileCount ?? rData?.gridSize);
  const flashCount: FlashTileCount =
    rawTileCount === 8 || rawTileCount === 10 ? rawTileCount : 6;
  const rawGrid = String(rData?.gridSize ?? rData?.memoryGridSize ?? "4x4");
  const classicGrid: ClassicGridSize =
    rawGrid === "4x5" || rawGrid === "6x6" ? rawGrid : "4x4";

  const gridSize: ClassicGridSize | FlashTileCount =
    mode === "flash" ? flashCount : classicGrid;

  const categories = sanitizeRoomCategories(rData?.categories ?? rData?.memoryCategories);
  const seed =
    rData?.seed !== undefined && rData?.seed !== null && String(rData.seed).trim() !== ""
      ? rData.seed
      : `memory-${roomCode}`;

  const isHost = Boolean(
    selfCandidateIds &&
      ((rData?.hostId && selfCandidateIds.has(String(rData.hostId))) ||
        (rData?.createdById && selfCandidateIds.has(String(rData.createdById))))
  );

  // Competitive Anti-Cheat Lock: initialWavePeek defaults strictly to false unless explicitly enabled
  const initialWavePeek = rData?.initialWavePeek === true || rData?.memoryWavePeek === true;
  const timeRush = mode === "classic" && Boolean(rData?.timeRush ?? rData?.memoryTimeRush);

  return {
    roomCode,
    gameType: "memory",
    seed,
    mode,
    gridSize,
    ...(mode === "flash" ? { tileCount: flashCount } : {}),
    categories,
    initialWavePeek,
    timeRush,
    isHost,
    isLocked: Boolean(rData?.isLocked || rData?.pin || rData?.pinHash),
  };
}

export interface CreateMemoryRoomOptions {
  roomCode?: string;
  seed?: string | number;
  mode: MemoryMode;
  gridSize: ClassicGridSize | FlashTileCount;
  categories: MemoryCategoryId[];
  initialWavePeek?: boolean;
  timeRush?: boolean;
  isLocked?: boolean;
  pin?: string;
  hostName: string;
  guestId?: string;
}

export async function createMemoryRoom(
  options: CreateMemoryRoomOptions
): Promise<{ success: boolean; roomConfig?: MemoryRoomConfig; error?: string }> {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return { success: false, error: "You are offline. Connect to create a room." };
  }

  const authUid = await resolveCanonicalMemoryAuthUid();
  if (!authUid) {
    return { success: false, error: "Could not authenticate session for multiplayer." };
  }

  const roomCode =
    options.roomCode && /^\d{6}$/.test(options.roomCode.trim())
      ? options.roomCode.trim()
      : String(Math.floor(100000 + Math.random() * 900000));
  const seed = options.seed ?? `${roomCode}-${Date.now().toString(36)}`;
  const categories = sanitizeRoomCategories(options.categories);
  const initialWavePeek = Boolean(options.initialWavePeek);
  const timeRush = options.mode === "classic" && Boolean(options.timeRush);
  const flashTileCount: FlashTileCount | undefined =
    options.mode === "flash"
      ? options.gridSize === 8 || options.gridSize === 10
        ? options.gridSize
        : 6
      : undefined;
  const cleanGridSize: ClassicGridSize | FlashTileCount =
    options.mode === "flash"
      ? (flashTileCount as FlashTileCount)
      : options.gridSize === "4x5" || options.gridSize === "6x6"
        ? options.gridSize
        : "4x4";

  const cleanPin = String(options.pin || "").trim();
  const isLocked = Boolean(options.isLocked && cleanPin.length > 0);
  const pinHash = isLocked ? await hashMemoryRoomPin(cleanPin, roomCode) : "";
  const hostName = String(options.hostName || "Player").trim().slice(0, 50) || "Player";
  const docId = getMemorySeedDocId(roomCode);

  const roomConfig: MemoryRoomConfig = {
    roomCode,
    gameType: "memory",
    seed,
    mode: options.mode,
    gridSize: cleanGridSize,
    ...(flashTileCount ? { tileCount: flashTileCount } : {}),
    categories,
    initialWavePeek,
    timeRush,
    isHost: true,
    isLocked,
  };

  try {
    await setDoc(doc(db, "rooms", roomCode), {
      roomCode,
      gameType: "memory",
      seed,
      mode: options.mode,
      memoryMode: options.mode,
      gridSize: cleanGridSize,
      memoryGridSize: cleanGridSize,
      ...(flashTileCount
        ? { tileCount: flashTileCount, memoryTileCount: flashTileCount }
        : {}),
      categories,
      memoryCategories: categories,
      initialWavePeek,
      memoryWavePeek: initialWavePeek,
      timeRush,
      memoryTimeRush: timeRush,
      hostId: authUid,
      hostGuestId: options.guestId || authUid,
      hostName,
      createdById: authUid,
      createdByName: hostName,
      isLocked,
      pinHash,
      status: "active",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
      expiresAt: 0,
    });

    const participantStub = {
      id: authUid,
      uid: authUid,
      userId: authUid,
      authUid,
      guestId: options.guestId || authUid,
      challengeId: docId,
      playerName: hostName,
      displayName: hostName,
      name: hostName,
      score: 0,
      moves: 0,
      elapsedSeconds: 0,
      timeSec: 0,
      mistakes: 0,
      accuracyPct: 0,
      maxStreak: 0,
      completed: false,
      isWon: false,
      isPending: true,
      status: "playing",
      gameType: "memory",
      updatedAt: serverTimestamp(),
    };

    await Promise.all([
      setDoc(doc(db, "rooms", roomCode, "players", authUid), participantStub, { merge: true }),
      setDoc(
        doc(db, "challenge_results", docId, "participants", authUid),
        participantStub,
        { merge: true }
      ),
    ]);

    return { success: true, roomConfig };
  } catch (err: any) {
    console.error("[MemoryMultiplayer] Failed to create Memory room:", err);
    return { success: false, error: "Could not create Memory Sync room." };
  }
}

export interface JoinMemoryRoomOptions {
  passwordOverride?: string;
  isDirectInvite?: boolean;
  playerName?: string;
  guestId?: string;
  preloadedRoomData?: Record<string, any> | null;
}

export async function joinMemoryRoom(
  roomCode: string,
  options?: JoinMemoryRoomOptions
): Promise<{
  success: boolean;
  roomConfig?: MemoryRoomConfig;
  roomData?: Record<string, any>;
  error?: string;
}> {
  const cleanCode = String(roomCode || "").trim();
  if (!cleanCode) {
    return { success: false, error: "Invalid room code." };
  }
  if (typeof navigator !== "undefined" && !navigator.onLine && !options?.preloadedRoomData) {
    return { success: false, error: "You are offline. Connect to join this room." };
  }

  const authUid = await resolveCanonicalMemoryAuthUid();
  if (!authUid) {
    return { success: false, error: "Authentication unavailable." };
  }

  let rData = options?.preloadedRoomData || null;
  if (!rData) {
    try {
      const snap = await getDoc(doc(db, "rooms", cleanCode));
      if (!snap.exists()) {
        return { success: false, error: "Room not found. Please check the 6-digit code." };
      }
      rData = snap.data();
    } catch (err) {
      console.error("[MemoryMultiplayer] Failed to read room:", err);
      return { success: false, error: "Failed to connect to room." };
    }
  }

  if (rData.status === "closed" || rData.isClosed) {
    return { success: false, error: "This room session is closed." };
  }
  if (String(rData.gameType || "sudoku") !== "memory") {
    return { success: false, error: "Room belongs to another game." };
  }

  const isLocked = Boolean(rData.isLocked);
  if (!options?.isDirectInvite && isLocked) {
    const storedHash = String(rData.pinHash || "").trim();
    const legacyPin = String(rData.pin || rData.roomPin || "").trim();
    if (storedHash || legacyPin) {
      const supplied = String(options?.passwordOverride || "").trim();
      if (!supplied) {
        return { success: false, error: "This room is locked. Please enter the room PIN." };
      }
      let matched = false;
      if (storedHash) {
        const computed = await hashMemoryRoomPin(supplied, cleanCode);
        matched = computed === storedHash;
      } else if (legacyPin) {
        matched = supplied === legacyPin;
      }
      if (!matched) {
        return { success: false, error: "Incorrect room PIN." };
      }
    }
  }

  const selfIds = new Set<string>(
    [authUid, options?.guestId].filter((v): v is string => Boolean(v))
  );
  const roomConfig = parseMemoryRoomConfigFromDoc(cleanCode, rData, selfIds);
  const playerName =
    String(options?.playerName || "Player").trim().slice(0, 50) || "Player";
  const docId = getMemorySeedDocId(cleanCode);

  try {
    const playerRef = doc(db, "rooms", cleanCode, "players", authUid);
    const challengeParticipantRef = doc(
      db,
      "challenge_results",
      docId,
      "participants",
      authUid
    );
    const existingSnap = await getDoc(playerRef);
    const existingData = existingSnap.exists() ? existingSnap.data() : null;
    const alreadyDone =
      Boolean(existingData?.completed) || existingData?.status === "completed";

    if (!alreadyDone) {
      const stubPayload = {
        id: authUid,
        uid: authUid,
        userId: authUid,
        authUid,
        guestId: options?.guestId || authUid,
        challengeId: docId,
        playerName,
        displayName: playerName,
        name: playerName,
        score: 0,
        moves: 0,
        elapsedSeconds: 0,
        timeSec: 0,
        mistakes: 0,
        accuracyPct: 0,
        maxStreak: 0,
        completed: false,
        isWon: false,
        isPending: true,
        status: "playing",
        gameType: "memory",
        updatedAt: serverTimestamp(),
      };
      await Promise.all([
        setDoc(playerRef, stubPayload, { merge: true }),
        setDoc(challengeParticipantRef, stubPayload, { merge: true }),
      ]);
    }
  } catch (err) {
    console.warn("[MemoryMultiplayer] Participant stub initialization warning:", err);
  }

  return { success: true, roomConfig, roomData: rData };
}

function mapDocToStanding(
  docId: string,
  d: Record<string, any>,
  selfIds: Set<string>
): MemoryRoomStandingEntry {
  const authUid = d.authUid ? String(d.authUid) : docId;
  const guestId = d.guestId ? String(d.guestId) : undefined;
  const isSelf =
    selfIds.has(docId) ||
    selfIds.has(authUid) ||
    Boolean(guestId && selfIds.has(guestId));

  const completed = Boolean(
    d.completed || d.status === "completed" || (d.isPending === false && d.isWon)
  );
  return {
    id: docId,
    authUid,
    guestId,
    name: String(d.displayName || d.name || d.playerName || "Player"),
    score: Math.max(0, Math.floor(Number(d.score) || 0)),
    moves: Math.max(0, Math.floor(Number(d.moves) || 0)),
    elapsedSeconds: Math.max(0, Math.floor(Number(d.elapsedSeconds ?? d.timeSec) || 0)),
    accuracyPct: Math.min(100, Math.max(0, Math.round(Number(d.accuracyPct) || 0))),
    maxStreak: Math.max(0, Math.floor(Number(d.maxStreak) || 0)),
    completed,
    isSelf,
  };
}

export function sortMemoryRoomStandings(
  entries: MemoryRoomStandingEntry[]
): MemoryRoomStandingEntry[] {
  return [...entries].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? -1 : 1;
    if (a.completed && b.completed) {
      if (b.score !== a.score) return b.score - a.score;
      if (a.moves > 0 && b.moves > 0 && a.moves !== b.moves) return a.moves - b.moves;
      if (a.elapsedSeconds !== b.elapsedSeconds) return a.elapsedSeconds - b.elapsedSeconds;
    }
    return a.name.localeCompare(b.name);
  });
}

export async function fetchMemoryRoomStandings(
  roomCode: string,
  selfAuthUid?: string | null,
  selfGuestId?: string | null
): Promise<MemoryRoomStandingEntry[]> {
  const cleanCode = String(roomCode || "").trim();
  if (!cleanCode) return [];
  const docId = getMemorySeedDocId(cleanCode);
  const selfIds = new Set<string>(
    [selfAuthUid, selfGuestId, auth.currentUser?.uid].filter((v): v is string => Boolean(v))
  );

  const byId = new Map<string, MemoryRoomStandingEntry>();
  try {
    const [playersSnap, participantsSnap] = await Promise.all([
      getDocs(collection(db, "rooms", cleanCode, "players")),
      getDocs(collection(db, "challenge_results", docId, "participants")),
    ]);

    playersSnap.forEach((pDoc) => {
      const entry = mapDocToStanding(pDoc.id, pDoc.data(), selfIds);
      byId.set(entry.authUid || entry.id, entry);
    });
    participantsSnap.forEach((pDoc) => {
      const entry = mapDocToStanding(pDoc.id, pDoc.data(), selfIds);
      const key = entry.authUid || entry.id;
      const existing = byId.get(key);
      if (!existing || isBetterMemoryResult(entry, existing)) {
        byId.set(key, entry);
      }
    });
  } catch (err) {
    console.warn("[MemoryMultiplayer] fetchMemoryRoomStandings warning:", err);
  }

  return sortMemoryRoomStandings(Array.from(byId.values()));
}

export function subscribeMemoryRoomPlayers(
  roomCode: string,
  onStandings: (standings: MemoryRoomStandingEntry[]) => void,
  selfAuthUid?: string | null,
  selfGuestId?: string | null
): () => void {
  const cleanCode = String(roomCode || "").trim();
  if (!cleanCode) return () => {};
  const selfIds = new Set<string>(
    [selfAuthUid, selfGuestId, auth.currentUser?.uid].filter((v): v is string => Boolean(v))
  );

  return onSnapshot(
    collection(db, "rooms", cleanCode, "players"),
    (snapshot) => {
      const entries: MemoryRoomStandingEntry[] = [];
      snapshot.forEach((docSnap) => {
        entries.push(mapDocToStanding(docSnap.id, docSnap.data(), selfIds));
      });
      onStandings(sortMemoryRoomStandings(entries));
    },
    (err) => {
      console.warn(`[MemoryMultiplayer] Snapshot error for room ${cleanCode}:`, err);
    }
  );
}

export async function submitMemoryRoomResult(
  roomCode: string,
  result: MemoryParticipantResult
): Promise<{
  savedBetterScore: boolean;
  previousBestScore: number | null;
  standings: MemoryRoomStandingEntry[];
}> {
  const cleanCode = String(roomCode || "").trim();
  if (!cleanCode) {
    return { savedBetterScore: false, previousBestScore: null, standings: [] };
  }

  const canonicalAuthUid =
    (await resolveCanonicalMemoryAuthUid()) || result.authUid || result.guestId || "";
  if (!canonicalAuthUid) {
    return { savedBetterScore: false, previousBestScore: null, standings: [] };
  }

  const safeName = String(result.name || "Player").trim().slice(0, 50) || "Player";
  const docId = getMemorySeedDocId(cleanCode);
  const roomPlayerRef = doc(db, "rooms", cleanCode, "players", canonicalAuthUid);
  const participantRef = doc(db, "challenge_results", docId, "participants", canonicalAuthUid);

  let previousBestScore: number | null = null;
  let shouldWrite = true;

  try {
    const [existingPlayerSnap, existingResultSnap] = await Promise.all([
      getDoc(roomPlayerRef),
      getDoc(participantRef),
    ]);

    const prevCandidates: Array<Pick<MemoryParticipantResult, "completed" | "score" | "moves" | "elapsedSeconds">> = [];
    for (const snap of [existingPlayerSnap, existingResultSnap]) {
      if (!snap.exists()) continue;
      const d = snap.data();
      const prevDone = Boolean(d?.completed || d?.status === "completed");
      if (prevDone || Number(d?.score || 0) > 0) {
        prevCandidates.push({
          completed: prevDone,
          score: Math.max(0, Math.floor(Number(d?.score) || 0)),
          moves: Math.max(0, Math.floor(Number(d?.moves) || 0)),
          elapsedSeconds: Math.max(0, Math.floor(Number(d?.elapsedSeconds ?? d?.timeSec) || 0)),
        });
      }
    }

    if (prevCandidates.length > 0) {
      let bestPrev = prevCandidates[0];
      for (let i = 1; i < prevCandidates.length; i++) {
        if (isBetterMemoryResult(prevCandidates[i], bestPrev)) {
          bestPrev = prevCandidates[i];
        }
      }
      if (bestPrev.completed) {
        previousBestScore = bestPrev.score;
      }
      shouldWrite = isBetterMemoryResult(result, bestPrev);
    }

    if (shouldWrite) {
      const clampedTime = Math.min(86400, Math.max(0, Math.floor(result.elapsedSeconds)));
      const clampedMistakes = Math.min(999, Math.max(0, Math.floor(result.moves)));
      const payload = {
        id: canonicalAuthUid,
        uid: canonicalAuthUid,
        userId: canonicalAuthUid,
        authUid: canonicalAuthUid,
        guestId: result.guestId || canonicalAuthUid,
        challengeId: docId,
        playerName: safeName,
        displayName: safeName,
        name: safeName,
        score: Math.max(0, Math.floor(result.score)),
        moves: Math.max(0, Math.floor(result.moves)),
        elapsedSeconds: clampedTime,
        timeSec: clampedTime,
        mistakes: clampedMistakes,
        accuracyPct: Math.min(100, Math.max(0, Math.round(result.accuracyPct))),
        maxStreak: Math.max(0, Math.floor(result.maxStreak)),
        completed: Boolean(result.completed),
        isWon: Boolean(result.completed),
        isPending: !result.completed,
        status: result.completed ? "completed" : "mistake_game_over",
        gameType: "memory",
        updatedAt: serverTimestamp(),
      };

      await Promise.all([
        setDoc(roomPlayerRef, payload, { merge: true }),
        setDoc(participantRef, payload, { merge: true }),
      ]);
    }

    // Keep /rooms/{roomCode} active & evergreen using rule-approved completion keys only
    await setDoc(
      doc(db, "rooms", cleanCode),
      {
        status: "active",
        lastCompletedUid: canonicalAuthUid,
        lastCompletedBy: safeName,
        lastCompletedTime: Math.min(86400, Math.max(0, Math.floor(result.elapsedSeconds))),
        lastCompletedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn("[MemoryMultiplayer] submitMemoryRoomResult error:", err);
  }

  const standings = await fetchMemoryRoomStandings(
    cleanCode,
    canonicalAuthUid,
    result.guestId
  );

  return {
    savedBetterScore: shouldWrite,
    previousBestScore,
    standings,
  };
}
