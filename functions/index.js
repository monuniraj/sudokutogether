const { onDocumentCreated, onDocumentWritten } = require("firebase-functions/v2/firestore");
const admin = require("firebase-admin");

admin.initializeApp();
const db = admin.firestore();
const messaging = admin.messaging();

const PUSH_TRANSLATIONS = {
  en: {
    duelInviteTitle: "Sudoku Duel Challenge!",
    duelInviteBody: (from) => `${from} challenged you to a Sudoku duel!`,
    duelCompleteTitle: "Puzzle Race Finished",
    duelCompleteBody: (name) => `${name} finished your challenge! Tap to see who won.`,
    blocksInviteTitle: "Block Sync Challenge!",
    blocksInviteBody: (from, mode) => `${from} challenged you to Block Sync (${mode})!`,
    blocksCompleteTitle: "Block Sync Finished",
    blocksCompleteBody: (name) => `${name} finished the Block Sync match! Tap to see standings.`,
    memoryInviteTitle: "Memory Sync Challenge!",
    memoryInviteBody: (from, mode) => `${from} challenged you to Memory Sync (${mode})!`,
    memoryCompleteTitle: "Memory Sync Finished",
    memoryCompleteBody: (name) => `${name} finished the Memory Sync match! Tap to see standings.`,
    defaultPlayer: "A player"
  },
  hi: {
    duelInviteTitle: "सुडोकू मुकाबला!",
    duelInviteBody: (from) => `${from} ने आपको सुडोकू मुकाबले का चैलेंज भेजा है!`,
    duelCompleteTitle: "Puzzle Race Finished",
    duelCompleteBody: (name) => `${name} ने चैलेंज पूरा कर लिया! देखें कौन जीता।`,
    blocksInviteTitle: "Block Sync चैलेंज!",
    blocksInviteBody: (from, mode) => `${from} ने आपको Block Sync (${mode}) के लिए चैलेंज किया है!`,
    blocksCompleteTitle: "Block Sync पूरा हुआ",
    blocksCompleteBody: (name) => `${name} ने Block Sync मैच पूरा कर लिया! रैंकिंग देखें।`,
    memoryInviteTitle: "Memory Sync चैलेंज!",
    memoryInviteBody: (from, mode) => `${from} ने आपको Memory Sync (${mode}) के लिए चैलेंज किया है!`,
    memoryCompleteTitle: "Memory Sync पूरा हुआ",
    memoryCompleteBody: (name) => `${name} ने Memory Sync मैच पूरा कर लिया! रैंकिंग देखें।`,
    defaultPlayer: "एक खिलाड़ी"
  },
  de: {
    duelInviteTitle: "Sudoku-Duell!",
    duelInviteBody: (from) => `${from} fordert dich zu einem Sudoku-Duell heraus!`,
    duelCompleteTitle: "Puzzle Race Finished",
    duelCompleteBody: (name) => `${name} hat die Challenge beendet! Tippe, um das Ergebnis zu sehen.`,
    blocksInviteTitle: "Block Sync Herausforderung!",
    blocksInviteBody: (from, mode) => `${from} fordert dich zu Block Sync (${mode}) heraus!`,
    blocksCompleteTitle: "Block Sync Beendet",
    blocksCompleteBody: (name) => `${name} hat das Block-Sync-Match beendet! Tippe für die Rangliste.`,
    memoryInviteTitle: "Memory Sync Herausforderung!",
    memoryInviteBody: (from, mode) => `${from} fordert dich zu Memory Sync (${mode}) heraus!`,
    memoryCompleteTitle: "Memory Sync Beendet",
    memoryCompleteBody: (name) => `${name} hat das Memory-Sync-Match beendet! Tippe für die Rangliste.`,
    defaultPlayer: "Ein Spieler"
  },
  ja: {
    duelInviteTitle: "数独の対戦リクエスト！",
    duelInviteBody: (from) => `${from}さんから数独の対戦を挑まれました！`,
    duelCompleteTitle: "Puzzle Race Finished",
    duelCompleteBody: (name) => `${name}さんがパズルを解き終えました！結果を確認しましょう。`,
    blocksInviteTitle: "Block Sync 対戦リクエスト！",
    blocksInviteBody: (from, mode) => `${from}さんから Block Sync（${mode}）の招待が届きました！`,
    blocksCompleteTitle: "Block Sync 終了",
    blocksCompleteBody: (name) => `${name}さんが Block Sync を完了しました！順位を確認しましょう。`,
    memoryInviteTitle: "Memory Sync 対戦リクエスト！",
    memoryInviteBody: (from, mode) => `${from}さんから Memory Sync（${mode}）の招待が届きました！`,
    memoryCompleteTitle: "Memory Sync 終了",
    memoryCompleteBody: (name) => `${name}さんが Memory Sync を完了しました！順位を確認しましょう。`,
    defaultPlayer: "プレイヤー"
  },
  ko: {
    duelInviteTitle: "스도쿠 대결 신청!",
    duelInviteBody: (from) => `${from}님이 스도쿠 대결을 신청했습니다!`,
    duelCompleteTitle: "Puzzle Race Finished",
    duelCompleteBody: (name) => `${name}님이 퍼즐을 완료했습니다! 승자를 확인해 보세요.`,
    blocksInviteTitle: "Block Sync 대결 신청!",
    blocksInviteBody: (from, mode) => `${from}님이 Block Sync (${mode}) 대결에 초대했습니다!`,
    blocksCompleteTitle: "Block Sync 종료",
    blocksCompleteBody: (name) => `${name}님이 Block Sync 경기를 마쳤습니다! 순위를 확인하세요.`,
    memoryInviteTitle: "Memory Sync 대결 신청!",
    memoryInviteBody: (from, mode) => `${from}님이 Memory Sync (${mode}) 대결에 초대했습니다!`,
    memoryCompleteTitle: "Memory Sync 종료",
    memoryCompleteBody: (name) => `${name}님이 Memory Sync 경기를 마쳤습니다! 순위를 확인하세요.`,
    defaultPlayer: "플레이어"
  },
  es: {
    duelInviteTitle: "¡Duelo de Sudoku!",
    duelInviteBody: (from) => `¡${from} te ha desafiado a un duelo de Sudoku!`,
    duelCompleteTitle: "Puzzle Race Finished",
    duelCompleteBody: (name) => `¡${name} terminó el desafío! Toca para ver quién ganó.`,
    blocksInviteTitle: "¡Desafío Block Sync!",
    blocksInviteBody: (from, mode) => `¡${from} te desafió a Block Sync (${mode})!`,
    blocksCompleteTitle: "Block Sync Finalizado",
    blocksCompleteBody: (name) => `¡${name} terminó la partida de Block Sync! Toca para ver la tabla.`,
    memoryInviteTitle: "¡Desafío Memory Sync!",
    memoryInviteBody: (from, mode) => `¡${from} te desafió a Memory Sync (${mode})!`,
    memoryCompleteTitle: "Memory Sync Finalizado",
    memoryCompleteBody: (name) => `¡${name} terminó la partida de Memory Sync! Toca para ver la tabla.`,
    defaultPlayer: "Un jugador"
  },
  fr: {
    duelInviteTitle: "Duel de Sudoku !",
    duelInviteBody: (from) => `${from} vous a défié en duel de Sudoku !`,
    duelCompleteTitle: "Puzzle Race Finished",
    duelCompleteBody: (name) => `${name} a terminé le défi ! Appuyez pour voir le vainqueur.`,
    blocksInviteTitle: "Défi Block Sync !",
    blocksInviteBody: (from, mode) => `${from} vous défie sur Block Sync (${mode}) !`,
    blocksCompleteTitle: "Block Sync Terminé",
    blocksCompleteBody: (name) => `${name} a terminé la partie Block Sync ! Touchez pour voir le classement.`,
    memoryInviteTitle: "Défi Memory Sync !",
    memoryInviteBody: (from, mode) => `${from} vous défie sur Memory Sync (${mode}) !`,
    memoryCompleteTitle: "Memory Sync Terminé",
    memoryCompleteBody: (name) => `${name} a terminé la partie Memory Sync ! Touchez pour voir le classement.`,
    defaultPlayer: "Un joueur"
  },
  it: {
    duelInviteTitle: "Sfida a Sudoku!",
    duelInviteBody: (from) => `${from} ti ha sfidato a un duello di Sudoku!`,
    duelCompleteTitle: "Puzzle Race Finished",
    duelCompleteBody: (name) => `${name} ha completato la sfida! Tocca per scoprire chi ha vinto.`,
    blocksInviteTitle: "Sfida Block Sync!",
    blocksInviteBody: (from, mode) => `${from} ti ha sfidato a Block Sync (${mode})!`,
    blocksCompleteTitle: "Block Sync Terminato",
    blocksCompleteBody: (name) => `${name} ha completato la partita di Block Sync! Tocca per la classifica.`,
    memoryInviteTitle: "Sfida Memory Sync!",
    memoryInviteBody: (from, mode) => `${from} ti ha sfidato a Memory Sync (${mode})!`,
    memoryCompleteTitle: "Memory Sync Terminato",
    memoryCompleteBody: (name) => `${name} ha completato la partita di Memory Sync! Tocca per la classifica.`,
    defaultPlayer: "Un giocatore"
  },
  "pt-BR": {
    duelInviteTitle: "Duelo de Sudoku!",
    duelInviteBody: (from) => `${from} desafiou você para um duelo de Sudoku!`,
    duelCompleteTitle: "Puzzle Race Finished",
    duelCompleteBody: (name) => `${name} concluiu o desafio! Toque para ver quem venceu.`,
    blocksInviteTitle: "Desafio Block Sync!",
    blocksInviteBody: (from, mode) => `${from} desafiou você no Block Sync (${mode})!`,
    blocksCompleteTitle: "Block Sync Finalizado",
    blocksCompleteBody: (name) => `${name} concluiu a partida de Block Sync! Toque para ver o placar.`,
    memoryInviteTitle: "Desafio Memory Sync!",
    memoryInviteBody: (from, mode) => `${from} desafiou você no Memory Sync (${mode})!`,
    memoryCompleteTitle: "Memory Sync Finalizado",
    memoryCompleteBody: (name) => `${name} concluiu a partida de Memory Sync! Toque para ver o placar.`,
    defaultPlayer: "Um jogador"
  }
};

