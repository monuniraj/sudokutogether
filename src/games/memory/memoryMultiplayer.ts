import { signInAnonymously } from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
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
  const roundId =
    typeof rData?.roundId === "string" && rData.roundId.trim()
      ? rData.roundId.trim()
      : undefined;

  return {
    roomCode,
    gameType: "memory",
    seed,
    ...(roundId ? { roundId } : {}),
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

export function createMemoryRoundId(): string {
  return `round_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export interface CreateMemoryRoomOptions {
  roomCode?: string;
  seed?: string | number;
  roundId?: string;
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
  const roundId =
    options.roundId && options.roundId.trim()
      ? options.roundId.trim()
      : createMemoryRoundId();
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
    roundId,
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
      roundId,
      round: 1,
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
      roundId,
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
  roundId?: string;
  forceResetRound?: boolean;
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
  const parsedConfig = parseMemoryRoomConfigFromDoc(cleanCode, rData, selfIds);
  const activeRoundId =
    options?.roundId && options.roundId.trim()
      ? options.roundId.trim()
      : parsedConfig.roundId;
  const finalRoomConfig: MemoryRoomConfig = activeRoundId
    ? { ...parsedConfig, roundId: activeRoundId }
    : parsedConfig;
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
    const isSameRound =
      !activeRoundId ||
      (typeof existingData?.roundId === "string" && existingData.roundId.trim() === activeRoundId);
    const alreadyDone =
      isSameRound &&
      !options?.forceResetRound &&
      (Boolean(existingData?.completed) || existingData?.status === "completed");

    if (!alreadyDone) {
      const stubPayload = {
        id: authUid,
        uid: authUid,
        userId: authUid,
        authUid,
        guestId: options?.guestId || authUid,
        challengeId: docId,
        ...(activeRoundId ? { roundId: activeRoundId } : {}),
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

  return { success: true, roomConfig: finalRoomConfig, roomData: rData };
}

export async function leaveMemoryRoom(
  roomCode: string,
  explicitUid?: string | null
): Promise<void> {
  const cleanCode = String(roomCode || "").trim();
  if (!cleanCode) return;
  if (typeof navigator !== "undefined" && !navigator.onLine) return;

  const canonicalAuthUid =
    auth.currentUser?.uid ||
    explicitUid ||
    (await resolveCanonicalMemoryAuthUid());
  if (!canonicalAuthUid) return;

  const isTerminalRoomDoc = (d?: Record<string, any>): boolean =>
    Boolean(d) &&
    (d?.completed === true ||
      ["completed", "won", "victory", "failed", "mistake_game_over"].includes(
        String(d?.status || "").toLowerCase()
      ));

  const docId = getMemorySeedDocId(cleanCode);
  const playerRef = doc(db, "rooms", cleanCode, "players", canonicalAuthUid);
  const participantRef = doc(
    db,
    "challenge_results",
    docId,
    "participants",
    canonicalAuthUid
  );
  const leavePayload = {
    status: "left",
    leftAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const [playerSnap, participantSnap] = await Promise.all([
      getDoc(playerRef),
      getDoc(participantRef),
    ]);
    const writes: Promise<void>[] = [];
    if (
      !isTerminalRoomDoc(
        playerSnap.exists() ? (playerSnap.data() as Record<string, any>) : undefined
      )
    ) {
      writes.push(setDoc(playerRef, leavePayload, { merge: true }));
    }
    if (
      !isTerminalRoomDoc(
        participantSnap.exists()
          ? (participantSnap.data() as Record<string, any>)
          : undefined
      )
    ) {
      writes.push(setDoc(participantRef, leavePayload, { merge: true }));
    }
    if (writes.length > 0) {
      await Promise.all(writes);
    }
  } catch (err) {
    console.warn("[MemoryMultiplayer] leaveMemoryRoom notice:", err);
  }
}

function mapDocToStanding(
  docId: string,
  d: Record<string, any>,
  selfIds: Set<string>,
  activeRoundId?: string
): MemoryRoomStandingEntry {
  const authUid = d.authUid ? String(d.authUid) : docId;
  const guestId = d.guestId ? String(d.guestId) : undefined;
  const isSelf =
    selfIds.has(docId) ||
    selfIds.has(authUid) ||
    Boolean(guestId && selfIds.has(guestId));

  const docRoundId =
    typeof d.roundId === "string" && d.roundId.trim()
      ? d.roundId.trim()
      : undefined;
  const matchesActiveRound =
    !activeRoundId || (Boolean(docRoundId) && docRoundId === activeRoundId);

  const rawCompleted = Boolean(
    d.completed || d.status === "completed" || (d.isPending === false && d.isWon)
  );
  const completed = matchesActiveRound && rawCompleted;
  const rawStatus = typeof d.status === "string" ? d.status : undefined;
  const isLeft =
    rawStatus === "left" ||
    rawStatus === "abandoned" ||
    rawStatus === "disconnected";

  return {
    id: docId,
    authUid,
    guestId,
    name: String(d.displayName || d.name || d.playerName || "Player"),
    score: matchesActiveRound ? Math.max(0, Math.floor(Number(d.score) || 0)) : 0,
    moves: matchesActiveRound ? Math.max(0, Math.floor(Number(d.moves) || 0)) : 0,
    elapsedSeconds: matchesActiveRound
      ? Math.max(0, Math.floor(Number(d.elapsedSeconds ?? d.timeSec) || 0))
      : 0,
    accuracyPct: matchesActiveRound
      ? Math.min(100, Math.max(0, Math.round(Number(d.accuracyPct) || 0)))
      : 0,
    maxStreak: matchesActiveRound ? Math.max(0, Math.floor(Number(d.maxStreak) || 0)) : 0,
    completed,
    roundId: docRoundId,
    status: rawStatus,
    left: isLeft,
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
    if (Boolean(a.left) !== Boolean(b.left)) return a.left ? 1 : -1;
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
    const playersQuery = query(collection(db, "rooms", cleanCode, "players"), limit(20));
    const participantsCol = collection(db, "challenge_results", docId, "participants");
    const fetchBoundedParticipants = async () => {
      try {
        return await getDocs(query(participantsCol, orderBy("score", "desc"), limit(20)));
      } catch {
        return await getDocs(query(participantsCol, limit(20)));
      }
    };
    const [roomSnap, playersSnap, participantsSnap] = await Promise.all([
      getDoc(doc(db, "rooms", cleanCode)),
      getDocs(playersQuery),
      fetchBoundedParticipants(),
    ]);

    const activeRoundId =
      roomSnap.exists() && typeof roomSnap.data()?.roundId === "string"
        ? String(roomSnap.data()?.roundId).trim() || undefined
        : undefined;

    playersSnap.forEach((pDoc) => {
      const entry = mapDocToStanding(pDoc.id, pDoc.data(), selfIds, activeRoundId);
      byId.set(entry.authUid || entry.id, entry);
    });
    participantsSnap.forEach((pDoc) => {
      const entry = mapDocToStanding(pDoc.id, pDoc.data(), selfIds, activeRoundId);
      const key = entry.authUid || entry.id;
      const existing = byId.get(key);
      if (!existing || isBetterMemoryResult(entry, existing)) {
        byId.set(key, entry);
      }
    });

    // Always ensure self is present via O(1) single-doc getDoc even if outside top 20
    const hasSelf = Array.from(byId.values()).some((e) => e.isSelf);
    if (!hasSelf) {
      const primarySelfId = Array.from(selfIds)[0];
      if (primarySelfId) {
        const [selfPlayerSnap, selfPartSnap] = await Promise.all([
          getDoc(doc(db, "rooms", cleanCode, "players", primarySelfId)).catch(() => null),
          getDoc(doc(db, "challenge_results", docId, "participants", primarySelfId)).catch(() => null),
        ]);
        if (selfPlayerSnap?.exists() && selfPlayerSnap.data()) {
          const entry = mapDocToStanding(selfPlayerSnap.id, selfPlayerSnap.data()!, selfIds, activeRoundId);
          byId.set(entry.authUid || entry.id, entry);
        }
        if (selfPartSnap?.exists() && selfPartSnap.data()) {
          const entry = mapDocToStanding(selfPartSnap.id, selfPartSnap.data()!, selfIds, activeRoundId);
          const key = entry.authUid || entry.id;
          const existing = byId.get(key);
          if (!existing || isBetterMemoryResult(entry, existing)) {
            byId.set(key, entry);
          }
        }
      }
    }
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

  let activeRoundId: string | undefined;
  let latestPlayerDocs: Array<{ id: string; data: Record<string, any> }> = [];
  let cachedSelfDoc: { id: string; data: Record<string, any> } | null = null;
  let fetchedSelfOnce = false;

  const emitStandings = () => {
    const entries = latestPlayerDocs.map((docItem) =>
      mapDocToStanding(docItem.id, docItem.data, selfIds, activeRoundId)
    );
    if (!entries.some((e) => e.isSelf) && cachedSelfDoc) {
      entries.push(mapDocToStanding(cachedSelfDoc.id, cachedSelfDoc.data, selfIds, activeRoundId));
    }
    onStandings(sortMemoryRoomStandings(entries));
  };

  const unsubRoom = onSnapshot(
    doc(db, "rooms", cleanCode),
    (roomSnap) => {
      const nextRoundId =
        roomSnap.exists() && typeof roomSnap.data()?.roundId === "string"
          ? String(roomSnap.data()?.roundId).trim() || undefined
          : undefined;
      if (nextRoundId !== activeRoundId) {
        activeRoundId = nextRoundId;
        if (latestPlayerDocs.length > 0 || cachedSelfDoc) {
          emitStandings();
        }
      }
    },
    (err) => {
      console.warn(`[MemoryMultiplayer] Room metadata snapshot warning for ${cleanCode}:`, err);
    }
  );

  const unsubPlayers = onSnapshot(
    query(collection(db, "rooms", cleanCode, "players"), limit(20)),
    (snapshot) => {
      latestPlayerDocs = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        data: docSnap.data() as Record<string, any>,
      }));
      emitStandings();

      const hasSelf = latestPlayerDocs.some((docItem) =>
        selfIds.has(docItem.id) || (Boolean(docItem.data?.authUid) && selfIds.has(String(docItem.data.authUid)))
      );
      const primarySelfId = Array.from(selfIds)[0];
      if (!hasSelf && !fetchedSelfOnce && primarySelfId) {
        fetchedSelfOnce = true;
        void getDoc(doc(db, "rooms", cleanCode, "players", primarySelfId))
          .then((selfSnap) => {
            if (selfSnap.exists() && selfSnap.data()) {
              cachedSelfDoc = { id: selfSnap.id, data: selfSnap.data() as Record<string, any> };
              emitStandings();
            }
          })
          .catch(() => {});
      }
    },
    (err) => {
      console.warn(`[MemoryMultiplayer] Snapshot error for room ${cleanCode}:`, err);
    }
  );

  return () => {
    unsubRoom();
    unsubPlayers();
  };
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
    const [roomSnap, existingPlayerSnap, existingResultSnap] = await Promise.all([
      getDoc(doc(db, "rooms", cleanCode)),
      getDoc(roomPlayerRef),
      getDoc(participantRef),
    ]);

    const roomRoundId =
      roomSnap.exists() && typeof roomSnap.data()?.roundId === "string"
        ? String(roomSnap.data()?.roundId).trim() || undefined
        : undefined;
    const effectiveRoundId =
      (result.roundId && result.roundId.trim()) || roomRoundId;

    const prevCandidates: Array<Pick<MemoryParticipantResult, "completed" | "score" | "moves" | "elapsedSeconds">> = [];
    for (const snap of [existingPlayerSnap, existingResultSnap]) {
      if (!snap.exists()) continue;
      const d = snap.data();
      const docRoundId =
        typeof d?.roundId === "string" && d.roundId.trim() ? d.roundId.trim() : undefined;
      if (effectiveRoundId && docRoundId !== effectiveRoundId) {
        continue;
      }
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
        ...(effectiveRoundId ? { roundId: effectiveRoundId } : {}),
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
    // Root /rooms/{cleanCode} finisher mutation omitted: onChallengeCompleted triggers on /rooms/{code}/players/{uid},
    // preventing 1 write/sec root-document contention in large rooms.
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
