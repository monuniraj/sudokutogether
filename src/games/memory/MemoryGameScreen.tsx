import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Award,
  Check,
  Clock,
  Crown,
  Eye,
  Flame,
  HelpCircle,
  Medal,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { getGridColumnsForConfig, MEMORY_CARD_ITEMS } from "./cardPacks";
import { getLocalizedMemoryItemLabel, getMemoryWordCardFontClass } from "./cardPackLabels";
import { playMoAirDewClick } from "../../utils/soundEffects";
import { trackGameEvent } from "../../utils/analytics";
import {
  playMemoryCardCascadeFlip,
  playMemoryCardSettleCue,
  playMidGameNewBestChime,
  playModalCue,
  playPercentileSweepChime,
  playScoreCountTick,
  playVictorySwell,
  stopSustainedMemoryVoices,
  triggerMemoryHaptic,
} from "./memoryAudio";
import {
  fetchMemoryDailyTop20,
  submitMemoryDailyCompletion,
  type MemoryDailyLeaderboardEntry,
} from "./memoryDailyCloud";
import { MemoryDailyLeaderboard } from "./MemoryDailyLeaderboard";
import type { MemoryLaunchConfig } from "./MemoryHomeView";
import { submitMemoryRoomResult } from "./memoryMultiplayer";
import {
  getMostRecentPendingMemoryRoom,
  hasSeenMemoryTutorial,
  loadMemoryVault,
  markMemoryTutorialSeen,
} from "./memoryStorage";
import { getOrCreateGuestIdentity } from "../../utils/storageEngine";
import type {
  ClassicGridSize,
  FlashTileCount,
  MemoryCardItem,
  MemoryFlashChipState,
  MemoryMode,
  MemoryModeBestRecord,
  MemoryRoomConfig,
  MemoryRoomStandingEntry,
  MemoryRunStats,
} from "./memoryTypes";
import { getPastelHaloBackground, MemoryVectorIcon } from "./MemoryVectorIcon";
import { getFlashWaveMultiplier, useMemoryEngine } from "./useMemoryEngine";
import { isEditableEventTarget, useTopmostModalKeyboardLayer } from "../../utils/keyboardControls";
import { MoModal } from "../../core/ui/MoModal";
import { useTranslation } from "../../i18n/useTranslation";

export interface MemoryGameScreenProps {
  uid?: string | null;
  config: MemoryLaunchConfig;
  darkMode: boolean;
  soundEffects: boolean;
  onToggleSoundEffects?: (enabled: boolean) => void;
  vibrations: boolean;
  isCompetitive?: boolean;
  reviewMode?: boolean;
  isExternalModalOpen?: boolean;
  playerName?: string;
  roomStandings?: MemoryRoomStandingEntry[];
  onPlayAgain: () => void;
  onBackToMemoryHome: () => void;
  onCreateNewMultiplayerRoom?: () => void;
  onOpenMultiplayer?: () => void;
  onOpenRoomStandings?: (
    roomCode: string,
    mode: MemoryMode,
    gridSize: ClassicGridSize | FlashTileCount,
    standings: MemoryRoomStandingEntry[]
  ) => void;
  onModalOpenChange?: (isOpen: boolean) => void;
  closeModalRef?: React.MutableRefObject<(() => boolean) | null>;
}

function checkMemoryReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const MEMORY_LIGHT_CRYSTALS = [
  { front: "#38BDF8", back: "#0284C7" },
  { front: "#4ADE80", back: "#16A34A" },
  { front: "#FACC15", back: "#CA8A04" },
  { front: "#F472B6", back: "#DB2777" },
  { front: "#A855F7", back: "#7E22CE" },
  { front: "#FB7185", back: "#E11D48" },
  { front: "#FFFFFF", back: "#CBD5E1" },
] as const;

const MEMORY_DARK_CRYSTALS = [
  { front: "#7DD3FC", back: "#0EA5E9" },
  { front: "#6EE7B7", back: "#10B981" },
  { front: "#FDE047", back: "#EAB308" },
  { front: "#F9A8D4", back: "#EC4899" },
  { front: "#D8B4FE", back: "#A855F7" },
  { front: "#FDA4AF", back: "#F43F5E" },
  { front: "#F8FAFC", back: "#94A3B8" },
] as const;

/**
 * Memory Sync z-[10050] 3D Tumbling Crystal-Pastel Celebration Rain:
 * adopts BlockSyncConfettiRain's large 3D tumbling crystal-pastel shapes (75% fluttering
 * 3D ribbons + 25% 3D diamond crystal glints, z = 0.45..1.65 perspective depth, cos(phaseX)
 * flip tumble with shaded back-faces, and absFlip < 0.22 white specular edge-glints) at
 * strictly 80% quantity (168 flakes vs Block Sync's 210) emitted over ~2.6s and tapering
 * cleanly across ~4.6s with bottom-25% smooth alpha fade.
 */
