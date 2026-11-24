export type MoLogicGameId = "sudoku" | "blocks" | "memory";

export interface GameModeThemeTokens {
  /** Outer modal backdrop + base typography + subtle border (preserve game identity) */
  modalSurface: string;
  /** CSS box-shadow string matching Light / Dark elevation */
  modalShadow: string;
  /** Brand eyebrow wrapper classes */
  eyebrowText: string;
  /** Modal heading text class */
  titleText: string;
  /** Body / subtitle muted text class */
  mutedText: string;
  /** Close button surface classes */
  closeButton: string;
  /** Primary action / online CTA classes */
  primaryButton: string;
  /** Dismiss ("Got it") button classes on the offline guard screen */
  gotItButton: string;
  /** Contrast-safe container around the prominent WifiOff icon */
  offlineEmblemBox: string;
  /** Compact inline offline warning banner inside in-room modals */
  offlineBanner: string;
  /** WifiOff icon color inside inline banners & modals */
  offlineIconText: string;
  /** Global toast pill classes when toastType === "offline" */
  offlineToast: {
    container: string;
    icon: string;
  };
}

export interface GameThemeTokens {
  id: MoLogicGameId;
  light: GameModeThemeTokens;
  dark: GameModeThemeTokens;
}

export const GAME_THEME_REGISTRY: Record<MoLogicGameId, GameThemeTokens> = {
  sudoku: {
    id: "sudoku",
    light: {
      modalSurface: "bg-[#FDFBF7] text-stone-850 border-none",
      modalShadow: "0 4px 20px rgba(0,0,0,0.08)",
      eyebrowText: "text-[#6B21A8]",
      titleText: "text-stone-850",
      mutedText: "text-stone-500",
      closeButton:
        "p-1.5 rounded-full text-stone-400 hover:text-stone-600 hover:bg-stone-150 transition-colors border-none cursor-pointer",
      primaryButton:
        "bg-[#F3E8FF] hover:bg-[#e9d5ff] active:bg-[#d8b4fe] text-[#6B21A8] border-none",
      gotItButton: "bg-stone-200 hover:bg-stone-300 text-stone-800",
      offlineEmblemBox:
        "bg-amber-500/10 text-amber-600 border border-amber-500/20",
      offlineBanner:
        "bg-amber-500/15 border border-amber-500/30 text-amber-700",
      offlineIconText: "text-amber-600",
      offlineToast: {
        container:
          "bg-emerald-950 text-white shadow-[0_12px_24px_rgba(0,0,0,0.15)]",
        icon: "text-rose-400",
      },
    },
    dark: {
      modalSurface: "bg-[#1A1A1A] text-stone-200 border-none",
      modalShadow: "0 10px 40px rgba(0,0,0,0.6)",
      eyebrowText: "text-purple-400",
      titleText: "text-stone-100",
      mutedText: "text-stone-400",
      closeButton:
        "p-1.5 rounded-full text-stone-500 hover:text-stone-300 hover:bg-zinc-800 transition-colors border-none cursor-pointer",
      primaryButton:
        "bg-[#2e1065]/40 hover:bg-[#2e1065]/60 text-purple-200 border border-purple-900/40",
      gotItButton: "bg-zinc-800 hover:bg-zinc-700 text-stone-200",
      offlineEmblemBox:
        "bg-amber-500/10 text-amber-400 border border-amber-500/20",
      offlineBanner:
        "bg-amber-500/15 border border-amber-500/30 text-amber-300",
      offlineIconText: "text-amber-400",
      offlineToast: {
        container: "bg-zinc-800 text-white shadow-xl border border-zinc-700",
        icon: "text-rose-400",
      },
    },
  },

  blocks: {
    id: "blocks",
    light: {
      modalSurface: "bg-[#F4F8FB] text-slate-900 border border-[#D4E4F0]",
      modalShadow: "0 14px 40px rgba(15,23,42,0.12)",
      eyebrowText: "text-slate-700",
      titleText: "text-slate-900",
      mutedText: "text-slate-600",
      closeButton:
        "w-9 h-9 rounded-full border-none cursor-pointer flex items-center justify-center transition-all active:scale-95 bg-[#E6F1F8] hover:bg-[#D5E6F3] text-[#49637A]",
      primaryButton:
        "bg-[#2B8CEE] hover:bg-[#1D7AD9] text-white border-none",
      gotItButton: "bg-[#E6F1F8] hover:bg-[#DCEAF5] text-slate-800",
      offlineEmblemBox:
        "bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD]",
      offlineBanner:
        "bg-[#E6F1F8] border border-[#BAE6FD] text-[#0C4A6E]",
      offlineIconText: "text-[#0369A1]",
      offlineToast: {
        container:
          "bg-[#0C4A6E] text-[#F4F8FB] shadow-[0_12px_24px_rgba(12,74,110,0.22)] border border-[#38BDF8]/30",
        icon: "text-[#7DD3FC]",
      },
    },
    dark: {
      modalSurface: "bg-[#141A21] text-slate-100 border border-white/10",
      modalShadow: "0 18px 46px rgba(0,0,0,0.58)",
      eyebrowText: "text-slate-200",
      titleText: "text-slate-100",
      mutedText: "text-slate-300",
      closeButton:
        "w-9 h-9 rounded-full border-none cursor-pointer flex items-center justify-center transition-all active:scale-95 bg-[#1B242E] hover:bg-[#24303D] text-slate-200",
      primaryButton:
        "bg-[#0EA5E9] hover:bg-[#38BDF8] text-[#082032] border-none",
      gotItButton: "bg-[#1B242E] hover:bg-[#222E3B] text-slate-200",
      offlineEmblemBox:
        "bg-[#1B242E] text-[#38BDF8] border border-[#38BDF8]/25",
      offlineBanner:
        "bg-[#1B242E] border border-[#38BDF8]/25 text-[#BAE6FD]",
      offlineIconText: "text-[#38BDF8]",
      offlineToast: {
        container:
          "bg-[#1B242E] text-[#F4F8FB] shadow-xl border border-[#38BDF8]/30",
        icon: "text-[#38BDF8]",
      },
    },
  },

  memory: {
    id: "memory",
    light: {
      modalSurface: "bg-[#F7F5FC] text-[#241B35] border-none",
      modalShadow: "0 14px 40px rgba(124,58,237,0.12)",
      eyebrowText: "text-[#241B35]",
      titleText: "text-[#241B35]",
      mutedText: "text-[#5B4D78]",
      closeButton:
        "w-9 h-9 rounded-full border-none cursor-pointer flex items-center justify-center transition-all active:scale-95 bg-[#EFEAFF] hover:bg-[#E4DCFF] text-[#5B21B6]",
      primaryButton:
        "bg-[#7C3AED] hover:bg-[#6D28D9] text-white border-none",
      gotItButton: "bg-[#EFEAFF] hover:bg-[#E4DCFF] text-[#5B21B6]",
      offlineEmblemBox:
        "bg-[#EFEAFF] text-[#6D28D9] border border-[#DDD6FE]",
      offlineBanner:
        "bg-[#EFEAFF] border border-[#DDD6FE] text-[#4C1D95]",
      offlineIconText: "text-[#6D28D9]",
      offlineToast: {
        container:
          "bg-[#2E1065] text-[#F7F5FC] shadow-[0_12px_24px_rgba(46,16,101,0.24)] border border-[#C4B5FD]/30",
        icon: "text-[#DDD6FE]",
      },
    },
    dark: {
      modalSurface: "bg-[#1C1829] text-slate-100 border-none",
      modalShadow: "0 18px 48px rgba(0,0,0,0.62)",
      eyebrowText: "text-slate-200",
      titleText: "text-slate-100",
      mutedText: "text-slate-300",
      closeButton:
        "w-9 h-9 rounded-full border-none cursor-pointer flex items-center justify-center transition-all active:scale-95 bg-[#252038] hover:bg-[#31294B] text-[#DDD6FE]",
      primaryButton:
        "bg-[#A78BFA] hover:bg-[#C4B5FD] text-[#13111C] border-none",
      gotItButton: "bg-[#252038] hover:bg-[#31294B] text-[#DDD6FE]",
      offlineEmblemBox:
        "bg-[#252038] text-[#A78BFA] border border-[#A78BFA]/25",
      offlineBanner:
        "bg-[#252038] border border-[#A78BFA]/25 text-[#DDD6FE]",
      offlineIconText: "text-[#A78BFA]",
      offlineToast: {
        container:
          "bg-[#252038] text-[#F7F5FC] shadow-xl border border-[#A78BFA]/35",
        icon: "text-[#A78BFA]",
      },
    },
  },
};

/**
 * Safely resolves UI & offline tokens for any active Mo Logic game.
 * Unknown/future game IDs automatically fall back to Sudoku Sync's tokens.
 */
export function getGameTheme(gameId?: string): GameThemeTokens {
  if (gameId === "blocks" || gameId === "memory" || gameId === "sudoku") {
    return GAME_THEME_REGISTRY[gameId];
  }
  return GAME_THEME_REGISTRY.sudoku;
}