function formatMemoryModeLabel(mode) {
  if (mode === "smart") return "Smart Pairs";
  if (mode === "flash") return "Flash Match";
  return "Classic";
}

/**
 * Resolve language code with graceful fallbacks
 */
function resolveLanguage(lang) {
  if (!lang || typeof lang !== "string") return "en";
  const normalized = lang.toLowerCase().trim();
  if (normalized.startsWith("hi")) return "hi";
  if (normalized.startsWith("de")) return "de";
  if (normalized.startsWith("ja")) return "ja";
  if (normalized.startsWith("ko")) return "ko";
  if (normalized.startsWith("es")) return "es";
  if (normalized.startsWith("fr")) return "fr";
  if (normalized.startsWith("it")) return "it";
  if (normalized === "pt-br" || normalized.startsWith("pt")) return "pt-BR";
  if (PUSH_TRANSLATIONS[lang]) return lang;
  return "en";
}

/**
 * Extract valid FCM tokens from a user document (Hybrid Architecture: Array + Platform Slots + Legacy Scalar)
 */
function extractTokens(userData) {
  const tokens = new Set();
  if (userData) {
    if (Array.isArray(userData.fcmTokens)) {
      userData.fcmTokens.forEach((t) => {
        if (typeof t === "string" && t.trim()) tokens.add(t.trim());
      });
    }
    if (typeof userData.fcmToken_native === "string" && userData.fcmToken_native.trim()) {
      tokens.add(userData.fcmToken_native.trim());
    }
    if (typeof userData.fcmToken_web === "string" && userData.fcmToken_web.trim()) {
      tokens.add(userData.fcmToken_web.trim());
    }
    if (typeof userData.fcmToken === "string" && userData.fcmToken.trim()) {
      tokens.add(userData.fcmToken.trim());
    }
  }
  return Array.from(tokens);
}

