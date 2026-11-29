import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";
import { Capacitor } from "@capacitor/core";
import {
  ArrowLeft,
  Award,
  ChevronRight,
  Clock,
  Play,
  RotateCcw,
  Sparkles,
  TrendingUp,
  Trophy,
  Users,
  WifiOff,
  X,
  XCircle,
} from "lucide-react";
import { useTranslation } from "../../i18n/useTranslation";
import { digitToAbcLetter, getAbcEmbossedGivenStyle } from "./abcSudokuConfig";
import { getColorSudokuTrayTheme } from "./colorSudokuConfig";
import {
  getFocusableElements,
  handleRovingMenuArrowKey,
  isEditableEventTarget,
  useTopmostModalKeyboardLayer,
} from "../../utils/keyboardControls";
import {
  DIFFICULTY_GRID_THEMES,
  type Difficulty,
  type SudokuBoardState,
} from "../../components/game/SudokuBoard";

export interface AbcVictoryFinaleProps {
  isOpen: boolean;
  reviewMode: boolean;
  burstKey: number;
  darkMode: boolean;
  boardStyle?: "classic" | "molded";
  difficulty: Difficulty;
  boardState: SudokuBoardState;
  solutionGrid: number[][];
  sessionSeconds: number;
  bestTime: number;
  previousRecordTime: number | null;
  isNewRecordAchieved: boolean;
  mistakeLimitEnabled: boolean;
  isMultiplayer: boolean;
  wasDisconnectedMultiplayer: boolean;
  syncedLeaderboard: any[];
  completedGames?: any[];
  userProfile: any;
  authUid?: string | null;
  roomCode?: string;
  challengeSeed?: number | null;
  playerName: string;
  formatTimer: (seconds: number) => string;
  soundEffects: boolean;
  vibrations: boolean;
  getAudioCtx: () => AudioContext | null;
  playClickSound: () => void;
  isOnline: boolean;
  onOfflineToast: () => void;
  onEnsureRoomCreated?: () => Promise<string | null>;
  onClose: () => void;
  onBackHome: () => void;
  onPlayAgain: () => void;
  onChallengeFriends: () => void;
  onSameGameReplay?: () => Promise<void>;
  language?: string;
}

interface PaletteColor {
  readonly front: string;
  readonly back: string;
}

// Block Sync crystal-pastel rain palettes (Light + Dark calibrated)
const LIGHT_CRYSTAL_PALETTE: readonly PaletteColor[] = [
  { front: "#38BDF8", back: "#0284C7" },
  { front: "#4ADE80", back: "#16A34A" },
  { front: "#FACC15", back: "#CA8A04" },
  { front: "#F472B6", back: "#DB2777" },
  { front: "#A855F7", back: "#7E22CE" },
  { front: "#FB7185", back: "#E11D48" },
  { front: "#FFFFFF", back: "#CBD5E1" },
];

const DARK_CRYSTAL_PALETTE: readonly PaletteColor[] = [
  { front: "#7DD3FC", back: "#0EA5E9" },
  { front: "#6EE7B7", back: "#10B981" },
  { front: "#FDE047", back: "#EAB308" },
  { front: "#F9A8D4", back: "#EC4899" },
  { front: "#D8B4FE", back: "#A855F7" },
  { front: "#FDA4AF", back: "#F43F5E" },
  { front: "#F8FAFC", back: "#94A3B8" },
];

interface AbcDiffPalette {
  backdrop: string;
  backdropHex: string;
  outerBorder: string;
  heavyBorderR: string;
  heavyBorderB: string;
  lightBorderR: string;
  lightBorderB: string;
  pillBg: string;
  pillText: string;
  cardBg: string;
  ctaPrimary: string;
  ctaPrimaryText: string;
  ctaSecondaryBg: string;
  ctaSecondaryText: string;
  accentHex: string;
  jumboRowBg: string;
  jumboRowBorder: string;
  jumboRowRing: string;
  jumboRowTopRing: string;
  jumboSubText: string;
  jumboSubTextMuted: string;
  jumboShadow: string;
  jumboTopShadow: string;
}

interface AbcZeroGravitySlot {
  letter: string;
  pos: string;
  size: string;
  scale: number;
  anim: string;
  lightOpacity: number;
  darkOpacity: number;
  lightTileClass: string;
  darkTileClass: string;
}

// 7 depth-layered pastel A–I tiles placed strictly in flanking open space for Airy Full-Screen Zen Canvas
const ABC_ZERO_GRAVITY_SLOTS: readonly AbcZeroGravitySlot[] = [
  {
    letter: "A",
    pos: "top-[5%] left-[3.5%]",
    size: "w-11 h-11",
    scale: 0.92,
    anim: "abcZeroGDriftA 6.8s ease-in-out infinite",
    lightOpacity: 0.2,
    darkOpacity: 0.22,
    lightTileClass: "bg-[#D1FAE5] text-[#065F46] border-[#6EE7B7]/70",
    darkTileClass: "bg-[#064E3B] text-[#A7F3D0] border-[#34D399]/35",
  },
  {
    letter: "E",
    pos: "top-[7%] right-[4%]",
    size: "w-12 h-12",
    scale: 1.08,
    anim: "abcZeroGDriftB 7.3s ease-in-out -1.1s infinite",
    lightOpacity: 0.18,
    darkOpacity: 0.2,
    lightTileClass: "bg-[#E0F2FE] text-[#0369A1] border-[#7DD3FC]/70",
    darkTileClass: "bg-[#0C4A6E] text-[#BAE6FD] border-[#38BDF8]/35",
  },
  {
    letter: "B",
    pos: "top-[24%] left-[2%]",
    size: "w-10 h-10",
    scale: 0.82,
    anim: "abcZeroGDriftC 6.5s ease-in-out -0.6s infinite",
    lightOpacity: 0.16,
    darkOpacity: 0.18,
    lightTileClass: "bg-[#FEF3C7] text-[#92400E] border-[#FCD34D]/70",
    darkTileClass: "bg-[#451A03] text-[#FDE68A] border-[#FBBF24]/30",
  },
  {
    letter: "G",
    pos: "top-[26%] right-[2.5%]",
    size: "w-10 h-10",
    scale: 0.88,
    anim: "abcZeroGDriftA 7.6s ease-in-out -2.1s infinite",
    lightOpacity: 0.17,
    darkOpacity: 0.19,
    lightTileClass: "bg-[#F3E8FF] text-[#6B21A8] border-[#D8B4FE]/70",
    darkTileClass: "bg-[#2E1065] text-[#E9D5FF] border-[#A78BFA]/35",
  },
  {
    letter: "C",
    pos: "top-[44%] left-[4%]",
    size: "w-11 h-11",
    scale: 1.12,
    anim: "abcZeroGDriftB 7.1s ease-in-out -1.7s infinite",
    lightOpacity: 0.21,
    darkOpacity: 0.23,
    lightTileClass: "bg-[#FFE4E6] text-[#9D174D] border-[#FDA4AF]/70",
    darkTileClass: "bg-[#4C0519] text-[#FECDD3] border-[#FB7185]/35",
  },
  {
    letter: "I",
    pos: "top-[46%] right-[3.5%]",
    size: "w-10 h-10",
    scale: 0.78,
    anim: "abcZeroGDriftC 6.9s ease-in-out -2.5s infinite",
    lightOpacity: 0.15,
    darkOpacity: 0.17,
    lightTileClass: "bg-[#CCFBF1] text-[#0F766E] border-[#5EEAD4]/70",
    darkTileClass: "bg-[#134E4A] text-[#99F6E4] border-[#2DD4BF]/30",
  },
  {
    letter: "F",
    pos: "top-[59%] right-[6.5%]",
    size: "w-10 h-10",
    scale: 0.96,
    anim: "abcZeroGDriftA 7.8s ease-in-out -3.2s infinite",
    lightOpacity: 0.16,
    darkOpacity: 0.18,
    lightTileClass: "bg-[#E0E7FF] text-[#3730A3] border-[#A5B4FC]/70",
    darkTileClass: "bg-[#1E1B4B] text-[#C7D2FE] border-[#818CF8]/30",
  },
];

