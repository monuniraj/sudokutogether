// Detachable Firebase Analytics helper gated at build time by VITE_ENABLE_ANALYTICS.
// Set VITE_ENABLE_ANALYTICS=false for standalone/portal builds to strip analytics completely.

const IS_ANALYTICS_ENABLED = import.meta.env.VITE_ENABLE_ANALYTICS !== "false";

export type AnalyticsGame = "sudoku" | "blocks" | "memory";
export type AnalyticsShareMethod = "native_share" | "clipboard" | "invite_sent";
export type AnalyticsOutcome = "win" | "loss" | "game_over";

export interface GameEventParamsMap {
  game_start: {
    game: AnalyticsGame;
    mode: string;
    is_multiplayer: boolean;
  };
  game_complete: {
    game: AnalyticsGame;
    mode: string;
    outcome: AnalyticsOutcome;
    score_or_seconds: number;
    is_multiplayer: boolean;
  };
  mode_selected: {
    game: AnalyticsGame;
    mode: string;
  };
  room_shared: {
    game: AnalyticsGame;
    share_method: AnalyticsShareMethod;
  };
}

interface AnalyticsRuntime {
  analytics: import("firebase/analytics").Analytics;
  logEvent: typeof import("firebase/analytics").logEvent;
}

let analyticsInitPromise: Promise<AnalyticsRuntime | null> | null = null;

function getAnalyticsRuntime(): Promise<AnalyticsRuntime | null> {
  if (!IS_ANALYTICS_ENABLED) {
    return Promise.resolve(null);
  }
  if (analyticsInitPromise) {
    return analyticsInitPromise;
  }

  analyticsInitPromise = (async () => {
    try {
      if (typeof window === "undefined") {
        return null;
      }
      const [{ getApps }, analyticsMod] = await Promise.all([
        import("firebase/app"),
        import("firebase/analytics"),
      ]);
      const supported = await analyticsMod.isSupported();
      if (!supported) {
        return null;
      }
      const apps = getApps();
      if (!apps.length) {
        return null;
      }
      return {
        analytics: analyticsMod.getAnalytics(apps[0]),
        logEvent: analyticsMod.logEvent,
      };
    } catch {
      return null;
    }
  })();

  return analyticsInitPromise;
}

export function trackGameEvent<K extends keyof GameEventParamsMap>(
  eventName: K,
  params: GameEventParamsMap[K]
): void {
  if (!IS_ANALYTICS_ENABLED) {
    return;
  }

  void (async () => {
    try {
      const runtime = await getAnalyticsRuntime();
      if (!runtime) {
        return;
      }
      runtime.logEvent(runtime.analytics, eventName, params as Record<string, unknown>);
    } catch {
      // Never block gameplay if offline, ad-blocked, or restricted in WebView
    }
  })();
}