/**
 * Clean up invalid / unregistered tokens from a user document
 */
async function pruneBadTokens(userId, tokenList, sendResponse) {
  if (!sendResponse || sendResponse.failureCount === 0) return;
  const badTokens = [];
  sendResponse.responses.forEach((resp, idx) => {
    if (!resp.success) {
      const errCode = resp.error?.code;
      if (
        errCode === "messaging/invalid-registration-token" ||
        errCode === "messaging/registration-token-not-registered"
      ) {
        badTokens.push(tokenList[idx]);
      }
    }
  });
  if (badTokens.length > 0) {
    try {
      const userDoc = await db.collection("users").doc(userId).get();
      const updates = {
        fcmTokens: admin.firestore.FieldValue.arrayRemove(...badTokens)
      };
      if (userDoc.exists) {
        const data = userDoc.data() || {};
        const badSet = new Set(badTokens);
        if (badSet.has(data.fcmToken)) updates.fcmToken = "";
        if (badSet.has(data.fcmToken_native)) updates.fcmToken_native = "";
        if (badSet.has(data.fcmToken_web)) updates.fcmToken_web = "";
      }
      await db.collection("users").doc(userId).update(updates);
      console.log(`[Push] Pruned ${badTokens.length} stale FCM token(s) for user ${userId}`);
    } catch (e) {
      console.warn(`[Push] Failed to prune bad tokens for user ${userId}:`, e);
    }
  }
}

