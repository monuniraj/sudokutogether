// Give the service worker access to Firebase Messaging.
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

// Initialize the Firebase app in the service worker.
firebase.initializeApp({
  apiKey: "AIzaSyB0Jdg1RBxsEUTyoWFnEdRm-XcjoA6gFDc",
  authDomain: "sudoku-together-mode.firebaseapp.com",
  projectId: "sudoku-together-mode",
  storageBucket: "sudoku-together-mode.firebasestorage.app",
  messagingSenderId: "116330285995",
  appId: "1:116330285995:web:3640f3df0d5dc1f73ce0ee",
  measurementId: "G-NKRBL6CL4M"
});

const messaging = firebase.messaging();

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
    defaultPlayer: "A player",
    genericInviteBody: "You have a new game invitation!"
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
    defaultPlayer: "एक खिलाड़ी",
    genericInviteBody: "आपके पास एक नया खेल निमंत्रण है!"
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
    defaultPlayer: "Ein Spieler",
    genericInviteBody: "Du hast eine neue Spieleinladung!"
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
    defaultPlayer: "プレイヤー",
    genericInviteBody: "新しい対戦リクエストが届きました！"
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
    defaultPlayer: "플레이어",
    genericInviteBody: "새로운 게임 초대가 도착했습니다!"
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
    defaultPlayer: "Un jugador",
    genericInviteBody: "¡Tienes una nueva invitación de juego!"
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
    defaultPlayer: "Un joueur",
    genericInviteBody: "Vous avez une nouvelle invitation à jouer !"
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
    defaultPlayer: "Un giocatore",
    genericInviteBody: "Hai un nuovo invito di gioco!"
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
    defaultPlayer: "Um jogador",
    genericInviteBody: "Você tem um novo convite de jogo!"
  }
};

function formatMemoryModeLabel(mode) {
  if (mode === 'smart') return 'Smart Pairs';
  if (mode === 'flash') return 'Flash Match';
  return 'Classic';
}