// 100% solid opaque Light/Dark difficulty surfaces paired with exact SudokuBoard.tsx grid dividers
const ABC_DIFFICULTY_THEMES: Record<Difficulty, { light: AbcDiffPalette; dark: AbcDiffPalette }> = {
  EASY: {
    light: {
      backdrop: "bg-[#F3FBF7]",
      backdropHex: "#F3FBF7",
      outerBorder: "border-[#065f46]/55",
      heavyBorderR: "border-r-[#065f46]/55",
      heavyBorderB: "border-b-[#065f46]/55",
      lightBorderR: "border-r-[#065f46]/20",
      lightBorderB: "border-b-[#065f46]/20",
      pillBg: "bg-[#D1FAE5]",
      pillText: "text-[#065F46]",
      cardBg: "bg-white shadow-[0_10px_28px_rgba(6,95,70,0.07)]",
      ctaPrimary: "bg-[#059669] hover:bg-[#047857]",
      ctaPrimaryText: "text-white",
      ctaSecondaryBg: "bg-[#D1FAE5] hover:bg-[#A7F3D0]",
      ctaSecondaryText: "text-[#065F46]",
      accentHex: "#059669",
      jumboRowBg: "bg-emerald-50/90",
      jumboRowBorder: "border-l-[3px] border-emerald-500",
      jumboRowRing: "ring-emerald-400/35",
      jumboRowTopRing: "ring-emerald-400/45",
      jumboSubText: "text-emerald-700",
      jumboSubTextMuted: "text-emerald-800/80",
      jumboShadow: "shadow-[0_4px_14px_rgba(16,185,129,0.10)]",
      jumboTopShadow: "shadow-[0_6px_18px_rgba(16,185,129,0.16)]",
    },
    dark: {
      backdrop: "bg-[#0B1612]",
      backdropHex: "#0B1612",
      outerBorder: "border-[#0b6b52]",
      heavyBorderR: "border-r-[#0b6b52]",
      heavyBorderB: "border-b-[#0b6b52]",
      lightBorderR: "border-r-[#054031]",
      lightBorderB: "border-b-[#054031]",
      pillBg: "bg-[#064E3B]",
      pillText: "text-[#D1FAE5]",
      cardBg: "bg-[#12221C] shadow-[0_12px_30px_rgba(0,0,0,0.45)]",
      ctaPrimary: "bg-[#10B981] hover:bg-[#34D399]",
      ctaPrimaryText: "text-[#032217]",
      ctaSecondaryBg: "bg-[#064E3B] hover:bg-[#065F46]",
      ctaSecondaryText: "text-[#D1FAE5]",
      accentHex: "#34D399",
      jumboRowBg: "bg-emerald-500/15",
      jumboRowBorder: "border-l-[3px] border-emerald-400",
      jumboRowRing: "ring-emerald-400/30",
      jumboRowTopRing: "ring-emerald-400/40",
      jumboSubText: "text-emerald-300",
      jumboSubTextMuted: "text-emerald-200/85",
      jumboShadow: "shadow-[0_4px_14px_rgba(16,185,129,0.12)]",
      jumboTopShadow: "shadow-[0_0_22px_rgba(52,211,153,0.20)]",
    },
  },
  MEDIUM: {
    light: {
      backdrop: "bg-[#FDF9ED]",
      backdropHex: "#FDF9ED",
      outerBorder: "border-[#854d0e]/55",
      heavyBorderR: "border-r-[#854d0e]/55",
      heavyBorderB: "border-b-[#854d0e]/55",
      lightBorderR: "border-r-[#854d0e]/20",
      lightBorderB: "border-b-[#854d0e]/20",
      pillBg: "bg-[#FEF3C7]",
      pillText: "text-[#854D0E]",
      cardBg: "bg-white shadow-[0_10px_28px_rgba(133,77,14,0.07)]",
      ctaPrimary: "bg-[#D97706] hover:bg-[#B45309]",
      ctaPrimaryText: "text-white",
      ctaSecondaryBg: "bg-[#FEF3C7] hover:bg-[#FDE68A]",
      ctaSecondaryText: "text-[#854D0E]",
      accentHex: "#D97706",
      jumboRowBg: "bg-amber-50/90",
      jumboRowBorder: "border-l-[3px] border-amber-500",
      jumboRowRing: "ring-amber-400/35",
      jumboRowTopRing: "ring-amber-400/50",
      jumboSubText: "text-amber-800",
      jumboSubTextMuted: "text-amber-800/80",
      jumboShadow: "shadow-[0_4px_14px_rgba(217,119,6,0.10)]",
      jumboTopShadow: "shadow-[0_6px_18px_rgba(217,119,6,0.16)]",
    },
    dark: {
      backdrop: "bg-[#171209]",
      backdropHex: "#171209",
      outerBorder: "border-[#7c3207]",
      heavyBorderR: "border-r-[#7c3207]",
      heavyBorderB: "border-b-[#7c3207]",
      lightBorderR: "border-r-[#532004]",
      lightBorderB: "border-b-[#532004]",
      pillBg: "bg-[#451A03]",
      pillText: "text-[#FEF08A]",
      cardBg: "bg-[#211A0E] shadow-[0_12px_30px_rgba(0,0,0,0.45)]",
      ctaPrimary: "bg-[#F59E0B] hover:bg-[#FBBF24]",
      ctaPrimaryText: "text-[#1C1202]",
      ctaSecondaryBg: "bg-[#451A03] hover:bg-[#713F12]",
      ctaSecondaryText: "text-[#FEF08A]",
      accentHex: "#FBBF24",
      jumboRowBg: "bg-amber-500/15",
      jumboRowBorder: "border-l-[3px] border-amber-400",
      jumboRowRing: "ring-amber-400/30",
      jumboRowTopRing: "ring-amber-400/45",
      jumboSubText: "text-amber-300",
      jumboSubTextMuted: "text-amber-200/85",
      jumboShadow: "shadow-[0_4px_14px_rgba(245,158,11,0.12)]",
      jumboTopShadow: "shadow-[0_0_22px_rgba(251,191,36,0.20)]",
    },
  },
  HARD: {
    light: {
      backdrop: "bg-[#F8F5FE]",
      backdropHex: "#F8F5FE",
      outerBorder: "border-[#6b21a8]/55",
      heavyBorderR: "border-r-[#6b21a8]/55",
      heavyBorderB: "border-b-[#6b21a8]/55",
      lightBorderR: "border-r-[#6b21a8]/20",
      lightBorderB: "border-b-[#6b21a8]/20",
      pillBg: "bg-[#F3E8FF]",
      pillText: "text-[#6B21A8]",
      cardBg: "bg-white shadow-[0_10px_28px_rgba(107,33,168,0.08)]",
      ctaPrimary: "bg-[#7C3AED] hover:bg-[#6D28D9]",
      ctaPrimaryText: "text-white",
      ctaSecondaryBg: "bg-[#F3E8FF] hover:bg-[#E9D5FF]",
      ctaSecondaryText: "text-[#6B21A8]",
      accentHex: "#7C3AED",
      jumboRowBg: "bg-purple-50/90",
      jumboRowBorder: "border-l-[3px] border-purple-500",
      jumboRowRing: "ring-purple-400/35",
      jumboRowTopRing: "ring-purple-400/50",
      jumboSubText: "text-purple-700",
      jumboSubTextMuted: "text-purple-800/80",
      jumboShadow: "shadow-[0_4px_14px_rgba(124,58,237,0.10)]",
      jumboTopShadow: "shadow-[0_6px_18px_rgba(124,58,237,0.16)]",
    },
    dark: {
      backdrop: "bg-[#130F1D]",
      backdropHex: "#130F1D",
      outerBorder: "border-[#4c1d95]",
      heavyBorderR: "border-r-[#4c1d95]",
      heavyBorderB: "border-b-[#4c1d95]",
      lightBorderR: "border-r-[#31126b]",
      lightBorderB: "border-b-[#31126b]",
      pillBg: "bg-[#2E1065]",
      pillText: "text-[#E9D5FF]",
      cardBg: "bg-[#1B1628] shadow-[0_12px_30px_rgba(0,0,0,0.45)]",
      ctaPrimary: "bg-[#8B5CF6] hover:bg-[#A78BFA]",
      ctaPrimaryText: "text-[#120A24]",
      ctaSecondaryBg: "bg-[#2E1065] hover:bg-[#3B0764]",
      ctaSecondaryText: "text-[#E9D5FF]",
      accentHex: "#A78BFA",
      jumboRowBg: "bg-purple-500/15",
      jumboRowBorder: "border-l-[3px] border-purple-400",
      jumboRowRing: "ring-purple-400/30",
      jumboRowTopRing: "ring-purple-400/45",
      jumboSubText: "text-purple-300",
      jumboSubTextMuted: "text-purple-200/85",
      jumboShadow: "shadow-[0_4px_14px_rgba(168,85,247,0.12)]",
      jumboTopShadow: "shadow-[0_0_22px_rgba(167,139,250,0.22)]",
    },
  },
  EXPERT: {
    light: {
      backdrop: "bg-[#FDF4F6]",
      backdropHex: "#FDF4F6",
      outerBorder: "border-[#9d174d]/55",
      heavyBorderR: "border-r-[#9d174d]/55",
      heavyBorderB: "border-b-[#9d174d]/55",
      lightBorderR: "border-r-[#9d174d]/20",
      lightBorderB: "border-b-[#9d174d]/20",
      pillBg: "bg-[#FFE4E6]",
      pillText: "text-[#9D174D]",
      cardBg: "bg-white shadow-[0_10px_28px_rgba(157,23,77,0.08)]",
      ctaPrimary: "bg-[#E11D48] hover:bg-[#BE123C]",
      ctaPrimaryText: "text-white",
      ctaSecondaryBg: "bg-[#FFE4E6] hover:bg-[#FECDD3]",
      ctaSecondaryText: "text-[#9D174D]",
      accentHex: "#E11D48",
      jumboRowBg: "bg-rose-50/90",
      jumboRowBorder: "border-l-[3px] border-rose-500",
      jumboRowRing: "ring-rose-400/35",
      jumboRowTopRing: "ring-rose-400/50",
      jumboSubText: "text-rose-700",
      jumboSubTextMuted: "text-rose-800/80",
      jumboShadow: "shadow-[0_4px_14px_rgba(225,29,72,0.10)]",
      jumboTopShadow: "shadow-[0_6px_18px_rgba(225,29,72,0.16)]",
    },
    dark: {
      backdrop: "bg-[#190C12]",
      backdropHex: "#190C12",
      outerBorder: "border-[#881337]",
      heavyBorderR: "border-r-[#881337]",
      heavyBorderB: "border-b-[#881337]",
      lightBorderR: "border-r-[#58061d]",
      lightBorderB: "border-b-[#58061d]",
      pillBg: "bg-[#4C0519]",
      pillText: "text-[#FECDD3]",
      cardBg: "bg-[#24121B] shadow-[0_12px_30px_rgba(0,0,0,0.45)]",
      ctaPrimary: "bg-[#F43F5E] hover:bg-[#FB7185]",
      ctaPrimaryText: "text-[#1F060D]",
      ctaSecondaryBg: "bg-[#4C0519] hover:bg-[#881337]",
      ctaSecondaryText: "text-[#FECDD3]",
      accentHex: "#FB7185",
      jumboRowBg: "bg-rose-500/15",
      jumboRowBorder: "border-l-[3px] border-rose-400",
      jumboRowRing: "ring-rose-400/30",
      jumboRowTopRing: "ring-rose-400/45",
      jumboSubText: "text-rose-300",
      jumboSubTextMuted: "text-rose-200/85",
      jumboShadow: "shadow-[0_4px_14px_rgba(244,63,94,0.12)]",
      jumboTopShadow: "shadow-[0_0_22px_rgba(251,113,133,0.22)]",
    },
  },
};

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function triggerSuccessHaptic(vibrationsEnabled: boolean): void {
  if (!vibrationsEnabled || typeof window === "undefined") return;
  try {
    if (Capacitor.isNativePlatform()) {
      void Haptics.notification({ type: NotificationType.Success }).catch(() => { });
    } else if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate([14, 34, 18]);
    }
  } catch {
    // Ignore unsupported haptic environments
  }
}

function triggerDoubleSuccessHaptic(vibrationsEnabled: boolean): void {
  if (!vibrationsEnabled || typeof window === "undefined") return;
  try {
    if (Capacitor.isNativePlatform()) {
      void Haptics.notification({ type: NotificationType.Success }).catch(() => { });
      window.setTimeout(() => {
        void Haptics.notification({ type: NotificationType.Success }).catch(() => { });
      }, 115);
    } else if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate([16, 50, 24, 58, 28]);
    }
  } catch {
    // Ignore unsupported haptic environments
  }
}

function triggerLightHaptic(vibrationsEnabled: boolean): void {
  if (!vibrationsEnabled || typeof window === "undefined") return;
  try {
    if (Capacitor.isNativePlatform()) {
      void Haptics.impact({ style: ImpactStyle.Light }).catch(() => { });
    } else if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(10);
    }
  } catch {
    // Ignore unsupported haptic environments
  }
}