/**
 * Trigger A: onInviteCreated
 * Listens to /invites/{inviteId} on create.
 * Dispatches high-priority notification to recipient.
 */
exports.onInviteCreated = onDocumentCreated("invites/{inviteId}", async (event) => {
  const snap = event.data;
  if (!snap) return null;
  const invite = snap.data();
  if (!invite || invite.status !== "pending") return null;

  const toUserId = invite.toUserId;
  if (!toUserId) {
    console.log(`[onInviteCreated] No toUserId specified on invite ${event.params.inviteId}`);
    return null;
  }

  try {
    const userDoc = await db.collection("users").doc(toUserId).get();
    if (!userDoc.exists) {
      console.log(`[onInviteCreated] User ${toUserId} does not exist`);
      return null;
    }

    const userData = userDoc.data() || {};
    if (userData.notificationsEnabled === false) {
      console.log(`[onInviteCreated] User ${toUserId} has disabled push notifications; skipping.`);
      return null;
    }

    const tokens = extractTokens(userData);
    if (tokens.length === 0) {
      console.log(`[onInviteCreated] User ${toUserId} has no registered FCM tokens`);
      return null;
    }

    const roomCode = String(invite.roomCode || invite.gameId || "");
    const inviteId = String(event.params.inviteId);

    // Resolve recipient language preference
    const targetLang = resolveLanguage(userData.language || userData.lang || userData.locale || invite.language || invite.lang);
    const t = PUSH_TRANSLATIONS[targetLang] || PUSH_TRANSLATIONS.en;
    const fromName = String(invite.fromName || t.defaultPlayer);
    const isMemory = invite.gameType === "memory";
    const isBlocks = !isMemory && invite.gameType === "blocks";
    const sudokuVariant =
      !isMemory && !isBlocks
        ? invite.sudokuVariant === "color"
          ? "color"
          : invite.sudokuVariant === "abc"
            ? "abc"
            : "classic"
        : "classic";
    const sudokuVariantTag =
      sudokuVariant === "color" ? "Shapes" : sudokuVariant === "abc" ? "ABC" : "";
    const blocksMode = invite.blocksMode === "rush" ? "rush" : "classic";
    const blocksModeLabel = blocksMode === "rush" ? "Time Rush" : "Classic";
    const memoryMode = invite.memoryMode || invite.mode || "classic";
    const memoryGridSize = String(invite.memoryGridSize || invite.gridSize || (memoryMode === "flash" ? "6" : "4x4"));
    const memoryModeLabel = formatMemoryModeLabel(memoryMode);

    const notifTitle = isMemory
      ? t.memoryInviteTitle
      : isBlocks
        ? t.blocksInviteTitle
        : sudokuVariantTag
          ? `Sudoku Sync · ${sudokuVariantTag}`
          : t.duelInviteTitle;
    const notifBody = isMemory
      ? t.memoryInviteBody(fromName, memoryModeLabel)
      : isBlocks
        ? t.blocksInviteBody(fromName, blocksModeLabel)
        : sudokuVariantTag
          ? `${t.duelInviteBody(fromName)} (Sudoku Sync · ${sudokuVariantTag})`
          : t.duelInviteBody(fromName);

    const message = {
      tokens: tokens,
      notification: {
        title: notifTitle,
        body: notifBody
      },
      data: {
        type: "new_invite",
        roomCode: roomCode,
        gameId: roomCode,
        inviteId: inviteId,
        fromName: fromName,
        difficulty: String(invite.difficulty || "MEDIUM"),
        seed: String(invite.seed || ""),
        maxMistakes: String(invite.maxMistakes !== undefined ? invite.maxMistakes : 3),
        hintLimit: String(invite.hintLimit !== undefined ? invite.hintLimit : 3),
        timerEnabled: String(invite.timerEnabled !== undefined ? invite.timerEnabled : true),
        ...(isMemory
          ? {
              gameType: "memory",
              memoryMode: String(memoryMode),
              memoryGridSize: memoryGridSize,
              ...(invite.memoryTileCount !== undefined
                ? { memoryTileCount: String(invite.memoryTileCount) }
                : {})
            }
          : isBlocks
            ? {
                gameType: "blocks",
                blocksMode: String(invite.blocksMode || "classic"),
                blocksUndoAllowed: String(invite.blocksUndoAllowed === true),
                blocksTimeLimitSec: String(invite.blocksTimeLimitSec || 180)
              }
            : (sudokuVariant !== "classic" ? { sudokuVariant } : {})),
        title: notifTitle,
        body: notifBody,
        lang: targetLang
      },
      android: {
        priority: "high",
        ttl: 604800 * 1000, // 7 days in milliseconds
        notification: {
          channelId: "sudoku_duels",
          sound: "default",
          defaultSound: true,
          defaultVibrateTimings: true,
          priority: "max",
          visibility: "public"
        }
      },
      webpush: {
        headers: {
          Urgency: "high"
        },
        notification: {
          icon: "/pwa-192x192.png",
          badge: "/favicon-48x48.png",
          vibrate: [200, 100, 200],
          renotify: true,
          requireInteraction: false,
          tag: isMemory ? "memory-invite" : isBlocks ? "blocks-invite" : "sudoku-invite"
        },
        fcmOptions: {
          link: `/?room=${encodeURIComponent(roomCode)}&toUserId=${encodeURIComponent(toUserId)}&inviteId=${encodeURIComponent(inviteId)}`
        }
      }
    };

    const response = await messaging.sendEachForMulticast(message);
    console.log(`[onInviteCreated] Dispatched to ${tokens.length} device(s) for user ${toUserId}. Success: ${response.successCount}, Failures: ${response.failureCount}`);

    await pruneBadTokens(toUserId, tokens, response);
    return response;
  } catch (err) {
    console.error(`[onInviteCreated] Failed to dispatch push for invite ${event.params.inviteId}:`, err);
    return null;
  }
});