const MemoryCrystalRain: React.FC<{
  active: boolean;
  burstKey: number;
  isDarkMode: boolean;
  emitDurationMs?: number;
  flakeCount?: number;
}> = ({ active, burstKey, isDarkMode, emitDurationMs = 2600, flakeCount = 176 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active || checkMemoryReducedMotion()) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const paletteSet = isDarkMode ? MEMORY_DARK_CRYSTALS : MEMORY_LIGHT_CRYSTALS;
    const totalTarget = Math.max(16, Math.round(flakeCount));
    const emitWindowMs = emitDurationMs;

    let viewportW = Math.max(320, window.innerWidth || 390);
    let viewportH = Math.max(480, window.innerHeight || 844);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const syncSize = () => {
      viewportW = Math.max(320, window.innerWidth || 390);
      viewportH = Math.max(480, window.innerHeight || 844);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(viewportW * dpr);
      canvas.height = Math.round(viewportH * dpr);
      canvas.style.width = `${viewportW}px`;
      canvas.style.height = `${viewportH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();
    window.addEventListener("resize", syncSize);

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
      palette: { readonly front: string; readonly back: string };
      baseAlpha: number;
    }

    const flakes: CrystalFlake[] = [];
    let spawnedCount = 0;

    const spawnFlake = (): CrystalFlake => {
      // z in [0.45 .. 1.65]: far background tiny slips -> near foreground large crisp ribbons
      const z = 0.45 + Math.random() * 1.2;
      const depthNorm = (z - 0.45) / 1.2;
      const isGlintShape = Math.random() < 0.25;
      const baseWidth = isGlintShape
        ? 4.5 + depthNorm * 5.2
        : 4.5 + depthNorm * 6.5;
      const baseHeight = isGlintShape
        ? baseWidth
        : 8.0 + depthNorm * 11.0;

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
        baseAlpha: 0.72 + depthNorm * 0.26,
      };
    };

    // Seed gentle initial leading curtain across the upper band immediately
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
      const rawDtMs = lastAt !== null ? now - lastAt : 16.67;
      lastAt = now;
      const dt = Math.min(33, Math.max(0, rawDtMs)) / 1000;

      // Stream remaining particles continuously across the emitter window; stop spawning afterward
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
      const bottomExitY = viewportH * 0.90;
      const fadeStartY = viewportH * 0.45;
      const fadeEndY = viewportH * 0.82;
      const fadeSpan = Math.max(1, fadeEndY - fadeStartY);

      for (let i = flakes.length - 1; i >= 0; i -= 1) {
        const f = flakes[i];
        f.y += f.vy * dt;
        const swayVelocity =
          Math.cos(elapsedSec * f.swayFreq + f.swayPhase) * f.swayAmp;
        f.x += (f.vxDrift + swayVelocity) * dt;
        f.rotZ += f.rotZSpeed * dt;
        f.phaseX += f.phaseXSpeed * dt;

        if (f.y > bottomExitY) {
          flakes.splice(i, 1);
          continue;
        }

        const fallProgress = Math.min(1, Math.max(0, (f.y + 40) / (viewportH + 60)));
        const perspectiveScale = 1 + fallProgress * 0.22 * f.z;
        const cosFlip = Math.cos(f.phaseX);
        const absFlip = Math.abs(cosFlip);
        let edgeFade = 1;
        if (f.y >= fadeEndY) {
          edgeFade = 0;
        } else if (f.y > fadeStartY) {
          const t = (f.y - fadeStartY) / fadeSpan;
          const inv = 1 - t;
          edgeFade = inv * inv * (3 - 2 * inv);
        }

        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rotZ);
        ctx.scale(perspectiveScale, perspectiveScale * Math.max(0.14, absFlip));

        ctx.globalAlpha = f.baseAlpha * edgeFade;
        ctx.fillStyle = cosFlip >= 0 ? f.palette.front : f.palette.back;

        const w = f.baseWidth;
        const h = f.baseHeight;
        if (f.isGlintShape) {
          ctx.rotate(Math.PI / 4);
          ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
        } else {
          ctx.fillRect(-w * 0.5, -h * 0.5, w, h);
        }

        // Crisp subtle crystal edge-glint when turning edge-on
        if (absFlip < 0.22) {
          ctx.globalAlpha = (isDarkMode ? 0.85 : 0.72) * edgeFade;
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
      window.removeEventListener("resize", syncSize);
      if (rafId) window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, viewportW, viewportH);
    };
  }, [active, burstKey, isDarkMode, emitDurationMs, flakeCount]);

  if (!active || checkMemoryReducedMotion()) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-[10050] pointer-events-none"
    />
  );
};

/**
 * Shared sculpted 3D metallic gold-and-violet-pastel crown/diamond emblem for Memory Sync Beat 3 crest.
 */
const MemorySculptedGlint: React.FC<{ darkMode: boolean; uidSuffix: string }> = ({
  darkMode,
  uidSuffix,
}) => {
  const bodyId = `mem-glint-body-${uidSuffix}`;
  const bevelId = `mem-glint-bevel-${uidSuffix}`;
  const specId = `mem-glint-spec-${uidSuffix}`;
  const gemId = `mem-glint-gem-${uidSuffix}`;
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`relative shrink-0 w-12 h-12 sm:w-14 sm:h-14 ${darkMode
        ? "drop-shadow-[0_6px_20px_rgba(251,191,36,0.48)]"
        : "drop-shadow-[0_6px_18px_rgba(124,58,237,0.28)]"
        }`}
      fill="none"
    >
      <defs>
        <linearGradient id={bodyId} x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="40%" stopColor="#FDE047" />
          <stop offset="80%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={bevelId} x1="32" y1="42" x2="32" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id={specId} x1="16" y1="12" x2="42" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={gemId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#DDD6FE" />
          <stop offset="100%" stopColor="#7C3AED" />
        </radialGradient>
      </defs>
      <path d="M11 43 L14 21 L24 31 L32 14 L40 31 L50 21 L53 43 Z" fill={`url(#${bodyId})`} />
      <path d="M14 21 L24 31 L32 14 L32 43 L11 43 Z" fill={`url(#${specId})`} />
      <rect x="11" y="43" width="42" height="8" rx="4" fill={`url(#${bevelId})`} />
      <rect x="13" y="43.8" width="38" height="2" rx="1" fill="#FFFFFF" opacity="0.45" />
      <circle cx="14" cy="19.5" r="3" fill={`url(#${gemId})`} />
      <circle cx="32" cy="12" r="3.8" fill={`url(#${gemId})`} />
      <circle cx="50" cy="19.5" r="3" fill={`url(#${gemId})`} />
      <path d="M32 25 L36.5 32 L32 39 L27.5 32 Z" fill={`url(#${gemId})`} />
    </svg>
  );
};

/**
 * Cornerless, borderless radial mist backdrop behind Memory Sync Beat 3 crest:
 * dense #F6F7FB / #161B24 core -> seamless dissolve to 0 alpha.
 */
const MemoryFeatheredAura: React.FC<{ darkMode: boolean }> = ({ darkMode }) => (
  <div aria-hidden="true" className="pointer-events-none absolute -inset-x-28 -inset-y-16 select-none">
    <div
      className="absolute inset-0 blur-xl"
      style={{
        background: darkMode
          ? "radial-gradient(ellipse 56% 46% at 50% 54%, rgba(22, 27, 36, 0.96) 0%, rgba(22, 27, 36, 0.88) 38%, rgba(22, 27, 36, 0.46) 64%, rgba(22, 27, 36, 0) 86%)"
          : "radial-gradient(ellipse 56% 46% at 50% 54%, rgba(246, 247, 251, 0.97) 0%, rgba(246, 247, 251, 0.9) 38%, rgba(246, 247, 251, 0.48) 64%, rgba(246, 247, 251, 0) 86%)",
      }}
    />
    <div
      className="absolute inset-0 blur-2xl"
      style={{
        background: darkMode
          ? "radial-gradient(ellipse 46% 38% at 50% 42%, rgba(167, 139, 250, 0.24) 0%, rgba(22, 27, 36, 0) 76%)"
          : "radial-gradient(ellipse 46% 38% at 50% 42%, rgba(251, 191, 36, 0.22) 0%, rgba(246, 247, 251, 0) 76%)",
      }}
    />
  </div>
);

function formatTimerMMSS(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

type MemoryPercentileAnchor = readonly [number, number];

const CLASSIC_PERCENTILE_ANCHORS: Record<
  "4x4" | "4x5" | "4x6",
  { top30Sec: number; anchors: readonly MemoryPercentileAnchor[] }
> = {
  "4x4": {
    top30Sec: 26,
    anchors: [
      [15, 99],
      [20, 92],
      [26, 76],
      [32, 70],
      [45, 48],
      [65, 22],
      [95, 10],
    ],
  },
  "4x5": {
    top30Sec: 36,
    anchors: [
      [21, 99],
      [28, 92],
      [36, 76],
      [44, 70],
      [60, 48],
      [85, 22],
      [120, 10],
    ],
  },
  "4x6": {
    top30Sec: 48,
    anchors: [
      [28, 99],
      [38, 92],
      [48, 76],
      [58, 70],
      [80, 48],
      [112, 22],
      [150, 10],
    ],
  },
};

const SMART_PERCENTILE_ANCHORS: Record<
  "4x4" | "4x5" | "4x6",
  { top30Sec: number; anchors: readonly MemoryPercentileAnchor[] }
> = {
  "4x4": {
    top30Sec: 30,
    anchors: [
      [17, 99],
      [23, 92],
      [30, 76],
      [38, 70],
      [52, 48],
      [75, 22],
      [105, 10],
    ],
  },
  "4x5": {
    top30Sec: 42,
    anchors: [
      [24, 99],
      [32, 92],
      [42, 76],
      [52, 70],
      [72, 48],
      [98, 22],
      [135, 10],
    ],
  },
  "4x6": {
    top30Sec: 56,
    anchors: [
      [32, 99],
      [44, 92],
      [56, 76],
      [68, 70],
      [92, 48],
      [125, 22],
      [170, 10],
    ],
  },
};

function interpolateAscendingRatioPct(
  ratio: number,
  anchors: readonly MemoryPercentileAnchor[]
): number {
  if (ratio >= anchors[0][0]) return anchors[0][1];
  for (let i = 0; i < anchors.length - 1; i += 1) {
    const [hiX, hiY] = anchors[i];
    const [loX, loY] = anchors[i + 1];
    if (ratio >= loX) {
      const span = hiX - loX;
      const t = span > 0 ? (ratio - loX) / span : 0;
      return Math.round(loY + t * (hiY - loY));
    }
  }
  return anchors[anchors.length - 1][1];
}

function interpolateDescendingTimePct(
  elapsedSec: number,
  anchors: readonly MemoryPercentileAnchor[]
): number {
  if (elapsedSec <= anchors[0][0]) return anchors[0][1];
  for (let i = 0; i < anchors.length - 1; i += 1) {
    const [fastX, fastY] = anchors[i];
    const [slowX, slowY] = anchors[i + 1];
    if (elapsedSec <= slowX) {
      const span = slowX - fastX;
      const t = span > 0 ? (elapsedSec - fastX) / span : 0;
      return Math.round(fastY + t * (slowY - fastY));
    }
  }
  return anchors[anchors.length - 1][1];
}

interface MemoryPercentileInsight {
  kind: "faster" | "better" | "target";
  tier: "poor" | "mid" | "strong";
  pct: number;
  top30TimeSec?: number;
  top30ScoreTarget?: number;
}

function getMemoryRunPerformanceTier(summary: MemoryRunStats): "poor" | "mid" | "strong" {
  if (summary.mode === "flash") {
    const total = summary.flashTotalCount ?? summary.totalPairs;
    const correct = summary.flashCorrectCount ?? summary.matchedPairs;
    const pct = total > 0 ? (correct / total) * 100 : 0;
    if (pct < 50) return "poor";
    if (pct < 70) return "mid";
    return "strong";
  }
  if (summary.accuracyPct < 35) return "poor";
  if (summary.accuracyPct < 70) return "mid";
  return "strong";
}

function computeMemoryPercentileInsight(summary: MemoryRunStats): MemoryPercentileInsight {
  const tier = getMemoryRunPerformanceTier(summary);

  if (summary.mode === "flash") {
    const maxScore = summary.maxPossibleScore || summary.totalPairs * 540;
    const scoreRatio = maxScore > 0 ? summary.score / maxScore : summary.accuracyPct / 100;
    const rawPct = interpolateAscendingRatioPct(scoreRatio, [
      [0.95, 98],
      [0.82, 90],
      [0.65, 76],
      [0.56, 70],
      [0.42, 48],
      [0.25, 22],
      [0.1, 10],
    ]);
    const flashPct = Math.min(
      99,
      Math.max(10, rawPct + ((summary.flashMissedCount ?? 0) === 0 ? 2 : 0))
    );
    if (tier === "strong" && flashPct >= 70) {
      return { kind: "better", tier: "strong", pct: flashPct };
    }
    return {
      kind: "target",
      tier: tier === "poor" ? "poor" : "mid",
      pct: flashPct,
      top30ScoreTarget: Math.max(360, Math.round(maxScore * 0.65)),
    };
  }

  const sizeKey: "4x4" | "4x5" | "4x6" =
    summary.gridSize === "4x5" ? "4x5" : summary.gridSize === "6x6" ? "4x6" : "4x4";
  const curve =
    summary.mode === "smart"
      ? SMART_PERCENTILE_ANCHORS[sizeKey]
      : CLASSIC_PERCENTILE_ANCHORS[sizeKey];

  const baseSpeedPct = interpolateDescendingTimePct(
    Math.max(1, summary.elapsedSeconds),
    curve.anchors
  );
  const baseAccPct = interpolateAscendingRatioPct(summary.accuracyPct, [
    [98, 96],
    [88, 86],
    [78, 74],
    [72, 70],
    [58, 48],
    [42, 22],
    [20, 10],
  ]);

  const perfectBoost = summary.accuracyPct >= 100 ? 2 : 0;
  const speedPct = Math.min(99, Math.max(10, baseSpeedPct + perfectBoost));
  const qualityPct = Math.min(99, Math.max(10, baseAccPct + perfectBoost));
  const bestPct = Math.max(speedPct, qualityPct);

  if (tier === "poor") {
    return { kind: "target", tier: "poor", pct: Math.min(bestPct, 45), top30TimeSec: curve.top30Sec };
  }
  if (bestPct < 70 || tier === "mid") {
    if (bestPct < 70) {
      return { kind: "target", tier: "mid", pct: bestPct, top30TimeSec: curve.top30Sec };
    }
    return speedPct >= qualityPct
      ? { kind: "faster", tier: "strong", pct: speedPct }
      : { kind: "better", tier: "strong", pct: qualityPct };
  }
  if (speedPct >= qualityPct) {
    return { kind: "faster", tier: "strong", pct: speedPct };
  }
  return { kind: "better", tier: "strong", pct: qualityPct };
}

interface MemoryTodayBestSnapshot {
  bestScore: number;
  bestTimeSec: number | null;
}

function getLocalMemoryDateKey(dateInput?: string | number | Date): string | null {
  const dt = dateInput !== undefined ? new Date(dateInput) : new Date();
  if (Number.isNaN(dt.getTime())) return null;
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function computeTodayBestFromRuns(
  recentRuns: readonly MemoryRunStats[] | undefined,
  mode: MemoryMode,
  gridSize: ClassicGridSize | FlashTileCount
): MemoryTodayBestSnapshot | null {
  if (!recentRuns || recentRuns.length === 0) return null;
  const todayKey = getLocalMemoryDateKey();
  if (!todayKey) return null;
  let bestScore = -1;
  let bestTimeSec: number | null = null;
  for (const run of recentRuns) {
    if (!run || run.isExhibition) continue;
    if (run.mode !== mode || String(run.gridSize) !== String(gridSize)) continue;
    const isWin =
      run.mode === "flash"
        ? (run.flashCorrectCount ?? 0) > 0
        : run.matchedPairs >= run.totalPairs && run.totalPairs > 0;
    if (!isWin) continue;
    if (getLocalMemoryDateKey(run.completedAt) !== todayKey) continue;
    if (run.score > bestScore) {
      bestScore = run.score;
    }
    if (run.elapsedSeconds > 0) {
      bestTimeSec =
        bestTimeSec === null ? run.elapsedSeconds : Math.min(bestTimeSec, run.elapsedSeconds);
    }
  }
  return bestScore >= 0 ? { bestScore, bestTimeSec } : null;
}

type MemoryHeroLine1Kind =
  | "mp_rank"
  | "new_best"
  | "todays_best"
  | "flawless"
  | "near_best"
  | "good_effort";

interface MemoryHeroLine1Result {
  kind: MemoryHeroLine1Kind;
  mpRank?: number;
  nearKind?: "top30_sec" | "close_today" | "near_best_sec" | "near_best_close" | "flash_one_off";
  nearValue?: number;
  showCrown: boolean;
  isCalmGoodEffort: boolean;
}

function resolveMemoryHeroLine1(params: {
  summary: MemoryRunStats;
  insight: MemoryPercentileInsight;
  preBest: MemoryModeBestRecord | null;
  preTodayBest: MemoryTodayBestSnapshot | null;
  isActiveRoom: boolean;
  mpRank?: number | null;
}): MemoryHeroLine1Result {
  const { summary, insight, preBest, preTodayBest, isActiveRoom, mpRank } = params;
  const isPoorSoloRun = insight.tier === "poor" && !isActiveRoom;
  const isPerfectFlash = summary.mode === "flash" && (summary.flashMissedCount ?? 0) === 0;
  const isFlawlessClassic = summary.mode !== "flash" && summary.accuracyPct >= 100;

  if (isActiveRoom && mpRank && mpRank >= 1) {
    return {
      kind: "mp_rank",
      mpRank,
      showCrown: mpRank <= 3,
      isCalmGoodEffort: false,
    };
  }

  if (summary.isNewBest && !summary.isExhibition && !isPoorSoloRun) {
    return {
      kind: "new_best",
      showCrown: true,
      isCalmGoodEffort: false,
    };
  }

  const beatTodayBest = Boolean(
    !summary.isExhibition &&
    !isPoorSoloRun &&
    ((preTodayBest === null && preBest !== null && preBest.gamesWon > 0) ||
      (preTodayBest !== null &&
        (summary.score > preTodayBest.bestScore ||
          (summary.score === preTodayBest.bestScore &&
            preTodayBest.bestTimeSec !== null &&
            summary.elapsedSeconds > 0 &&
            summary.elapsedSeconds < preTodayBest.bestTimeSec))))
  );
  if (beatTodayBest) {
    return {
      kind: "todays_best",
      showCrown: true,
      isCalmGoodEffort: false,
    };
  }

  if (!isPoorSoloRun && (isPerfectFlash || isFlawlessClassic)) {
    return {
      kind: "flawless",
      showCrown: true,
      isCalmGoodEffort: false,
    };
  }

  if (!isPoorSoloRun) {
    const secOffTop30 =
      summary.mode !== "flash" && insight.top30TimeSec
        ? summary.elapsedSeconds - insight.top30TimeSec
        : null;
    if (secOffTop30 !== null && secOffTop30 > 0 && secOffTop30 <= 5) {
      return {
        kind: "near_best",
        nearKind: "top30_sec",
        nearValue: secOffTop30,
        showCrown: false,
        isCalmGoodEffort: false,
      };
    }

    const secOffToday =
      preTodayBest?.bestTimeSec != null
        ? summary.elapsedSeconds - preTodayBest.bestTimeSec
        : null;
    const closeTodayScore = Boolean(
      preTodayBest &&
      preTodayBest.bestScore > 0 &&
      summary.score >= preTodayBest.bestScore * 0.88 &&
      summary.score < preTodayBest.bestScore
    );
    if ((secOffToday !== null && secOffToday > 0 && secOffToday <= 5) || closeTodayScore) {
      return {
        kind: "near_best",
        nearKind: "close_today",
        showCrown: false,
        isCalmGoodEffort: false,
      };
    }

    const secOffAll =
      preBest && preBest.gamesWon > 0 && preBest.bestTimeSec !== null
        ? summary.elapsedSeconds - preBest.bestTimeSec
        : null;
    if (secOffAll !== null && secOffAll > 0 && secOffAll <= 5) {
      return {
        kind: "near_best",
        nearKind: "near_best_sec",
        nearValue: secOffAll,
        showCrown: false,
        isCalmGoodEffort: false,
      };
    }

    const closeAllScore = Boolean(
      preBest &&
      preBest.gamesWon > 0 &&
      preBest.bestScore > 0 &&
      summary.score >= preBest.bestScore * 0.88 &&
      summary.score < preBest.bestScore
    );
    if (closeAllScore) {
      return {
        kind: "near_best",
        nearKind: "near_best_close",
        showCrown: false,
        isCalmGoodEffort: false,
      };
    }

    if (summary.mode === "flash" && (summary.flashMissedCount ?? 0) === 1) {
      return {
        kind: "near_best",
        nearKind: "flash_one_off",
        showCrown: false,
        isCalmGoodEffort: false,
      };
    }
  }

  return {
    kind: "good_effort",
    showCrown: insight.pct >= 70 && !isPoorSoloRun,
    isCalmGoodEffort: true,
  };
}

interface MemoryHowToPlayVisualDemoProps {
  mode: MemoryMode;
  darkMode: boolean;
  isOpen: boolean;
  reducedMotion: boolean;
  peekLabel: string;
  language?: string;
}

const MEMORY_DEMO_ASTRONAUT =
  MEMORY_CARD_ITEMS.find((i) => i.id === "spa-helmet") ?? MEMORY_CARD_ITEMS[0];
const MEMORY_DEMO_ROCKET =
  MEMORY_CARD_ITEMS.find((i) => i.id === "spa-rocket") ?? MEMORY_CARD_ITEMS[1];
const MEMORY_DEMO_CAT =
  MEMORY_CARD_ITEMS.find((i) => i.id === "ani-cat") ?? MEMORY_CARD_ITEMS[2];

const MemoryHowToPlayVisualDemo: React.FC<MemoryHowToPlayVisualDemoProps> = ({
  mode,
  darkMode,
  isOpen,
  reducedMotion,
  peekLabel,
  language,
}) => {
  const [demoStep, setDemoStep] = useState<number>(reducedMotion ? 2 : 0);

  useEffect(() => {
    if (!isOpen) return;
    if (reducedMotion) {
      setDemoStep(2);
      return;
    }
    setDemoStep(0);
    const interval = window.setInterval(() => {
      setDemoStep((prev) => (prev + 1) % 4);
    }, 700);
    return () => window.clearInterval(interval);
  }, [isOpen, mode, reducedMotion]);

  const cardBackCls = darkMode
    ? "bg-gradient-to-b from-[#28223E] to-[#1E1932] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-2px_0_rgba(12,9,22,0.72),0_4px_10px_rgba(0,0,0,0.36)]"
    : "bg-gradient-to-b from-white to-[#F3F0FF] border border-[#DDD6FE] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-2px_0_rgba(221,214,254,0.72),0_4px_10px_rgba(124,58,237,0.09)]";

  const renderCardFrontSurface = (isMatched: boolean, isSelected: boolean) => {
    if (isMatched) {
      return darkMode
        ? "bg-[#182928] ring-2 ring-emerald-400/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_4px_12px_rgba(16,185,129,0.20)]"
        : "bg-emerald-50/95 ring-2 ring-emerald-400/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_4px_12px_rgba(16,185,129,0.16)]";
    }
    if (isSelected) {
      return darkMode
        ? "bg-[#232B3D] ring-2 ring-[#A78BFA] shadow-[inset_0_1px_0_rgba(255,255,255,0.24),0_5px_14px_rgba(167,139,250,0.25)]"
        : "bg-white ring-2 ring-[#7C3AED] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),0_5px_14px_rgba(124,58,237,0.18)]";
    }
    return darkMode
      ? "bg-[#1E2533] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-2px_0_rgba(11,15,23,0.7),0_4px_10px_rgba(0,0,0,0.38)]"
      : "bg-white shadow-[inset_0_1px_0_rgba(255,255,255,0.6),inset_0_-2px_0_rgba(216,221,232,0.75),0_4px_10px_rgba(124,58,237,0.08)]";
  };

  const renderMiniQuestionMark = (compact = false) => (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`${compact ? "w-5 h-5" : "w-6 h-6"} ${darkMode ? "text-[#C4B5FD]" : "text-[#6D5BD0]"
        }`}
      fill="none"
    >
      <path
        d="M8.8 9.1a3.2 3.2 0 0 1 6.1 1.35c0 1.95-2.9 2.55-2.9 4.25"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="18.25" r="1.55" fill="currentColor" />
    </svg>
  );

  const renderFlipMiniCard = (
    keyId: string,
    item: (typeof MEMORY_CARD_ITEMS)[number],
    faceKind: "icon" | "label",
    isFaceUp: boolean,
    isMatched: boolean,
    isSelected: boolean
  ) => {
    const accentHex = darkMode ? item.hexDark : item.hexLight;
    const haloBg = getPastelHaloBackground(accentHex, 0.18);
    return (
      <div key={keyId} className="aspect-square w-full" style={{ perspective: "600px" }}>
        <div
          className="relative w-full h-full transition-transform duration-300 ease-out"
          style={{
            transformStyle: "preserve-3d",
            transform: isFaceUp
              ? `rotateY(180deg) scale(${isMatched || isSelected ? 1.03 : 1})`
              : "rotateY(0deg) scale(1)",
          }}
        >
          {/* Back (?) */}
          <div
            style={{ backfaceVisibility: "hidden" }}
            className={`absolute inset-0 rounded-[22%] flex items-center justify-center ${cardBackCls}`}
          >
            {renderMiniQuestionMark()}
          </div>

          {/* Front (Icon or Word + Color Underline) */}
          <div
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
            }}
            className={`absolute inset-0 rounded-[22%] flex items-center justify-center ${renderCardFrontSurface(
              isMatched,
              isSelected
            )}`}
          >
            {isMatched && (
              <span
                aria-hidden="true"
                className="absolute -top-1 -right-1 z-10 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm"
              >
                <Check className="w-2.5 h-2.5 stroke-[3]" />
              </span>
            )}
            {faceKind === "icon" ? (
              <div
                className="w-[78%] h-[78%] rounded-[22%] flex items-center justify-center"
                style={{ backgroundColor: haloBg }}
              >
                <MemoryVectorIcon item={item} darkMode={darkMode} className="w-[76%] h-[76%]" />
              </div>
            ) : (() => {
              const localizedDemoLabel = getLocalizedMemoryItemLabel(
                item.id,
                item.label,
                language
              );
              return (
                <div className="w-full h-full px-1.5 flex flex-col items-center justify-center">
                  <span
                    className={`font-bold max-w-full select-none ${getMemoryWordCardFontClass(
                      localizedDemoLabel,
                      "tutorial"
                    )} ${darkMode ? "text-slate-100" : "text-[#1E1633]"}`}
                  >
                    {localizedDemoLabel}
                  </span>
                  <span
                    aria-hidden="true"
                    className="mt-1 w-7 h-[3px] rounded-full opacity-90"
                    style={{ backgroundColor: accentHex }}
                  />
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    );
  };

  const classicMatched = demoStep >= 2;
  const smartMatched = demoStep >= 2;
  const flashSlots = [
    { item: MEMORY_DEMO_ASTRONAUT, slotNumber: 1 },
    { item: MEMORY_DEMO_ROCKET, slotNumber: 2 },
    { item: MEMORY_DEMO_CAT, slotNumber: 3 },
  ];

  return (
    <div
      id="memory-tutorial-visual-stage"
      className={`rounded-2xl p-3 sm:p-3.5 transition-colors ${darkMode
        ? "bg-[#1B1728]/90 ring-1 ring-white/10"
        : "bg-[#EDE9FE]/80 ring-1 ring-[#7C3AED]/15"
        }`}
    >
      {mode === "classic" && (
        <div className="w-full max-w-[136px] mx-auto grid grid-cols-2 gap-2.5">
          {renderFlipMiniCard(
            "cls-0",
            MEMORY_DEMO_ASTRONAUT,
            "icon",
            demoStep >= 1,
            classicMatched,
            demoStep === 1
          )}
          {renderFlipMiniCard("cls-1", MEMORY_DEMO_ROCKET, "icon", false, false, false)}
          {renderFlipMiniCard("cls-2", MEMORY_DEMO_ROCKET, "icon", false, false, false)}
          {renderFlipMiniCard(
            "cls-3",
            MEMORY_DEMO_ASTRONAUT,
            "icon",
            demoStep >= 2,
            classicMatched,
            false
          )}
        </div>
      )}

      {mode === "smart" && (
        <div className="w-full max-w-[144px] mx-auto grid grid-cols-2 gap-2.5">
          {renderFlipMiniCard(
            "smt-0",
            MEMORY_DEMO_ROCKET,
            "icon",
            demoStep >= 1,
            smartMatched,
            demoStep === 1
          )}
          {renderFlipMiniCard("smt-1", MEMORY_DEMO_CAT, "label", false, false, false)}
          {renderFlipMiniCard("smt-2", MEMORY_DEMO_CAT, "icon", false, false, false)}
          {renderFlipMiniCard(
            "smt-3",
            MEMORY_DEMO_ROCKET,
            "label",
            demoStep >= 2,
            smartMatched,
            false
          )}
        </div>
      )}

      {mode === "flash" && (
        <div className="flex flex-col items-center gap-2.5">
          {/* Top 3 Numbered Flash Cards */}
          <div className="w-full max-w-[196px] mx-auto grid grid-cols-3 gap-2">
            {flashSlots.map(({ item, slotNumber }) => {
              const isPeekReveal = demoStep === 0;
              const isSlotMatched = demoStep >= 2 && slotNumber === 2;
              const isSlotSelected = demoStep === 1 && slotNumber === 2;
              const isFaceUp = isPeekReveal || isSlotMatched;
              const accentHex = darkMode ? item.hexDark : item.hexLight;
              const haloBg = getPastelHaloBackground(accentHex, 0.18);

              return (
                <div
                  key={item.id}
                  className="aspect-square w-full"
                  style={{ perspective: "600px" }}
                >
                  <div
                    className="relative w-full h-full transition-transform duration-300 ease-out"
                    style={{
                      transformStyle: "preserve-3d",
                      transform: isFaceUp
                        ? `rotateY(180deg) scale(${isSlotMatched ? 1.03 : 1})`
                        : `rotateY(0deg) scale(${isSlotSelected ? 1.04 : 1})`,
                    }}
                  >
                    {/* Back face: ? + slot number */}
                    <div
                      style={{ backfaceVisibility: "hidden" }}
                      className={`absolute inset-0 rounded-[22%] flex flex-col items-center justify-center transition-colors duration-200 ${isSlotSelected
                        ? darkMode
                          ? "bg-[#31284F] ring-2 ring-[#A78BFA] shadow-[0_5px_14px_rgba(167,139,250,0.28)]"
                          : "bg-[#EDE9FE] border border-[#C4B5FD] ring-2 ring-[#7C3AED] shadow-[0_5px_14px_rgba(124,58,237,0.20)]"
                        : cardBackCls
                        }`}
                    >
                      {renderMiniQuestionMark(true)}
                      <span
                        className={`text-[9.5px] font-black leading-none tabular-nums ${darkMode ? "text-[#C4B5FD]" : "text-[#6D28D9]"
                          }`}
                      >
                        {slotNumber}
                      </span>
                    </div>

                    {/* Front face: Vector Icon */}
                    <div
                      style={{
                        backfaceVisibility: "hidden",
                        transform: "rotateY(180deg)",
                      }}
                      className={`absolute inset-0 rounded-[22%] flex items-center justify-center ${renderCardFrontSurface(
                        isSlotMatched,
                        false
                      )}`}
                    >
                      {isSlotMatched && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-1 -right-1 z-10 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-sm"
                        >
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                      <div
                        className="w-[78%] h-[78%] rounded-[22%] flex items-center justify-center"
                        style={{ backgroundColor: haloBg }}
                      >
                        <MemoryVectorIcon
                          item={item}
                          darkMode={darkMode}
                          className="w-[76%] h-[76%]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom 3 Word Chips + Compact 👁 Peek Badge */}
          <div className="w-full flex flex-wrap items-center justify-center gap-1.5">
            {flashSlots.map(({ item }) => {
              const isChipMatched = demoStep >= 2 && item.id === MEMORY_DEMO_ROCKET.id;
              return (
                <span
                  key={`chip-${item.id}`}
                  className={`px-2 py-1 rounded-xl text-[10.5px] font-extrabold transition-all select-none inline-flex items-center gap-1 ${isChipMatched
                    ? darkMode
                      ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/55"
                      : "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-400/60"
                    : darkMode
                      ? "bg-[#2A233F] text-[#DDD6FE]"
                      : "bg-white text-[#5B21B6] shadow-[0_2px_6px_rgba(124,58,237,0.08)]"
                    }`}
                >
                  <span>{getLocalizedMemoryItemLabel(item.id, item.label, language)}</span>
                  {isChipMatched && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                </span>
              );
            })}
            <span
              className={`px-2 py-1 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1 transition-all ${demoStep === 0
                ? darkMode
                  ? "bg-gradient-to-r from-[#5B35D5] to-[#7C3AED] text-white ring-1 ring-[#C4B5FD]/70 shadow-sm scale-[1.03]"
                  : "bg-gradient-to-r from-[#EDE9FE] to-[#DDD6FE] text-[#4C1D95] ring-1 ring-[#7C3AED]/55 shadow-sm scale-[1.03]"
                : darkMode
                  ? "bg-[#252038] text-[#C4B5FD]/80"
                  : "bg-white/85 text-[#6D28D9]/80"
                }`}
            >
              <Eye className="w-3 h-3 shrink-0" />
              <span>{peekLabel}</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

let lastMemoryStartAnalyticsKey = "";
let lastMemoryStartAnalyticsAt = 0;

export const MemoryGameScreen: React.FC<MemoryGameScreenProps> = ({
  uid = null,
  config,
  darkMode,
  soundEffects,
  onToggleSoundEffects,
  vibrations,
  isCompetitive = false,
  reviewMode = false,
  isExternalModalOpen = false,
  playerName = "Player",
  roomStandings = [],
  onPlayAgain,
  onBackToMemoryHome,
  onCreateNewMultiplayerRoom,
  onOpenMultiplayer,
  onOpenRoomStandings,
  onModalOpenChange,
  closeModalRef,
}) => {
  const { t, language } = useTranslation();
  const effectivePlayerName =
    playerName && playerName !== "Player"
      ? playerName
      : getOrCreateGuestIdentity().displayName;
  const shouldOpenTutorialBeforeStart =
    !reviewMode &&
    !isExternalModalOpen &&
    !config.resumeSession &&
    !hasSeenMemoryTutorial(uid);
  const [showHowToPlay, setShowHowToPlay] = useState<boolean>(
    () => shouldOpenTutorialBeforeStart
  );
  const [tutorialTab, setTutorialTab] = useState<MemoryMode>(config.mode);
  const [focusedTileIdx, setFocusedTileIdx] = useState<number>(0);
  const [keyboardNavActive, setKeyboardNavActive] = useState<boolean>(false);
  const [hoverDropTileIdx, setHoverDropTileIdx] = useState<number | null>(null);
  const [isPageVisible, setIsPageVisible] = useState<boolean>(() =>
    typeof document === "undefined" ? true : document.visibilityState !== "hidden"
  );
  const reducedMotion = useMemo(() => checkMemoryReducedMotion(), []);
  const [finalePhase, setFinalePhase] = useState<
    | "idle"
    | "beat1_settle"
    | "beat2_board"
    | "beat3_hero"
    | "beat4_insight"
    | "beat5_dock"
    | "beat6_spotlight"
  >("idle");
  const [fastSkipActive, setFastSkipActive] = useState<boolean>(false);
  const [displayedVictoryScore, setDisplayedVictoryScore] = useState<number>(0);
  const [heroScoreSettled, setHeroScoreSettled] = useState<boolean>(false);
  const [showMidGameNewBestBanner, setShowMidGameNewBestBanner] = useState<boolean>(false);
  const [hudNewBestHighlight, setHudNewBestHighlight] = useState<boolean>(false);
  const [finaleRain, setFinaleRain] = useState<{ active: boolean; burstKey: number; flakeCount: number }>({
    active: false,
    burstKey: 0,
    flakeCount: 176,
  });
  const [dragChipState, setDragChipState] = useState<{
    chip: MemoryFlashChipState;
    x: number;
    y: number;
  } | null>(null);
  const [roomSubmissionState, setRoomSubmissionState] = useState<{
    submitting: boolean;
    savedBetterScore: boolean;
    previousBestScore: number | null;
    standings: MemoryRoomStandingEntry[];
  } | null>(null);
  const [dailyLeaderboard, setDailyLeaderboard] = useState<MemoryDailyLeaderboardEntry[]>([]);
  const [dailyLeaderboardLoading, setDailyLeaderboardLoading] = useState<boolean>(false);

  const howToModalRef = useRef<HTMLDivElement | null>(null);
  const summaryModalRef = useRef<HTMLDivElement | null>(null);
  const leaderboardModalRef = useRef<HTMLDivElement | null>(null);
  const flashTileRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const pointerFlippedRef = useRef<{ idx: number; at: number } | null>(null);
  const finaleTimersRef = useRef<number[]>([]);
  const scoreCountRafRef = useRef<number | null>(null);
  const finaleSeqRef = useRef<number>(0);
  const finalePhaseRef = useRef(finalePhase);
  finalePhaseRef.current = finalePhase;
  const submittedRoomRunKeyRef = useRef<string | null>(null);
  const submittedDailyRunKeyRef = useRef<string | null>(null);
  const lastTrackedMemoryStartKeyRef = useRef<string | null>(null);
  const lastTrackedMemoryCompleteKeyRef = useRef<string | null>(null);
  const preRunBestRecordRef = useRef<MemoryModeBestRecord | null>(null);
  const preRunTodayBestRef = useRef<MemoryTodayBestSnapshot | null>(null);
  const midGameNewBestTriggeredRef = useRef<boolean>(false);
  useEffect(() => {
    const configKey = `${config.mode}:${String(config.gridSize)}`;
    const snapshot = loadMemoryVault(uid);
    preRunBestRecordRef.current = snapshot.bestByConfig[configKey] ?? null;
    preRunTodayBestRef.current = computeTodayBestFromRuns(
      snapshot.recentRuns,
      config.mode,
      config.gridSize
    );
    midGameNewBestTriggeredRef.current = false;
    setShowMidGameNewBestBanner(false);
    setHudNewBestHighlight(false);
  }, [uid, config.mode, config.gridSize, config.seed]);
  const [visibleLeaderboardRows, setVisibleLeaderboardRows] = useState<number>(10);
  const [showVictoryLeaderboardModal, setShowVictoryLeaderboardModal] = useState<boolean>(false);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleVisibility = () => {
      setIsPageVisible(document.visibilityState !== "hidden");
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  const activeRoom: MemoryRoomConfig | null = config.multiplayerRoom ?? null;
  const isRankedCompetitiveMode = Boolean(isCompetitive || activeRoom);
  const hasPendingMemoryRoom = useMemo(
    () => Boolean(activeRoom || getMostRecentPendingMemoryRoom(uid)),
    [activeRoom, uid]
  );

  const engine = useMemoryEngine({
    uid,
    mode: config.mode,
    gridSize: config.gridSize,
    categories: config.categories,
    seed: config.seed,
    enableTimer: true,
    wavePeekEnabled: activeRoom
      ? Boolean(activeRoom.initialWavePeek)
      : config.wavePeekEnabled,
    wavePeekDurationMs: activeRoom
      ? activeRoom.wavePeekDurationMs
      : config.wavePeekDurationMs,
    flashSpeedMs: activeRoom
      ? activeRoom.flashSpeedMs
      : config.flashSpeedMs,
    timeRushEnabled: activeRoom
      ? Boolean(activeRoom.timeRush)
      : config.timeRushEnabled,
    isCompetitive: isRankedCompetitiveMode,
    multiplayerRoom: activeRoom,
    pendingRoomSession: config.pendingRoomSession,
    isDaily: config.isDaily,
    dailyDateKey: config.dailyDateKey,
    isPaused: showHowToPlay || isExternalModalOpen,
    deferInitialPeek: showHowToPlay,
    resumeSession: config.resumeSession,
    soundEffects,
    vibrations,
  });

  // Strictly auto-open on genuine first visit without pre-start race (never marks seen until dismissal)
  useEffect(() => {
    if (
      showHowToPlay ||
      reviewMode ||
      isExternalModalOpen ||
      config.resumeSession ||
      engine.isComplete ||
      hasSeenMemoryTutorial(uid)
    ) {
      return;
    }
    setTutorialTab(config.mode);
    setShowHowToPlay(true);
  }, [
    uid,
    showHowToPlay,
    reviewMode,
    isExternalModalOpen,
    config.resumeSession,
    engine.isComplete,
    config.mode,
  ]);

  useEffect(() => {
    if (showHowToPlay) {
      setTutorialTab(config.mode);
    }
  }, [showHowToPlay, config.mode]);

  const dismissHowToPlay = useCallback(() => {
    markMemoryTutorialSeen(uid);
    setShowHowToPlay(false);
    playModalCue(false, soundEffects);
  }, [uid, soundEffects]);

  const handleToggleHudSound = useCallback(() => {
    const next = !soundEffects;
    if (!next) {
      stopSustainedMemoryVoices(0.05);
    } else {
      playMoAirDewClick(true);
    }
    triggerMemoryHaptic("flip", vibrations);
    onToggleSoundEffects?.(next);
  }, [soundEffects, vibrations, onToggleSoundEffects]);

  // Reset room submission tracker whenever room or seed changes
  useEffect(() => {
    submittedRoomRunKeyRef.current = null;
    setRoomSubmissionState(null);
  }, [activeRoom?.roomCode, config.seed]);

  // Analytics: log match start once per active non-review run
  useEffect(() => {
    if (reviewMode) return;
    const mode = config.isDaily ? "daily" : `${config.mode}_${config.gridSize}`;
    const startKey = `${uid ?? "guest"}:${activeRoom?.roomCode ?? "solo"}:${config.isDaily ? config.dailyDateKey ?? "daily" : "std"}:${mode}:${String(config.seed)}`;
    const nowMs = Date.now();
    if (
      lastTrackedMemoryStartKeyRef.current === startKey ||
      (lastMemoryStartAnalyticsKey === startKey && nowMs - lastMemoryStartAnalyticsAt < 1500)
    ) {
      return;
    }
    lastTrackedMemoryStartKeyRef.current = startKey;
    lastMemoryStartAnalyticsKey = startKey;
    lastMemoryStartAnalyticsAt = nowMs;
    trackGameEvent("game_start", {
      game: "memory",
      mode,
      is_multiplayer: Boolean(activeRoom),
    });
  }, [
    reviewMode,
    uid,
    activeRoom,
    config.isDaily,
    config.dailyDateKey,
    config.mode,
    config.gridSize,
    config.seed,
  ]);

  // Analytics: log match completion once per finished non-review run
  useEffect(() => {
    if (reviewMode || !engine.isComplete || !engine.runSummary) return;
    const summary = engine.runSummary;
    const completeKey = `${activeRoom?.roomCode ?? "solo"}:${String(config.seed)}:${summary.completedAt}`;
    if (lastTrackedMemoryCompleteKeyRef.current === completeKey) return;
    lastTrackedMemoryCompleteKeyRef.current = completeKey;
    trackGameEvent("game_complete", {
      game: "memory",
      mode: config.isDaily ? "daily" : `${config.mode}_${config.gridSize}`,
      outcome: engine.isTimeUp ? "loss" : "win",
      score_or_seconds: Math.max(0, Math.round(summary.score)),
      is_multiplayer: Boolean(activeRoom),
    });
  }, [
    reviewMode,
    engine.isComplete,
    engine.runSummary,
    engine.isTimeUp,
    activeRoom,
    config.isDaily,
    config.mode,
    config.gridSize,
    config.seed,
  ]);

  // Deferred 300ms multiplayer score submission so 60fps victory wave never drops frames
  useEffect(() => {
    if (!activeRoom || !engine.isComplete || !engine.runSummary || typeof window === "undefined") {
      return;
    }
    const runKey = `${activeRoom.roomCode}:${String(config.seed)}:${engine.runSummary.completedAt}`;
    if (submittedRoomRunKeyRef.current === runKey) return;
    submittedRoomRunKeyRef.current = runKey;

    const summary = engine.runSummary;
    setRoomSubmissionState((prev) => ({
      submitting: true,
      savedBetterScore: prev?.savedBetterScore ?? true,
      previousBestScore: prev?.previousBestScore ?? null,
      standings: prev?.standings ?? [],
    }));

    const submitTimer = window.setTimeout(() => {
      void submitMemoryRoomResult(activeRoom.roomCode, {
        score: summary.score,
        moves: summary.moves,
        elapsedSeconds: summary.elapsedSeconds,
        accuracyPct: summary.accuracyPct,
        maxStreak: summary.maxStreak,
        completed:
          summary.mode === "flash"
            ? (summary.flashCorrectCount ?? summary.matchedPairs) +
            (summary.flashMissedCount ?? 0) >=
            summary.totalPairs &&
            (summary.flashCorrectCount ?? summary.matchedPairs) > 0 &&
            !engine.isTimeUp
            : summary.matchedPairs >= summary.totalPairs && !engine.isTimeUp,
        roundId: activeRoom.roundId,
        authUid: uid || "",
        guestId: uid || undefined,
        name: effectivePlayerName,
      }).then((res) => {
        setRoomSubmissionState({
          submitting: false,
          savedBetterScore: res.savedBetterScore,
          previousBestScore: res.previousBestScore,
          standings: res.standings,
        });
      });
    }, 300);

    return () => window.clearTimeout(submitTimer);
  }, [
    activeRoom?.roomCode,
    activeRoom?.roundId,
    config.seed,
    engine.isComplete,
    engine.isTimeUp,
    engine.runSummary,
    playerName,
    effectivePlayerName,
    uid,
  ]);

  // Reset daily cloud submission state when daily date or seed changes
  useEffect(() => {
    submittedDailyRunKeyRef.current = null;
    setDailyLeaderboard([]);
    setDailyLeaderboardLoading(false);
  }, [config.isDaily, config.dailyDateKey, config.seed]);

  // Deferred 300ms write-once Daily Challenge cloud sync + Global Top 20 fetch
  useEffect(() => {
    if (
      !config.isDaily ||
      !config.dailyDateKey ||
      activeRoom ||
      !engine.isComplete ||
      !engine.runSummary ||
      typeof window === "undefined"
    ) {
      return;
    }

    const summary = engine.runSummary;
    const dateKey = config.dailyDateKey;
    const runKey = `${dateKey}:${summary.completedAt}`;
    if (submittedDailyRunKeyRef.current === runKey) return;

    let cancelled = false;
    setDailyLeaderboardLoading(true);

    const dailyTimer = window.setTimeout(() => {
      if (cancelled || submittedDailyRunKeyRef.current === runKey) return;
      submittedDailyRunKeyRef.current = runKey;

      if (summary.isExhibition) {
        void fetchMemoryDailyTop20(dateKey).then((entries) => {
          if (cancelled) return;
          setDailyLeaderboard(entries);
          setDailyLeaderboardLoading(false);
        });
        return;
      }

      const guestIdentity = getOrCreateGuestIdentity();
      const resolvedName =
        effectivePlayerName && effectivePlayerName !== "Player"
          ? effectivePlayerName
          : guestIdentity.displayName;

      void submitMemoryDailyCompletion(dateKey, {
        guestId: uid || guestIdentity.id,
        name: resolvedName,
        score: summary.score,
        moves: summary.moves,
        elapsedSeconds: summary.elapsedSeconds,
        accuracyPct: summary.accuracyPct,
        maxStreak: summary.maxStreak,
        completedAt: summary.completedAt,
      }).then((res) => {
        if (cancelled) return;
        setDailyLeaderboard(res.entries);
        setDailyLeaderboardLoading(false);
      });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(dailyTimer);
    };
  }, [
    activeRoom,
    config.dailyDateKey,
    config.isDaily,
    engine.isComplete,
    engine.runSummary,
    playerName,
    effectivePlayerName,
    uid,
  ]);

  const clearFinaleTimers = useCallback(() => {
    finaleTimersRef.current.forEach((id) => window.clearTimeout(id));
    finaleTimersRef.current = [];
    if (scoreCountRafRef.current !== null && typeof window !== "undefined") {
      window.cancelAnimationFrame(scoreCountRafRef.current);
      scoreCountRafRef.current = null;
    }
  }, []);

  // Clean up sustained audio tails on unmount or restart
  const handlePlayAgainSafe = useCallback(() => {
    stopSustainedMemoryVoices(0.05);
    clearFinaleTimers();
    onPlayAgain();
  }, [clearFinaleTimers, onPlayAgain]);

  // Live Mid-Game "NEW BEST!" celebratory banner + HUD highlight (once per Solo non-daily run)
  useEffect(() => {
    if (
      reviewMode ||
      isRankedCompetitiveMode ||
      config.isDaily ||
      engine.isComplete ||
      midGameNewBestTriggeredRef.current
    ) {
      return;
    }
    const prevBestScore = preRunBestRecordRef.current?.bestScore ?? 0;
    if (prevBestScore > 0 && engine.score > prevBestScore) {
      midGameNewBestTriggeredRef.current = true;
      setShowMidGameNewBestBanner(true);
      setHudNewBestHighlight(true);
      playMidGameNewBestChime(soundEffects);
      triggerMemoryHaptic("victory", vibrations);
    }
  }, [
    reviewMode,
    isRankedCompetitiveMode,
    config.isDaily,
    engine.isComplete,
    engine.score,
    soundEffects,
    vibrations,
  ]);

  useEffect(() => {
    if (!showMidGameNewBestBanner || typeof window === "undefined") return;
    const hideTimer = window.setTimeout(() => {
      setShowMidGameNewBestBanner(false);
    }, 2200);
    return () => window.clearTimeout(hideTimer);
  }, [showMidGameNewBestBanner]);

  useEffect(() => {
    if (!hudNewBestHighlight || typeof window === "undefined") return;
    const glowTimer = window.setTimeout(() => {
      setHudNewBestHighlight(false);
    }, 1800);
    return () => window.clearTimeout(glowTimer);
  }, [hudNewBestHighlight]);

  const activeRoomRef = useRef(activeRoom);
  activeRoomRef.current = activeRoom;
  const activeRoomId = activeRoom?.roomCode ?? null;
  const activeRoomRoundId = activeRoom?.roundId ?? null;

  // 6-Beat Sequential End-Game Choreography:
  // Beat 1 (0ms) -> Beat 2 (240ms) Board + Rain -> Beat 3 (520ms) Score roll-up ->
  // Beat 4 (860ms) Hero Line 1 -> Beat 5 (1040ms) Stat Bar + Dock ->
  // Distinct 320ms pause -> Beat 6 (1360ms) Spotlight ">= 50% Faster/Better"
  useEffect(() => {
    clearFinaleTimers();
    if (!engine.isComplete || !engine.runSummary) {
      setFinalePhase("idle");
      finalePhaseRef.current = "idle";
      setFastSkipActive(false);
      setDisplayedVictoryScore(0);
      setHeroScoreSettled(false);
      setShowVictoryLeaderboardModal(false);
      setVisibleLeaderboardRows(10);
      setFinaleRain((prev) => (prev.active ? { ...prev, active: false } : prev));
      return;
    }

    const summary = engine.runSummary;
    const didWin = !engine.isTimeUp;

    if (reviewMode || reducedMotion || typeof window === "undefined") {
      setFastSkipActive(false);
      setDisplayedVictoryScore(summary.score);
      setHeroScoreSettled(true);
      setFinalePhase("beat6_spotlight");
      finalePhaseRef.current = "beat6_spotlight";
      return;
    }

    // Quiet fast 380ms settle on Time's Up loss straight into unified Time's Up canvas
    if (!didWin) {
      setFastSkipActive(false);
      setDisplayedVictoryScore(summary.score);
      setHeroScoreSettled(true);
      setFinalePhase("beat1_settle");
      finalePhaseRef.current = "beat1_settle";
      const lossTimer = window.setTimeout(() => {
        setFinalePhase("beat6_spotlight");
        finalePhaseRef.current = "beat6_spotlight";
      }, 380);
      finaleTimersRef.current.push(lossTimer);
      return clearFinaleTimers;
    }

    const roomAtFinish = activeRoomRef.current;
    const hasActiveRoom = Boolean(roomAtFinish || activeRoomId);
    const insight = computeMemoryPercentileInsight(summary);
    const insightTier = insight.tier;
    const isPoorRun = insightTier === "poor" && !hasActiveRoom;
    const hasSpotlightBeat = true;
    const beat4HeroMeta = resolveMemoryHeroLine1({
      summary,
      insight,
      preBest: preRunBestRecordRef.current,
      preTodayBest: preRunTodayBestRef.current,
      isActiveRoom: hasActiveRoom,
    });
    const isCalmGoodEffort = !hasActiveRoom && beat4HeroMeta.isCalmGoodEffort;
    const isFullCelebration = Boolean(
      !isPoorRun &&
      (summary.isNewBest ||
        summary.accuracyPct >= 100 ||
        (summary.mode === "flash" && (summary.flashMissedCount ?? 0) === 0) ||
        hasActiveRoom ||
        config.isDaily)
    );
    const burstFlakeCount = isPoorRun ? 0 : isFullCelebration ? 176 : 88;

    // Beat 1 (0-240ms): Final card settles cleanly while HUD dissolves
    setFastSkipActive(false);
    setDisplayedVictoryScore(0);
    setHeroScoreSettled(false);
    setShowVictoryLeaderboardModal(false);
    setVisibleLeaderboardRows(10);
    setFinalePhase("beat1_settle");
    finalePhaseRef.current = "beat1_settle";

    // Beat 2 (240-520ms): Board Pride First + Royal Fanfare + Crystal Rain (suppressed on poor runs)
    const beat2Timer = window.setTimeout(() => {
      if (!isPoorRun) {
        playVictorySwell(soundEffects);
      }
      triggerMemoryHaptic(isPoorRun ? "flip" : "victory", vibrations);
      if (burstFlakeCount > 0) {
        finaleSeqRef.current += 1;
        setFinaleRain({ active: true, burstKey: finaleSeqRef.current, flakeCount: burstFlakeCount });
      }
      setFinalePhase("beat2_board");
      finalePhaseRef.current = "beat2_board";
    }, 240);

    // Beat 3 (520ms+): Hero Pill Pop + 420ms ease-out Score Roll-Up with throttled ceramic micro-ticks
    const beat3Timer = window.setTimeout(() => {
      setFinalePhase("beat3_hero");
      finalePhaseRef.current = "beat3_hero";

      const targetScore = Math.max(0, summary.score);
      if (targetScore === 0) {
        setDisplayedVictoryScore(0);
        setHeroScoreSettled(true);
        return;
      }

      const rollDurationMs = 420;
      let startTs: number | null = null;
      let lastTickAt = 0;
      let tickStep = 0;

      const stepRoll = (now: number) => {
        if (finalePhaseRef.current === "beat6_spotlight") return;
        if (startTs === null) {
          startTs = now;
        }
        const elapsed = now - startTs;
        const progress = Math.min(1, elapsed / rollDurationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        const currentVal = Math.round(targetScore * eased);
        setDisplayedVictoryScore(currentVal);

        if (progress < 1 && now - lastTickAt >= 70) {
          playScoreCountTick(soundEffects, tickStep);
          tickStep += 1;
          lastTickAt = now;
        }

        if (progress < 1) {
          scoreCountRafRef.current = window.requestAnimationFrame(stepRoll);
        } else {
          scoreCountRafRef.current = null;
          setDisplayedVictoryScore(targetScore);
          setHeroScoreSettled(true);
        }
      };

      scoreCountRafRef.current = window.requestAnimationFrame(stepRoll);
    }, 520);

    // Beat 4 (860ms): Delayed Hero Line 1 Reveal
    const beat4Timer = window.setTimeout(() => {
      setDisplayedVictoryScore(summary.score);
      setHeroScoreSettled(true);
      setFinalePhase("beat4_insight");
      finalePhaseRef.current = "beat4_insight";
      if (!isCalmGoodEffort && !hasSpotlightBeat) {
        playPercentileSweepChime(soundEffects);
        triggerMemoryHaptic("flip", vibrations);
      }
    }, 860);

    // Beat 5 (1040ms): Supporting Stats + Slim Action Dock Glide
    const beat5Timer = window.setTimeout(() => {
      setFinalePhase("beat5_dock");
      finalePhaseRef.current = "beat5_dock";
    }, 1040);

    // Beat 6 (1360ms, after 320ms pause): Spotlight ">= 50% Faster/Better" Reveal
    const beat6Timer = window.setTimeout(() => {
      setFinalePhase("beat6_spotlight");
      finalePhaseRef.current = "beat6_spotlight";
      if (hasSpotlightBeat) {
        playPercentileSweepChime(soundEffects);
        triggerMemoryHaptic("flip", vibrations);
      }
    }, 1360);

    finaleTimersRef.current.push(beat2Timer, beat3Timer, beat4Timer, beat5Timer, beat6Timer);
    return clearFinaleTimers;
  }, [
    activeRoomId,
    activeRoomRoundId,
    clearFinaleTimers,
    config.isDaily,
    engine.isComplete,
    engine.isTimeUp,
    engine.runSummary,
    reducedMotion,
    reviewMode,
    soundEffects,
    vibrations,
  ]);

  const skipToBeat5 = useCallback(() => {
    if (!engine.isComplete || !engine.runSummary) return;
    stopSustainedMemoryVoices(0.05);
    clearFinaleTimers();
    setFastSkipActive(true);
    setDisplayedVictoryScore(engine.runSummary.score);
    setHeroScoreSettled(true);

    if (engine.isTimeUp) {
      setFinalePhase("beat6_spotlight");
      finalePhaseRef.current = "beat6_spotlight";
      return;
    }

    if (
      finalePhaseRef.current === "beat1_settle" &&
      !reviewMode &&
      !reducedMotion &&
      !(engine.runSummary && computeMemoryPercentileInsight(engine.runSummary).tier === "poor" && !activeRoomRef.current)
    ) {
      triggerMemoryHaptic("victory", vibrations);
      finaleSeqRef.current += 1;
      setFinaleRain({ active: true, burstKey: finaleSeqRef.current, flakeCount: 176 });
    }
    setFinalePhase("beat6_spotlight");
    finalePhaseRef.current = "beat6_spotlight";
  }, [
    clearFinaleTimers,
    engine.isComplete,
    engine.isTimeUp,
    engine.runSummary,
    reducedMotion,
    reviewMode,
    vibrations,
  ]);

  const isVictoryStageActive = Boolean(
    engine.isComplete &&
    !engine.isTimeUp &&
    engine.runSummary &&
    (finalePhase === "beat2_board" ||
      finalePhase === "beat3_hero" ||
      finalePhase === "beat4_insight" ||
      finalePhase === "beat5_dock" ||
      finalePhase === "beat6_spotlight")
  );

  useEffect(() => {
    onModalOpenChange?.(
      showHowToPlay ||
      showVictoryLeaderboardModal ||
      isVictoryStageActive ||
      (engine.isComplete &&
        (finalePhase === "beat5_dock" || finalePhase === "beat6_spotlight"))
    );
  }, [
    showHowToPlay,
    showVictoryLeaderboardModal,
    isVictoryStageActive,
    engine.isComplete,
    finalePhase,
    onModalOpenChange,
  ]);

  useEffect(() => {
    if (!closeModalRef) return;
    closeModalRef.current = () => {
      if (showHowToPlay) {
        dismissHowToPlay();
        return true;
      }
      if (showVictoryLeaderboardModal) {
        setShowVictoryLeaderboardModal(false);
        playModalCue(false, soundEffects);
        return true;
      }
      if (engine.isComplete && finalePhase !== "idle") {
        stopSustainedMemoryVoices(0.05);
        onBackToMemoryHome();
        return true;
      }
      return false;
    };
    return () => {
      if (closeModalRef) closeModalRef.current = null;
    };
  }, [
    closeModalRef,
    showHowToPlay,
    dismissHowToPlay,
    showVictoryLeaderboardModal,
    soundEffects,
    engine.isComplete,
    finalePhase,
    onBackToMemoryHome,
  ]);

  useTopmostModalKeyboardLayer(showHowToPlay, {
    id: "memory-how-to-play-modal",
    priority: 46,
    containerRef: howToModalRef,
    onEscape: () => {
      dismissHowToPlay();
    },
    onBackspace: () => {
      dismissHowToPlay();
    },
  });

  useTopmostModalKeyboardLayer(showVictoryLeaderboardModal, {
    id: "memory-victory-leaderboard-modal",
    priority: 48,
    containerRef: leaderboardModalRef,
    onEscape: () => {
      setShowVictoryLeaderboardModal(false);
      playModalCue(false, soundEffects);
    },
    onBackspace: () => {
      setShowVictoryLeaderboardModal(false);
      playModalCue(false, soundEffects);
    },
  });

  useTopmostModalKeyboardLayer(
    engine.isComplete && (finalePhase === "beat5_dock" || finalePhase === "beat6_spotlight"),
    {
      id: "memory-run-summary-modal",
      priority: 45,
      containerRef: summaryModalRef,
      onEscape: () => {
        stopSustainedMemoryVoices(0.05);
        onBackToMemoryHome();
      },
      onBackspace: () => {
        stopSustainedMemoryVoices(0.05);
        onBackToMemoryHome();
      },
    }
  );

  const cols = useMemo(() => {
    if (config.mode === "flash") {
      // Bigger 10-tile Flash board rendered in 4+4+2 layout (4 cols for nav & cascade)
      if (engine.tiles.length === 10) return 4;
      return getGridColumnsForConfig(config.mode, config.gridSize);
    }
    // Portrait-optimized 4 wide columns for Easy (4×4), Medium (4×5), and Hard (4×6); preserve 6×6 for legacy 36-tile saves
    if (engine.tiles.length === 36) return 6;
    return 4;
  }, [config.mode, config.gridSize, engine.tiles.length]);

  const rearrangedPairGroups = useMemo(() => {
    if (config.mode === "flash") {
      // One paired [Icon + Name] capsule per Flash tile, matching Smart mode structure
      return engine.tiles.map((tile) => ({
        key: tile.uid,
        isMissed: Boolean(tile.isMissed),
        tiles: [
          tile,
          {
            ...tile,
            uid: `${tile.uid}-label`,
            kind: "label" as const,
          },
        ],
      }));
    }

    const pairMap = new Map<string, typeof engine.tiles>();
    for (const tile of engine.tiles) {
      const existing = pairMap.get(tile.pairId);
      if (existing) {
        existing.push(tile);
      } else {
        pairMap.set(tile.pairId, [tile]);
      }
    }

    return Array.from(pairMap.entries()).map(([pairId, pairTiles]) => {
      if (config.mode === "smart" && pairTiles.length === 2) {
        const iconTile = pairTiles.find((t) => t.kind === "icon");
        const labelTile = pairTiles.find((t) => t.kind === "label");
        if (iconTile && labelTile) {
          return { key: pairId, isMissed: false, tiles: [iconTile, labelTile] };
        }
      }
      return { key: pairId, isMissed: false, tiles: pairTiles };
    });
  }, [config.mode, engine.tiles]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const boardZoneRef = useRef<HTMLDivElement | null>(null);
  const [boardZoneSize, setBoardZoneSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  const handleExitToHome = useCallback(() => {
    stopSustainedMemoryVoices(0.05);
    clearFinaleTimers();
    onBackToMemoryHome();
  }, [clearFinaleTimers, onBackToMemoryHome]);

  const isPairedLabelMode = config.mode === "smart" || config.mode === "flash";
  const victoryBoardLayout = useMemo(() => {
    const pairCount = Math.max(1, rearrangedPairGroups.length);
    const availW = boardZoneSize.width;
    const availH = boardZoneSize.height;

    if (availW <= 0 || availH <= 0) {
      const defaultCols = pairCount >= 12 ? 3 : 2;
      return {
        cols: defaultCols,
        gapPx: defaultCols >= 3 ? 6 : 8,
        rowHeightPx: defaultCols >= 3 ? 48 : 58,
      };
    }

    const computeCandidate = (candidateCols: number) => {
      const rows = Math.ceil(pairCount / candidateCols);
      const gapPx = candidateCols >= 4 ? 5 : candidateCols === 3 ? 6 : 8;
      const pad = 12;
      const capsuleW = Math.max(40, (availW - pad - (candidateCols - 1) * gapPx) / candidateCols);
      const naturalH = isPairedLabelMode
        ? Math.min(72, Math.max(46, capsuleW * 0.44))
        : Math.min(78, Math.max(46, capsuleW * 0.48));
      const maxFitH = Math.floor((availH - pad - (rows - 1) * gapPx) / rows);
      return {
        cols: candidateCols,
        gapPx,
        rowHeightPx: Math.max(32, Math.floor(Math.min(naturalH, maxFitH))),
        maxFitH,
      };
    };

    if (pairCount <= 10) {
      const fit2 = computeCandidate(2);
      if (fit2.maxFitH >= 46) return fit2;
      const fit3 = computeCandidate(3);
      if (fit3.maxFitH >= 40) return fit3;
      return computeCandidate(4);
    }

    const fit3 = computeCandidate(3);
    if (fit3.maxFitH >= 40) return fit3;
    return computeCandidate(4);
  }, [boardZoneSize.height, boardZoneSize.width, isPairedLabelMode, rearrangedPairGroups.length]);

  const victoryPairCols = victoryBoardLayout.cols;
  const rowCount = Math.max(1, Math.ceil(engine.tiles.length / Math.max(1, cols)));

  // Row-by-row Memorize preview cascade ("thap-thap-thap" on open, "thap-thap" on settle)
  const [isPreviewFlipStaggering, setIsPreviewFlipStaggering] = useState<boolean>(false);
  const prevWavePeekingRef = useRef<boolean>(false);
  const cascadeClearTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const wasPeeking = prevWavePeekingRef.current;
    const nowPeeking = engine.isWavePeeking;
    prevWavePeekingRef.current = nowPeeking;

    if (cascadeClearTimerRef.current !== null) {
      window.clearTimeout(cascadeClearTimerRef.current);
      cascadeClearTimerRef.current = null;
    }

    if (!wasPeeking && nowPeeking) {
      setIsPreviewFlipStaggering(true);
      playMemoryCardCascadeFlip(soundEffects, rowCount);
    } else if (wasPeeking && !nowPeeking) {
      setIsPreviewFlipStaggering(true);
      playMemoryCardSettleCue(soundEffects);
      const settleWindowMs = Math.min(520, rowCount * 35 + 240);
      cascadeClearTimerRef.current = window.setTimeout(() => {
        cascadeClearTimerRef.current = null;
        setIsPreviewFlipStaggering(false);
      }, settleWindowMs);
    }
  }, [engine.isWavePeeking, rowCount, soundEffects]);

  useEffect(() => {
    return () => {
      if (cascadeClearTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(cascadeClearTimerRef.current);
      }
    };
  }, []);

  const applyRowCascadeDelay =
    !reducedMotion && (engine.isWavePeeking || isPreviewFlipStaggering);

  // Day-1 Web Keyboard Shortcuts: Arrow grid nav, Enter/Space flip, 1-9/0 Flash Match, P Quick Peek
  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isEditableEventTarget(e.target) || isExternalModalOpen || showHowToPlay) {
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (
        engine.isComplete &&
        finalePhase !== "beat6_spotlight" &&
        finalePhase !== "idle" &&
        (e.key === "Enter" || e.key === " " || e.key === "Escape")
      ) {
        e.preventDefault();
        skipToBeat5();
        return;
      }

      if (
        engine.isComplete &&
        !engine.isTimeUp &&
        finalePhase === "beat6_spotlight" &&
        (e.key === "Enter" || e.key === " ")
      ) {
        const targetEl = e.target as HTMLElement | null;
        if (targetEl?.closest("button")) return;
        e.preventDefault();
        handlePlayAgainSafe();
        return;
      }

      if (e.key === "?" || e.key.toLowerCase() === "h") {
        e.preventDefault();
        setShowHowToPlay((prev) => {
          const next = !prev;
          if (next) {
            setTutorialTab(config.mode);
          }
          playModalCue(next, soundEffects);
          return next;
        });
        return;
      }

      if (e.key.toLowerCase() === "m") {
        e.preventDefault();
        handleToggleHudSound();
        return;
      }

      if (engine.isComplete) return;

      if (e.key.toLowerCase() === "p") {
        e.preventDefault();
        engine.triggerQuickPeek();
        return;
      }

      // 1-9 / 0 quick tile selection in Flash Match (1..10)
      if (config.mode === "flash") {
        let slotNum: number | null = null;
        if (e.key >= "1" && e.key <= "9") slotNum = Number(e.key);
        else if (e.key === "0") slotNum = 10;
        else if (e.code?.startsWith("Numpad")) {
          const d = e.code.slice(6);
          if (d >= "1" && d <= "9") slotNum = Number(d);
          else if (d === "0") slotNum = 10;
        }
        if (slotNum !== null && slotNum <= engine.tiles.length) {
          e.preventDefault();
          const idx = slotNum - 1;
          setFocusedTileIdx(idx);
          setKeyboardNavActive(true);
          engine.selectFlashTile(idx);
          return;
        }
      }

      const totalTiles = engine.tiles.length;
      if (totalTiles === 0) return;

      if (
        e.key === "ArrowRight" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowUp"
      ) {
        e.preventDefault();
        setKeyboardNavActive(true);
        setFocusedTileIdx((prev) => {
          if (e.key === "ArrowRight") return (prev + 1) % totalTiles;
          if (e.key === "ArrowLeft") return (prev - 1 + totalTiles) % totalTiles;
          if (e.key === "ArrowDown") {
            return prev + cols < totalTiles ? prev + cols : prev % cols;
          }
          const up = prev - cols;
          if (up >= 0) return up;
          const col = prev % cols;
          const lastRowStart = Math.floor((totalTiles - 1) / cols) * cols;
          return lastRowStart + col < totalTiles
            ? lastRowStart + col
            : Math.max(0, lastRowStart - cols + col);
        });
        return;
      }

      if (e.key === "Enter" || e.key === " ") {
        const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
        if (activeTag === "BUTTON" && !keyboardNavActive) return;
        e.preventDefault();
        setKeyboardNavActive(true);
        if (config.mode === "flash") {
          engine.selectFlashTile(focusedTileIdx);
        } else {
          engine.flipCard(focusedTileIdx);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    cols,
    config.mode,
    engine,
    finalePhase,
    focusedTileIdx,
    isExternalModalOpen,
    keyboardNavActive,
    handlePlayAgainSafe,
    handleToggleHudSound,
    showHowToPlay,
    skipToBeat5,
    soundEffects,
  ]);

  // Pointer drag-snap for Flash Match chips onto top tiles
  useEffect(() => {
    if (!dragChipState || typeof window === "undefined") return;

    const findTileAtPoint = (clientX: number, clientY: number): number | null => {
      for (const idxStr of Object.keys(flashTileRefs.current)) {
        const el = flashTileRefs.current[Number(idxStr)];
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (
          clientX >= rect.left &&
          clientX <= rect.right &&
          clientY >= rect.top &&
          clientY <= rect.bottom
        ) {
          return Number(idxStr);
        }
      }
      return null;
    };

    const handleMove = (ev: PointerEvent) => {
      setDragChipState((prev) => (prev ? { ...prev, x: ev.clientX, y: ev.clientY } : null));
      const hitIdx = findTileAtPoint(ev.clientX, ev.clientY);
      setHoverDropTileIdx(hitIdx);
    };

    const handleUp = (ev: PointerEvent) => {
      const hitIdx = findTileAtPoint(ev.clientX, ev.clientY);
      const chip = dragChipState.chip;
      setDragChipState(null);
      setHoverDropTileIdx(null);
      if (hitIdx !== null) {
        engine.evaluateFlashAttempt(hitIdx, chip.uid);
      }
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleUp);
    };
  }, [dragChipState, engine]);

  const [showPlusTwoPulse, setShowPlusTwoPulse] = useState<boolean>(false);
  useEffect(() => {
    if (!engine.lastTimeBonusTick) return;
    setShowPlusTwoPulse(true);
    const id = window.setTimeout(() => setShowPlusTwoPulse(false), 750);
    return () => window.clearTimeout(id);
  }, [engine.lastTimeBonusTick]);

  const displayedTimeSec = config.timeRushEnabled
    ? engine.remainingSeconds
    : engine.elapsedSeconds;

  const waveMeta = getFlashWaveMultiplier(engine.flashWave);
  const isDenseGrid = config.mode !== "flash" && (engine.tiles.length >= 24 || config.gridSize === "6x6");
  const isLegacyThirtySixGrid = config.mode !== "flash" && engine.tiles.length === 36;

  const hudCardCls = darkMode
    ? "bg-[#1D192B] text-slate-100 shadow-[0_6px_18px_rgba(0,0,0,0.34)]"
    : "bg-white/95 text-[#241B35] shadow-[0_6px_18px_rgba(124,58,237,0.07)]";

  const renderTileFace = (item: MemoryCardItem, kind: "icon" | "label" | "flash-slot") => {
    const accentHex = darkMode ? item.hexDark : item.hexLight;

    if (kind === "label") {
      const localizedLabel = getLocalizedMemoryItemLabel(
        item.id,
        item.label,
        language
      );
      const wordFontCls = isVictoryStageActive
        ? getMemoryWordCardFontClass(localizedLabel, "capsule")
        : getMemoryWordCardFontClass(localizedLabel, "board");
      return (
        <div className="relative w-full h-full px-1 pb-[14%] flex flex-col items-center justify-center">
          <span
            className={`font-semibold max-w-full ${wordFontCls} ${isLegacyThirtySixGrid && !isVictoryStageActive ? "scale-[0.92]" : ""
              } select-none ${darkMode ? "text-slate-100" : "text-[#1E1633]"}`}
          >
            {localizedLabel}
          </span>
          <span
            aria-hidden="true"
            className="absolute bottom-[12%] left-1/2 -translate-x-1/2 w-[48%] h-[3px] rounded-full opacity-90"
            style={{ backgroundColor: accentHex }}
          />
        </div>
      );
    }

    const haloBg = getPastelHaloBackground(accentHex, 0.18);

    return (
      <div className="w-full h-full flex items-center justify-center">
        <div
          className="w-[79%] h-[79%] rounded-[22%] flex flex-col items-center justify-center"
          style={{ backgroundColor: haloBg }}
        >
          <MemoryVectorIcon
            item={item}
            darkMode={darkMode}
            className={
              config.mode === "classic" && config.showLabelsClassic
                ? "w-[70%] h-[70%]"
                : "w-[78%] h-[78%]"
            }
          />
          {config.mode === "classic" && config.showLabelsClassic && (
            <span
              className={`font-semibold leading-none truncate max-w-[90%] mt-0.5 ${isDenseGrid ? "text-[8.5px]" : "text-[9.5px]"
                }`}
              style={{ color: accentHex }}
            >
              {getLocalizedMemoryItemLabel(item.id, item.label, language)}
            </span>
          )}
        </div>
      </div>
    );
  };

  const isWinFinaleActive = Boolean(
    engine.isComplete && !engine.isTimeUp && engine.runSummary
  );
  const isTimeUpStageActive = Boolean(
    engine.isComplete &&
    engine.isTimeUp &&
    engine.runSummary &&
    (finalePhase === "beat5_dock" || finalePhase === "beat6_spotlight")
  );
  const isEndGameCanvasActive = Boolean(isVictoryStageActive || isTimeUpStageActive);
  const isCleanCanvas = Boolean(isEndGameCanvasActive);
  const isShowDissolvingPlayOverlay =
    isWinFinaleActive && finalePhase === "beat2_board" && !reducedMotion && !reviewMode;
  const showGameplayContainer =
    !isTimeUpStageActive &&
    (!isWinFinaleActive ||
      finalePhase === "idle" ||
      finalePhase === "beat1_settle" ||
      finalePhase === "beat2_board");
  const canTapToSkipFinale =
    isWinFinaleActive &&
    !reviewMode &&
    !reducedMotion &&
    (finalePhase === "beat1_settle" ||
      finalePhase === "beat2_board" ||
      finalePhase === "beat3_hero" ||
      finalePhase === "beat4_insight" ||
      finalePhase === "beat5_dock");
  const showZeroGravityCards = isVictoryStageActive && !isTimeUpStageActive && !reducedMotion;
  const finaleDisplayStandings =
    roomSubmissionState && roomSubmissionState.standings.length > 0
      ? roomSubmissionState.standings
      : roomStandings;
  const formatOrdinalRank = useCallback((rankNum: number): string => {
    const mod100 = rankNum % 100;
    if (mod100 >= 11 && mod100 <= 13) return `${rankNum}TH`;
    switch (rankNum % 10) {
      case 1: return `${rankNum}ST`;
      case 2: return `${rankNum}ND`;
      case 3: return `${rankNum}RD`;
      default: return `${rankNum}TH`;
    }
  }, []);
  const hasVictoryLeaderboard = Boolean(
    isVictoryStageActive &&
    ((activeRoom && finaleDisplayStandings.length > 0) ||
      (config.isDaily && !activeRoom))
  );
  const victoryLeaderboardRows = useMemo(() => {
    if (!engine.runSummary) return [];
    const summary = engine.runSummary;
    if (activeRoom && finaleDisplayStandings.length > 0) {
      return finaleDisplayStandings.map((row, idx) => ({
        id: row.id || `${row.name}-${idx}`,
        rank: idx + 1,
        name: row.name,
        score: row.score,
        elapsedSeconds: row.elapsedSeconds,
        completed: row.completed,
        isSelf: Boolean(row.isSelf),
      }));
    }
    if (dailyLeaderboard.length > 0) {
      return dailyLeaderboard.map((row, idx) => ({
        id: row.id || `${row.name}-${idx}`,
        rank: idx + 1,
        name: row.name,
        score: row.score,
        elapsedSeconds: row.elapsedSeconds,
        completed: true,
        isSelf: Boolean(row.isSelf),
      }));
    }
    if (!dailyLeaderboardLoading && config.isDaily) {
      return [
        {
          id: "self-local",
          rank: 1,
          name: effectivePlayerName,
          score: summary.score,
          elapsedSeconds: summary.elapsedSeconds,
          completed: true,
          isSelf: true,
        },
      ];
    }
    return [];
  }, [
    activeRoom,
    config.isDaily,
    dailyLeaderboard,
    dailyLeaderboardLoading,
    effectivePlayerName,
    engine.runSummary,
    finaleDisplayStandings,
  ]);
  const selfLeaderboardRow = useMemo(
    () => victoryLeaderboardRows.find((r) => r.isSelf) ?? null,
    [victoryLeaderboardRows]
  );
  useLayoutEffect(() => {
    if (!isVictoryStageActive || typeof window === "undefined") return;
    const stageEl = stageRef.current;
    const zoneEl = boardZoneRef.current;
    if (!stageEl || !zoneEl) return;

    const measure = () => {
      const nextW = Math.floor(zoneEl.clientWidth);
      const stageH = Math.floor(stageEl.clientHeight);
      if (nextW <= 0 || stageH <= 0) return;
      const reservedFloor = Math.min(290, Math.max(265, Math.round(stageH * 0.44)));
      const availBoardH = Math.max(150, stageH - reservedFloor);
      const maxBoardH = Math.min(availBoardH, Math.round(stageH * 0.48));
      setBoardZoneSize((prev) =>
        Math.abs(prev.width - nextW) <= 1 && Math.abs(prev.height - maxBoardH) <= 1
          ? prev
          : { width: nextW, height: maxBoardH }
      );
    };

    measure();
    if (typeof ResizeObserver !== "undefined") {
      const ro = new ResizeObserver(measure);
      ro.observe(stageEl);
      ro.observe(zoneEl);
      return () => ro.disconnect();
    }
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [isVictoryStageActive, rearrangedPairGroups.length]);

  const formatEndGameBoardLabel = (summary: MemoryRunStats): string =>
    summary.mode === "flash"
      ? t("memory_tiles_suffix", { count: summary.gridSize }).toUpperCase()
      : summary.gridSize === "6x6" && engine.tiles.length <= 24
        ? "4×6"
        : String(summary.gridSize).replace("x", "×");

  const renderEndGameStatBar = (summary: MemoryRunStats, boardSizeText: string) => (
    <div
      className={`grid grid-cols-4 divide-x rounded-2xl py-1.5 px-1 text-center ${darkMode
        ? "bg-[#1D2330] divide-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
        : "bg-white divide-slate-200/80 shadow-[0_4px_12px_rgba(124,58,237,0.06)]"
        }`}
    >
      <div className="px-1 flex flex-col items-center justify-center min-w-0">
        <span className="text-[9px] font-bold uppercase tracking-wider opacity-55 leading-none truncate max-w-full">
          {t("timeLabel")}
        </span>
        <span className="mt-1 text-xs sm:text-sm font-black tabular-nums leading-none">
          {formatTimerMMSS(summary.elapsedSeconds)}
        </span>
      </div>
      <div className="px-1 flex flex-col items-center justify-center min-w-0">
        <span className="text-[9px] font-bold uppercase tracking-wider opacity-55 leading-none truncate max-w-full">
          {t("memory_moves_label")}
        </span>
        <span className="mt-1 text-xs sm:text-sm font-black tabular-nums leading-none">
          {summary.moves}
        </span>
      </div>
      <div className="px-1 flex flex-col items-center justify-center min-w-0">
        <span className="text-[9px] font-bold uppercase tracking-wider opacity-55 leading-none truncate max-w-full">
          {t("memory_accuracy_label")}
        </span>
        <span className="mt-1 text-xs sm:text-sm font-black tabular-nums leading-none">
          {summary.accuracyPct}%
        </span>
      </div>
      <div className="px-1 flex flex-col items-center justify-center min-w-0">
        <span className="text-[9px] font-bold uppercase tracking-wider opacity-55 leading-none truncate max-w-full">
          {t("memory_board_stat_label")}
        </span>
        <span className="mt-1 text-xs sm:text-sm font-black tabular-nums leading-none truncate max-w-full">
          {boardSizeText}
        </span>
      </div>
    </div>
  );

  const activeBoardMaxWidthCls = isVictoryStageActive
    ? "max-w-[440px]"
    : config.mode === "flash" && engine.tiles.length === 10
      ? "max-w-[min(90vw,390px,44dvh)]"
      : engine.tiles.length >= 28 && !isLegacyThirtySixGrid
        ? "max-w-[min(86vw,340px,36dvh)]"
        : engine.tiles.length >= 24 && !isLegacyThirtySixGrid
          ? "max-w-[min(90vw,372px,41dvh)]"
          : engine.tiles.length === 20
            ? "max-w-[min(90vw,390px,44dvh)]"
            : "max-w-[min(92vw,440px,54dvh)]";

  return (
    <main
      id="memory-game-screen"
      onPointerDown={() => {
        if (keyboardNavActive) setKeyboardNavActive(false);
      }}
      className={`relative flex-1 min-h-0 h-full w-full flex flex-col items-center px-3 sm:px-5 ${isEndGameCanvasActive
        ? "overflow-x-hidden overflow-y-hidden pt-[calc(82px+env(safe-area-inset-top,0px))] pb-1"
        : "overflow-y-auto overscroll-y-contain pt-[calc(70px+env(safe-area-inset-top,0px))] pb-[max(14px,env(safe-area-inset-bottom,0px))]"
        } select-none transition-colors duration-500 ${isCleanCanvas
          ? darkMode
            ? "bg-[#161B24] text-slate-100"
            : "bg-[#F6F7FB] text-[#241B35]"
          : darkMode
            ? "bg-[#13111C] text-slate-100"
            : "bg-[#F7F5FC] text-[#241B35]"
        }`}
    >
      <style>{`
        @keyframes memZeroGFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes memZeroGDriftA {
          0%, 100% { transform: translate3d(0px, 0px, 0) rotate(-14deg); }
          50% { transform: translate3d(7px, -11px, 0) rotate(-9deg); }
        }
        @keyframes memZeroGDriftB {
          0%, 100% { transform: translate3d(0px, 0px, 0) rotate(12deg); }
          50% { transform: translate3d(-8px, -9px, 0) rotate(17deg); }
        }
        @keyframes memZeroGDriftC {
          0%, 100% { transform: translate3d(0px, 0px, 0) rotate(-7deg); }
          50% { transform: translate3d(5px, 10px, 0) rotate(-2deg); }
        }
        @keyframes memCrestEnter {
          from { opacity: 0; transform: translate3d(0, 14px, 0) scale(0.95); }
          to { opacity: 1; transform: translate3d(0, 0px, 0) scale(1); }
        }
        @keyframes memCrestDissolve {
          from { opacity: 1; transform: translate3d(0, 0px, 0) scale(1); }
          to { opacity: 0; transform: translate3d(0, -14px, 0) scale(1.03); }
        }
        @keyframes memCtaSheen {
          0%, 72% { transform: translateX(-140%) skewX(-18deg); opacity: 0; }
          78% { opacity: 0.35; }
          94% { transform: translateX(260%) skewX(-18deg); opacity: 0.25; }
          100% { transform: translateX(260%) skewX(-18deg); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .mem-zero-g-card, .mem-cta-sheen { animation: none !important; }
        }
      `}</style>

      {/* Zero-Gravity Floating Porcelain ? Tokens (Ambient Opacity: 0.14–0.22 Light / 0.16–0.24 Dark) */}
      {showZeroGravityCards && (
        <div
          id="memory-zero-gravity-space"
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none overflow-hidden z-[5]"
          style={{ animation: "memZeroGFadeIn 500ms ease-out forwards" }}
        >
          {[
            { pos: "top-[12%] left-[4%] w-14 h-16", scale: 0.92, anim: "memZeroGDriftA 6.4s ease-in-out infinite", op: darkMode ? 0.22 : 0.20 },
            { pos: "top-[15%] right-[5%] w-12 h-14", scale: 0.80, anim: "memZeroGDriftB 7.1s ease-in-out infinite", op: darkMode ? 0.19 : 0.17 },
            { pos: "top-[42%] left-[2%] w-11 h-14", scale: 0.76, anim: "memZeroGDriftC 6.8s ease-in-out infinite", op: darkMode ? 0.16 : 0.14 },
            { pos: "top-[44%] right-[3%] w-14 h-16", scale: 1.08, anim: "memZeroGDriftA 7.4s ease-in-out -1.8s infinite", op: darkMode ? 0.20 : 0.18 },
            { pos: "bottom-[22%] left-[7%] w-12 h-15", scale: 0.88, anim: "memZeroGDriftB 6.9s ease-in-out -1.1s infinite", op: darkMode ? 0.18 : 0.16 },
            { pos: "bottom-[16%] right-[6%] w-13 h-16", scale: 1.12, anim: "memZeroGDriftC 7.6s ease-in-out -2.2s infinite", op: darkMode ? 0.24 : 0.22 },
            { pos: "top-[28%] left-[12%] w-10 h-12", scale: 0.75, anim: "memZeroGDriftB 8.1s ease-in-out -0.6s infinite", op: darkMode ? 0.17 : 0.15 },
          ].map((slot, i) => (
            <div
              key={i}
              className={`mem-zero-g-card absolute ${slot.pos} rounded-[22%] flex items-center justify-center ${darkMode
                ? "bg-[#1E2533] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),inset_0_-2px_0_rgba(9,11,16,0.7),0_10px_24px_rgba(0,0,0,0.45)]"
                : "bg-white shadow-[inset_0_1px_0_rgba(255,255,255,0.85),inset_0_-2px_0_rgba(203,213,225,0.65),0_10px_24px_rgba(124,58,237,0.1)]"
                }`}
              style={{
                opacity: slot.op,
                transform: `scale(${slot.scale})`,
                animation: slot.anim,
                animationPlayState: isPageVisible && !reducedMotion ? "running" : "paused",
              }}
            >
              <svg
                viewBox="0 0 24 24"
                className={`w-6 h-6 ${darkMode ? "text-[#C4B5FD]/70" : "text-[#6D5BD0]/60"}`}
                fill="none"
              >
                <path
                  d="M8.8 9.1a3.2 3.2 0 0 1 6.1 1.35c0 1.95-2.9 2.55-2.9 4.25"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="18.25" r="1.55" fill="currentColor" />
              </svg>
            </div>
          ))}
        </div>
      )}

      <MemoryCrystalRain
        active={finaleRain.active && !reviewMode}
        burstKey={finaleRain.burstKey}
        isDarkMode={darkMode}
        emitDurationMs={2600}
        flakeCount={finaleRain.flakeCount}
      />

      {canTapToSkipFinale && (
        <button
          id="memory-finale-skip-overlay"
          type="button"
          aria-label="Skip celebration to summary"
          onPointerDown={(e) => {
            e.stopPropagation();
            skipToBeat5();
          }}
          className="fixed inset-0 z-[10020] bg-transparent border-0 cursor-pointer"
        />
      )}

      <div
        ref={stageRef}
        className={`relative z-10 w-full max-w-[440px] flex-1 min-h-0 flex flex-col items-center ${isEndGameCanvasActive
          ? "justify-between gap-2 pt-1"
          : "justify-center gap-3 py-2"
          }`}
      >
        {showGameplayContainer && (() => {
          const isGatheringBoard =
            isWinFinaleActive && finalePhase === "beat1_settle" && !reducedMotion;
          return (
            <motion.div
              key="memory-active-gameplay-layer"
              initial={false}
              animate={
                isShowDissolvingPlayOverlay
                  ? { opacity: 0, y: -135, scale: 0.78 }
                  : isGatheringBoard
                    ? { opacity: 1, y: -8, scale: 1.02 }
                    : { opacity: 1, y: 0, scale: 1 }
              }
              transition={
                isShowDissolvingPlayOverlay
                  ? { duration: 0.38, ease: [0.22, 1, 0.36, 1] }
                  : isGatheringBoard
                    ? { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
                    : { duration: 0 }
              }
              style={{ willChange: "transform, opacity" }}
              aria-hidden={isShowDissolvingPlayOverlay || undefined}
              className={
                isShowDissolvingPlayOverlay
                  ? "w-full absolute inset-0 pointer-events-none z-10 flex flex-col items-center justify-center gap-3 py-2"
                  : "w-full flex-1 min-h-0 flex flex-col items-center justify-center gap-3 py-2"
              }
            >
              {/* Centered HUD Muscle-Memory: [ MOVES ]  [ 👥 ] [ ? ] [ 👁 ]  [ ⏱ TIMER ] */}
              <motion.div
                initial={false}
                animate={{ opacity: isGatheringBoard || isShowDissolvingPlayOverlay ? 0 : 1 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="w-full grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2"
              >
                {/* Left: MOVES */}
                <div
                  id="memory-moves-card"
                  className={`min-w-0 h-[48px] px-2.5 rounded-2xl border-0 flex flex-col items-center justify-center ${hudCardCls}`}
                >
                  <span className="text-[9.5px] leading-none font-semibold tracking-[0.10em] uppercase opacity-55">
                    {t("memory_moves_label")}
                  </span>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[16px] sm:text-[18px] leading-tight font-extrabold tabular-nums">
                      {engine.moves}
                    </span>
                    {engine.streak >= 2 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[9px] font-black leading-none ${darkMode
                          ? "bg-[#A78BFA]/25 text-[#DDD6FE]"
                          : "bg-[#EFEAFF] text-[#6D28D9]"
                          }`}
                      >
                        {engine.streak}×
                      </span>
                    )}
                  </div>
                </div>

                {/* Center Dock: [ 👥 ] [ ? ] [ 🔊 / 🔇 ] */}
                <div
                  id="memory-action-bar"
                  className={`h-[48px] px-1.5 rounded-2xl border-0 flex items-center gap-0.5 sm:gap-1 ${hudCardCls}`}
                >
                  <button
                    id="memory-hud-multiplayer-btn"
                    type="button"
                    aria-label={engine.isComplete ? (activeRoom ? "Room Standings" : "Run Summary") : "Multiplayer"}
                    title={engine.isComplete ? (activeRoom ? "Room Standings" : "Run Summary") : "Multiplayer"}
                    onClick={() => {
                      if (engine.isComplete) {
                        if (finalePhase !== "beat6_spotlight") {
                          skipToBeat5();
                          return;
                        }
                        if (activeRoom && onOpenRoomStandings && finaleDisplayStandings.length > 0) {
                          onOpenRoomStandings(
                            activeRoom.roomCode,
                            activeRoom.mode,
                            activeRoom.gridSize,
                            finaleDisplayStandings
                          );
                          return;
                        }
                      }
                      onOpenMultiplayer?.();
                    }}
                    className={`relative w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-0 flex items-center justify-center cursor-pointer transition-all active:scale-90 ${darkMode
                      ? "text-slate-200 hover:bg-white/10"
                      : "text-[#4C3D6B] hover:bg-[#EFEAFF]"
                      }`}
                  >
                    <span className="relative flex items-center justify-center w-4 h-4">
                      <Users
                        className={`w-4 h-4 transition-all duration-300 ease-out ${engine.isComplete
                          ? "opacity-0 scale-50 -rotate-12"
                          : "opacity-100 scale-100 rotate-0"
                          }`}
                      />
                      <Trophy
                        className={`w-4 h-4 absolute inset-0 transition-all duration-300 ease-out ${darkMode ? "text-[#A78BFA]" : "text-[#7C3AED]"} ${engine.isComplete
                          ? "opacity-100 scale-100 rotate-0"
                          : "opacity-0 scale-50 rotate-12 pointer-events-none"
                          }`}
                      />
                    </span>
                    {hasPendingMemoryRoom && !engine.isComplete && (
                      <span
                        id="memory-hud-multiplayer-pending-dot"
                        aria-hidden="true"
                        className="absolute top-1 right-1 translate-x-0.5 -translate-y-0.5 inline-flex h-2 w-2 items-center justify-center"
                      >
                        <span
                          className={`absolute inset-0 rounded-full animate-ping motion-reduce:animate-none ${darkMode ? "bg-[#A78BFA]/55" : "bg-[#7C3AED]/55"
                            }`}
                        />
                        <span
                          className={`relative h-1.5 w-1.5 rounded-full ${darkMode ? "bg-[#A78BFA]" : "bg-[#7C3AED]"
                            }`}
                        />
                      </span>
                    )}
                  </button>

                  <button
                    id="memory-hud-help-btn"
                    type="button"
                    aria-label={t("memory_how_to_play")}
                    title={t("memory_how_to_play")}
                    onClick={() => {
                      setTutorialTab(config.mode);
                      playModalCue(true, soundEffects);
                      setShowHowToPlay(true);
                    }}
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-0 flex items-center justify-center cursor-pointer transition-all active:scale-90 ${darkMode
                      ? "text-slate-200 hover:bg-white/10"
                      : "text-[#4C3D6B] hover:bg-[#EFEAFF]"
                      }`}
                  >
                    <HelpCircle className="w-4 h-4" />
                  </button>

                  <button
                    id="memory-hud-sound-btn"
                    type="button"
                    aria-label={`${t("memory_mute_toggle_label")} · ${t("soundEffects")} (${soundEffects ? "On" : "Off"})`}
                    title={`${t("memory_mute_toggle_label")} · ${t("soundEffects")} (${soundEffects ? "On" : "Off"})`}
                    onClick={handleToggleHudSound}
                    className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl border-0 flex items-center justify-center cursor-pointer transition-all active:scale-90 ${soundEffects
                      ? darkMode
                        ? "text-slate-200 hover:bg-white/10"
                        : "text-[#4C3D6B] hover:bg-[#EFEAFF]"
                      : darkMode
                        ? "text-slate-400/75 hover:bg-white/10"
                        : "text-[#7C3AED]/55 hover:bg-[#EFEAFF]"
                      }`}
                  >
                    {soundEffects ? (
                      <Volume2 className="w-4 h-4" />
                    ) : (
                      <VolumeX className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Right: TIMER */}
                <div
                  id="memory-timer-card"
                  className={`relative min-w-0 h-[48px] px-2.5 rounded-2xl border-0 flex flex-col items-center justify-center transition-all duration-300 ${config.timeRushEnabled && displayedTimeSec <= 10 && !engine.isComplete
                    ? darkMode
                      ? "bg-rose-950/75 text-rose-200 ring-2 ring-rose-400/50"
                      : "bg-rose-100 text-rose-800 ring-2 ring-rose-400/60"
                    : hudNewBestHighlight
                      ? darkMode
                        ? "bg-[#262040] text-[#FDE68A] ring-1 ring-[#A78BFA]/60 shadow-[0_0_20px_rgba(167,139,250,0.32)]"
                        : "bg-[#F3EEFF] text-[#5B21B6] ring-1 ring-[#7C3AED]/45 shadow-[0_0_18px_rgba(124,58,237,0.20)]"
                      : hudCardCls
                    }`}
                >
                  <span className="text-[9.5px] leading-none font-semibold tracking-[0.10em] uppercase opacity-55">
                    {config.timeRushEnabled ? t("memory_rush_short") : t("memory_timer_label")}
                  </span>
                  <span className="mt-0.5 text-[16px] sm:text-[18px] leading-tight font-extrabold tabular-nums">
                    {formatTimerMMSS(displayedTimeSec)}
                  </span>
                  {showPlusTwoPulse && (
                    <span
                      className={`pointer-events-none absolute -top-2.5 right-1 px-1.5 py-0.5 rounded-full text-[10px] font-black shadow-sm ${darkMode ? "bg-emerald-400 text-slate-950" : "bg-emerald-500 text-white"
                        }`}
                    >
                      +2s
                    </span>
                  )}
                </div>
              </motion.div>

              {/* Status / Wave Strip */}
              <motion.div
                initial={false}
                animate={{ opacity: isGatheringBoard || isShowDissolvingPlayOverlay ? 0 : 1 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className="w-full flex items-center justify-between gap-2 px-1 min-h-[28px]"
              >
                <div className="flex items-center gap-2">
                  {engine.isWavePeeking ? (
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${darkMode ? "bg-[#A78BFA]/20 text-[#DDD6FE]" : "bg-[#EFEAFF] text-[#6D28D9]"
                        }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {t("memory_memorize_positions")}
                    </span>
                  ) : engine.isQuickPeeking ? (
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold ${darkMode ? "bg-amber-500/20 text-amber-200" : "bg-amber-100 text-amber-800"
                        }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {t("memory_quick_peek_active")}
                    </span>
                  ) : (
                    <span
                      className={`text-xs font-semibold tabular-nums inline-flex items-center gap-1.5 flex-wrap ${darkMode ? "text-slate-400" : "text-[#6B5B8A]"
                        }`}
                    >
                      <span>
                        {config.mode === "flash"
                          ? t("memory_correct_of_total", {
                            correct: engine.flashCorrectCount,
                            total: engine.flashTotalCount,
                          })
                          : t("memory_pairs_count", { count: `${engine.matchedPairs}/${engine.totalPairs}` })}
                      </span>
                      {config.mode === "flash" && engine.flashMissedCount > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${darkMode ? "bg-rose-500/20 text-rose-300" : "bg-rose-100 text-rose-700"
                            }`}
                        >
                          {engine.flashMissedCount} {t("memory_flash_missed")}
                        </span>
                      )}
                      <span aria-hidden="true">·</span>
                      <strong
                        className={`px-2 py-0.5 rounded-full transition-all duration-300 ${hudNewBestHighlight
                          ? darkMode
                            ? "bg-[#A78BFA]/20 text-[#FDE68A] ring-1 ring-amber-300/50 shadow-[0_0_16px_rgba(167,139,250,0.35)]"
                            : "bg-[#EDE9FE]/95 text-[#5B21B6] ring-1 ring-[#7C3AED]/40 shadow-[0_0_14px_rgba(124,58,237,0.22)]"
                          : darkMode
                            ? "text-[#C4B5FD]"
                            : "text-[#6D28D9]"
                          }`}
                      >
                        {t("memory_score_colon", { score: engine.score.toLocaleString() })}
                      </strong>
                    </span>
                  )}
                </div>

                {config.mode === "flash" && (
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${darkMode ? "bg-[#252038] text-[#DDD6FE]" : "bg-[#EFEAFF] text-[#5B21B6]"
                        }`}
                    >
                      {t("memory_wave_status", { wave: engine.flashWave, factor: waveMeta.factorLabel, pct: waveMeta.pctLabel })}
                    </span>
                  </div>
                )}
              </motion.div>

              {/* Active Play Card Grid + Board-Edge Translucent Mid-Game "NEW BEST!" Glass Pill */}
              <div className={`relative w-full ${activeBoardMaxWidthCls} mx-auto shrink-0`}>
                {showMidGameNewBestBanner && !engine.isComplete && (
                  <motion.div
                    id="memory-midgame-new-best-banner"
                    aria-live="polite"
                    initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.92 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: reducedMotion ? 0.1 : 0.26, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 -top-4 sm:-top-5 z-30"
                  >
                    <div
                      className={`backdrop-blur-md px-3.5 py-1 rounded-full inline-flex items-center gap-1.5 text-[10.5px] font-black uppercase tracking-[0.14em] ${darkMode
                        ? "bg-[#241D3D]/80 text-[#FDE68A] border border-[#A78BFA]/45 shadow-[0_8px_24px_rgba(124,58,237,0.28)]"
                        : "bg-white/80 text-[#5B21B6] border border-[#7C3AED]/30 shadow-[0_8px_20px_rgba(124,58,237,0.16)]"
                        }`}
                    >
                      <Award className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                      <span>{t("memory_new_best")}</span>
                    </div>
                  </motion.div>
                )}
                <section
                  aria-label="Memory Sync Board"
                  className={`relative w-full p-2.5 sm:p-3.5 rounded-3xl border-0 ${darkMode
                    ? "bg-[#1B1728] shadow-[0_14px_34px_rgba(0,0,0,0.42)]"
                    : "bg-[#EDE8FA]/90 shadow-[0_14px_34px_rgba(124,58,237,0.08)]"
                    }`}
                >
                  <div
                    className="w-full grid gap-2 sm:gap-2.5"
                    style={{
                      gridTemplateColumns:
                        config.mode === "flash" && engine.tiles.length === 10
                          ? "repeat(8, minmax(0, 1fr))"
                          : `repeat(${cols}, minmax(0, 1fr))`,
                    }}
                  >
                    {engine.tiles.map((tile, idx) => {
                      const isFlashTenGrid = config.mode === "flash" && engine.tiles.length === 10;
                      const isSelectedClassic =
                        config.mode !== "flash" && engine.selectedTileIndices.includes(idx);
                      const isSelectedFlash =
                        config.mode === "flash" && engine.selectedFlashTileIdx === idx;
                      const isMissedCard = config.mode === "flash" && Boolean(tile.isMissed);
                      const isFlashWrongTap =
                        config.mode === "flash" && engine.mismatchFlashPair?.tileIndex === idx;
                      const isMismatch =
                        (config.mode !== "flash" && engine.mismatchIndices.includes(idx)) ||
                        isFlashWrongTap;
                      const isDropHovered =
                        hoverDropTileIdx === idx && !tile.isMatched && !isMissedCard;

                      const isShown =
                        tile.isFaceUp ||
                        tile.isMatched ||
                        isMissedCard ||
                        ((engine.isWavePeeking || engine.isQuickPeeking) &&
                          !tile.isMatched &&
                          !isMissedCard);

                      const isFocused = keyboardNavActive && focusedTileIdx === idx;
                      const tileRowIdx = Math.floor(idx / Math.max(1, cols));

                      return (
                        <button
                          key={tile.uid}
                          ref={(el) => {
                            flashTileRefs.current[idx] = el;
                          }}
                          id={`memory-tile-${idx}`}
                          type="button"
                          aria-label={
                            config.mode === "flash"
                              ? `Tile ${tile.slotNumber}`
                              : `Memory card ${idx + 1}`
                          }
                          disabled={
                            tile.isMatched ||
                            isMissedCard ||
                            engine.isWavePeeking ||
                            engine.isQuickPeeking
                          }
                          onPointerDown={(e) => {
                            if (e.pointerType === "mouse" && e.button !== 0) return;
                            if (keyboardNavActive) setKeyboardNavActive(false);
                            if (
                              tile.isMatched ||
                              isMissedCard ||
                              engine.isWavePeeking ||
                              engine.isQuickPeeking
                            )
                              return;
                            pointerFlippedRef.current = { idx, at: Date.now() };
                            setFocusedTileIdx(idx);
                            if (config.mode === "flash") {
                              engine.selectFlashTile(idx);
                            } else {
                              engine.flipCard(idx);
                            }
                          }}
                          onClick={() => {
                            if (
                              tile.isMatched ||
                              isMissedCard ||
                              engine.isWavePeeking ||
                              engine.isQuickPeeking
                            ) {
                              pointerFlippedRef.current = null;
                              return;
                            }
                            const recent = pointerFlippedRef.current;
                            if (recent && recent.idx === idx && Date.now() - recent.at < 450) {
                              pointerFlippedRef.current = null;
                              return;
                            }
                            setFocusedTileIdx(idx);
                            if (config.mode === "flash") {
                              engine.selectFlashTile(idx);
                            } else {
                              engine.flipCard(idx);
                            }
                          }}
                          style={{
                            perspective: "900px",
                            ...(isFlashTenGrid
                              ? { gridColumn: idx === 8 ? "3 / span 2" : "span 2 / span 2" }
                              : {}),
                          }}
                          className={`relative w-full aspect-square bg-transparent border-0 p-0 cursor-pointer disabled:cursor-default focus:outline-none ${isFocused
                            ? darkMode
                              ? "ring-2 ring-[#A78BFA] rounded-[24%]"
                              : "ring-2 ring-[#7C3AED] rounded-[24%]"
                            : ""
                            }`}
                        >
                          <motion.div
                            className="w-full h-full relative"
                            animate={
                              isFlashWrongTap && !reducedMotion
                                ? { x: [0, -6, 6, -4, 4, 0] }
                                : { x: 0 }
                            }
                            transition={{ duration: 0.32, ease: "easeInOut" }}
                          >
                            <div
                              className="w-full h-full relative"
                              style={{
                                transformStyle: "preserve-3d",
                                transition: "transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1)",
                                transitionDelay: applyRowCascadeDelay ? `${tileRowIdx * 35}ms` : "0ms",
                                transform: isShown
                                  ? `rotateY(180deg) scale(${isSelectedClassic || isSelectedFlash ? 1.04 : 1})`
                                  : `rotateY(0deg) scale(${isSelectedFlash || isDropHovered ? 1.04 : 1})`,
                              }}
                            >
                              {/* Back Face */}
                              <div
                                style={{ backfaceVisibility: "hidden" }}
                                className={`absolute inset-0 rounded-[24%] flex flex-col items-center justify-center transition-colors duration-150 ${isFlashWrongTap
                                  ? darkMode
                                    ? "bg-[#3A1E2A] ring-2 ring-rose-400/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_6px_16px_rgba(244,63,94,0.28)]"
                                    : "bg-rose-50 border border-rose-300 ring-2 ring-rose-500/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_6px_16px_rgba(244,63,94,0.2)]"
                                  : isDropHovered || isSelectedFlash
                                    ? darkMode
                                      ? "bg-[#31284F] ring-2 ring-[#A78BFA] shadow-[inset_0_1px_0_rgba(255,255,255,0.26),inset_0_-2px_0_rgba(91,33,182,0.55),0_8px_18px_rgba(167,139,250,0.28)]"
                                      : "bg-[#EDE9FE] border border-[#C4B5FD] ring-2 ring-[#7C3AED] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-2px_0_rgba(167,139,250,0.55),0_8px_18px_rgba(124,58,237,0.2)]"
                                    : darkMode
                                      ? "bg-gradient-to-b from-[#28223E] to-[#1E1932] hover:from-[#30284A] hover:to-[#241E3B] shadow-[inset_0_1px_0_rgba(255,255,255,0.24),inset_0_-2px_0_rgba(12,9,22,0.72),0_5px_14px_rgba(0,0,0,0.42)]"
                                      : "bg-gradient-to-b from-white to-[#F3F0FF] border border-[#DDD6FE] hover:to-[#EDE9FE] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-2px_0_rgba(221,214,254,0.72),0_5px_14px_rgba(124,58,237,0.09)]"
                                  }`}
                              >
                                {isFlashWrongTap && (
                                  <span
                                    aria-hidden="true"
                                    className={`absolute top-1.5 right-1.5 w-4 h-4 rounded-full flex items-center justify-center ${darkMode ? "bg-rose-500 text-white" : "bg-rose-500 text-white"
                                      }`}
                                  >
                                    <X className="w-2.5 h-2.5 stroke-[3]" />
                                  </span>
                                )}
                                <svg
                                  viewBox="0 0 24 24"
                                  aria-hidden="true"
                                  className={`${config.mode === "flash"
                                    ? "w-[44%] h-[44%]"
                                    : "w-[49%] h-[49%]"
                                    } ${isFlashWrongTap
                                      ? darkMode
                                        ? "text-rose-300"
                                        : "text-rose-500"
                                      : darkMode
                                        ? "text-[#C4B5FD]"
                                        : "text-[#6D5BD0]"
                                    }`}
                                  fill="none"
                                >
                                  <path
                                    d="M8.8 9.1a3.2 3.2 0 0 1 6.1 1.35c0 1.95-2.9 2.55-2.9 4.25"
                                    stroke="currentColor"
                                    strokeWidth="2.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                  <circle cx="12" cy="18.25" r="1.55" fill="currentColor" />
                                </svg>
                                {config.mode === "flash" && tile.slotNumber !== undefined && (
                                  <span
                                    className={`mt-0.5 text-[11px] sm:text-xs font-black tabular-nums ${isFlashWrongTap
                                      ? darkMode
                                        ? "text-rose-300"
                                        : "text-rose-600"
                                      : darkMode
                                        ? "text-[#C4B5FD]"
                                        : "text-[#6D28D9]"
                                      }`}
                                  >
                                    {tile.slotNumber}
                                  </span>
                                )}
                              </div>

                              {/* Front Face */}
                              <div
                                style={{
                                  backfaceVisibility: "hidden",
                                  transform: "rotateY(180deg)",
                                }}
                                className={`absolute inset-0 rounded-[24%] flex items-center justify-center transition-colors duration-150 ${tile.isMatched
                                  ? darkMode
                                    ? "bg-[#182928] ring-2 ring-emerald-400/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.26),inset_0_-2px_0_rgba(6,78,59,0.72),0_4px_14px_rgba(16,185,129,0.16)]"
                                    : "bg-emerald-50/95 ring-2 ring-emerald-400/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.26),inset_0_-2px_0_rgba(167,243,208,0.85),0_4px_14px_rgba(16,185,129,0.12)]"
                                  : isMissedCard
                                    ? darkMode
                                      ? "bg-[#2C1B24]/85 ring-2 ring-rose-400/45 opacity-80 shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                                      : "bg-rose-50/85 ring-2 ring-rose-400/50 opacity-80 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]"
                                    : isMismatch
                                      ? darkMode
                                        ? "bg-[#3A1E2A] ring-2 ring-rose-400/70 shadow-[inset_0_1px_0_rgba(255,255,255,0.26),inset_0_-2px_0_rgba(136,19,55,0.75)]"
                                        : "bg-rose-50 ring-2 ring-rose-400/75 shadow-[inset_0_1px_0_rgba(255,255,255,0.26),inset_0_-2px_0_rgba(254,205,211,0.85)]"
                                      : darkMode
                                        ? "bg-[#1E2533] shadow-[inset_0_1px_0_rgba(255,255,255,0.26),inset_0_-2px_0_rgba(11,15,23,0.72),0_6px_16px_rgba(0,0,0,0.42)]"
                                        : "bg-white shadow-[inset_0_1px_0_rgba(255,255,255,0.26),inset_0_-2px_0_rgba(216,221,232,0.8),0_6px_16px_rgba(124,58,237,0.1)]"
                                  }`}
                              >
                                {isMissedCard && (
                                  <span
                                    aria-hidden="true"
                                    className={`absolute top-1.5 right-1.5 w-4 h-4 rounded-full flex items-center justify-center ${darkMode ? "bg-rose-500/80 text-white" : "bg-rose-500 text-white"
                                      }`}
                                  >
                                    <X className="w-2.5 h-2.5 stroke-[3]" />
                                  </span>
                                )}
                                {renderTileFace(tile.item, tile.kind)}
                              </div>
                            </div>
                          </motion.div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              </div>

              {/* Flash Match Bottom Draggable & Tappable Pastel Word Chips */}
              {config.mode === "flash" && (
                <motion.section
                  aria-label="Flash Match Word Chips"
                  initial={false}
                  animate={{ opacity: isGatheringBoard || isShowDissolvingPlayOverlay ? 0 : 1 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  className={`w-full p-3 rounded-3xl border-0 flex flex-wrap items-center justify-center gap-2 ${darkMode
                    ? "bg-[#1B1728] shadow-[0_8px_24px_rgba(0,0,0,0.34)]"
                    : "bg-white/95 shadow-[0_8px_24px_rgba(124,58,237,0.06)]"
                    }`}
                >
                  {engine.chips.map((chip) => {
                    const isSelected = engine.selectedFlashChipId === chip.uid;
                    return (
                      <button
                        key={chip.uid}
                        id={`memory-flash-chip-${chip.pairId}`}
                        type="button"
                        disabled={chip.isMatched || chip.isMissed}
                        onClick={() => engine.selectFlashChip(chip.uid)}
                        onPointerDown={(ev) => {
                          if (chip.isMatched || chip.isMissed || engine.isComplete || engine.isWavePeeking) return;
                          if (ev.pointerType === "mouse" && ev.button !== 0) return;
                          setDragChipState({ chip, x: ev.clientX, y: ev.clientY });
                        }}
                        style={{ touchAction: "none" }}
                        className={`px-3 py-2 rounded-2xl border-0 text-xs font-extrabold transition-all select-none inline-flex items-center gap-1 ${chip.isMatched
                          ? darkMode
                            ? "bg-emerald-500/15 text-emerald-300/60 line-through opacity-50 cursor-default"
                            : "bg-emerald-100/70 text-emerald-800/60 line-through opacity-55 cursor-default"
                          : chip.isMissed
                            ? darkMode
                              ? "bg-rose-500/15 text-rose-300/70 line-through opacity-65 cursor-default"
                              : "bg-rose-100/80 text-rose-700/75 line-through opacity-70 cursor-default"
                            : isSelected
                              ? darkMode
                                ? "bg-[#A78BFA] text-[#13111C] scale-[1.04] shadow-[0_6px_16px_rgba(167,139,250,0.32)] cursor-pointer"
                                : "bg-[#7C3AED] text-white scale-[1.04] shadow-[0_6px_16px_rgba(124,58,237,0.28)] cursor-pointer"
                              : darkMode
                                ? "bg-[#2A233F] text-[#DDD6FE] hover:bg-[#332B4C] cursor-grab active:cursor-grabbing"
                                : "bg-[#EFEAFF] text-[#5B21B6] hover:bg-[#E5DCFE] cursor-grab active:cursor-grabbing"
                          }`}
                      >
                        <span className="whitespace-nowrap">
                          {getLocalizedMemoryItemLabel(chip.item.id, chip.item.label, language)}
                        </span>
                        {chip.isMissed && <X className="w-3 h-3 shrink-0 stroke-[3]" />}
                      </button>
                    );
                  })}
                </motion.section>
              )}

              {/* Bottom-Thumb 👁 Peek Action Pill (Natural thumb reach below Board / Chips) */}
              {((config.mode === "flash" && !engine.isComplete) ||
                (config.mode !== "flash" && config.wavePeekEnabled && !isRankedCompetitiveMode && !engine.isComplete)) && (() => {
                  const isFlashMode = config.mode === "flash";
                  const remainingPeekCount = isFlashMode
                    ? Math.max(0, 3 - engine.flashWave)
                    : engine.quickPeekUsed
                      ? 0
                      : 1;
                  const canPeekNow = isFlashMode
                    ? engine.canTriggerNextFlashWave
                    : engine.canUseQuickPeek;
                  return (
                    <motion.div
                      initial={false}
                      animate={{ opacity: isGatheringBoard || isShowDissolvingPlayOverlay ? 0 : 1 }}
                      transition={{ duration: 0.2, ease: "easeOut" }}
                      className="w-full flex items-center justify-center pt-0.5 shrink-0"
                    >
                      <button
                        id="memory-bottom-peek-btn"
                        type="button"
                        disabled={!canPeekNow}
                        onClick={isFlashMode ? engine.triggerNextFlashWave : engine.triggerQuickPeek}
                        className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full border-0 text-xs font-extrabold transition-all ${canPeekNow
                          ? darkMode
                            ? "bg-gradient-to-r from-[#5B35D5] to-[#7C3AED] hover:from-[#6741E3] hover:to-[#8B5CF6] text-white ring-1 ring-[#C4B5FD]/70 shadow-[0_8px_24px_rgba(124,58,237,0.38)] cursor-pointer active:scale-95"
                            : "bg-gradient-to-r from-[#EDE9FE] to-[#DDD6FE] hover:from-[#E4DCFF] hover:to-[#D3C4FF] text-[#4C1D95] ring-1 ring-[#7C3AED]/55 shadow-[0_8px_20px_rgba(124,58,237,0.18)] cursor-pointer active:scale-95"
                          : darkMode
                            ? "bg-[#1B1728] text-slate-500 opacity-45 cursor-not-allowed"
                            : "bg-[#EFEAFF]/70 text-[#8D7EAD] opacity-45 cursor-not-allowed"
                          }`}
                      >
                        <Eye className="w-3.5 h-3.5 shrink-0" />
                        <span>{t("memory_peek_btn")}</span>
                        <span className="opacity-50">·</span>
                        <span className="tabular-nums">
                          {t("memory_peek_left", { count: remainingPeekCount })}
                        </span>
                      </button>
                    </motion.div>
                  );
                })()}
            </motion.div>
          );
        })()}

        {/* Zone 1 — Top-Anchored Full-Width Pair-Safe Adaptive Victory Board */}
        {isVictoryStageActive && (
          <div
            ref={boardZoneRef}
            className="relative z-20 shrink-0 w-full mt-1 sm:mt-2 flex items-center justify-center"
          >
            <motion.div
              key="victory-board"
              data-endgame-zone="board"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 34, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={
                reducedMotion
                  ? { duration: 0.08 }
                  : { delay: 0.05, duration: 0.38, ease: [0.22, 1, 0.36, 1] }
              }
              style={{ willChange: "transform, opacity" }}
              className={`relative w-full ${activeBoardMaxWidthCls} mx-auto shrink-0`}
            >
              <section
                aria-label="Memory Sync Victory Board"
                className={`relative w-full p-1.5 rounded-2xl border-0 ${darkMode
                  ? "bg-[#1B1728]/95 shadow-[0_14px_32px_rgba(0,0,0,0.48)]"
                  : "bg-white/95 shadow-[0_14px_32px_rgba(124,58,237,0.10)]"
                  }`}
              >
                <div
                  id="memory-victory-capsules-grid"
                  className="relative z-[1] w-full grid"
                  style={{
                    gridTemplateColumns: `repeat(${victoryBoardLayout.cols}, minmax(0, 1fr))`,
                    gap: `${victoryBoardLayout.gapPx}px`,
                    gridAutoRows: `${victoryBoardLayout.rowHeightPx}px`,
                  }}
                >
                  {rearrangedPairGroups.map((pairGroup) => {
                    const iconTile =
                      pairGroup.tiles.find((tile) => tile.kind !== "label") ?? pairGroup.tiles[0];
                    const labelTile =
                      pairGroup.tiles.find((tile) => tile.kind === "label") ?? pairGroup.tiles[1];
                    const iconAccentHex = darkMode ? iconTile.item.hexDark : iconTile.item.hexLight;
                    const iconFlushTint = getPastelHaloBackground(
                      iconAccentHex,
                      darkMode ? 0.14 : 0.11
                    );

                    return (
                      <div
                        key={pairGroup.key}
                        className={`relative h-full rounded-xl p-0 border-[1.5px] overflow-hidden ${pairGroup.isMissed
                          ? darkMode
                            ? "border-rose-400/75 bg-rose-500/[0.14]"
                            : "border-rose-400 bg-rose-50/90"
                          : darkMode
                            ? "border-[#34D399] bg-[#34D399]/[0.12]"
                            : "border-[#10B981] bg-[#10B981]/[0.07]"
                          }`}
                      >
                        {pairGroup.isMissed && (
                          <span
                            aria-label={t("memory_flash_missed")}
                            className="absolute top-1 left-1 z-10 w-3.5 h-3.5 rounded-full flex items-center justify-center bg-rose-500 text-white shadow-sm"
                          >
                            <X className="w-2.5 h-2.5 stroke-[3]" />
                          </span>
                        )}

                        {isPairedLabelMode && labelTile ? (
                          <div
                            className={`relative flex items-center h-full p-0 ${pairGroup.isMissed ? "opacity-85" : ""
                              }`}
                          >
                            <div
                              className="h-full aspect-square shrink-0 flex items-center justify-center"
                              style={{
                                backgroundColor: iconFlushTint,
                                borderRight: darkMode
                                  ? "1px solid rgba(255,255,255,0.08)"
                                  : "1px solid rgba(124,58,237,0.10)",
                              }}
                            >
                              <MemoryVectorIcon
                                item={iconTile.item}
                                darkMode={darkMode}
                                className="w-[86%] h-[86%]"
                              />
                            </div>
                            <div className="flex-1 min-w-0 px-3 flex flex-col justify-center">
                              {(() => {
                                const localizedCapLabel = getLocalizedMemoryItemLabel(
                                  labelTile.item.id,
                                  labelTile.item.label,
                                  language
                                );
                                return (
                                  <span
                                    className={`block w-full text-left select-none ${getMemoryWordCardFontClass(
                                      localizedCapLabel,
                                      "capsule"
                                    )} ${darkMode ? "text-slate-100" : "text-[#1E1633]"}`}
                                  >
                                    {localizedCapLabel}
                                  </span>
                                );
                              })()}
                              <span
                                aria-hidden="true"
                                className="mt-1.5 w-10 h-[3px] rounded-full opacity-85"
                                style={{ backgroundColor: iconAccentHex }}
                              />
                            </div>
                          </div>
                        ) : (
                          <div
                            className={`relative grid grid-cols-2 items-center h-full ${pairGroup.isMissed ? "opacity-85" : ""
                              }`}
                          >
                            {pairGroup.tiles.map((tile, halfIdx) => {
                              const tileHex = darkMode ? tile.item.hexDark : tile.item.hexLight;
                              return (
                                <div
                                  key={tile.uid}
                                  className="relative w-full h-full flex items-center justify-center overflow-hidden p-0.5"
                                  style={{
                                    backgroundColor: getPastelHaloBackground(
                                      tileHex,
                                      darkMode ? 0.14 : 0.10
                                    ),
                                    ...(halfIdx === 0
                                      ? {
                                        borderRight: darkMode
                                          ? "1px solid rgba(255,255,255,0.08)"
                                          : "1px solid rgba(124,58,237,0.10)",
                                      }
                                      : {}),
                                  }}
                                >
                                  <MemoryVectorIcon
                                    item={tile.item}
                                    darkMode={darkMode}
                                    className="w-[84%] h-[84%]"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </motion.div>
          </div>
        )}

        {/* Zone 2 + Zone 3 — Calm Zen 3-Line Hero + Sleek 4-Col Stat Bar + Slim 2-Row Back-Arrow Dock */}
        {isVictoryStageActive && engine.runSummary && (() => {
          const summary = engine.runSummary;
          const insight = computeMemoryPercentileInsight(summary);
          const preBest = preRunBestRecordRef.current;
          const preTodayBest = preRunTodayBestRef.current;
          const postVaultSnapshot = loadMemoryVault(uid);
          const dailyStreakCount = config.isDaily ? Math.max(1, postVaultSnapshot.dailyStreak || 1) : 0;

          const sizeWord = formatEndGameBoardLabel(summary);

          const heroLine1 = resolveMemoryHeroLine1({
            summary,
            insight,
            preBest,
            preTodayBest,
            isActiveRoom: Boolean(activeRoom),
            mpRank: activeRoom ? (selfLeaderboardRow?.rank ?? null) : null,
          });
          const isPoorSoloRun = insight.tier === "poor" && !activeRoom;
          const isBestOrFlawless = Boolean(
            summary.isNewBest ||
            summary.accuracyPct >= 100 ||
            (summary.mode === "flash" && (summary.flashMissedCount ?? 0) === 0)
          );
          const displayPct = isBestOrFlawless
            ? Math.max(75, Math.min(99, insight.pct))
            : Math.max(52, Math.min(99, insight.pct));
          const showPercentileSpotlight = true;

          const line1DisplayText = (() => {
            switch (heroLine1.kind) {
              case "mp_rank": {
                const rank = heroLine1.mpRank ?? 1;
                return rank <= 3
                  ? t("memory_place_headline", { rank: formatOrdinalRank(rank) })
                  : t("memory_finished_rank", { rank });
              }
              case "new_best":
                return t("memory_new_best");
              case "todays_best":
                return t("memory_todays_best");
              case "flawless":
                return summary.mode === "flash"
                  ? t("memory_perfect_badge")
                  : t("memory_flawless_badge");
              case "near_best":
                switch (heroLine1.nearKind) {
                  case "top30_sec":
                    return t("memory_off_top_30_sec", { sec: heroLine1.nearValue ?? 1 });
                  case "close_today":
                    return t("memory_close_todays_best");
                  case "near_best_sec":
                    return t("memory_near_best_sec", { sec: heroLine1.nearValue ?? 1 });
                  case "near_best_close":
                    return t("memory_near_best_close");
                  case "flash_one_off":
                  default:
                    return t("memory_flash_one_off_hook");
                }
              case "good_effort":
              default:
                return t("memory_good_effort");
            }
          })();

          const isBeat3Visible =
            finalePhase === "beat3_hero" ||
            finalePhase === "beat4_insight" ||
            finalePhase === "beat5_dock" ||
            finalePhase === "beat6_spotlight";
          const isBeat4Visible =
            finalePhase === "beat4_insight" ||
            finalePhase === "beat5_dock" ||
            finalePhase === "beat6_spotlight";
          const isBeat5Visible =
            finalePhase === "beat5_dock" || finalePhase === "beat6_spotlight";
          const isBeat6Visible = finalePhase === "beat6_spotlight";
          const beatTransitionSec = reducedMotion || reviewMode ? 0 : fastSkipActive ? 0.15 : 0.28;

          return (
            <div
              id="memory-victory-dock"
              aria-label="Memory Sync Victory Results"
              className="relative z-20 flex-1 min-h-0 w-full flex flex-col justify-between gap-2 pt-1 pb-[max(28px,calc(env(safe-area-inset-bottom)+24px))]"
            >
              {/* Zone 2 — Zen 3-Line Hero Cluster (absorbs extra vertical room cleanly) */}
              <motion.div
                data-endgame-zone="hero"
                initial={false}
                animate={
                  isBeat3Visible
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: 14 }
                }
                transition={{ duration: beatTransitionSec, ease: [0.16, 1, 0.3, 1] }}
                style={{ willChange: "transform, opacity" }}
                className={`flex-1 min-h-0 flex flex-col items-center justify-center text-center py-2 gap-1 ${isBeat3Visible ? "" : "pointer-events-none"
                  }`}
              >
                {heroLine1.showCrown && (
                  <div className="scale-[0.76] sm:scale-[0.86] -my-2">
                    <MemorySculptedGlint darkMode={darkMode} uidSuffix="dock" />
                  </div>
                )}

                {summary.isExhibition && (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${darkMode ? "bg-white/10 text-slate-300" : "bg-slate-200/80 text-slate-700"
                      }`}
                  >
                    {t("memory_practice_unranked")}
                  </span>
                )}

                {/* Line 1: Single Crisp Compliment OR Genuine Record / Percentile / Near-Best Hook */}
                <motion.div
                  data-endgame-zone="insight"
                  initial={false}
                  animate={
                    isBeat4Visible
                      ? { opacity: 1, y: 0 }
                      : { opacity: 0, y: 6 }
                  }
                  transition={{ duration: fastSkipActive ? 0.15 : 0.26, ease: [0.16, 1, 0.3, 1] }}
                  style={{ willChange: "transform, opacity" }}
                  className={`inline-flex items-center justify-center gap-1.5 text-xs sm:text-sm font-bold tracking-[0.12em] uppercase ${heroLine1.kind === "new_best" || heroLine1.kind === "todays_best" || heroLine1.kind === "mp_rank"
                    ? darkMode
                      ? "bg-clip-text text-transparent bg-gradient-to-r from-[#FDE047] via-[#DDD6FE] to-[#A78BFA]"
                      : "bg-clip-text text-transparent bg-gradient-to-r from-[#4338CA] via-[#7C3AED] to-[#D97706]"
                    : heroLine1.kind === "flawless"
                      ? darkMode
                        ? "text-[#DDD6FE]"
                        : "text-[#5B21B6]"
                      : heroLine1.kind === "near_best"
                        ? darkMode
                          ? "text-amber-300"
                          : "text-amber-700"
                        : darkMode
                          ? "text-slate-300"
                          : "text-[#4C3D6B]"
                    }`}
                >
                  <span>{line1DisplayText}</span>
                </motion.div>

                {/* Line 2 + Line 3: Large Hero Result + Thin Light Score Line */}
                <motion.div
                  initial={false}
                  animate={
                    heroScoreSettled && !reducedMotion && !reviewMode && !fastSkipActive && !isPoorSoloRun
                      ? { scale: [1, 1.06, 1] }
                      : { scale: 1 }
                  }
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col items-center gap-0.5"
                >
                  {summary.mode === "flash" ? (
                    <>
                      <p className="text-4xl sm:text-5xl font-extrabold tabular-nums tracking-tight leading-none">
                        {summary.flashCorrectCount ?? summary.matchedPairs} / {summary.flashTotalCount ?? summary.totalPairs}
                      </p>
                      <span className="text-[10px] font-black uppercase tracking-[0.16em] opacity-65 mt-0.5 leading-none">
                        {t("memory_flash_correct")}
                      </span>
                      <p className="text-xs sm:text-sm font-medium opacity-75 tabular-nums leading-tight mt-0.5">
                        {t("memory_score_thin_value", {
                          score: displayedVictoryScore.toLocaleString(),
                        })}
                      </p>
                    </>
                  ) : (
                    <>
                      <p className="text-4xl sm:text-5xl font-extrabold tabular-nums tracking-tight leading-none">
                        {displayedVictoryScore.toLocaleString()}
                      </p>
                      <span className="text-[11px] font-semibold tracking-[0.14em] uppercase opacity-65 leading-none mt-0.5">
                        {t("memory_score_label")}
                      </span>
                    </>
                  )}
                </motion.div>

                {/* Beat 6 Final Spotlight (>= 50% Faster/Better Percentile Pill) */}
                {showPercentileSpotlight && (
                  <motion.div
                    id="memory-victory-percentile-spotlight"
                    data-endgame-zone="spotlight"
                    initial={false}
                    animate={
                      isBeat6Visible
                        ? { opacity: 1, y: 0, scale: 1 }
                        : { opacity: 0, y: 8, scale: 0.92 }
                    }
                    transition={{
                      duration: reducedMotion || reviewMode ? 0 : fastSkipActive ? 0.15 : 0.34,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    style={{ willChange: "transform, opacity" }}
                    className={`mt-2 relative overflow-hidden inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-[13px] font-bold tracking-wide ${darkMode
                      ? "bg-[#26203A] text-[#EDE9FE] ring-1 ring-[#A78BFA]/30 shadow-[0_6px_18px_rgba(0,0,0,0.3)]"
                      : "bg-[#EFEAFF] text-[#4C1D95] ring-1 ring-[#7C3AED]/20 shadow-[0_4px_14px_rgba(124,58,237,0.08)]"
                      } ${isBeat6Visible ? "" : "pointer-events-none"}`}
                  >
                    {isBeat6Visible && !reducedMotion && !reviewMode && (
                      <motion.span
                        aria-hidden="true"
                        initial={{ x: "-120%", opacity: 0.45 }}
                        animate={{ x: "220%", opacity: 0 }}
                        transition={{ duration: 0.68, ease: "easeOut" }}
                        className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent -skew-x-12"
                      />
                    )}
                    {summary.mode === "flash" ? (
                      <Trophy className={`w-3.5 h-3.5 shrink-0 ${darkMode ? "text-amber-300" : "text-amber-500"}`} />
                    ) : (
                      <Zap className={`w-3.5 h-3.5 shrink-0 ${darkMode ? "text-amber-300" : "text-amber-500"}`} />
                    )}
                    <span className="relative">
                      {summary.mode === "flash"
                        ? t("memory_better_than_pct", { pct: displayPct })
                        : t("memory_faster_than_pct", { pct: displayPct })}
                    </span>
                  </motion.div>
                )}

                {dailyStreakCount >= 1 && (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${darkMode ? "bg-amber-500/20 text-amber-200" : "bg-amber-100 text-amber-900"
                      }`}
                  >
                    <Flame className="w-3 h-3 shrink-0" />
                    {t("memory_day_streak_hook", { count: dailyStreakCount })}
                  </span>
                )}

                {activeRoom &&
                  roomSubmissionState &&
                  !roomSubmissionState.savedBetterScore &&
                  roomSubmissionState.previousBestScore !== null && (
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${darkMode
                        ? "bg-white/10 text-[#DDD6FE]"
                        : "bg-[#EFEAFF] text-[#5B21B6]"
                        }`}
                    >
                      {t("memory_room_best_kept", {
                        score: roomSubmissionState.previousBestScore.toLocaleString(),
                      })}
                    </span>
                  )}
              </motion.div>

              {/* Zone 3 — Beat 5: Sleek 4-Col Stat Bar + Slim 2-Row Back-Arrow Dock */}
              <motion.div
                data-endgame-zone="dock"
                initial={false}
                animate={
                  isBeat5Visible
                    ? { opacity: 1, y: 0 }
                    : { opacity: 0, y: 18 }
                }
                transition={{ duration: fastSkipActive ? 0.15 : 0.28, ease: [0.16, 1, 0.3, 1] }}
                style={{ willChange: "transform, opacity" }}
                className={`shrink-0 w-full flex flex-col gap-[clamp(10px,1.5dvh,14px)] ${isBeat5Visible ? "" : "pointer-events-none"
                  }`}
              >
                {renderEndGameStatBar(summary, sizeWord)}

                {/* Row 1: Primary PLAY AGAIN (Solo/Daily) or NEW ROOM (Multiplayer) CTA */}
                {activeRoom ? (
                  <button
                    id="memory-victory-new-room-btn"
                    type="button"
                    onClick={() => (onCreateNewMultiplayerRoom ? onCreateNewMultiplayerRoom() : onOpenMultiplayer?.())}
                    className={`relative overflow-hidden w-full h-11 sm:h-12 px-5 rounded-2xl border-0 font-black text-xs sm:text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] ${darkMode
                      ? "bg-[#A78BFA] text-[#13111C] hover:bg-[#B8A2FF] shadow-[0_8px_22px_rgba(167,139,250,0.3)]"
                      : "bg-[#7C3AED] text-white hover:bg-[#6D28D9] shadow-[0_8px_22px_rgba(124,58,237,0.28)]"
                      }`}
                  >
                    {isBeat5Visible && !reducedMotion && !isPoorSoloRun && (
                      <span
                        aria-hidden="true"
                        className="mem-cta-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                        style={{
                          animation: "memCtaSheen 4.5s ease-in-out infinite",
                          animationPlayState: isPageVisible ? "running" : "paused",
                        }}
                      />
                    )}
                    <Users className="relative w-4 h-4" />
                    <span className="relative">{t("memory_new_room")}</span>
                  </button>
                ) : (
                  <button
                    id="memory-victory-play-again-btn"
                    type="button"
                    onClick={handlePlayAgainSafe}
                    className={`relative overflow-hidden w-full h-11 sm:h-12 px-5 rounded-2xl border-0 font-black text-xs sm:text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] ${darkMode
                      ? "bg-[#A78BFA] text-[#13111C] hover:bg-[#B8A2FF] shadow-[0_8px_22px_rgba(167,139,250,0.3)]"
                      : "bg-[#7C3AED] text-white hover:bg-[#6D28D9] shadow-[0_8px_22px_rgba(124,58,237,0.28)]"
                      }`}
                  >
                    {isBeat5Visible && !reducedMotion && !isPoorSoloRun && (
                      <span
                        aria-hidden="true"
                        className="mem-cta-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                        style={{
                          animation: "memCtaSheen 4.5s ease-in-out infinite",
                          animationPlayState: isPageVisible ? "running" : "paused",
                        }}
                      />
                    )}
                    <RotateCcw className="relative w-4 h-4" />
                    <span className="relative">{t("memory_play_again")}</span>
                  </button>
                )}

                {/* Row 2: Slim 2-Row Action Dock with ← Back Arrow */}
                <div className="flex items-center gap-2 shrink-0 w-full">
                  {hasVictoryLeaderboard ? (
                    <>
                      <button
                        id="memory-victory-home-btn"
                        type="button"
                        aria-label={t("mo_home")}
                        onClick={handleExitToHome}
                        className={`w-12 h-12 shrink-0 rounded-2xl border-0 inline-flex items-center justify-center cursor-pointer transition-all active:scale-[0.96] ${darkMode
                          ? "bg-[#252C3F] text-slate-200 hover:bg-[#2E364D]"
                          : "bg-[#EFEAFF] text-[#5B21B6] hover:bg-[#E6DDFE]"
                          }`}
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        id="memory-victory-view-leaderboard-btn"
                        type="button"
                        onClick={() => {
                          setVisibleLeaderboardRows(10);
                          setShowVictoryLeaderboardModal(true);
                          playModalCue(true, soundEffects);
                        }}
                        className={`flex-1 min-w-0 h-12 px-3 rounded-2xl border-0 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-[0.98] ${darkMode
                          ? "bg-[#252C3F] text-[#DDD6FE] hover:bg-[#2E364D]"
                          : "bg-white text-[#5B21B6] hover:bg-[#F3EEFF] shadow-[0_4px_12px_rgba(124,58,237,0.07)]"
                          }`}
                      >
                        <Trophy className="w-4 h-4 shrink-0" />
                        <span className="truncate">{t("memory_leaderboard_short")}</span>
                      </button>
                      {activeRoom ? (
                        <button
                          id="memory-victory-play-again-btn"
                          type="button"
                          aria-label={t("memory_replay_room")}
                          title={t("memory_replay_room")}
                          onClick={handlePlayAgainSafe}
                          className={`w-12 h-12 shrink-0 rounded-2xl border-0 inline-flex items-center justify-center cursor-pointer transition-all active:scale-[0.96] ${darkMode
                            ? "bg-[#252C3F] text-[#DDD6FE] hover:bg-[#2E364D]"
                            : "bg-white text-[#5B21B6] hover:bg-[#F3EEFF] shadow-[0_4px_12px_rgba(124,58,237,0.07)]"
                            }`}
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      ) : (
                        onOpenMultiplayer && (
                          <button
                            id="memory-victory-challenge-btn"
                            type="button"
                            aria-label={t("memory_challenge_friend_btn")}
                            onClick={onOpenMultiplayer}
                            className={`w-12 h-12 shrink-0 rounded-2xl border-0 inline-flex items-center justify-center cursor-pointer transition-all active:scale-[0.96] ${darkMode
                              ? "bg-[#252C3F] text-[#DDD6FE] hover:bg-[#2E364D]"
                              : "bg-white text-[#5B21B6] hover:bg-[#F3EEFF] shadow-[0_4px_12px_rgba(124,58,237,0.07)]"
                              }`}
                          >
                            <Users className="w-4 h-4" />
                          </button>
                        )
                      )}
                    </>
                  ) : (
                    <>
                      <button
                        id="memory-victory-home-btn"
                        type="button"
                        onClick={handleExitToHome}
                        className={`px-4 h-11 shrink-0 rounded-2xl border-0 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-[0.96] ${darkMode
                          ? "bg-[#252C3F] text-slate-200 hover:bg-[#2E364D]"
                          : "bg-[#EFEAFF] text-[#5B21B6] hover:bg-[#E6DDFE]"
                          }`}
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>{t("mo_home")}</span>
                      </button>
                      {onOpenMultiplayer && (
                        <button
                          id="memory-victory-challenge-btn"
                          type="button"
                          onClick={onOpenMultiplayer}
                          className={`flex-1 min-w-0 h-11 px-4 rounded-2xl border-0 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-[0.98] ${darkMode
                            ? "bg-[#252C3F] text-[#DDD6FE] hover:bg-[#2E364D]"
                            : "bg-white text-[#5B21B6] hover:bg-[#F3EEFF] shadow-[0_4px_12px_rgba(124,58,237,0.07)]"
                            }`}
                        >
                          <Users className="w-4 h-4 shrink-0" />
                          <span className="truncate">{t("memory_challenge_friend_btn")}</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </motion.div>
            </div>
          );
        })()}

        {/* Unified Full-Canvas Time's Up End-Game View (Zero modal box, zero confetti) */}
        {isTimeUpStageActive && engine.runSummary && (() => {
          const summary = engine.runSummary;
          const timeUpModeWord = (
            summary.mode === "smart"
              ? t("memory_mode_smart")
              : summary.mode === "flash"
                ? t("memory_mode_flash")
                : t("memory_mode_classic")
          ).toUpperCase();
          const timeUpSizeWord = formatEndGameBoardLabel(summary);

          return (
            <motion.section
              id="memory-times-up-stage"
              aria-label={t("memory_time_expired")}
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0.1 : 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-20 w-full flex-1 min-h-0 flex flex-col justify-between gap-2 pt-1 pb-[max(28px,calc(env(safe-area-inset-bottom)+24px))]"
            >
              {/* Top Utility Row: Mode/Size Pills + Top-Right [×] -> Home */}
              <div className="w-full flex items-center justify-between gap-2 shrink-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${darkMode ? "bg-rose-500/20 text-rose-200" : "bg-rose-100 text-rose-800"
                      }`}
                  >
                    {t("memory_time_up_title")}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${darkMode ? "bg-[#262038] text-[#DDD6FE]" : "bg-[#EFEAFF] text-[#5B21B6]"
                      }`}
                  >
                    {timeUpModeWord} · {timeUpSizeWord}
                  </span>
                </div>
                <button
                  id="memory-summary-close-button"
                  type="button"
                  aria-label={t("mo_home")}
                  onClick={handleExitToHome}
                  className={`min-w-[44px] min-h-[44px] rounded-full border-0 flex items-center justify-center cursor-pointer transition-all active:scale-90 ${darkMode
                    ? "bg-[#252C3F]/80 text-slate-200 hover:bg-[#2E364D]"
                    : "bg-white text-[#4C3D6B] hover:bg-[#EFEAFF] shadow-sm"
                    }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Centered Progress Summary & Thin Score */}
              <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center py-[clamp(8px,2dvh,20px)] gap-1.5">
                <div
                  className={`w-12 h-12 rounded-3xl flex items-center justify-center ${darkMode ? "bg-rose-500/15 text-rose-300" : "bg-rose-100 text-rose-600"
                    }`}
                >
                  <Clock className="w-6 h-6" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                  {t("memory_time_expired")}
                </h2>
                <p className="text-sm font-bold tabular-nums opacity-75">
                  {summary.mode === "flash"
                    ? t("memory_correct_of_total", {
                      correct: summary.flashCorrectCount ?? summary.matchedPairs,
                      total: summary.flashTotalCount ?? summary.totalPairs,
                    })
                    : t("memory_pairs_count", {
                      count: `${summary.matchedPairs}/${summary.totalPairs}`,
                    })}
                </p>
                <div className="flex flex-col items-center gap-0.5 pt-1">
                  <p className="text-4xl sm:text-5xl font-extrabold tabular-nums tracking-tight leading-none">
                    {summary.score.toLocaleString()}
                  </p>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] opacity-65 leading-none mt-0.5">
                    {t("memory_score_label")}
                  </span>
                </div>
              </div>

              {/* Bottom Dock: 1-Line 4-Col Stat Strip + Slim 2-Row Back-Arrow Dock */}
              <div className="shrink-0 w-full flex flex-col gap-[clamp(10px,1.5dvh,14px)]">
                {renderEndGameStatBar(summary, timeUpSizeWord)}

                {/* Row 1: Primary TRY AGAIN */}
                <button
                  id="memory-times-up-try-again-btn"
                  type="button"
                  onClick={handlePlayAgainSafe}
                  className={`w-full h-11 sm:h-12 px-5 rounded-2xl border-0 font-black text-xs sm:text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-[0.98] ${darkMode
                    ? "bg-[#A78BFA] text-[#13111C] hover:bg-[#B8A2FF] shadow-[0_8px_22px_rgba(167,139,250,0.3)]"
                    : "bg-[#7C3AED] text-white hover:bg-[#6D28D9] shadow-[0_8px_22px_rgba(124,58,237,0.28)]"
                    }`}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t("memory_try_again")}</span>
                </button>

                {/* Row 2: Slim 2-Row Action Dock with ← Back Arrow */}
                <div className="flex items-center gap-2 w-full">
                  {activeRoom && onOpenRoomStandings ? (
                    <>
                      <button
                        id="memory-times-up-home-btn"
                        type="button"
                        aria-label={t("mo_home")}
                        onClick={handleExitToHome}
                        className={`w-11 h-11 shrink-0 rounded-2xl border-0 inline-flex items-center justify-center cursor-pointer transition-all active:scale-[0.96] ${darkMode
                          ? "bg-[#252C3F] text-slate-200 hover:bg-[#2E364D]"
                          : "bg-[#EFEAFF] text-[#5B21B6] hover:bg-[#E6DDFE]"
                          }`}
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenRoomStandings(
                            activeRoom.roomCode,
                            config.mode,
                            config.gridSize,
                            roomSubmissionState && roomSubmissionState.standings.length > 0
                              ? roomSubmissionState.standings
                              : roomStandings
                          )
                        }
                        className={`flex-1 min-w-0 h-11 px-3 rounded-2xl border-0 font-bold text-xs uppercase tracking-wider inline-flex items-center justify-center gap-1.5 cursor-pointer ${darkMode
                          ? "bg-[#252C3F] text-[#DDD6FE] hover:bg-[#2E364D]"
                          : "bg-white text-[#5B21B6] hover:bg-[#F3EEFF] shadow-[0_4px_12px_rgba(124,58,237,0.07)]"
                          }`}
                      >
                        <Trophy className="w-4 h-4 shrink-0" />
                        <span className="truncate">{t("memory_leaderboard_short")}</span>
                      </button>
                      {onOpenMultiplayer && (
                        <button
                          id="memory-times-up-challenge-btn"
                          type="button"
                          aria-label={t("memory_challenge_friend_btn")}
                          onClick={onOpenMultiplayer}
                          className={`w-11 h-11 shrink-0 rounded-2xl border-0 inline-flex items-center justify-center cursor-pointer transition-all active:scale-[0.96] ${darkMode
                            ? "bg-[#252C3F] text-[#DDD6FE] hover:bg-[#2E364D]"
                            : "bg-white text-[#5B21B6] hover:bg-[#F3EEFF] shadow-[0_4px_12px_rgba(124,58,237,0.07)]"
                            }`}
                        >
                          <Users className="w-4 h-4" />
                        </button>
                      )}
                    </>
                  ) : (
                    <>
                      <button
                        id="memory-times-up-home-btn"
                        type="button"
                        onClick={handleExitToHome}
                        className={`px-4 h-11 shrink-0 rounded-2xl border-0 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-[0.96] ${darkMode
                          ? "bg-[#252C3F] text-slate-200 hover:bg-[#2E364D]"
                          : "bg-[#EFEAFF] text-[#5B21B6] hover:bg-[#E6DDFE]"
                          }`}
                      >
                        <ArrowLeft className="w-4 h-4" />
                        <span>{t("mo_home")}</span>
                      </button>
                      {onOpenMultiplayer && (
                        <button
                          id="memory-times-up-challenge-btn"
                          type="button"
                          onClick={onOpenMultiplayer}
                          className={`flex-1 min-w-0 h-11 px-4 rounded-2xl border-0 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer transition-all active:scale-[0.98] ${darkMode
                            ? "bg-[#252C3F] text-[#DDD6FE] hover:bg-[#2E364D]"
                            : "bg-white text-[#5B21B6] hover:bg-[#F3EEFF] shadow-[0_4px_12px_rgba(124,58,237,0.07)]"
                            }`}
                        >
                          <Users className="w-4 h-4 shrink-0" />
                          <span className="truncate">{t("memory_challenge_friend_btn")}</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </motion.section>
          );
        })()}

        {/* Dragging Chip Ghost Overlay */}
        {dragChipState && (
          <div
            aria-hidden="true"
            style={{
              position: "fixed",
              left: dragChipState.x,
              top: dragChipState.y - 24,
              transform: "translate(-50%, -50%) scale(1.08)",
              zIndex: 10050,
            }}
            className={`pointer-events-none px-3.5 py-2 rounded-2xl border-0 text-xs font-black shadow-xl ${darkMode ? "bg-[#A78BFA] text-[#13111C]" : "bg-[#7C3AED] text-white"
              }`}
          >
            {getLocalizedMemoryItemLabel(
              dragChipState.chip.item.id,
              dragChipState.chip.item.label,
              language
            )}
          </div>
        )}
      </div>

      {/* Centered Interactive 3-Mode Visual How-to-Play Modal (?) */}
      <MoModal
        isOpen={showHowToPlay}
        onClose={dismissHowToPlay}
        variant="center"
        dialogRef={howToModalRef}
        ariaLabel={t("memory_how_to_play")}
        maxWidthClass="max-w-sm"
        backdropClassName="bg-black/45 backdrop-blur-[2px]"
        surfaceClassName={
          darkMode
            ? "bg-[#1C1829] text-slate-100"
            : "bg-white text-[#241B35]"
        }
        boxShadow={
          darkMode
            ? "0 18px 48px rgba(0,0,0,0.55)"
            : "0 18px 48px rgba(30,27,75,0.14)"
        }
      >
        <div
          id="memory-how-to-play"
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <p
                className={`text-[10px] font-bold uppercase tracking-widest ${darkMode ? "text-[#A78BFA]" : "text-[#7C3AED]"
                  }`}
              >
                Mo Logic · Memory Sync
              </p>
              <h2 className="text-lg font-black tracking-tight">{t("memory_how_to_play")}</h2>
            </div>
            <button
              type="button"
              aria-label="Close How to Play"
              onClick={dismissHowToPlay}
              className={`w-9 h-9 rounded-full border-0 flex items-center justify-center cursor-pointer transition-all active:scale-90 ${darkMode ? "bg-white/10 text-slate-200 hover:bg-white/15" : "bg-[#EFEAFF] text-[#5B21B6] hover:bg-[#E4DCFF]"
                }`}
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 3-Mode Segmented Tab Pill */}
          <div
            role="tablist"
            aria-label={t("memory_how_to_play")}
            className={`grid grid-cols-3 gap-1 p-1 rounded-2xl ${darkMode ? "bg-[#252038]" : "bg-[#EFEAFF]"
              }`}
          >
            {(
              [
                { id: "classic" as const, label: t("memory_mode_classic") },
                { id: "smart" as const, label: t("memory_mode_smart") },
                { id: "flash" as const, label: t("memory_mode_flash") },
              ] as const
            ).map((tab) => {
              const isActive = tutorialTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`memory-tut-tab-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    if (tutorialTab !== tab.id) {
                      playMoAirDewClick(soundEffects);
                      triggerMemoryHaptic("flip", vibrations);
                      setTutorialTab(tab.id);
                    }
                  }}
                  className={`py-2 px-1.5 rounded-xl border-0 text-[11px] font-extrabold tracking-tight truncate cursor-pointer transition-all active:scale-95 ${isActive
                    ? darkMode
                      ? "bg-[#A78BFA] text-[#13111C] shadow-sm"
                      : "bg-[#7C3AED] text-white shadow-sm"
                    : darkMode
                      ? "bg-transparent text-slate-300 hover:bg-white/5"
                      : "bg-transparent text-[#5B21B6]/80 hover:bg-white/60"
                    }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Animated Mini-Board Stage */}
          <MemoryHowToPlayVisualDemo
            mode={tutorialTab}
            darkMode={darkMode}
            isOpen={showHowToPlay}
            reducedMotion={reducedMotion}
            peekLabel={t("memory_peek_btn")}
            language={language}
          />

          {/* Concise 2-Line Rules */}
          <div className="flex flex-col gap-1.5 px-0.5 text-center">
            <p
              className={`text-[12.5px] font-bold leading-snug ${darkMode ? "text-slate-100" : "text-[#241B35]"
                }`}
            >
              {tutorialTab === "classic"
                ? t("memory_tut_classic_line1")
                : tutorialTab === "smart"
                  ? t("memory_tut_smart_line1")
                  : t("memory_tut_flash_line1")}
            </p>
            <p
              className={`text-[12px] font-medium leading-snug ${darkMode ? "text-slate-300" : "text-[#5B4D78]"
                }`}
            >
              {tutorialTab === "classic"
                ? t("memory_tut_classic_line2")
                : tutorialTab === "smart"
                  ? t("memory_tut_smart_line2")
                  : t("memory_tut_flash_line2")}
            </p>
          </div>

          <button
            id="memory-tut-got-it-btn"
            type="button"
            onClick={dismissHowToPlay}
            className={`w-full py-2.5 rounded-2xl border-0 font-bold text-xs uppercase tracking-wider cursor-pointer transition-all active:scale-[0.98] ${darkMode
              ? "bg-[#A78BFA] text-[#13111C] hover:bg-[#B49AFC]"
              : "bg-[#7C3AED] text-white hover:bg-[#6D28D9]"
              }`}
          >
            {t("memory_got_it")}
          </button>
        </div>
      </MoModal>

      {/* Centered Progressive 10-at-a-Time + Bidirectional Sticky Leaderboard Modal (Daily / Multiplayer) */}
      <MoModal
        isOpen={Boolean(isVictoryStageActive && showVictoryLeaderboardModal)}
        onClose={() => {
          setShowVictoryLeaderboardModal(false);
          playModalCue(false, soundEffects);
        }}
        variant="center"
        dialogRef={leaderboardModalRef}
        ariaLabel={activeRoom ? t("memory_room_standings") : t("memory_global_top20")}
        maxWidthClass="max-w-sm"
        backdropClassName="bg-black/45 backdrop-blur-[2px]"
        surfaceClassName={
          darkMode
            ? "bg-[#1C1829] text-slate-100"
            : "bg-white text-[#241B35]"
        }
        boxShadow={
          darkMode
            ? "0 18px 48px rgba(0,0,0,0.6)"
            : "0 18px 48px rgba(30,27,75,0.16)"
        }
      >
        {(() => {
          const slicedRows = victoryLeaderboardRows.slice(0, visibleLeaderboardRows);
          const renderedLeaderboardRows =
            selfLeaderboardRow && selfLeaderboardRow.rank > visibleLeaderboardRows
              ? [...slicedRows, selfLeaderboardRow]
              : slicedRows;

          return (
            <div className="flex-1 min-h-0 flex flex-col p-5 gap-3">
              <div className="flex items-center justify-between gap-2 shrink-0">
                <div className="min-w-0">
                  <p
                    className={`text-[10px] font-bold uppercase tracking-widest truncate ${darkMode ? "text-[#A78BFA]" : "text-[#7C3AED]"
                      }`}
                  >
                    {activeRoom
                      ? `MO LOGIC · ROOM ${activeRoom.roomCode}`
                      : `MO LOGIC · ${config.dailyDateKey || "DAILY"}`}
                  </p>
                  <h2 className="text-lg font-black tracking-tight flex items-center gap-1.5">
                    <Trophy className={`w-4 h-4 shrink-0 ${darkMode ? "text-[#A78BFA]" : "text-[#7C3AED]"}`} />
                    <span className="truncate">
                      {activeRoom ? t("memory_room_standings") : t("memory_global_top20")}
                    </span>
                  </h2>
                </div>
                <button
                  id="memory-victory-leaderboard-close-btn"
                  type="button"
                  aria-label={t("close")}
                  onClick={() => {
                    setShowVictoryLeaderboardModal(false);
                    playModalCue(false, soundEffects);
                  }}
                  className={`w-9 h-9 rounded-full border-0 flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-90 ${darkMode ? "bg-white/10 text-slate-200 hover:bg-white/15" : "bg-[#EFEAFF] text-[#5B21B6] hover:bg-[#E5DCFE]"
                    }`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {activeRoom &&
                roomSubmissionState &&
                !roomSubmissionState.savedBetterScore &&
                roomSubmissionState.previousBestScore !== null && (
                  <div className="flex justify-center shrink-0">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${darkMode
                        ? "bg-white/10 text-[#DDD6FE]"
                        : "bg-[#EFEAFF] text-[#5B21B6]"
                        }`}
                    >
                      {t("memory_room_best_kept", {
                        score: roomSubmissionState.previousBestScore.toLocaleString(),
                      })}
                    </span>
                  </div>
                )}

              <div
                id="memory-victory-leaderboard"
                onScroll={(e) => {
                  const el = e.currentTarget;
                  if (
                    el.scrollTop + el.clientHeight >= el.scrollHeight - 36 &&
                    visibleLeaderboardRows < victoryLeaderboardRows.length
                  ) {
                    setVisibleLeaderboardRows((prev) =>
                      Math.min(victoryLeaderboardRows.length, prev + 10)
                    );
                  }
                }}
                className={`relative flex-1 min-h-[160px] max-h-[54dvh] overflow-y-auto overscroll-contain rounded-2xl p-2 flex flex-col gap-1.5 ${darkMode
                  ? "bg-[#151220] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                  : "bg-[#F7F5FC] shadow-[inset_0_1px_2px_rgba(124,58,237,0.08)]"
                  }`}
              >
                {dailyLeaderboardLoading && victoryLeaderboardRows.length === 0 ? (
                  <div className="py-8 text-center text-xs font-semibold opacity-65">
                    {t("memory_loading_top20")}
                  </div>
                ) : (
                  renderedLeaderboardRows.map((row) => (
                    <div
                      key={row.id}
                      className={`px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 text-xs transition-colors ${row.isSelf
                        ? darkMode
                          ? "sticky top-0 bottom-0 z-10 bg-[#2B224B] text-[#EDE9FE] border border-[#A78BFA]/70 shadow-[0_4px_14px_rgba(0,0,0,0.42)]"
                          : "sticky top-0 bottom-0 z-10 bg-[#EDE7FE] text-[#4C1D95] border border-[#7C3AED]/60 shadow-[0_4px_14px_rgba(124,58,237,0.16)]"
                        : darkMode
                          ? "bg-[#231E35] text-slate-200"
                          : "bg-white text-[#241B35] shadow-[0_2px_6px_rgba(124,58,237,0.05)]"
                        }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-5 flex items-center justify-center shrink-0">
                          {row.rank === 1 ? (
                            <Crown className={`w-4 h-4 ${darkMode ? "text-amber-300" : "text-amber-500"}`} />
                          ) : row.rank === 2 ? (
                            <Medal className={`w-4 h-4 ${darkMode ? "text-slate-300" : "text-slate-500"}`} />
                          ) : row.rank === 3 ? (
                            <Medal className={`w-4 h-4 ${darkMode ? "text-orange-300" : "text-amber-700"}`} />
                          ) : (
                            <span className="text-[11px] font-black tabular-nums opacity-65">
                              {row.rank}
                            </span>
                          )}
                        </span>
                        <span className="font-bold truncate">
                          {row.name}
                          {row.isSelf ? ` ${t("memory_you_tag")}` : ""}
                        </span>
                      </div>
                      <span className="text-[11px] font-black tabular-nums shrink-0 opacity-90">
                        {activeRoom && !row.completed
                          ? "Playing..."
                          : `${t("memory_pts_value", { score: row.score.toLocaleString() })} · ${formatTimerMMSS(row.elapsedSeconds)}`}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })()}
      </MoModal>

    </main >
  );
};