function formatDeltaSeconds(diffSec: number): string {
  const abs = Math.abs(Math.round(diffSec));
  const mins = Math.floor(abs / 60);
  const secs = abs % 60;
  const sign = diffSec < 0 ? "-" : "+";
  return `${sign}${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

interface AbcSoloRunItem {
  id: string;
  timeSec: number;
  dateMs: number;
  isCurrent: boolean;
  isLegacyBest?: boolean;
}

const ABC_FROST_ACCENT: Record<
  Difficulty,
  {
    lightCard: string;
    darkCard: string;
    lightDivider: string;
    darkDivider: string;
    lightBar: string;
    darkBar: string;
  }
> = {
  EASY: {
    lightCard: "bg-white/75 backdrop-blur-md border border-emerald-200/70 shadow-sm",
    darkCard: "bg-slate-900/65 backdrop-blur-md border border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.35)]",
    lightDivider: "border-emerald-200/60",
    darkDivider: "border-white/10",
    lightBar: "bg-gradient-to-r from-emerald-400 to-teal-500",
    darkBar: "bg-gradient-to-r from-emerald-400 to-teal-300",
  },
  MEDIUM: {
    lightCard: "bg-white/75 backdrop-blur-md border border-amber-200/75 shadow-sm",
    darkCard: "bg-slate-900/65 backdrop-blur-md border border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.35)]",
    lightDivider: "border-amber-200/60",
    darkDivider: "border-white/10",
    lightBar: "bg-gradient-to-r from-amber-400 to-orange-500",
    darkBar: "bg-gradient-to-r from-amber-400 to-yellow-300",
  },
  HARD: {
    lightCard: "bg-white/75 backdrop-blur-md border border-purple-200/75 shadow-sm",
    darkCard: "bg-slate-900/65 backdrop-blur-md border border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.35)]",
    lightDivider: "border-purple-200/60",
    darkDivider: "border-white/10",
    lightBar: "bg-gradient-to-r from-purple-500 to-violet-600",
    darkBar: "bg-gradient-to-r from-purple-400 to-violet-300",
  },
  EXPERT: {
    lightCard: "bg-white/75 backdrop-blur-md border border-rose-200/75 shadow-sm",
    darkCard: "bg-slate-900/65 backdrop-blur-md border border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.35)]",
    lightDivider: "border-rose-200/60",
    darkDivider: "border-white/10",
    lightBar: "bg-gradient-to-r from-rose-400 to-pink-600",
    darkBar: "bg-gradient-to-r from-rose-400 to-pink-300",
  },
};

interface AbcPercentileCurve {
  fastSec: number;
  midHighSec: number;
  midHighPct: number;
  midLowSec: number;
  midLowPct: number;
  top30TargetSec: number;
  slow18Sec: number;
}

const ABC_PERCENTILE_CURVES: Record<Difficulty, AbcPercentileCurve> = {
  EASY: {
    fastSec: 45,
    midHighSec: 75,
    midHighPct: 91,
    midLowSec: 105,
    midLowPct: 83,
    top30TargetSec: 140,
    slow18Sec: 280,
  },
  MEDIUM: {
    fastSec: 95,
    midHighSec: 135,
    midHighPct: 90,
    midLowSec: 180,
    midLowPct: 81,
    top30TargetSec: 230,
    slow18Sec: 460,
  },
  HARD: {
    fastSec: 150,
    midHighSec: 210,
    midHighPct: 90,
    midLowSec: 285,
    midLowPct: 80,
    top30TargetSec: 360,
    slow18Sec: 720,
  },
  EXPERT: {
    fastSec: 220,
    midHighSec: 315,
    midHighPct: 90,
    midLowSec: 425,
    midLowPct: 80,
    top30TargetSec: 540,
    slow18Sec: 1080,
  },
};

const EXTRA_TIER_CURVE: AbcPercentileCurve = {
  fastSec: 320,
  midHighSec: 455,
  midHighPct: 90,
  midLowSec: 615,
  midLowPct: 80,
  top30TargetSec: 780,
  slow18Sec: 1560,
};

function calculateAbcSolvePercentile(
  diff: Difficulty | string,
  timeSec: number,
  mistakes = 0,
  hintsUsed = 0
): {
  fasterThanPercent: number;
  topPercent: number;
  top30TargetSec: number;
  isTop30OrBetter: boolean;
  sub70BarPercent: number;
} {
  const safe = Math.max(0, Number.isFinite(timeSec) ? timeSec : 0);
  const key = String(diff || "EASY").toUpperCase();
  const curve =
    key in ABC_PERCENTILE_CURVES
      ? ABC_PERCENTILE_CURVES[key as Difficulty]
      : EXTRA_TIER_CURVE;

  const {
    fastSec,
    midHighSec,
    midHighPct,
    midLowSec,
    midLowPct,
    top30TargetSec,
    slow18Sec,
  } = curve;

  let basePct: number;
  if (safe <= fastSec) {
    basePct = 98 + (1 - safe / fastSec);
  } else if (safe <= midHighSec) {
    basePct =
      midHighPct +
      ((midHighSec - safe) / (midHighSec - fastSec)) * (98 - midHighPct);
  } else if (safe <= midLowSec) {
    basePct =
      midLowPct +
      ((midLowSec - safe) / (midLowSec - midHighSec)) * (midHighPct - midLowPct);
  } else if (safe <= top30TargetSec) {
    basePct =
      70 + ((top30TargetSec - safe) / (top30TargetSec - midLowSec)) * (midLowPct - 70);
  } else if (safe <= slow18Sec) {
    basePct = 18 + ((slow18Sec - safe) / (slow18Sec - top30TargetSec)) * (70 - 18);
  } else {
    basePct = 18;
  }

  const flawlessBonus = mistakes === 0 && hintsUsed === 0 ? 2 : 0;
  const fasterThanPercent = Math.max(18, Math.min(99, Math.round(basePct) + flawlessBonus));
  const topPercent = Math.max(1, 100 - fasterThanPercent);
  const isTop30OrBetter = fasterThanPercent >= 70;
  const sub70BarPercent = Math.max(
    24,
    Math.min(68, Math.round((top30TargetSec / Math.max(safe, top30TargetSec + 1)) * 68))
  );

  return {
    fasterThanPercent,
    topPercent,
    top30TargetSec,
    isTop30OrBetter,
    sub70BarPercent,
  };
}

function formatAbcRunDate(
  dateMs: number,
  fallbackLabel = "Best",
  isLegacyBest?: boolean
): string {
  if (isLegacyBest || !Number.isFinite(dateMs) || dateMs <= 0) return fallbackLabel;
  try {
    const d = new Date(dateMs);
    if (Number.isNaN(d.getTime())) return fallbackLabel;
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
    }).format(d);
  } catch {
    return fallbackLabel;
  }
}

/**
 * Gently ramps down any sustaining fanfare or marimba count-up voice over ~50ms
 * so closing, replaying, or interrupting audio never produces clicks or abrupt cuts.
 */
function rampDownActiveVoices(
  ctx: AudioContext | null,
  activeGains: Set<GainNode>,
  fadeSec = 0.05
): void {
  if (!ctx || activeGains.size === 0) return;
  const now = ctx.currentTime;
  for (const gain of activeGains) {
    try {
      gain.gain.cancelScheduledValues(now);
      const cur = Math.max(0.0002, gain.gain.value);
      gain.gain.setValueAtTime(cur, now);
      gain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
    } catch {
      // Ignore disposed nodes
    }
  }
  activeGains.clear();
}

/**
 * 3-Layer F Major Pentatonic Royal Celebration Fanfare (Beat 2 Exact Downbeat):
 * - Layer 1: Warm Soft Felt Piano cushion foundation (F3 174.61Hz + C4 261.63Hz)
 * - Layer 2: Soft Felt / Marimba ascending F Major Pentatonic arpeggio
 *   (C4 -> F4 -> A4 -> C5 -> D5 -> F5 -> A5)
 * - Layer 3: Delicate crystalline harmonic tail (F5 + A5 + C6)
 */
function playAbcRoyalFanfare(
  ctx: AudioContext | null,
  soundEnabled: boolean,
  activeGains: Set<GainNode>
): void {
  if (!soundEnabled || !ctx) return;

  const schedule = (audioCtx: AudioContext) => {
    const now = audioCtx.currentTime;
    const registerVoice = (gain: GainNode, durSec: number) => {
      activeGains.add(gain);
      if (typeof window !== "undefined") {
        window.setTimeout(() => {
          activeGains.delete(gain);
        }, Math.ceil((durSec + 0.08) * 1000));
      }
    };

    // Layer 1: Warm Soft Felt Piano cushion (F3 174.61Hz + C4 261.63Hz)
    const cushionFilter = audioCtx.createBiquadFilter();
    cushionFilter.type = "lowpass";
    cushionFilter.frequency.setValueAtTime(520, now);
    cushionFilter.Q.setValueAtTime(0.65, now);
    cushionFilter.connect(audioCtx.destination);

    [174.61, 261.63].forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = idx === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(idx === 0 ? 0.11 : 0.075, now + 0.055);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.75);

      registerVoice(gain, 1.78);
      osc.connect(gain);
      gain.connect(cushionFilter);
      osc.start(now);
      osc.stop(now + 1.8);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch { }
      };
    });

    // Layer 2: Soft Felt Piano / Marimba F Major Pentatonic ascending cascade
    const notes = [261.63, 349.23, 440.0, 523.25, 587.33, 698.46, 880.0];
    const offsets = [0, 0.052, 0.104, 0.156, 0.208, 0.262, 0.32];

    notes.forEach((hz, idx) => {
      const startAt = now + offsets[idx];
      const isPeak = idx === notes.length - 1;
      const durSec = isPeak ? 0.95 : 0.56;

      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(1650, startAt);
      filter.Q.setValueAtTime(0.75, startAt);

      const voiceGain = audioCtx.createGain();
      voiceGain.gain.setValueAtTime(0.0001, startAt);
      voiceGain.gain.linearRampToValueAtTime(isPeak ? 0.115 : 0.088, startAt + 0.009);
      voiceGain.gain.exponentialRampToValueAtTime(0.0001, startAt + durSec);

      const fundOsc = audioCtx.createOscillator();
      fundOsc.type = "triangle";
      fundOsc.frequency.setValueAtTime(hz, startAt);

      const warmthOsc = audioCtx.createOscillator();
      warmthOsc.type = "sine";
      warmthOsc.frequency.setValueAtTime(hz * 2, startAt);

      const warmthGain = audioCtx.createGain();
      warmthGain.gain.setValueAtTime(0.0001, startAt);
      warmthGain.gain.linearRampToValueAtTime(0.18, startAt + 0.006);
      warmthGain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.24);

      fundOsc.connect(filter);
      warmthOsc.connect(warmthGain);
      warmthGain.connect(filter);
      filter.connect(voiceGain);
      voiceGain.connect(audioCtx.destination);

      registerVoice(voiceGain, durSec);
      fundOsc.start(startAt);
      warmthOsc.start(startAt);
      fundOsc.stop(startAt + durSec + 0.02);
      warmthOsc.stop(startAt + 0.27);
      fundOsc.onended = () => {
        try {
          fundOsc.disconnect();
          warmthOsc.disconnect();
          warmthGain.disconnect();
          filter.disconnect();
          voiceGain.disconnect();
        } catch { }
      };
    });

    // Layer 3: Delicate Felt-Halo shimmer tail (F5 + A5 + C6)
    const tailFilter = audioCtx.createBiquadFilter();
    tailFilter.type = "lowpass";
    tailFilter.frequency.setValueAtTime(2400, now);
    tailFilter.connect(audioCtx.destination);

    [698.46, 880.0, 1046.5].forEach((hz, idx) => {
      const startAt = now + 0.33 + idx * 0.045;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(hz, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(0.032 - idx * 0.004, startAt + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 1.35);

      registerVoice(gain, 1.38 + idx * 0.045);
      osc.connect(gain);
      gain.connect(tailFilter);
      osc.start(startAt);
      osc.stop(startAt + 1.38);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch { }
      };
    });

    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        try {
          cushionFilter.disconnect();
          tailFilter.disconnect();
        } catch { }
      }, 2100);
    }
  };

  try {
    if (ctx.state === "suspended") {
      void ctx.resume().then(() => schedule(ctx)).catch(() => { });
    } else {
      schedule(ctx);
    }
  } catch {
    // Fail silently if Web Audio is blocked
  }
}

/**
 * Crisp, soft marimba/felt tick synced with rolling time count-up,
 * featuring subtle ±4% pitch drift and Audio Tail Protection.
 */
function playAbcCountTick(
  ctx: AudioContext | null,
  soundEnabled: boolean,
  activeGains: Set<GainNode>
): void {
  if (!soundEnabled || !ctx) return;
  try {
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => { });
      return;
    }
    const now = ctx.currentTime;
    const pitchDrift = 1 + (Math.random() * 2 - 1) * 0.04;
    const freq = 698.46 * pitchDrift; // F5 soft felt-marimba with ±4% organic drift

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1350, now);
    filter.Q.setValueAtTime(0.8, now);

    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.032, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.056);

    activeGains.add(gain);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.062);
    osc.onended = () => {
      activeGains.delete(gain);
      try {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch { }
    };
  } catch {
    // Fail silently
  }
}

/**
 * Whisper-soft rising shimmer sound synced to Beat B's 520ms percentile sweep.
 */
function playAbcPercentileSweepSound(
  ctx: AudioContext | null,
  soundEnabled: boolean,
  activeGains: Set<GainNode>
): void {
  if (!soundEnabled || !ctx) return;
  try {
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => { });
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.48);

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(720, now);
    filter.frequency.exponentialRampToValueAtTime(1250, now + 0.48);
    filter.Q.setValueAtTime(1.1, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.029, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);

    activeGains.add(gain);
    if (typeof window !== "undefined") {
      window.setTimeout(() => activeGains.delete(gain), 560);
    }

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.52);
    osc.onended = () => {
      try {
        osc.disconnect();
        filter.disconnect();
        gain.disconnect();
      } catch { }
    };
  } catch {
    // Fail silently
  }
}

/**
 * Delicate crystal ping when Beat B's TOP Y% badge settles cleanly.
 */
function playAbcTopPillPingSound(
  ctx: AudioContext | null,
  soundEnabled: boolean,
  activeGains: Set<GainNode>
): void {
  if (!soundEnabled || !ctx) return;
  try {
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => { });
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1396.91, now); // F6 pure crystal ping

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.036, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    activeGains.add(gain);
    if (typeof window !== "undefined") {
      window.setTimeout(() => activeGains.delete(gain), 320);
    }

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch { }
    };
  } catch {
    // Fail silently
  }
}

/**
 * Crisp F-major pentatonic harmonic "zing" crown-lock chord for #1 Trophy Slam.
 */
function playAbcTrophyZingSound(
  ctx: AudioContext | null,
  soundEnabled: boolean,
  activeGains: Set<GainNode>
): void {
  if (!soundEnabled || !ctx) return;
  try {
    if (ctx.state === "suspended") {
      void ctx.resume().catch(() => { });
    }
    const now = ctx.currentTime;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(3200, now);
    filter.connect(ctx.destination);

    [698.46, 880.0, 1046.5, 1396.91].forEach((hz, idx) => {
      const startAt = now + idx * 0.024;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(hz, startAt);

      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(0.055 - idx * 0.008, startAt + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.62);

      activeGains.add(gain);
      if (typeof window !== "undefined") {
        window.setTimeout(() => activeGains.delete(gain), 720);
      }

      osc.connect(gain);
      gain.connect(filter);
      osc.start(startAt);
      osc.stop(startAt + 0.65);
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch { }
      };
    });
  } catch {
    // Fail silently
  }
}

/**
 * Block Sync's 3D Tumbling Crystal-Pastel Rain tuned to 80% flake density (168 flakes):
 * 75% fluttering 3D ribbons + 25% 3D crystal glints, bottom-25% smooth alpha fade,
 * Light + Dark calibrated palettes, strictly disabled in reviewMode or prefers-reduced-motion.
 */
const AbcCrystalRain: React.FC<{
  active: boolean;
  burstKey: number;
  isDarkMode: boolean;
}> = ({ active, burstKey, isDarkMode }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active || prefersReducedMotion()) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const paletteSet = isDarkMode ? DARK_CRYSTAL_PALETTE : LIGHT_CRYSTAL_PALETTE;
    // 80% of BlockSyncConfettiRain's 210 full-intensity flakes -> 168 flakes for calm 4/10 energy
    const totalTarget = Math.round(210 * 0.8);
    const emitWindowMs = 2600;
    const safetyFadeStartMs = 8500;
    const safetyCeilingMs = 9800;

    let viewportW = Math.max(320, window.innerWidth || 390);
    let viewportH = Math.max(480, window.innerHeight || 844);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncCanvasSize = () => {
      viewportW = Math.max(320, window.innerWidth || 390);
      viewportH = Math.max(480, window.innerHeight || 844);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(viewportW * dpr);
      canvas.height = Math.round(viewportH * dpr);
      canvas.style.width = `${viewportW}px`;
      canvas.style.height = `${viewportH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncCanvasSize();
    window.addEventListener("resize", syncCanvasSize);

    interface CrystalFlake {
      x: number;
      y: number;
      z: number;
      baseWidth: number;
      baseHeight: number;
      isGlintShape: boolean;
      vy: number;
      vxDrift: number;
      swayAmp: number;
      swayFreq: number;
      swayPhase: number;
      rotZ: number;
      rotZSpeed: number;
      phaseX: number;
      phaseXSpeed: number;
      palette: PaletteColor;
      baseAlpha: number;
    }

    const flakes: CrystalFlake[] = [];
    let spawnedCount = 0;

    const spawnFlake = (): CrystalFlake => {
      const z = 0.45 + Math.random() * 1.2;
      const depthNorm = (z - 0.45) / 1.2;
      const isGlintShape = Math.random() < 0.25;
      const baseWidth = isGlintShape ? 4.5 + depthNorm * 5.2 : 4.5 + depthNorm * 6.5;
      const baseHeight = isGlintShape ? baseWidth : 8.0 + depthNorm * 11.0;
      const vy = 115 + depthNorm * 155 + Math.random() * 35;
      return {
        x: -20 + Math.random() * (viewportW + 40),
        y: -15 - Math.random() * 35,
        z,
        baseWidth,
        baseHeight,
        isGlintShape,
        vy,
        vxDrift: (Math.random() - 0.5) * 18,
        swayAmp: 10 + Math.random() * 18 * (0.6 + depthNorm * 0.6),
        swayFreq: 1.4 + Math.random() * 1.8,
        swayPhase: Math.random() * Math.PI * 2,
        rotZ: Math.random() * Math.PI * 2,
        rotZSpeed: (Math.random() - 0.5) * 3.6,
        phaseX: Math.random() * Math.PI * 2,
        phaseXSpeed: (2.8 + Math.random() * 3.8) * (Math.random() < 0.5 ? -1 : 1),
        palette: paletteSet[Math.floor(Math.random() * paletteSet.length)],
        baseAlpha: 0.56 + depthNorm * 0.24,
      };
    };

    const initialSeed = Math.min(15, Math.round(totalTarget * 0.08));
    for (let i = 0; i < initialSeed; i += 1) {
      flakes.push(spawnFlake());
      spawnedCount += 1;
    }

    let rafId = 0;
    let startAt: number | null = null;
    let lastAt: number | null = null;
    let cancelled = false;

    const renderFrame = (now: number) => {
      if (cancelled) return;
      if (startAt === null) {
        startAt = now;
        lastAt = now;
      }

      const elapsedMs = now - startAt;
      if (elapsedMs >= safetyCeilingMs && flakes.length === 0) {
        ctx.clearRect(0, 0, viewportW, viewportH);
        return;
      }

      const rawDtMs = lastAt !== null ? now - lastAt : 16.67;
      lastAt = now;
      const dt = Math.min(33, Math.max(0, rawDtMs)) / 1000;
      const tailFade =
        elapsedMs > safetyFadeStartMs
          ? Math.max(0, 1 - (elapsedMs - safetyFadeStartMs) / (safetyCeilingMs - safetyFadeStartMs))
          : 1;

      if (spawnedCount < totalTarget && elapsedMs <= emitWindowMs) {
        const emitProgress = Math.min(1, elapsedMs / emitWindowMs);
        const desiredCount = Math.min(
          totalTarget,
          Math.floor(totalTarget * (emitProgress * (1.18 - 0.18 * emitProgress)))
        );
        while (spawnedCount < desiredCount) {
          flakes.push(spawnFlake());
          spawnedCount += 1;
        }
      } else if (spawnedCount < totalTarget && elapsedMs > emitWindowMs) {
        while (spawnedCount < totalTarget) {
          flakes.push(spawnFlake());
          spawnedCount += 1;
        }
      }

      ctx.clearRect(0, 0, viewportW, viewportH);

      const elapsedSec = elapsedMs / 1000;
      const bottomFadeStartY = viewportH * 0.45;
      const bottomExitY = viewportH * 0.82;
      const bottomFadeSpan = Math.max(1, bottomExitY - bottomFadeStartY);

      for (let i = flakes.length - 1; i >= 0; i -= 1) {
        const f = flakes[i];
        f.y += f.vy * dt;
        const swayVelocity =
          Math.cos(elapsedSec * f.swayFreq + f.swayPhase) * f.swayAmp;
        f.x += (f.vxDrift + swayVelocity) * dt;
        f.rotZ += f.rotZSpeed * dt;
        f.phaseX += f.phaseXSpeed * dt;

        if (f.y >= bottomExitY || (elapsedMs >= safetyCeilingMs && tailFade <= 0.005)) {
          flakes.splice(i, 1);
          continue;
        }

        const fallProgress = Math.min(1, Math.max(0, (f.y + 40) / (viewportH + 60)));
        const perspectiveScale = 1 + fallProgress * 0.22 * f.z;
        const cosFlip = Math.cos(f.phaseX);
        const absFlip = Math.abs(cosFlip);
        let edgeFade = 1;
        if (f.y > bottomFadeStartY) {
          const rawProgress = Math.max(
            0,
            Math.min(1, (bottomExitY - f.y) / bottomFadeSpan)
          );
          edgeFade = rawProgress * rawProgress * (3 - 2 * rawProgress);
        }

        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rotZ);
        ctx.scale(perspectiveScale, perspectiveScale * Math.max(0.14, absFlip));

        ctx.globalAlpha = f.baseAlpha * edgeFade * tailFade;
        ctx.fillStyle = cosFlip >= 0 ? f.palette.front : f.palette.back;

        const w = f.baseWidth;
        const h = f.baseHeight;
        if (f.isGlintShape) {
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
        } else {
          ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
        }

        if (absFlip < 0.22) {
          ctx.globalAlpha = (isDarkMode ? 0.72 : 0.62) * edgeFade * tailFade;
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(-w * 0.5, -Math.max(1, h * 0.16), w, Math.max(1.5, h * 0.32));
        }

        ctx.restore();
      }

      if (spawnedCount < totalTarget || flakes.length > 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        ctx.clearRect(0, 0, viewportW, viewportH);
      }
    };

    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      cancelled = true;
      window.removeEventListener("resize", syncCanvasSize);
      if (rafId) window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, viewportW, viewportH);
    };
  }, [active, burstKey, isDarkMode]);

  if (!active || prefersReducedMotion()) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[10050] pointer-events-none"
    />
  );
};