/**
 * Helper to process challenge completion and notify opponents
 */
async function processChallengeCompleted(roomCode, finisherUid, finisherName) {
  try {
    // 0. Server-side viral fan-out guard BEFORE reading players, invites, or users
    const playersCol = db.collection("rooms").doc(roomCode).collection("players");
    const completedCountSnap = await playersCol
      .where("status", "in", ["completed", "won", "victory", "mistake_game_over", "failed"])
      .count()
      .get();
    const finishCount = Number(completedCountSnap.data().count || 0);

    if (finishCount >= 12) {
      console.log(`[onChallengeCompleted] Room ${roomCode} reached ${finishCount} completions (>=12). Hard-capping fan-out (0 reads, 0 pushes).`);
      return null;
    }

    // 1. Check room document (needed for metadata and hostId)
    const recipientUids = new Set();
    let isMemory = false;
    let isBlocks = false;
    let blocksMode = "classic";
    let memoryMode = "classic";
    let memoryGridSize = "4x4";
    let sudokuVariant = "";
    let hostId = "";
    const roomDoc = await db.collection("rooms").doc(roomCode).get();
    if (roomDoc.exists) {
      const roomData = roomDoc.data() || {};
      hostId = roomData.hostId || roomData.creatorId || roomData.createdBy || roomData.userId || "";
      if (hostId && hostId !== finisherUid) recipientUids.add(hostId);
      isMemory = roomData.gameType === "memory";
      isBlocks = !isMemory && roomData.gameType === "blocks";
      blocksMode = roomData.blocksMode === "rush" ? "rush" : "classic";
      memoryMode = String(roomData.memoryMode || roomData.mode || "classic");
      memoryGridSize = String(roomData.memoryGridSize || roomData.gridSize || (memoryMode === "flash" ? "6" : "4x4"));
      if (roomData.sudokuVariant === "color" || roomData.sudokuVariant === "abc") {
        sudokuVariant = roomData.sudokuVariant;
      }
    }

    // Step 2 of 3-step viral cap: at exactly 11 finishes, send ONE silent host-only summary (no OS push fan-out)
    if (finishCount === 11) {
      if (!hostId || hostId === finisherUid) {
        console.log(`[onChallengeCompleted] Room ${roomCode} hit 11 completions; no eligible host for summary.`);
        return null;
      }
      const hostDoc = await db.collection("users").doc(hostId).get();
      if (!hostDoc.exists) return null;
      const hostData = hostDoc.data() || {};
      if (hostData.notificationsEnabled === false) return null;
      const hostTokens = extractTokens(hostData);
      if (hostTokens.length === 0) return null;

      const summaryText = `10+ players completed Room #${roomCode}`;
      const summaryMessage = {
        tokens: hostTokens,
        data: {
          type: "challenge_completed",
          silent: "true",
          suppressPush: "true",
          summary: "true",
          roomCode: String(roomCode),
          finisherName: "10+ players",
          completedByUid: String(finisherUid),
          finisherUid: String(finisherUid),
          recipientUid: String(hostId),
          ...(isMemory
            ? {
                gameType: "memory",
                memoryMode: memoryMode,
                memoryGridSize: memoryGridSize
              }
            : isBlocks
              ? {
                  gameType: "blocks",
                  blocksMode: String(blocksMode)
                }
              : {
                  ...(sudokuVariant ? { sudokuVariant } : {})
                }),
          title: summaryText,
          body: summaryText,
          lang: resolveLanguage(hostData.language || hostData.lang || hostData.locale)
        },
        android: {
          priority: "normal",
          ttl: 604800 * 1000
        }
      };

      const summaryResponse = await messaging.sendEachForMulticast(summaryMessage);
      console.log(`[onChallengeCompleted] Sent 10+ silent host summary for room ${roomCode} to ${hostId}. Success: ${summaryResponse.successCount}`);
      await pruneBadTokens(hostId, hostTokens, summaryResponse);
      return null;
    }

    // 2. Check players in /rooms/{roomCode}/players (bounded to 20)
    const playersSnap = await playersCol.limit(20).get();
    playersSnap.docs.forEach((docSnap) => {
      if (docSnap.id && docSnap.id !== finisherUid) recipientUids.add(docSnap.id);
      const data = docSnap.data();
      const pId = data.id || data.userId;
      if (pId && pId !== finisherUid) recipientUids.add(pId);
    });

    // 3. Query invites associated with this roomCode (bounded to 20)
    const invitesSnap = await db.collection("invites").where("roomCode", "==", roomCode).limit(20).get();
    invitesSnap.docs.forEach((docSnap) => {
      const inv = docSnap.data();
      if (inv.fromUserId && inv.fromUserId !== finisherUid) recipientUids.add(inv.fromUserId);
      if (inv.toUserId && inv.toUserId !== finisherUid) recipientUids.add(inv.toUserId);
    });

    const cappedRecipients = Array.from(recipientUids)
      .filter((id) => Boolean(id) && id !== finisherUid)
      .slice(0, 20);

    if (cappedRecipients.length === 0) {
      console.log(`[onChallengeCompleted] No opponents or initiators found for room ${roomCode}`);
      return null;
    }

    // Finishes 6..10 suppress OS Push banners (silent in-app Bell update only)
    const isSilentBellOnly = finishCount >= 6 && finishCount <= 10;

    for (const recipientId of cappedRecipients) {
      if (!recipientId || recipientId === finisherUid) {
        console.log(`[onChallengeCompleted] Suppressed self-notification: finisher ${finisherUid} === recipient ${recipientId}`);
        continue;
      }

      const userDoc = await db.collection("users").doc(recipientId).get();
      if (!userDoc.exists) continue;

      const userData = userDoc.data() || {};
      if (userData.notificationsEnabled === false) {
        console.log(`[onChallengeCompleted] User ${recipientId} has disabled push notifications; skipping.`);
        continue;
      }

      const tokens = extractTokens(userData);
      if (tokens.length === 0) continue;

      // Resolve recipient language preference
      const targetLang = resolveLanguage(userData.language || userData.lang || userData.locale);
      const t = PUSH_TRANSLATIONS[targetLang] || PUSH_TRANSLATIONS.en;
      const cleanFinisher = String(finisherName || t.defaultPlayer);

      const notifTitle = isMemory
        ? t.memoryCompleteTitle
        : isBlocks
          ? t.blocksCompleteTitle
          : t.duelCompleteTitle;
      const notifBody = isMemory
        ? t.memoryCompleteBody(cleanFinisher)
        : isBlocks
          ? t.blocksCompleteBody(cleanFinisher)
          : t.duelCompleteBody(cleanFinisher);

      const commonData = {
        type: "challenge_completed",
        ...(isSilentBellOnly ? { silent: "true", suppressPush: "true" } : {}),
        roomCode: String(roomCode),
        finisherName: cleanFinisher,
        completedByUid: String(finisherUid),
        finisherUid: String(finisherUid),
        recipientUid: String(recipientId),
        ...(isMemory
          ? {
              gameType: "memory",
              memoryMode: memoryMode,
              memoryGridSize: memoryGridSize
            }
          : isBlocks
            ? {
                gameType: "blocks",
                blocksMode: String(blocksMode)
              }
            : {
                ...(sudokuVariant ? { sudokuVariant } : {})
              }),
        title: notifTitle,
        body: notifBody,
        lang: targetLang
      };

      const message = isSilentBellOnly
        ? {
            tokens: tokens,
            data: commonData,
            android: {
              priority: "normal",
              ttl: 604800 * 1000
            }
          }
        : {
            tokens: tokens,
            notification: {
              title: notifTitle,
              body: notifBody
            },
            data: commonData,
            android: {
              priority: "high",
              ttl: 604800 * 1000, // 7 days in milliseconds
              notification: {
                channelId: "sudoku_duels",
                sound: "default",
                defaultSound: true,
                defaultVibrateTimings: true,
                priority: "max",
                visibility: "public",
                tag: (isMemory ? "memory_result_" : isBlocks ? "blocks_result_" : "sudoku_result_") + roomCode
              }
            },
            webpush: {
              headers: {
                Urgency: "high"
              },
              notification: {
                icon: "/pwa-192x192.png",
                badge: "/favicon-48x48.png",
                vibrate: [200, 100, 200],
                renotify: true,
                requireInteraction: false,
                tag: (isMemory ? "memory-result-" : isBlocks ? "blocks-result-" : "sudoku-result-") + roomCode
              },
              fcmOptions: {
                link: `/?room=${encodeURIComponent(roomCode)}&view=results`
              }
            }
          };

      const response = await messaging.sendEachForMulticast(message);
      console.log(`[onChallengeCompleted] Sent ${isSilentBellOnly ? "silent bell" : "results"} ping to user ${recipientId}. Success: ${response.successCount}, Failures: ${response.failureCount}`);
      await pruneBadTokens(recipientId, tokens, response);
    }
  } catch (err) {
    console.error(`[onChallengeCompleted] Error processing room ${roomCode}:`, err);
  }
}

