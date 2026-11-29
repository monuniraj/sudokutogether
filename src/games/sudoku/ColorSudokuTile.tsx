import React, { useEffect, useId, useState } from "react";
import { Check } from "lucide-react";
import { getColorSudokuSwatch } from "./colorSudokuConfig";
import "./colorSudokuAnimations.css";

// Shared lightweight page-visibility listener so offscreen idle animations pause automatically.
let globalDocHidden =
  typeof document !== "undefined" ? document.visibilityState === "hidden" : false;
const visibilityListeners = new Set<(hidden: boolean) => void>();
let visibilityAttached = false;

function ensureVisibilityListener() {
  if (visibilityAttached || typeof document === "undefined") return;
  visibilityAttached = true;
  document.addEventListener("visibilitychange", () => {
    globalDocHidden = document.visibilityState === "hidden";
    visibilityListeners.forEach((cb) => cb(globalDocHidden));
  });
}

function usePageVisibilityPaused(): boolean {
  const [paused, setPaused] = useState<boolean>(globalDocHidden);
  useEffect(() => {
    ensureVisibilityListener();
    setPaused(globalDocHidden);
    visibilityListeners.add(setPaused);
    return () => {
      visibilityListeners.delete(setPaused);
    };
  }, []);
  return paused;
}

// Plump rounded-corner 5-point Cushion-Star SVG path inside 100x100 (x: ~5.3..94.7, y: ~6.5..91.9).
export const CHUBBY_STAR_PATH =
  "M 43.7 10.8 Q 50 2.2 56.3 10.8 L 63.8 22.3 Q 67.8 28.3 74.4 30.2 L 88.3 34.7 Q 97.7 37.7 91.7 45.1 L 83.6 56.4 Q 78.7 62.9 80.8 70.7 L 81.4 84.3 Q 79.8 94.7 71.8 89.2 L 57.1 86.4 Q 50 84.1 42.9 86.4 L 28.2 89.2 Q 20.2 94.7 18.6 84.3 L 19.2 70.7 Q 21.3 62.9 16.4 56.4 L 8.3 45.1 Q 2.3 37.7 11.7 34.7 L 25.6 30.2 Q 32.2 28.3 36.2 22.3 Z";

// Chubby balanced rounded-corner Heart SVG path inside 100x100 (x: ~6..94, y: ~11..91.5).
export const CHUBBY_HEART_PATH =
  "M 50 22 C 41 6, 9 7, 6 35 C 4 58, 25 76, 44 89 Q 50 94, 56 89 C 75 76, 96 58, 94 35 C 91 7, 59 6, 50 22 Z";

export interface ColorSudokuTileProps {
  value: number;
  darkMode: boolean;
  isOriginalClue?: boolean;
  isColorHighlighted?: boolean;
  isPrimarySelected?: boolean;
  isUnitCompleted?: boolean;
  isDimmed?: boolean;
  isSelected?: boolean;
  isIdentical?: boolean;
  isMistake?: boolean;
  isConflict?: boolean;
  isAutoSolved?: boolean;
  isCompleted?: boolean;
  jellyTriggerKey?: number;
  justPlacedKey?: number;
  starPopKey?: number;
  starPopDelayMs?: number;
  victoryWaveKey?: number;
  victoryWaveDelayMs?: number;
  sizeVariant?: "board" | "keypad" | "mini";
}

/**
 * 3 Colors × 3 Shapes (Heart / Circle / Star) Color Sudoku Tile:
 * - Given clues (`isOriginalClue`): flat matte anchor shape with ZERO center dot.
 * - Player-placed & Keypad tiles: 3D soft-silicone finish WITH centered dot.
 * - Selected / matching tiles: keep their own base shape and scale noticeably (~100–104% fill) with outer ring + glow, while non-matching tiles gently dim (~0.60–0.62 opacity).
 * - Completed unit wave (`starPopKey > 0`): staggered Bounce + Shimmer/Glow wave keeping each tile's base shape.
 */