function resolveLanguage(lang) {
  if (!lang || typeof lang !== "string") {
    const raw = (typeof navigator !== "undefined" && ((navigator.languages && navigator.languages[0]) || navigator.language)) || "en";
    return resolveLanguage(raw);
  }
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

// Background message handler
messaging.onBackgroundMessage(async (payload) => {
  console.log('[firebase-messaging-sw.js] Received background message ', payload);
  
  const data = payload.data || {};

  // 1. SELF-NOTIFICATION SUPPRESSION: Player who solved/completed must NEVER receive external notification
  if (data.type === 'challenge_completed') {
    const completedByUid = data.completedByUid || data.finisherUid || data.senderId || data.fromUserId;
    const recipientUid = data.recipientUid || data.toUserId || data.targetUid;
    if (completedByUid && recipientUid && completedByUid === recipientUid) {
      console.log('[firebase-messaging-sw.js] Suppressed self-notification in background SW');
      return;
    }
  }

  // 2. FOREGROUND PUSH SUPPRESSION: Suppress OS push banners when app is actively open and in view
  try {
    const windowClients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const isAppInForeground = windowClients.some(client => client.visibilityState === 'visible');
    if (isAppInForeground) {
      console.log('[firebase-messaging-sw.js] App is actively in foreground (visible). Suppressing OS-level push banner.');
      return;
    }
  } catch (err) {
    console.warn('[firebase-messaging-sw.js] Error checking window visibility:', err);
  }

  const lang = resolveLanguage(data.lang);
  const t = PUSH_TRANSLATIONS[lang] || PUSH_TRANSLATIONS.en;
  const isMemory = Boolean(data && data.gameType === 'memory');
  const isBlocks = !isMemory && Boolean(data && data.gameType === 'blocks');
  const blocksModeLabel = data && data.blocksMode === 'rush' ? 'Time Rush' : 'Classic';
  const memoryModeLabel = formatMemoryModeLabel(data && data.memoryMode);

  let notificationTitle = payload.notification?.title || data.title;
  let notificationBody = payload.notification?.body || data.body;

  // 3. Game-aware taxonomy: Memory Sync vs Block Sync vs Sudoku ("Puzzle Race Finished")
  if (data.type === 'challenge_completed') {
    notificationTitle = isMemory
      ? (t.memoryCompleteTitle || "Memory Sync Finished")
      : isBlocks
        ? (t.blocksCompleteTitle || "Block Sync Finished")
        : "Puzzle Race Finished";
    const finisher = data.finisherName || t.defaultPlayer;
    if (!notificationBody) {
      notificationBody = isMemory
        ? t.memoryCompleteBody(finisher)
        : isBlocks
          ? t.blocksCompleteBody(finisher)
          : t.duelCompleteBody(finisher);
    }
  } else if (!notificationTitle || !notificationBody) {
    const fromName = data.fromName || data.senderName;
    if (!notificationTitle) {
      notificationTitle = isMemory
        ? t.memoryInviteTitle
        : isBlocks
          ? t.blocksInviteTitle
          : t.duelInviteTitle;
    }
    if (!notificationBody) {
      notificationBody = fromName
        ? (isMemory
          ? t.memoryInviteBody(fromName, memoryModeLabel)
          : isBlocks
            ? t.blocksInviteBody(fromName, blocksModeLabel)
            : t.duelInviteBody(fromName))
        : t.genericInviteBody;
    }
  }

  const notificationOptions = {
    body: notificationBody,
    icon: payload.notification?.icon || data.icon || '/pwa-192x192.png',
    badge: payload.notification?.badge || data.badge || '/favicon-48x48.png',
    vibrate: [200, 100, 200],
    renotify: true,
    tag: data.tag || (
      data.type === 'challenge_completed'
        ? ((isMemory ? 'memory-result-' : isBlocks ? 'blocks-result-' : 'sudoku-result-') + (data.roomCode || 'race'))
        : (isMemory ? 'memory-invite' : isBlocks ? 'blocks-invite' : 'sudoku-invite')
    ),
    requireInteraction: typeof data.requireInteraction === 'boolean' ? data.requireInteraction : false,
    silent: false,
    data: {
      ...data,
      click_action: data.click_action || payload.notification?.click_action || '/'
    }
  };

  try {
    return await self.registration.showNotification(notificationTitle, notificationOptions);
  } catch (err) {
    console.warn('[firebase-messaging-sw.js] showNotification with advanced options failed, falling back:', err);
    return self.registration.showNotification(notificationTitle, {
      body: notificationBody,
      icon: notificationOptions.icon,
      data: notificationOptions.data
    });
  }
});

// Handle tap on notification
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  const data = event.notification.data || {};
  const gameId = data.gameId || data.challengeId;
  const password = data.password || '';
  const lang = resolveLanguage(data.lang);
  const t = PUSH_TRANSLATIONS[lang] || PUSH_TRANSLATIONS.en;
  const senderName = data.senderName || data.fromName || t.defaultPlayer;
  
  let targetUrl = '/';
  if (data.type === 'challenge_completed') {
    const roomCode = data.roomCode || gameId || '';
    targetUrl = `/?room=${encodeURIComponent(roomCode)}&view=results`;
  } else if (gameId) {
    targetUrl = `/?challenge=${encodeURIComponent(gameId)}&pw=${encodeURIComponent(password)}&sender=${encodeURIComponent(senderName)}`;
  }
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      // If a tab is already open, focus it and redirect
      for (let i = 0; i < windowClients.length; i++) {
        const client = windowClients[i];
        if (client.url.includes(location.origin) && 'focus' in client) {
          if (data.type === 'challenge_completed') {
            const roomCode = data.roomCode || gameId || '';
            client.postMessage({ 
              type: 'challenge_completed', 
              roomCode, 
              fromName: senderName,
              completedByUid: data.completedByUid || data.finisherUid,
              ...(data.gameType ? { gameType: data.gameType } : {}),
              ...(data.blocksMode ? { blocksMode: data.blocksMode } : {}),
              ...(data.memoryMode ? { memoryMode: data.memoryMode } : {}),
              ...(data.memoryGridSize ? { memoryGridSize: data.memoryGridSize } : {}),
            });
          } else {
            client.postMessage({
              type: 'navigate_invite',
              gameId,
              password,
              senderName,
              ...(data.gameType ? { gameType: data.gameType } : {}),
              ...(data.blocksMode ? { blocksMode: data.blocksMode } : {}),
              ...(data.memoryMode ? { memoryMode: data.memoryMode } : {}),
              ...(data.memoryGridSize ? { memoryGridSize: data.memoryGridSize } : {}),
            });
          }
          return client.focus();
        }
      }
      // If no tab is open, open a new window
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});