export const AbcVictoryFinale: React.FC<AbcVictoryFinaleProps> = ({
  isOpen,
  reviewMode,
  burstKey,
  darkMode,
  boardStyle = "classic",
  difficulty,
  boardState,
  solutionGrid,
  sessionSeconds,
  bestTime,
  previousRecordTime,
  isNewRecordAchieved,
  mistakeLimitEnabled,
  isMultiplayer,
  wasDisconnectedMultiplayer,
  syncedLeaderboard,
  completedGames = [],
  userProfile,
  authUid,
  roomCode,
  challengeSeed,
  playerName,
  formatTimer,
  soundEffects,
  vibrations,
  getAudioCtx,
  playClickSound,
  isOnline,
  onOfflineToast,
  onBackHome,
  onPlayAgain,
  onChallengeFriends,
  onSameGameReplay,
}) => {
  const { t } = useTranslation();
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);
  const instantReveal = reducedMotion || reviewMode;

  const activeDiff = ((boardState?.difficulty || difficulty || "EASY").toUpperCase()) as Difficulty;
  const theme =
    ABC_DIFFICULTY_THEMES[activeDiff]?.[darkMode ? "dark" : "light"] ||
    ABC_DIFFICULTY_THEMES.EASY[darkMode ? "dark" : "light"];

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const topRunsSheetRef = useRef<HTMLDivElement | null>(null);
  const activeGainsRef = useRef<Set<GainNode>>(new Set());
  const fanfareFiredBurstRef = useRef<number>(-1);
  const timelineTimersRef = useRef<number[]>([]);
  const timelineRafRef = useRef<number>(0);
  const skippedRef = useRef<boolean>(false);

  // Solo ABC past runs sorted fastest-first + deterministic percentile benchmark (computed before Beats)
  const { soloRunsSorted, currentRunRank, nearMissTargetRank, gapToTargetSec, abcPercentile } = useMemo(() => {
    const percentile = calculateAbcSolvePercentile(
      activeDiff,
      sessionSeconds,
      boardState?.currentMistakesCount ?? 0,
      boardState?.hintsCount ?? 0
    );
    if (isMultiplayer) {
      return {
        soloRunsSorted: [] as AbcSoloRunItem[],
        currentRunRank: 1,
        nearMissTargetRank: 1,
        gapToTargetSec: 0,
        abcPercentile: percentile,
      };
    }

    const seenIds = new Set<string>();
    const rawItems: AbcSoloRunItem[] = [];
    for (const item of Array.isArray(completedGames) ? completedGames : []) {
      if (!item || !item.isWon) continue;
      if (String(item.sudokuVariant || "").toLowerCase() !== "abc") continue;
      if (String(item.difficulty || "").toUpperCase() !== activeDiff) continue;
      const tSec = Number(item.timeSec);
      if (!Number.isFinite(tSec) || tSec < 0) continue;
      const id = String(item.id || `abc-${rawItems.length}-${tSec}`);
      if (seenIds.has(id)) continue;
      seenIds.add(id);
      const parsedMs = item.date ? Date.parse(String(item.date)) : 0;
      rawItems.push({
        id,
        timeSec: tSec,
        dateMs: Number.isFinite(parsedMs) && parsedMs > 0 ? parsedMs : 0,
        isCurrent: false,
      });
    }

    let matchedIdx = -1;
    let bestMatchDate = -Infinity;
    rawItems.forEach((item, idx) => {
      if (item.timeSec === sessionSeconds && item.dateMs >= bestMatchDate) {
        bestMatchDate = item.dateMs;
        matchedIdx = idx;
      }
    });

    if (matchedIdx >= 0) {
      rawItems[matchedIdx].isCurrent = true;
    } else {
      rawItems.unshift({
        id: "abc-current-run",
        timeSec: sessionSeconds,
        dateMs: Date.now(),
        isCurrent: true,
      });
    }

    // Ensure #1 podium spot always reflects recorded vault bestTime when older records rolled off completedGames
    if (bestTime > 0 && !rawItems.some((r) => r.timeSec <= bestTime)) {
      rawItems.unshift({
        id: "legacy-best",
        timeSec: bestTime,
        dateMs: 0,
        isCurrent: false,
        isLegacyBest: true,
      });
    }

    rawItems.sort((a, b) => {
      if (a.timeSec !== b.timeSec) return a.timeSec - b.timeSec;
      if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
      return b.dateMs - a.dateMs;
    });

    const curIdx = Math.max(
      0,
      rawItems.findIndex((r) => r.isCurrent)
    );
    const rank = curIdx + 1;
    const targetRank = rank >= 4 ? rank - 1 : 1;
    const targetEntry = rawItems[targetRank - 1];
    const targetTime = targetEntry ? targetEntry.timeSec : sessionSeconds;
    return {
      soloRunsSorted: rawItems,
      currentRunRank: rank,
      nearMissTargetRank: targetRank,
      gapToTargetSec: Math.max(0, sessionSeconds - targetTime),
      abcPercentile: percentile,
    };
  }, [
    activeDiff,
    bestTime,
    boardState?.currentMistakesCount,
    boardState?.hintsCount,
    completedGames,
    isMultiplayer,
    sessionSeconds,
  ]);

  const isTopSpotSlam = Boolean(
    !isMultiplayer &&
    (isNewRecordAchieved || (currentRunRank === 1 && soloRunsSorted.length > 1))
  );

  const [isPageVisible, setIsPageVisible] = useState<boolean>(
    () => typeof document === "undefined" || document.visibilityState !== "hidden"
  );
  const [isSkipping, setIsSkipping] = useState<boolean>(false);
  const [cardVisible, setCardVisible] = useState<boolean>(instantReveal);
  const [stripBarFilled, setStripBarFilled] = useState<boolean>(instantReveal);
  const [pctAnimatedValue, setPctAnimatedValue] = useState<number>(() =>
    instantReveal ? abcPercentile.fasterThanPercent : 0
  );
  const [topPillPopped, setTopPillPopped] = useState<boolean>(instantReveal);
  const [podiumRowsVisible, setPodiumRowsVisible] = useState<boolean>(instantReveal);
  const [jumboEntered, setJumboEntered] = useState<boolean>(instantReveal);
  const [trophySlammed, setTrophySlammed] = useState<boolean>(instantReveal);
  const [zingSwept, setZingSwept] = useState<boolean>(false);
  const [dockVisible, setDockVisible] = useState<boolean>(instantReveal);
  const [topRunsSheetOpen, setTopRunsSheetOpen] = useState<boolean>(false);
  const [displayedSeconds, setDisplayedSeconds] = useState<number>(() =>
    instantReveal ? sessionSeconds : 0
  );

  const clearTimelineControllers = useCallback(() => {
    timelineTimersRef.current.forEach((id) => window.clearTimeout(id));
    timelineTimersRef.current = [];
    if (timelineRafRef.current) {
      window.cancelAnimationFrame(timelineRafRef.current);
      timelineRafRef.current = 0;
    }
  }, []);

  const handleTapToSkip = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (instantReveal || dockVisible || topRunsSheetOpen || skippedRef.current) return;
      const targetEl = e.target as HTMLElement | null;
      if (targetEl?.closest("button, a, [role='button'], [data-abc-stop-skip='true']")) {
        return;
      }
      skippedRef.current = true;
      clearTimelineControllers();
      setIsSkipping(true);
      setDisplayedSeconds(sessionSeconds);
      setCardVisible(true);
      setStripBarFilled(true);
      setPctAnimatedValue(abcPercentile.fasterThanPercent);
      setTopPillPopped(true);
      setPodiumRowsVisible(true);
      setJumboEntered(true);
      setTrophySlammed(true);
      setZingSwept(false);
      setDockVisible(true);
    },
    [
      instantReveal,
      dockVisible,
      topRunsSheetOpen,
      clearTimelineControllers,
      sessionSeconds,
      abcPercentile.fasterThanPercent,
    ]
  );

  useEffect(() => {
    setTopRunsSheetOpen(false);
    clearTimelineControllers();
    skippedRef.current = false;

    if (!isOpen) {
      setIsSkipping(false);
      setCardVisible(false);
      setStripBarFilled(false);
      setPctAnimatedValue(0);
      setTopPillPopped(false);
      setPodiumRowsVisible(false);
      setJumboEntered(false);
      setTrophySlammed(false);
      setZingSwept(false);
      setDockVisible(false);
      return;
    }

    if (instantReveal) {
      setIsSkipping(false);
      setCardVisible(true);
      setStripBarFilled(true);
      setPctAnimatedValue(abcPercentile.fasterThanPercent);
      setTopPillPopped(true);
      setPodiumRowsVisible(true);
      setJumboEntered(true);
      setTrophySlammed(true);
      setZingSwept(false);
      setDockVisible(true);
      return;
    }

    setIsSkipping(false);
    setCardVisible(false);
    setStripBarFilled(false);
    setPctAnimatedValue(0);
    setTopPillPopped(false);
    setPodiumRowsVisible(false);
    setJumboEntered(false);
    setTrophySlammed(false);
    setZingSwept(false);
    setDockVisible(false);

    const schedule = (delayMs: number, fn: () => void) => {
      const id = window.setTimeout(fn, delayMs);
      timelineTimersRef.current.push(id);
    };

    // Beat B (460ms–1020ms): Frosted card + percentile bar + numeric count-up + TOP Y% pop
    schedule(460, () => {
      if (skippedRef.current) return;
      setCardVisible(true);
      setStripBarFilled(true);
      playAbcPercentileSweepSound(getAudioCtx(), soundEffects, activeGainsRef.current);

      const startAt = performance.now();
      const sweepDur = 520;
      const targetPct = abcPercentile.fasterThanPercent;
      const stepPct = (now: number) => {
        if (skippedRef.current) return;
        const p = Math.min(1, (now - startAt) / sweepDur);
        const eased = 1 - Math.pow(1 - p, 3);
        setPctAnimatedValue(Math.round(eased * targetPct));
        if (p < 1) {
          timelineRafRef.current = window.requestAnimationFrame(stepPct);
        } else {
          setPctAnimatedValue(targetPct);
          timelineRafRef.current = 0;
        }
      };
      timelineRafRef.current = window.requestAnimationFrame(stepPct);
    });

    schedule(990, () => {
      if (skippedRef.current) return;
      setTopPillPopped(true);
      playAbcTopPillPingSound(getAudioCtx(), soundEffects, activeGainsRef.current);
    });

    // Beat C (1020ms–1520ms): Inline 3-row podium stagger + Jumbo row + #1 Trophy Slam "Zing"
    schedule(1040, () => {
      if (skippedRef.current) return;
      setPodiumRowsVisible(true);
    });

    schedule(1160, () => {
      if (skippedRef.current) return;
      setJumboEntered(true);
      if (!isTopSpotSlam) {
        triggerLightHaptic(vibrations);
      }
    });

    if (isTopSpotSlam) {
      schedule(1340, () => {
        if (skippedRef.current) return;
        setTrophySlammed(true);
        setZingSwept(true);
        playAbcTrophyZingSound(getAudioCtx(), soundEffects, activeGainsRef.current);
        triggerDoubleSuccessHaptic(vibrations);
      });
    } else {
      schedule(1320, () => {
        if (skippedRef.current) return;
        setTrophySlammed(true);
      });
    }

    // Beat D (1520ms–1780ms): Earning Action Dock upward glide
    schedule(1520, () => {
      if (skippedRef.current) return;
      setDockVisible(true);
    });

    return () => {
      clearTimelineControllers();
    };
  }, [
    isOpen,
    burstKey,
    instantReveal,
    isTopSpotSlam,
    abcPercentile.fasterThanPercent,
    getAudioCtx,
    soundEffects,
    vibrations,
    clearTimelineControllers,
  ]);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleVisibility = () => {
      setIsPageVisible(document.visibilityState !== "hidden");
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  // Keep status bar / top viewport chrome matched to Light or Dark ABC finale backdrop while open
  useEffect(() => {
    if (!isOpen || typeof document === "undefined") return;
    const html = document.documentElement;
    const body = document.body;
    const prevColorScheme = html.style.colorScheme;
    const prevHtmlBg = html.style.backgroundColor;
    const prevBodyBg = body?.style.backgroundColor ?? "";

    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const createdMeta = !meta;
    const prevMetaContent = meta?.getAttribute("content") ?? null;
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }

    meta.setAttribute("content", theme.backdropHex);
    html.style.colorScheme = darkMode ? "dark" : "light";
    html.style.backgroundColor = theme.backdropHex;
    if (body) {
      body.style.backgroundColor = theme.backdropHex;
    }

    return () => {
      html.style.colorScheme = prevColorScheme;
      html.style.backgroundColor = prevHtmlBg;
      if (body) {
        body.style.backgroundColor = prevBodyBg;
      }
      if (createdMeta) {
        meta?.remove();
      } else if (meta) {
        if (prevMetaContent !== null) {
          meta.setAttribute("content", prevMetaContent);
        } else {
          meta.removeAttribute("content");
        }
      }
    };
  }, [isOpen, darkMode, theme.backdropHex]);

  const stopAudioSafely = useCallback(() => {
    rampDownActiveVoices(getAudioCtx(), activeGainsRef.current, 0.05);
  }, [getAudioCtx]);

  // Synchronize Beat 2 exact audio fanfare + Success haptic when live finale enters
  useEffect(() => {
    if (!isOpen) {
      stopAudioSafely();
      return;
    }
    if (reviewMode) {
      return;
    }
    if (fanfareFiredBurstRef.current === burstKey) return;
    fanfareFiredBurstRef.current = burstKey;

    playAbcRoyalFanfare(getAudioCtx(), soundEffects, activeGainsRef.current);
    triggerSuccessHaptic(vibrations);

    return () => {
      stopAudioSafely();
    };
  }, [isOpen, reviewMode, burstKey, getAudioCtx, soundEffects, vibrations, stopAudioSafely]);

  // Beat 3 & 4: ~650ms ease-out rolling Hero Time count-up synced with soft marimba ticks
  useEffect(() => {
    if (!isOpen) {
      setDisplayedSeconds(0);
      return;
    }
    if (instantReveal || sessionSeconds <= 0) {
      setDisplayedSeconds(sessionSeconds);
      return;
    }

    setDisplayedSeconds(0);
    const durationMs = 440;
    const startMs = performance.now();
    let lastShownSec = 0;
    let lastTickSoundAt = 0;
    let rafId = 0;
    let cancelled = false;

    const tick = (now: number) => {
      if (cancelled || skippedRef.current) return;
      const elapsed = now - startMs;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.min(sessionSeconds, Math.round(eased * sessionSeconds));

      if (nextVal !== lastShownSec) {
        lastShownSec = nextVal;
        setDisplayedSeconds(nextVal);
        if (now - lastTickSoundAt >= 45) {
          lastTickSoundAt = now;
          playAbcCountTick(getAudioCtx(), soundEffects, activeGainsRef.current);
        }
      }

      if (progress < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        setDisplayedSeconds(sessionSeconds);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isOpen, burstKey, instantReveal, sessionSeconds, getAudioCtx, soundEffects]);

  // Multiplayer podium/standings computation mirroring GameOverModal tier sort
  const leaderboardResults = useMemo(() => {
    if (!isMultiplayer) return [];
    const resultsMap = new Map<string, any>();
    const myId = authUid || userProfile?.id || "me";
    const localMe = {
      id: myId,
      name: playerName,
      time: sessionSeconds,
      elapsedTime: sessionSeconds,
      mistakes: boardState?.currentMistakesCount ?? 0,
      hints: boardState?.hintsCount ?? 0,
      isWon: true,
      failed: false,
      isAbandoned: false,
      isPending: false,
      isMe: true,
    };
    resultsMap.set(myId, localMe);

    (syncedLeaderboard || []).forEach((r: any) => {
      const uId = r.userId || r.uid || r.id;
      if (!uId) return;
      const isCurrentUser = Boolean(
        (authUid && (uId === authUid || r.authUid === authUid)) ||
        (userProfile?.id && (uId === userProfile.id || r.guestId === userProfile.id)) ||
        uId === localMe.id
      );
      if (isCurrentUser && uId !== localMe.id) {
        resultsMap.delete(localMe.id);
      }
      const mistakesCount = r.mistakes !== undefined ? Number(r.mistakes) : 0;
      const hintsCount =
        r.hints !== undefined
          ? Number(r.hints)
          : r.hintsUsed !== undefined
            ? Number(r.hintsUsed)
            : 0;
      const maxMistakeCap = boardState?.maxMistakesLimit ?? 3;
      const rawStatus = String(r.status || "").toLowerCase();
      const exceededMistakes = Boolean(
        mistakeLimitEnabled &&
        maxMistakeCap < 999 &&
        (maxMistakeCap === 0 ? mistakesCount > 0 : mistakesCount >= maxMistakeCap)
      );
      const isFailed = Boolean(
        exceededMistakes ||
        rawStatus === "mistake_game_over" ||
        rawStatus === "failed" ||
        (Boolean(r.failed) &&
          rawStatus !== "abandoned" &&
          rawStatus !== "left" &&
          rawStatus !== "forfeited" &&
          rawStatus !== "disconnected")
      );
      const isAbandoned =
        !isFailed &&
        Boolean(
          rawStatus === "abandoned" ||
          rawStatus === "left" ||
          rawStatus === "forfeited" ||
          rawStatus === "disconnected" ||
          Boolean(r.isAbandoned)
        );
      const isWon =
        !isFailed &&
        !isAbandoned &&
        (rawStatus === "won" ||
          rawStatus === "completed" ||
          rawStatus === "victory" ||
          Boolean(r.isWon) ||
          isCurrentUser);
      const isPending = !isWon && !isFailed && !isAbandoned;

      resultsMap.set(uId, {
        id: uId,
        name: r.playerName || r.name || r.displayName || (isCurrentUser ? playerName : "Player"),
        time:
          isAbandoned || isFailed
            ? 99999
            : !isWon
              ? 9999
              : isCurrentUser && Number(r.timeSec) === 0
                ? sessionSeconds
                : Number(r.timeSec),
        elapsedTime: Number(r.elapsedTime) || sessionSeconds,
        mistakes: mistakesCount,
        hints: hintsCount,
        isWon,
        failed: isFailed,
        isAbandoned,
        isPending,
        isMe: isCurrentUser,
      });
    });

    const getTier = (entry: any): number => {
      if (entry.isWon && !entry.failed && !entry.isAbandoned && !entry.isPending) return 0;
      if (entry.isPending) return 1;
      if (entry.failed) return 2;
      return 3;
    };

    const list = Array.from(resultsMap.values());
    list.sort((a, b) => {
      const tA = getTier(a);
      const tB = getTier(b);
      if (tA !== tB) return tA - tB;
      if (tA === 0) {
        if (a.time !== b.time) return a.time - b.time;
        if (a.mistakes !== b.mistakes) return a.mistakes - b.mistakes;
        return (a.hints ?? 0) - (b.hints ?? 0);
      }
      if (a.mistakes !== b.mistakes) return a.mistakes - b.mistakes;
      return (a.hints ?? 0) - (b.hints ?? 0);
    });
    return list;
  }, [
    isMultiplayer,
    authUid,
    userProfile?.id,
    playerName,
    sessionSeconds,
    boardState?.currentMistakesCount,
    boardState?.hintsCount,
    boardState?.maxMistakesLimit,
    syncedLeaderboard,
    mistakeLimitEnabled,
  ]);

  const myRank = useMemo(() => {
    if (!isMultiplayer) return null;
    const idx = leaderboardResults.findIndex((r) => r.isMe);
    return idx >= 0 ? idx + 1 : 1;
  }, [isMultiplayer, leaderboardResults]);

  const [mpVisibleLimit, setMpVisibleLimit] = useState<number>(10);
  useEffect(() => {
    if (!isOpen) {
      setMpVisibleLimit(10);
    }
  }, [isOpen, roomCode]);

  const formatOrdinalRank = useCallback(
    (rank: number): string => {
      if (rank === 1) return t("memory_rank_1st");
      if (rank === 2) return t("memory_rank_2nd");
      if (rank === 3) return t("memory_rank_3rd");
      return t("memory_rank_nth", { rank });
    },
    [t]
  );

  const handlePlayAgainAction = useCallback(() => {
    stopAudioSafely();
    playClickSound();
    onPlayAgain();
  }, [stopAudioSafely, playClickSound, onPlayAgain]);

  const handleBackHomeAction = useCallback(() => {
    stopAudioSafely();
    playClickSound();
    onBackHome();
  }, [stopAudioSafely, playClickSound, onBackHome]);

  const handleSameGameAction = useCallback(() => {
    stopAudioSafely();
    playClickSound();
    if (onSameGameReplay) {
      void onSameGameReplay();
    } else {
      onPlayAgain();
    }
  }, [stopAudioSafely, playClickSound, onSameGameReplay, onPlayAgain]);

  const handleChallengeAction = useCallback(() => {
    if (!isOnline || (typeof navigator !== "undefined" && navigator.onLine === false)) {
      onOfflineToast();
      return;
    }
    stopAudioSafely();
    if (isMultiplayer && onSameGameReplay) {
      playClickSound();
      void onSameGameReplay();
      return;
    }
    onChallengeFriends();
  }, [
    isOnline,
    onOfflineToast,
    stopAudioSafely,
    isMultiplayer,
    onSameGameReplay,
    playClickSound,
    onChallengeFriends,
  ]);

  useTopmostModalKeyboardLayer(isOpen && !topRunsSheetOpen, {
    id: "abc-victory-finale",
    priority: 28,
    containerRef: dialogRef,
    restoreFocus: true,
    trapFocus: true,
    onEscape: () => {
      handleBackHomeAction();
      return true;
    },
    onBackspace: () => {
      handleBackHomeAction();
      return true;
    },
    onKeyDown: (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isEditableEventTarget(e.target)) {
        return false;
      }
      if (e.key === "Enter") {
        const activeEl = document.activeElement as HTMLElement | null;
        if (activeEl?.tagName === "BUTTON") {
          return false;
        }
        e.preventDefault();
        handlePlayAgainAction();
        return true;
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

  useTopmostModalKeyboardLayer(isOpen && topRunsSheetOpen, {
    id: "abc-top-runs-sheet",
    priority: 32,
    containerRef: topRunsSheetRef,
    restoreFocus: true,
    trapFocus: true,
    onEscape: () => {
      setTopRunsSheetOpen(false);
      return true;
    },
    onBackspace: () => {
      setTopRunsSheetOpen(false);
      return true;
    },
  });

  if (!isOpen || !boardState?.grid) return null;

  const diffGridTheme = DIFFICULTY_GRID_THEMES[activeDiff] || DIFFICULTY_GRID_THEMES.EASY;
  const isMoldedCompact = boardStyle === "molded";
  const compactTrayTheme = isMoldedCompact
    ? getColorSudokuTrayTheme(activeDiff, darkMode)
    : null;
  const compactMoldedGivenStyle = isMoldedCompact
    ? getAbcEmbossedGivenStyle(activeDiff, darkMode)
    : null;

  const errorsCount = boardState.currentMistakesCount ?? 0;
  const hintsCount = boardState.hintsCount ?? 0;
  const errorsText =
    errorsCount === 0
      ? t("zeroErrorsCount")
      : errorsCount === 1
        ? t("singleErrorCount")
        : t("multiErrorsCount", { count: errorsCount });
  const hintsText =
    hintsCount === 0
      ? t("zeroHintsCount")
      : hintsCount === 1
        ? t("singleHintCount")
        : t("multiHintsCount", { count: hintsCount });

  // Solo Personal Best delta proof
  const pbReferenceTime = isNewRecordAchieved
    ? previousRecordTime && previousRecordTime > 0 && previousRecordTime !== sessionSeconds
      ? previousRecordTime
      : null
    : bestTime > 0
      ? bestTime
      : null;
  const pbDeltaSec = pbReferenceTime !== null ? sessionSeconds - pbReferenceTime : null;

  const headlineText =
    isMultiplayer && myRank
      ? t("memory_place_headline", { rank: formatOrdinalRank(myRank).toUpperCase() })
      : isNewRecordAchieved
        ? t("newRecord")
        : t("victoryTitle");

  const resolvedChallengeCode =
    roomCode ||
    (challengeSeed ? String(challengeSeed).replace(/\D/g, "").padStart(6, "0").slice(-6) : undefined);

  const primaryCtaConfig = isNewRecordAchieved
    ? {
      icon: <Trophy className="w-4 h-4 shrink-0" strokeWidth={2} />,
      text: t("beatMyScore"),
    }
    : {
      icon: <Users className="w-4 h-4 shrink-0" strokeWidth={2} />,
      text: t("challengeFriends"),
    };

  const frostTheme = ABC_FROST_ACCENT[activeDiff] || ABC_FROST_ACCENT.EASY;
  const top5SoloRuns = soloRunsSorted.slice(0, 5);
  const inlinePodiumEntries = useMemo(() => {
    if (isMultiplayer || soloRunsSorted.length === 0) return [];
    const withRanks = soloRunsSorted.map((run, idx) => ({ ...run, rank: idx + 1 }));
    if (withRanks.length === 1) return [withRanks[0]];
    if (currentRunRank <= 3) return withRanks.slice(0, 3);
    return [
      withRanks[0],
      withRanks[currentRunRank - 2],
      withRanks[currentRunRank - 1],
    ];
  }, [isMultiplayer, soloRunsSorted, currentRunRank]);

  return (
    <>
      {/* Non-Obstructive Mid-to-Bottom Smooth Crystal Rain (45% -> 82% viewport fade) */}
      <AbcCrystalRain
        active={isOpen && !reviewMode}
        burstKey={burstKey}
        isDarkMode={darkMode}
      />

      <motion.div
        ref={dialogRef}
        id="abc-victory-finale-overlay"
        role="dialog"
        aria-modal="true"
        aria-label={headlineText}
        onClick={handleTapToSkip}
        initial={instantReveal ? { opacity: 1 } : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={
          instantReveal
            ? { duration: 0.08 }
            : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
        }
        className={`fixed inset-0 z-[10010] w-full h-[100dvh] flex flex-col items-center justify-center overflow-y-auto overscroll-contain pt-[max(36px,calc(env(safe-area-inset-top,0px)+14px))] pb-[max(22px,calc(env(safe-area-inset-bottom,0px)+16px))] select-none ${theme.backdrop}`}
      >
        <style>{`
          @keyframes abcZeroGDriftA {
            0%, 100% { transform: translate3d(0px, 0px, 0) rotate(-11deg); }
            50% { transform: translate3d(6px, -10px, 0) rotate(-6deg); }
          }
          @keyframes abcZeroGDriftB {
            0%, 100% { transform: translate3d(0px, 0px, 0) rotate(10deg); }
            50% { transform: translate3d(-7px, -8px, 0) rotate(15deg); }
          }
          @keyframes abcZeroGDriftC {
            0%, 100% { transform: translate3d(0px, 0px, 0) rotate(-6deg); }
            50% { transform: translate3d(5px, 9px, 0) rotate(-1deg); }
          }
          @keyframes abcTopPillPop {
            0% { transform: scale(0.85); opacity: 0.6; }
            60% { transform: scale(1.12); opacity: 1; }
            100% { transform: scale(1); opacity: 1; }
          }
          @keyframes abcJumboSlam {
            0% { transform: translate3d(0, 28px, 0) scale(1.06); opacity: 0; }
            55% { transform: translate3d(0, -3px, 0) scale(0.985); opacity: 1; }
            100% { transform: translate3d(0, 0px, 0) scale(1); opacity: 1; }
          }
          @keyframes abcTrophyBadgePop {
            0% { transform: scale(0.4) rotate(-14deg); opacity: 0; }
            62% { transform: scale(1.24) rotate(5deg); opacity: 1; }
            100% { transform: scale(1) rotate(0deg); opacity: 1; }
          }
          @keyframes abcZingSweep {
            0% { transform: translateX(-125%) skewX(-18deg); opacity: 0; }
            22% { opacity: 0.95; }
            78% { opacity: 0.9; }
            100% { transform: translateX(225%) skewX(-18deg); opacity: 0; }
          }
          @media (prefers-reduced-motion: reduce) {
            .abc-zero-g-tile { animation: none !important; }
          }
        `}</style>

        {/* Zero-Gravity Floating Pastel A–I Space Layer (behind foreground UI, paused when hidden or reduced-motion) */}
        <div
          id="abc-zero-gravity-space"
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none overflow-hidden z-0"
        >
          {ABC_ZERO_GRAVITY_SLOTS.map((slot) => (
            <div
              key={slot.letter}
              className={`abc-zero-g-tile absolute ${slot.pos} ${slot.size}`}
              style={{
                opacity: darkMode ? slot.darkOpacity : slot.lightOpacity,
                animation: slot.anim,
                animationPlayState: isPageVisible && !reducedMotion ? "running" : "paused",
                willChange: "transform",
              }}
            >
              <div
                className={`w-full h-full rounded-[24%] border flex items-center justify-center font-sans font-extrabold text-base sm:text-lg shadow-xs ${darkMode ? slot.darkTileClass : slot.lightTileClass
                  }`}
                style={{ transform: `scale(${slot.scale})` }}
              >
                {slot.letter}
              </div>
            </div>
          ))}
        </div>

        {/* Centered Airy Zen Stack (Zero Dead Voids) */}
        <div className="relative z-10 my-auto w-full max-w-[440px] px-4 flex flex-col items-center">
          {/* Top Compact Completed A–I Board */}
          <motion.div
            key={`abc-compact-board-${burstKey}`}
            initial={instantReveal ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 8, scale: 1.04 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={
              instantReveal
                ? { duration: 0.08 }
                : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
            }
            style={{ willChange: "transform, opacity" }}
            className="w-full shrink-0 flex items-center justify-center"
          >
            {isMoldedCompact && compactTrayTheme ? (
              <section
                id="abc-victory-compact-board"
                aria-label="Completed ABC Sudoku Board"
                className={`w-[min(66vw,244px,26dvh)] aspect-square rounded-[18px] p-1 border grid grid-cols-3 grid-rows-3 gap-[3px] box-border overflow-hidden ring-1 ${darkMode ? "ring-white/[0.08]" : "ring-black/[0.06]"
                  }`}
                style={{
                  backgroundColor: compactTrayTheme.trayBg,
                  borderColor: compactTrayTheme.trayBorder,
                  boxShadow: darkMode
                    ? `${compactTrayTheme.trayShadow}, 0 18px 36px -10px rgba(0,0,0,0.68)`
                    : `${compactTrayTheme.trayShadow}, 0 14px 30px -8px rgba(15,23,42,0.16)`,
                }}
              >
                {Array.from({ length: 3 }, (_, boxR) =>
                  Array.from({ length: 3 }, (__, boxC) => (
                    <div
                      key={`box-${boxR}-${boxC}`}
                      style={{
                        backgroundColor: compactTrayTheme.subBoxSeamBg,
                        ...(darkMode ? { boxShadow: `inset 0 0 2px 0.5px ${compactTrayTheme.trayBg}` } : {}),
                      }}
                      className={`grid grid-cols-3 grid-rows-3 ${darkMode ? "gap-[1px] sm:gap-[1.5px]" : "gap-[1px]"} p-0 w-full h-full rounded-[4px] overflow-visible`}
                    >
                      {Array.from({ length: 3 }, (___, subR) =>
                        Array.from({ length: 3 }, (____, subC) => {
                          const r = boxR * 3 + subR;
                          const c = boxC * 3 + subC;
                          const cell = boardState.grid[r]?.[c];
                          const val = cell?.value || solutionGrid[r]?.[c] || 0;
                          const isGiven = Boolean(cell?.isOriginalClue);
                          const isAutoSolved = Boolean(cell?.isAutoSolved);
                          const letter = val > 0 ? digitToAbcLetter(val) : "";
                          return (
                            <div
                              key={`${r}-${c}`}
                              style={{
                                backgroundColor: isAutoSolved
                                  ? darkMode
                                    ? "rgba(13, 148, 136, 0.14)"
                                    : "rgba(20, 184, 166, 0.10)"
                                  : compactTrayTheme.slotEven,
                                boxShadow: compactTrayTheme.slotEvenShadow,
                              }}
                              className="min-w-0 min-h-0 flex items-center justify-center rounded-[4px] p-0 overflow-hidden select-none"
                            >
                              <span
                                style={
                                  isGiven && compactMoldedGivenStyle
                                    ? {
                                      color: compactMoldedGivenStyle.color,
                                      textShadow: compactMoldedGivenStyle.textShadow,
                                      fontSize: "clamp(13.5px, min(3.9vw, 2.4dvh), 20px)",
                                      lineHeight: 1,
                                    }
                                    : {
                                      fontSize: isAutoSolved
                                        ? "clamp(13.5px, min(3.9vw, 2.4dvh), 20px)"
                                        : "clamp(15.5px, min(4.5vw, 2.85dvh), 24px)",
                                      lineHeight: 1,
                                    }
                                }
                                className={`leading-none ${isGiven
                                  ? "font-sans font-extrabold tracking-tight"
                                  : isAutoSolved
                                    ? darkMode
                                      ? "text-[#2DD4BF] font-sans font-semibold"
                                      : "text-[#0D9488] font-sans font-semibold"
                                    : darkMode
                                      ? "text-[#38bdf8] handwriting font-normal"
                                      : "text-[#2B6CB0] handwriting font-normal"
                                  }`}
                              >
                                {letter}
                              </span>
                            </div>
                          );
                        })
                      )}
                    </div>
                  ))
                )}
              </section>
            ) : (
              <section
                id="abc-victory-compact-board"
                aria-label="Completed ABC Sudoku Board"
                className={`w-[min(66vw,244px,26dvh)] aspect-square grid grid-cols-9 grid-rows-9 p-0 overflow-hidden box-border rounded-xl ring-1 ${darkMode
                  ? "bg-zinc-900 border-[2.4px] ring-white/[0.08]"
                  : "bg-white border-[2.4px] ring-black/[0.06]"
                  } ${theme.outerBorder}`}
                style={{
                  boxShadow: darkMode
                    ? "0 18px 36px -10px rgba(0,0,0,0.68), 0 4px 12px rgba(0,0,0,0.4)"
                    : "0 14px 30px -8px rgba(15,23,42,0.14), 0 4px 10px -2px rgba(15,23,42,0.06)",
                }}
              >
                {Array.from({ length: 9 }, (_, r) =>
                  Array.from({ length: 9 }, (__, c) => {
                    const cell = boardState.grid[r]?.[c];
                    const val = cell?.value || solutionGrid[r]?.[c] || 0;
                    const isGiven = Boolean(cell?.isOriginalClue);
                    const isAutoSolved = Boolean(cell?.isAutoSolved);
                    const letter = val > 0 ? digitToAbcLetter(val) : "";

                    const borderR =
                      c === 2 || c === 5
                        ? `border-r-[2.4px] ${theme.heavyBorderR}`
                        : c === 8
                          ? "border-r-0"
                          : `${darkMode ? "border-r-[1.5px]" : "border-r"} ${theme.lightBorderR}`;
                    const borderB =
                      r === 2 || r === 5
                        ? `border-b-[2.4px] ${theme.heavyBorderB}`
                        : r === 8
                          ? "border-b-0"
                          : `${darkMode ? "border-b-[1.5px]" : "border-b"} ${theme.lightBorderB}`;

                    const inkClass = isGiven
                      ? darkMode
                        ? "text-[#F8FAFC] font-sans font-normal"
                        : "text-stone-900 font-sans font-normal"
                      : isAutoSolved
                        ? darkMode
                          ? "text-[#2DD4BF] font-sans font-semibold"
                          : "text-[#0D9488] font-sans font-semibold"
                        : darkMode
                          ? "text-[#38bdf8] handwriting font-normal"
                          : "text-[#2B6CB0] handwriting font-normal";

                    return (
                      <div
                        key={`${r}-${c}`}
                        style={
                          darkMode
                            ? undefined
                            : { backgroundColor: diffGridTheme.crosshair.light }
                        }
                        className={`min-w-0 min-h-0 relative flex items-center justify-center p-0 overflow-hidden select-none ${darkMode ? "bg-zinc-900" : ""
                          } ${borderR} ${borderB}`}
                      >
                        <span
                          className={`leading-none ${inkClass}`}
                          style={{
                            fontSize:
                              isGiven || isAutoSolved
                                ? "clamp(13.5px, min(3.9vw, 2.4dvh), 20px)"
                                : "clamp(15.5px, min(4.5vw, 2.85dvh), 24px)",
                            lineHeight: 1,
                          }}
                        >
                          {letter}
                        </span>
                      </div>
                    );
                  })
                )}
              </section>
            )}
          </motion.div>

          {/* Unified Hero Score Cluster + Frosted Podium + Earning Action Dock */}
          <section
            aria-label={headlineText}
            className="w-full flex flex-col items-center"
          >
            {/* Unified Hero Score Cluster */}
            <div className="mt-[clamp(18px,2.6dvh,26px)] w-full flex flex-col items-center text-center gap-1">
              {/* Mode & Achievement Pill directly unified above PUZZLE SOLVED! */}
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${theme.pillBg} ${theme.pillText}`}
                >
                  <span>ABC · {t(activeDiff.toLowerCase() as any)}</span>
                  {isMultiplayer && resolvedChallengeCode ? (
                    <span className="opacity-80">· #{resolvedChallengeCode}</span>
                  ) : null}
                </span>
                {errorsCount === 0 && (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${darkMode
                      ? "bg-emerald-400/15 text-emerald-200 ring-1 ring-emerald-400/25"
                      : "bg-emerald-100/90 text-emerald-800 ring-1 ring-emerald-600/15"
                      }`}
                  >
                    <Sparkles className="w-2.5 h-2.5 shrink-0" strokeWidth={2.4} />
                    <span>{t("flawless")}</span>
                  </span>
                )}
              </div>

              {(isNewRecordAchieved || isMultiplayer) && (
                <div className="flex items-center justify-center gap-1.5 mt-0.5">
                  {isNewRecordAchieved || (isMultiplayer && myRank === 1) ? (
                    <Trophy
                      className={`w-4 h-4 shrink-0 ${darkMode ? "text-amber-300" : "text-amber-600"
                        }`}
                      strokeWidth={2.3}
                    />
                  ) : (
                    <Sparkles
                      className="w-4 h-4 shrink-0"
                      style={{ color: theme.accentHex }}
                      strokeWidth={2.2}
                    />
                  )}
                  <h2
                    className={`text-xs sm:text-sm font-black uppercase tracking-[0.14em] leading-none ${isNewRecordAchieved && !isMultiplayer
                      ? darkMode
                        ? "text-amber-300"
                        : "text-amber-700"
                      : darkMode
                        ? "text-stone-200"
                        : "text-stone-700"
                      }`}
                  >
                    {headlineText}
                  </h2>
                </div>
              )}

              {/* Hero Time (40–48px ExtraBold, tabular-nums) */}
              <div
                id="abc-victory-hero-time"
                className={`mt-[clamp(8px,1.2dvh,12px)] mb-[clamp(8px,1.2dvh,12px)] text-[40px] sm:text-[46px] font-extrabold tracking-tight leading-[1.08] tabular-nums ${darkMode ? "text-white" : "text-stone-900"
                  }`}
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {formatTimer(displayedSeconds)}
              </div>

              {/* Sub-Hero Proof Pills */}
              {!isMultiplayer && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 mt-0.5">
                  {isNewRecordAchieved ? (
                    <>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${darkMode
                          ? "bg-amber-400/20 text-amber-200"
                          : "bg-amber-100 text-amber-800"
                          }`}
                      >
                        <Trophy className="w-3 h-3" strokeWidth={2.3} />
                        <span>{t("memory_new_best")}</span>
                        {pbDeltaSec !== null && pbDeltaSec < 0 && (
                          <span className="font-mono tabular-nums">
                            ({formatDeltaSeconds(pbDeltaSec)})
                          </span>
                        )}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${darkMode ? "bg-white/8 text-stone-300" : "bg-white text-stone-600 shadow-2xs"
                          }`}
                      >
                        <span>{errorsText}</span>
                        <span className="opacity-45">•</span>
                        <span>{hintsText}</span>
                      </span>
                    </>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10.5px] font-semibold tabular-nums ${darkMode
                        ? "bg-white/10 text-stone-200"
                        : "bg-white text-stone-700 shadow-2xs"
                        }`}
                    >
                      {pbReferenceTime !== null && (
                        <>
                          <span className="font-bold uppercase tracking-wide">
                            {t("bestLabel")} <span className="font-mono">{formatTimer(pbReferenceTime)}</span>
                          </span>
                          <span className="opacity-45">•</span>
                        </>
                      )}
                      <span>{errorsText}</span>
                      <span className="opacity-45">•</span>
                      <span>{hintsText}</span>
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Beat B + Beat C: Frosted Percentile Card + Inline 3-Row Solo Podium (OR Multiplayer Room Standings) */}
            {!isMultiplayer ? (
              <div
                className={`mt-[clamp(18px,2.6dvh,26px)] w-full rounded-2xl px-3.5 py-2.5 flex flex-col gap-2 text-left transition-[opacity,transform] ${isSkipping || instantReveal ? "duration-[150ms]" : "duration-[280ms]"
                  } ease-out ${cardVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2.5"} ${darkMode ? frostTheme.darkCard : frostTheme.lightCard
                  }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-1.5">
                    <TrendingUp
                      className="w-3.5 h-3.5 shrink-0"
                      style={{ color: theme.accentHex }}
                      strokeWidth={2.3}
                      aria-hidden="true"
                    />
                    <span
                      className={`text-[11.5px] font-semibold truncate tabular-nums ${darkMode ? "text-stone-100" : "text-stone-800"
                        }`}
                    >
                      {abcPercentile.isTop30OrBetter
                        ? t("abc_faster_than_players", { pct: pctAnimatedValue })
                        : t("abc_reach_top_30", {
                          time: formatTimer(abcPercentile.top30TargetSec),
                        })}
                    </span>
                  </div>
                  <span
                    style={
                      topPillPopped && !instantReveal && !isSkipping
                        ? { animation: "abcTopPillPop 220ms cubic-bezier(0.22, 1, 0.36, 1) forwards" }
                        : undefined
                    }
                    className={`shrink-0 px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider tabular-nums transition-opacity duration-150 ${topPillPopped ? "opacity-100" : "opacity-0"
                      } ${theme.pillBg} ${theme.pillText}`}
                  >
                    {abcPercentile.isTop30OrBetter
                      ? t("blocks_top_percent", { pct: abcPercentile.topPercent })
                      : errorsCount === 0 && hintsCount === 0
                        ? t("flawless")
                        : t("abc_solid_solve_badge")}
                  </span>
                </div>

                <div
                  className={`w-full h-1.5 rounded-full overflow-hidden ${darkMode ? "bg-white/10" : "bg-stone-200/75"
                    }`}
                >
                  <div
                    className={`h-full w-full origin-left rounded-full ease-out ${isSkipping || instantReveal
                      ? "transition-transform duration-[150ms]"
                      : "transition-transform duration-[520ms]"
                      } ${darkMode ? frostTheme.darkBar : frostTheme.lightBar}`}
                    style={{
                      transform: `scaleX(${stripBarFilled
                        ? abcPercentile.isTop30OrBetter
                          ? Math.max(0.06, abcPercentile.fasterThanPercent / 100)
                          : abcPercentile.sub70BarPercent / 100
                        : 0
                        })`,
                    }}
                  />
                </div>

                {/* Inline 3-Row Solo Podium (tap opens full Top 5 Runs sheet) */}
                <button
                  type="button"
                  id="abc-victory-self-comp-btn"
                  onClick={() => {
                    playClickSound();
                    setTopRunsSheetOpen(true);
                  }}
                  className={`w-full pt-2 border-t bg-transparent border-x-0 border-b-0 flex flex-col gap-1.5 text-left cursor-pointer ${darkMode ? frostTheme.darkDivider : frostTheme.lightDivider
                    }`}
                >
                  <div
                    className={`w-full flex items-center justify-between gap-2 px-0.5 text-[10px] font-bold uppercase tracking-[0.10em] ${darkMode ? "text-stone-400" : "text-stone-500"
                      }`}
                  >
                    <span>{t("abc_top_runs_title")}</span>
                    <ChevronRight className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                  </div>

                  {inlinePodiumEntries.map((entry, idx) => {
                    const isJumbo = entry.isCurrent;
                    const showRow = isJumbo ? jumboEntered : podiumRowsVisible;
                    const isTopSpotJumbo = isJumbo && isTopSpotSlam;
                    const yieldDownOffset = isTopSpotSlam && entry.rank === 2 && !jumboEntered && !instantReveal && !isSkipping;

                    return (
                      <div
                        key={entry.id}
                        style={{
                          transitionDelay:
                            !isJumbo && podiumRowsVisible && !instantReveal && !isSkipping
                              ? `${idx * 110}ms`
                              : "0ms",
                          ...(isTopSpotJumbo && jumboEntered && !instantReveal && !isSkipping
                            ? {
                              animation:
                                "abcJumboSlam 340ms cubic-bezier(0.22, 1, 0.36, 1) forwards",
                            }
                            : yieldDownOffset
                              ? { transform: "translate3d(0, -18px, 0)" }
                              : undefined),
                        }}
                        className={`relative overflow-hidden w-full flex items-center justify-between gap-2 rounded-xl transition-[opacity,transform] ${isSkipping || instantReveal ? "duration-[150ms]" : "duration-[260ms]"
                          } ease-out ${showRow ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"
                          } ${isJumbo
                            ? `py-2.5 px-3 ${theme.jumboRowBorder} ring-1 ${theme.jumboRowBg} ${isTopSpotJumbo
                              ? `${theme.jumboRowTopRing} ${theme.jumboTopShadow}`
                              : `${theme.jumboRowRing} ${theme.jumboShadow}`
                            }`
                            : `py-1.5 px-2.5 ${darkMode
                              ? "bg-white/[0.04] text-stone-300"
                              : "bg-stone-100/80 text-stone-700"
                            }`
                          }`}
                      >
                        {/* Bright Luminous Specular "Zing" Flash across #1 Jumbo Row on slam impact */}
                        {isTopSpotJumbo && zingSwept && !instantReveal && !isSkipping && (
                          <div
                            aria-hidden="true"
                            style={{
                              animation: "abcZingSweep 420ms ease-out forwards",
                              background: darkMode
                                ? "linear-gradient(90deg, transparent, rgba(253,224,71,0.34), rgba(110,231,183,0.28), transparent)"
                                : "linear-gradient(90deg, transparent, rgba(255,255,255,0.85), rgba(253,224,71,0.42), transparent)",
                            }}
                            className="pointer-events-none absolute inset-y-0 left-0 w-2/3 z-0"
                          />
                        )}

                        <div className="relative z-10 min-w-0 flex items-center gap-2">
                          {/* Rank / Trophy Slam Badge */}
                          {entry.rank === 1 && (trophySlammed || !isTopSpotSlam) ? (
                            <span
                              style={
                                isTopSpotJumbo && trophySlammed && !instantReveal && !isSkipping
                                  ? {
                                    animation:
                                      "abcTrophyBadgePop 280ms cubic-bezier(0.22, 1, 0.36, 1) forwards",
                                  }
                                  : undefined
                              }
                              className={`w-6 h-6 rounded-lg inline-flex items-center justify-center shrink-0 ${darkMode
                                ? "bg-amber-400/20 text-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.32)]"
                                : "bg-amber-100 text-amber-700 shadow-[0_2px_8px_rgba(245,158,11,0.22)]"
                                }`}
                            >
                              <Trophy className="w-3.5 h-3.5" strokeWidth={2.4} aria-hidden="true" />
                            </span>
                          ) : (
                            <span
                              className={`w-6 text-center font-mono text-[11px] font-bold tabular-nums shrink-0 ${isJumbo
                                ? darkMode
                                  ? "text-white"
                                  : "text-stone-900"
                                : "opacity-65"
                                }`}
                            >
                              #{entry.rank}
                            </span>
                          )}

                          <div className="min-w-0 flex flex-col">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={`truncate ${isJumbo
                                  ? `text-xs font-extrabold ${darkMode ? "text-white" : "text-stone-900"
                                  }`
                                  : "text-[11px] font-semibold"
                                  }`}
                              >
                                {formatAbcRunDate(entry.dateMs, t("bestLabel"), entry.isLegacyBest)}
                              </span>
                              {isJumbo && (
                                <span
                                  className={`shrink-0 px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${theme.pillBg} ${theme.pillText}`}
                                >
                                  {t("abc_now_badge")}
                                </span>
                              )}
                            </div>

                            {isJumbo && (
                              <span
                                className={`text-[10px] font-semibold truncate ${isTopSpotJumbo ? theme.jumboSubText : theme.jumboSubTextMuted
                                  }`}
                              >
                                {soloRunsSorted.length === 1
                                  ? t("abc_first_benchmark_set")
                                  : entry.rank === 1
                                    ? t("abc_trophy_king_sub")
                                    : t("abc_just_behind_rank", {
                                      gap: formatTimer(gapToTargetSec),
                                      rank: nearMissTargetRank,
                                    })}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="relative z-10 flex items-center gap-1.5 shrink-0">
                          <span
                            className={`font-mono font-bold tabular-nums ${isJumbo
                              ? `text-sm font-extrabold ${darkMode ? "text-white" : "text-stone-900"
                              }`
                              : "text-[11.5px]"
                              }`}
                          >
                            {formatTimer(entry.timeSec)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </button>
              </div>
            ) : (
              <div className="mt-[clamp(18px,2.6dvh,26px)] w-full flex flex-col items-center">
                {wasDisconnectedMultiplayer && (
                  <div
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold mb-1.5 ${darkMode ? "bg-amber-950/50 text-amber-200" : "bg-amber-50 text-amber-800"
                      }`}
                  >
                    <WifiOff className="w-3 h-3 shrink-0" />
                    <span>{t("connectionLostPersonalResult")}</span>
                  </div>
                )}

                {/* Compact Multiplayer Podium / Standings (Top 10 initial + 10-row expand up to 50 + pinned You row) */}
                {(() => {
                  const mpCappedTotal = Math.min(50, leaderboardResults.length);
                  const visibleMpResults = leaderboardResults.slice(0, Math.min(mpVisibleLimit, 50));
                  const myMpIndex = leaderboardResults.findIndex((r) => r.isMe);
                  const myMpEntry = myMpIndex >= 0 ? leaderboardResults[myMpIndex] : null;
                  const showPinnedMpSelf = Boolean(myMpEntry && myMpIndex >= visibleMpResults.length);
                  const remainingMpCount = Math.min(10, Math.max(0, mpCappedTotal - visibleMpResults.length));
                  return (
                    <div className={`w-full rounded-2xl p-1.5 flex flex-col gap-1 ${theme.cardBg}`}>
                      <div className="w-full max-h-[118px] sm:max-h-[138px] overflow-y-auto overscroll-contain flex flex-col gap-1">
                        {visibleMpResults.map((player, idx) => {
                          const isWinner =
                            Boolean(player.isWon && !player.failed && !player.isAbandoned && !player.isPending);
                          const rankLabel = isWinner
                            ? idx === 0
                              ? t("podium1st")
                              : idx === 1
                                ? t("podium2nd")
                                : idx === 2
                                  ? t("podium3rd")
                                  : `${idx + 1}th`
                            : "";

                          return (
                            <div
                              key={player.id}
                              className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left ${isWinner && idx === 0
                                ? darkMode
                                  ? "bg-amber-400/18 text-amber-200"
                                  : "bg-amber-100/80 text-amber-950"
                                : player.isMe
                                  ? darkMode
                                    ? "bg-white/10 text-white"
                                    : "bg-black/5 text-stone-900"
                                  : darkMode
                                    ? "bg-white/5 text-stone-300"
                                    : "bg-stone-100/80 text-stone-700"
                                }`}
                            >
                              <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                <span className="w-5 flex items-center justify-center shrink-0 tabular-nums">
                                  {player.failed || player.isAbandoned ? (
                                    <XCircle className="w-3.5 h-3.5 text-rose-500" />
                                  ) : player.isPending ? (
                                    <Clock className="w-3.5 h-3.5 text-amber-500 animate-spin" />
                                  ) : idx === 0 ? (
                                    <Trophy className="w-3.5 h-3.5 text-amber-500" />
                                  ) : idx <= 2 ? (
                                    <Award className="w-3.5 h-3.5 opacity-80" />
                                  ) : (
                                    <span className="font-mono text-[10px] font-bold">{rankLabel}</span>
                                  )}
                                </span>
                                <span className="text-xs font-bold truncate">{player.name}</span>
                                {player.isMe && (
                                  <span
                                    className={`text-[9px] px-1.5 py-0.5 rounded font-black uppercase tracking-wider shrink-0 ${theme.pillBg} ${theme.pillText}`}
                                  >
                                    {t("youBadge")}
                                  </span>
                                )}
                              </div>

                              <div className="shrink-0 font-mono text-xs font-bold tabular-nums">
                                {player.failed ? (
                                  <span className="text-rose-500">{t("statusFailed")}</span>
                                ) : player.isPending ? (
                                  <span className="text-amber-500">{t("statusSolving")}</span>
                                ) : player.isAbandoned ? (
                                  <span className="text-rose-500">{t("statusLeft")}</span>
                                ) : (
                                  formatTimer(player.time < 9999 ? player.time : player.elapsedTime || 0)
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {remainingMpCount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              playClickSound();
                              setMpVisibleLimit((prev) => Math.min(50, prev + 10));
                            }}
                            className={`w-full py-1.5 px-2.5 rounded-xl border-0 text-[11px] font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                              darkMode
                                ? "bg-white/[0.06] hover:bg-white/[0.11] text-stone-200"
                                : "bg-black/[0.04] hover:bg-black/[0.08] text-stone-700"
                            }`}
                          >
                            {t("loadMoreStandings", { count: remainingMpCount })}
                          </button>
                        )}
                      </div>

                      {showPinnedMpSelf && myMpEntry && (
                        <div
                          id="abc-victory-mp-pinned-you"
                          className={`pt-1 border-t ${darkMode ? "border-white/10" : "border-black/10"}`}
                        >
                          <div
                            className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-left ${
                              darkMode ? "bg-white/12 text-white" : "bg-black/6 text-stone-900"
                            }`}
                          >
                            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                              <span className="font-mono text-[10px] font-black tabular-nums shrink-0 opacity-85">
                                #{myMpIndex + 1}
                              </span>
                              <span className="text-xs font-bold truncate">{myMpEntry.name}</span>
                              <span
                                className={`text-[9px] px-1.5 py-0.5 rounded font-black uppercase tracking-wider shrink-0 ${theme.pillBg} ${theme.pillText}`}
                              >
                                {t("youBadge")}
                              </span>
                            </div>
                            <div className="shrink-0 font-mono text-xs font-bold tabular-nums">
                              {myMpEntry.failed ? (
                                <span className="text-rose-500">{t("statusFailed")}</span>
                              ) : myMpEntry.isPending ? (
                                <span className="text-amber-500">{t("statusSolving")}</span>
                              ) : myMpEntry.isAbandoned ? (
                                <span className="text-rose-500">{t("statusLeft")}</span>
                              ) : (
                                formatTimer(myMpEntry.time < 9999 ? myMpEntry.time : myMpEntry.elapsedTime || 0)
                              )}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Beat D (1520–1780ms): Earning & Session-Velocity Bottom Dock */}
            <div
              className={`mt-[clamp(18px,2.4dvh,24px)] w-full shrink-0 flex flex-col gap-2.5 transition-[opacity,transform] ${isSkipping || instantReveal ? "duration-[150ms]" : "duration-[260ms]"
                } ease-out ${dockVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"}`}
            >
              {/* Full-Width Primary Pill: ▶ NEW PUZZLE */}
              <button
                type="button"
                id="abc-victory-play-again-btn"
                onClick={handlePlayAgainAction}
                className={`${dockVisible ? "animate-shimmer-sweep" : ""} w-full py-3.5 px-4 rounded-2xl flex items-center justify-center gap-2 font-sans font-black text-xs tracking-wider uppercase transition-all shadow-md active:scale-98 border-none cursor-pointer leading-normal ${theme.ctaPrimary} ${theme.ctaPrimaryText}`}
              >
                <Play className="w-4 h-4 fill-current shrink-0" strokeWidth={2.2} />
                <span className="leading-normal">{t("abc_dock_new_puzzle")}</span>
              </button>

              {/* Bottom 3-Pill Row: ← Home | ↻ Replay | 👥 Challenge */}
              <div className="flex w-full gap-2.5">
                <button
                  type="button"
                  id="abc-victory-back-btn"
                  onClick={handleBackHomeAction}
                  aria-label={t("backHomeTooltip")}
                  title={t("backHomeTooltip")}
                  className={`flex-1 h-[52px] sm:h-[56px] rounded-[20px] flex flex-col items-center justify-center gap-0.5 py-1.5 transition-all shadow-[0_4px_12px_rgba(0,0,0,0.02)] active:scale-95 border-none cursor-pointer ${darkMode
                    ? "bg-zinc-850 hover:bg-zinc-800 text-stone-300"
                    : "bg-stone-100 hover:bg-stone-200 text-stone-700"
                    }`}
                >
                  <ArrowLeft className="w-5 h-5" strokeWidth={1.9} />
                  <span className="text-[10px] font-bold leading-none tracking-wide">
                    {t("abc_dock_home")}
                  </span>
                </button>

                <button
                  type="button"
                  id="abc-victory-replay-same-btn"
                  onClick={handleSameGameAction}
                  aria-label={t("replayBoardTooltip")}
                  title={t("replayBoardTooltip")}
                  className={`flex-1 h-[52px] sm:h-[56px] rounded-[20px] flex flex-col items-center justify-center gap-0.5 py-1.5 transition-all shadow-[0_4px_12px_rgba(0,0,0,0.02)] active:scale-95 border-none cursor-pointer ${darkMode
                    ? "bg-[#D1FAE5]/10 hover:bg-[#D1FAE5]/20 text-[#a7f3d0]"
                    : "bg-[#D1FAE5] hover:bg-[#A7F3D0] text-[#065F46]"
                    }`}
                >
                  <RotateCcw className="w-5 h-5" strokeWidth={1.9} />
                  <span className="text-[10px] font-bold leading-none tracking-wide">
                    {t("abc_dock_replay")}
                  </span>
                </button>

                <button
                  type="button"
                  id="abc-victory-challenge-btn"
                  onClick={handleChallengeAction}
                  aria-label={isNewRecordAchieved ? t("abc_dock_beat_time") : t("abc_dock_challenge")}
                  title={isNewRecordAchieved ? t("abc_dock_beat_time") : t("abc_dock_challenge")}
                  className={`flex-1 h-[52px] sm:h-[56px] rounded-[20px] flex flex-col items-center justify-center gap-0.5 py-1.5 transition-all shadow-[0_4px_12px_rgba(0,0,0,0.02)] active:scale-95 cursor-pointer ${!isOnline ? "opacity-75" : ""
                    } ${darkMode
                      ? "bg-purple-950/55 hover:bg-purple-900/65 border border-purple-400/35 text-purple-200"
                      : "bg-purple-100/90 hover:bg-purple-200/90 border border-purple-300/70 text-purple-800"
                    }`}
                >
                  <Users className="w-5 h-5" strokeWidth={1.9} />
                  <span className="text-[10px] font-bold leading-none tracking-wide truncate max-w-full px-1">
                    {isNewRecordAchieved ? t("abc_dock_beat_time") : t("abc_dock_challenge")}
                  </span>
                </button>
              </div>
            </div>
          </section>
        </div>
      </motion.div>

      {/* Lightweight Top 5 Solo ABC Runs Frosted Sheet */}
      {topRunsSheetOpen && !isMultiplayer && (
        <div
          className="fixed inset-0 z-[10060] flex items-end sm:items-center justify-center p-4 bg-black/35 backdrop-blur-[2px]"
          onClick={() => setTopRunsSheetOpen(false)}
        >
          <div
            ref={topRunsSheetRef}
            id="abc-top-runs-sheet"
            role="dialog"
            aria-modal="true"
            aria-label={t("abc_top_runs_title")}
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[360px] rounded-3xl p-4 border shadow-2xl flex flex-col gap-3 ${darkMode
              ? "bg-slate-900/95 border-white/12 text-stone-100"
              : "bg-white/95 border-stone-200/80 text-stone-800"
              } backdrop-blur-md`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`px-2 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider shrink-0 ${theme.pillBg} ${theme.pillText}`}
                >
                  ABC · {t(activeDiff.toLowerCase() as any)}
                </span>
                <h3 className="text-sm font-extrabold tracking-tight truncate">
                  {t("abc_top_runs_title")}
                </h3>
              </div>
              <button
                type="button"
                id="abc-top-runs-close-btn"
                onClick={() => setTopRunsSheetOpen(false)}
                aria-label={t("closeTooltip")}
                title={t("closeTooltip")}
                className={`w-8 h-8 rounded-full border-none flex items-center justify-center cursor-pointer transition-colors active:scale-90 shrink-0 ${darkMode
                  ? "bg-white/10 hover:bg-white/15 text-stone-200"
                  : "bg-stone-100 hover:bg-stone-200 text-stone-600"
                  }`}
              >
                <X className="w-4 h-4" strokeWidth={2.3} />
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              {top5SoloRuns.map((run, idx) => (
                <div
                  key={run.id}
                  className={`px-3 py-2 rounded-xl flex items-center justify-between gap-2 text-xs ${run.isCurrent
                    ? darkMode
                      ? "bg-white/14 text-white ring-1 ring-white/20"
                      : `${theme.pillBg} ${theme.pillText}`
                    : darkMode
                      ? "bg-white/5 text-stone-300"
                      : "bg-stone-100/85 text-stone-700"
                    }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 text-[11px] font-bold tabular-nums opacity-70 shrink-0">
                      #{idx + 1}
                    </span>
                    <span className="font-semibold truncate">
                      {formatAbcRunDate(run.dateMs, t("bestLabel"), run.isLegacyBest)}
                    </span>
                    {run.isCurrent && (
                      <span
                        className={`shrink-0 px-1.5 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider ${darkMode
                          ? "bg-white/18 text-white"
                          : "bg-white/85 text-stone-900"
                          }`}
                      >
                        {t("abc_now_badge")}
                      </span>
                    )}
                  </div>
                  <span className="font-mono font-bold tabular-nums shrink-0">
                    {formatTimer(run.timeSec)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