export const ColorSudokuTile: React.FC<ColorSudokuTileProps> = ({
  value,
  darkMode,
  isOriginalClue = false,
  isColorHighlighted = false,
  isPrimarySelected = false,
  isDimmed = false,
  isSelected = false,
  isIdentical = false,
  isMistake = false,
  isConflict = false,
  isAutoSolved = false,
  isCompleted = false,
  jellyTriggerKey = 0,
  justPlacedKey = 0,
  starPopKey = 0,
  starPopDelayMs = 0,
  victoryWaveKey = 0,
  victoryWaveDelayMs = 0,
  sizeVariant = "board",
}) => {
  const isPageHidden = usePageVisibilityPaused();
  const baseId = useId();
  const svgBaseFillId = `${baseId}-fill`;
  const svgGradId = `${baseId}-bevel`;
  const svgShimmerId = `${baseId}-shimmer`;
  const svgClipId = `${baseId}-clip`;

  if (value < 1 || value > 9) return null;

  const palette = getColorSudokuSwatch(value, darkMode);
  const hasError = isMistake || isConflict;
  const isTileSelected =
    isPrimarySelected || isColorHighlighted || isSelected || isIdentical;
  const isVictoryWave = victoryWaveKey > 0 && sizeVariant === "board";
  const isUnitWave = !isVictoryWave && starPopKey > 0 && sizeVariant === "board";

  // Reversed Dot Rule: Given tiles have NO center dot; Player-placed & Keypad tiles have centered dot.
  const showCenterDot =
    !isCompleted && (!isOriginalClue || sizeVariant === "keypad");

  const opacityClass = isCompleted ? "opacity-60" : "opacity-100";

  // Scale-up on selection/match (~78-82% resting -> ~100-104% selected on board; clean ~1.21x pop on keypad)
  const scaleClass =
    sizeVariant === "keypad"
      ? isTileSelected
        ? "z-10 scale-[1.21]"
        : "scale-100"
      : sizeVariant === "mini"
        ? isTileSelected
          ? "scale-[1.24]"
          : "scale-100"
        : isTileSelected
          ? "scale-[1.26]"
          : "scale-100";

  let animationStyle: string | undefined;
  if (isVictoryWave) {
    animationStyle = `colorSudokuGentleExitPulse 380ms ease-out ${victoryWaveDelayMs}ms both`;
  } else if (isPrimarySelected) {
    if (sizeVariant === "keypad") {
      const impactName =
        jellyTriggerKey % 2 === 0
          ? "colorSudokuKeypadJellyImpactA"
          : "colorSudokuKeypadJellyImpactB";
      animationStyle = `${impactName} 480ms cubic-bezier(0.22, 1, 0.36, 1) forwards, colorSudokuKeypadJellyIdle 1.8s ease-in-out 480ms infinite`;
    } else {
      const impactName =
        jellyTriggerKey % 2 === 0
          ? "colorSudokuJellyImpactA"
          : "colorSudokuJellyImpactB";
      animationStyle = `${impactName} 480ms cubic-bezier(0.22, 1, 0.36, 1) forwards, colorSudokuJellyIdle 1.8s ease-in-out 480ms infinite`;
    }
  } else if (isUnitWave) {
    animationStyle = `colorSudokuCompleteBounce 620ms cubic-bezier(0.22, 1, 0.36, 1) ${starPopDelayMs}ms both`;
  } else if (justPlacedKey > 0 && !isOriginalClue) {
    animationStyle = "colorSudokuDropBounce 180ms ease-out both";
  }

  // Render SVG path shapes (Heart, Star)
  if (palette.shape === "heart" || palette.shape === "star") {
    const svgPath =
      palette.shape === "star" ? CHUBBY_STAR_PATH : CHUBBY_HEART_PATH;
    const dotY = palette.shape === "star" ? 53 : 51;

    let filterStr = "";
    if (darkMode) {
      filterStr = isOriginalClue
        ? ""
        : "drop-shadow(0 2px 3px rgba(0, 0, 0, 0.44))";
      if (isTileSelected && palette.selectedGlow !== "none") {
        filterStr = filterStr
          ? `${filterStr} drop-shadow(0 0 6px ${palette.selectedRing})`
          : `drop-shadow(0 0 6px ${palette.selectedRing})`;
      }
    }

    const svgSizeClass =
      sizeVariant === "keypad"
        ? "w-[78%] h-[84%]"
        : sizeVariant === "mini"
          ? "w-[86%] h-[86%]"
          : "w-full h-full";

    return (
      <div
        className={`relative flex items-center justify-center select-none pointer-events-none transition-[transform,opacity] duration-150 ease-out transform-gpu ${svgSizeClass} ${scaleClass} ${opacityClass} ${
          hasError ? "color-sudoku-wrong-blink" : ""
        }`}
      >
        <div
          key={isUnitWave ? `svg-unit-${starPopKey}` : "svg-rest"}
          data-cs-animated="true"
          data-jelly-paused={isPageHidden ? "true" : undefined}
          aria-label={
            isOriginalClue
              ? `Fixed ${palette.shape} clue ${value}`
              : `Placed ${palette.shape} ${value}`
          }
          style={{
            animation: animationStyle,
            willChange:
              isPrimarySelected || isUnitWave || isVictoryWave
                ? "transform, opacity"
                : undefined,
          }}
          className="relative w-full h-full flex items-center justify-center transform-gpu"
        >
          <svg
            viewBox="-3 -3 106 106"
            shapeRendering="geometricPrecision"
            className="w-full h-full overflow-visible"
            style={filterStr ? { filter: filterStr } : undefined}
          >
            <defs>
              <linearGradient id={svgBaseFillId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={palette.gradientTop} />
                <stop offset="100%" stopColor={palette.gradientBottom} />
              </linearGradient>
              {!isOriginalClue && (
                <linearGradient id={svgGradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={palette.topSpecular} />
                  <stop offset="42%" stopColor="rgba(255,255,255,0)" />
                  <stop offset="100%" stopColor={palette.bevel} />
                </linearGradient>
              )}
              {(isUnitWave || (isTileSelected && !darkMode && !hasError)) && (
                <clipPath id={svgClipId}>
                  <path d={svgPath} />
                </clipPath>
              )}
              {isUnitWave && (
                <linearGradient
                  id={svgShimmerId}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="100%"
                >
                  <stop offset="18%" stopColor="rgba(255,255,255,0)" />
                  <stop offset="50%" stopColor="rgba(255,255,255,0.88)" />
                  <stop offset="82%" stopColor="rgba(255,255,255,0)" />
                </linearGradient>
              )}
            </defs>

            {/* Staggered outer glow halo during completed Row/Col/Box unit wave */}
            {isUnitWave && (
              <path
                d={svgPath}
                fill="none"
                stroke={darkMode ? palette.selectedRing : "#FFFFFF"}
                strokeWidth="12"
                strokeLinejoin="round"
                style={{
                  transformOrigin: "50% 50%",
                  animation: `colorSudokuWaveGlowRing 620ms ease-out ${starPopDelayMs}ms both`,
                }}
              />
            )}

            {hasError && (
              <path
                d={svgPath}
                fill="none"
                stroke="#F43F5E"
                strokeWidth="11"
                strokeLinejoin="round"
              />
            )}

            {/* Light Mode: razor-sharp SVG vector contact shadow (avoids CSS drop-shadow raster blur) */}
            {!darkMode && (!isOriginalClue || isTileSelected) && (
              <path
                d={svgPath}
                transform="translate(0, 2.2)"
                fill={
                  isTileSelected
                    ? "rgba(15, 23, 42, 0.14)"
                    : "rgba(15, 23, 42, 0.09)"
                }
                stroke="none"
                className="pointer-events-none"
              />
            )}

            {/* Base Gradient Fill */}
            <path d={svgPath} fill={`url(#${svgBaseFillId})`} stroke="none" />

            {!isOriginalClue && (
              <path
                d={svgPath}
                fill={`url(#${svgGradId})`}
                stroke="none"
                className="pointer-events-none"
              />
            )}

            {/* Light Mode: Bold crisp white inner border calibrated identically to selected Circle */}
            {isTileSelected && !darkMode && !hasError && (
              <path
                d={svgPath}
                clipPath={`url(#${svgClipId})`}
                fill="none"
                stroke="rgba(255, 255, 255, 0.96)"
                strokeWidth="13.2"
                strokeLinejoin="round"
                className="pointer-events-none"
              />
            )}

            {/* Crisp Outer Border (dark border stays outside in Light mode; identical stroke in Dark mode) */}
            <path
              d={svgPath}
              fill="none"
              stroke={
                hasError
                  ? "#F43F5E"
                  : isTileSelected
                    ? palette.selectedRing
                    : isAutoSolved && !isOriginalClue
                      ? "#5EEAD4"
                      : palette.border
              }
              strokeWidth={isTileSelected ? (darkMode ? "5.8" : "4.8") : "4.2"}
              strokeLinejoin="round"
            />

            {/* Clipped gloss shimmer sweep across completed Heart/Star unit */}
            {isUnitWave && (
              <g clipPath={`url(#${svgClipId})`} className="pointer-events-none">
                <rect
                  x="-30"
                  y="-30"
                  width="160"
                  height="160"
                  fill={`url(#${svgShimmerId})`}
                  style={{
                    transformOrigin: "50% 50%",
                    animation: `colorSudokuShimmerFlash 620ms ease-out ${starPopDelayMs}ms both`,
                  }}
                />
              </g>
            )}

            {showCenterDot && (
              <circle cx="50" cy={dotY} r="10.2" fill={palette.lockDot} />
            )}

            {isCompleted && (
              <path
                d="M36 52 L46 62 L65 41"
                fill="none"
                stroke={palette.lockDot}
                strokeWidth="8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>
        </div>
      </div>
    );
  }

  // CSS Circle Base Shape (~78-82% resting -> ~100-104% selected inside socket)
  const baseSizeClass =
    sizeVariant === "keypad"
      ? "aspect-square h-[76%] max-w-[74%]"
      : sizeVariant === "mini"
        ? "w-[82%] h-[82%]"
        : "w-[92%] h-[92%]";

  const mistakeRingClass = hasError
    ? "ring-2 ring-rose-500 outline outline-2 outline-white dark:outline-slate-950"
    : "";

  const tileBoxShadow = (() => {
    const parts: string[] = [];
    if (isTileSelected && !darkMode && !hasError) {
      parts.push("inset 0 0 0 1.65px rgba(255, 255, 255, 0.96)");
    }
    if (!isOriginalClue) {
      parts.push(`inset 0 2px 3px ${palette.topSpecular}`);
      parts.push(`inset 0 -3px 4px ${palette.bevel}`);
    }
    if (isTileSelected && !darkMode) {
      parts.push("0 2px 2px rgba(15, 23, 42, 0.14)");
    } else if (!isTileSelected && !isOriginalClue) {
      parts.push(
        darkMode
          ? "0 3px 8px rgba(0, 0, 0, 0.44)"
          : "0 1.5px 2px rgba(15, 23, 42, 0.12)"
      );
    }
    return parts.length > 0 ? parts.join(", ") : undefined;
  })();

  let circleFilterStr = "";
  if (isTileSelected && darkMode) {
    circleFilterStr =
      palette.selectedGlow !== "none"
        ? `drop-shadow(0 2px 3px rgba(0, 0, 0, 0.44)) drop-shadow(0 0 6px ${palette.selectedRing})`
        : "drop-shadow(0 2px 3px rgba(0, 0, 0, 0.44))";
  }

  return (
    <div
      className={`relative flex items-center justify-center select-none pointer-events-none transition-[transform,opacity] duration-150 ease-out transform-gpu ${baseSizeClass} ${scaleClass} ${opacityClass} ${
        hasError ? "color-sudoku-wrong-blink" : ""
      }`}
    >
      <div
        key={isUnitWave ? `circ-unit-${starPopKey}` : "circ-rest"}
        data-cs-animated="true"
        data-jelly-paused={isPageHidden ? "true" : undefined}
        aria-label={
          isOriginalClue
            ? `Fixed circle clue ${value}`
            : `Placed circle ${value}`
        }
        style={{
          backgroundColor: palette.fill,
          background: `linear-gradient(180deg, ${palette.gradientTop} 0%, ${palette.gradientBottom} 100%)`,
          borderColor: hasError
            ? "#F43F5E"
            : isTileSelected
              ? palette.selectedRing
              : palette.border,
          borderWidth: isTileSelected ? (darkMode ? "2px" : "1.75px") : "1.5px",
          boxShadow: tileBoxShadow,
          filter: circleFilterStr || undefined,
          animation: animationStyle,
          willChange:
            isPrimarySelected || isUnitWave || isVictoryWave
              ? "transform, opacity"
              : undefined,
        }}
        className={`relative w-full h-full rounded-full border flex items-center justify-center transform-gpu ${mistakeRingClass} ${
          isAutoSolved && !isOriginalClue && !hasError
            ? "ring-1 ring-teal-300/80"
            : ""
        }`}
      >
        {/* Outer aura pulse on completed unit bounce */}
        {isUnitWave && (
          <span
            aria-hidden="true"
            className="absolute -inset-1 rounded-full border-2 pointer-events-none"
            style={{
              borderColor: darkMode ? palette.selectedRing : "#FFFFFF",
              animation: `colorSudokuWaveGlowRing 620ms ease-out ${starPopDelayMs}ms both`,
            }}
          />
        )}

        {/* Diagonal gloss shimmer wave inside completed circle unit */}
        {isUnitWave && (
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full overflow-hidden pointer-events-none"
          >
            <span
              className="block w-[160%] h-[160%] -ml-[30%] -mt-[30%]"
              style={{
                background:
                  "linear-gradient(135deg, rgba(255,255,255,0) 24%, rgba(255,255,255,0.84) 50%, rgba(255,255,255,0) 76%)",
                animation: `colorSudokuShimmerFlash 620ms ease-out ${starPopDelayMs}ms both`,
              }}
            />
          </span>
        )}

        {showCenterDot && (
          <span
            aria-hidden="true"
            className="relative z-10 w-[5.5px] h-[5.5px] sm:w-[6px] sm:h-[6px] rounded-full shrink-0"
            style={{ backgroundColor: palette.lockDot }}
          />
        )}

        {isCompleted && (
          <Check
            aria-hidden="true"
            className="relative z-10 w-4 h-4 sm:w-[18px] sm:h-[18px] stroke-[3] shrink-0"
            style={{ color: palette.lockDot }}
          />
        )}
      </div>
    </div>
  );
};