/**
 * Trigger B: onChallengeCompleted (rooms/{roomCode}/players/{uid})
 */
exports.onChallengeCompleted = onDocumentWritten("rooms/{roomCode}/players/{uid}", async (event) => {
  const before = event.data?.before?.data() || {};
  const after = event.data?.after?.data() || {};

  const isTerminalStatus = (st) => st === "completed" || st === "won" || st === "victory" || st === "mistake_game_over" || st === "failed";
  const wasFinished = isTerminalStatus(before.status) || before.completed === true || before.isWon === true || (before.timeTaken !== undefined && before.timeTaken > 0) || (before.timeSec !== undefined && before.timeSec > 0);
  const isFinished = isTerminalStatus(after.status) || after.completed === true || after.isWon === true || (after.timeTaken !== undefined && after.timeTaken > 0) || (after.timeSec !== undefined && after.timeSec > 0);

  if (!isFinished || wasFinished) return null;

  const finisherUid = event.params.uid;
  const finisherName = after.playerName || after.name || "Opponent";
  const roomCode = String(event.params.roomCode);

  return processChallengeCompleted(roomCode, finisherUid, finisherName);
});

/**
 * Trigger B fallback: onParticipantCompleted (DEPRECATED - deduplicated to prevent dual chimes)
 * Retain strictly onChallengeCompleted listening on rooms/{roomCode}/players/{uid}.
 */
// exports.onParticipantCompleted = onDocumentWritten("challenge_results/{roomCode}/participants/{uid}", async (event) => {
//   const before = event.data?.before?.data() || {};
//   const after = event.data?.after?.data() || {};
//
//   const wasFinished = before.status === "completed" || before.status === "won" || before.status === "victory" || before.isWon === true || (before.timeTaken !== undefined && before.timeTaken > 0) || (before.timeSec !== undefined && before.timeSec > 0);
//   const isFinished = after.status === "completed" || after.status === "won" || after.status === "victory" || after.isWon === true || (after.timeTaken !== undefined && after.timeTaken > 0) || (after.timeSec !== undefined && after.timeSec > 0);
//
//   if (!isFinished || wasFinished) return null;
//
//   const finisherUid = event.params.uid;
//   const finisherName = after.playerName || after.name || "Opponent";
//   const roomCode = String(event.params.roomCode);
//
//   return processChallengeCompleted(roomCode, finisherUid, finisherName);
// });
