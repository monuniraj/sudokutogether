import React from "react";
import {
  getColorSudokuSwatch,
  getColorSudokuTrayTheme,
  type ColorSudokuDifficultyKey,
} from "./colorSudokuConfig";
import { CHUBBY_HEART_PATH, CHUBBY_STAR_PATH } from "./ColorSudokuTile";

export interface ColorSudokuHomePreviewProps {
  darkMode: boolean;
  boardStyle?: "classic" | "molded";
  outerBorderCls: string;
  heavyBorderR: string;
  heavyBorderB: string;
  lightBorderR: string;
  lightBorderB: string;
  crosshairDark: string;
  crosshairLight: string;
  activeDark: string;
  activeLight: string;
  identicalDark: string;
  identicalLight: string;
  animState: "running" | "paused";
}

function inferDifficultyFromOuterBorder(
  outerBorderCls: string
): ColorSudokuDifficultyKey {
  if (outerBorderCls.includes("854d0e") || outerBorderCls.includes("7c3207")) {
    return "MEDIUM";
  }
  if (outerBorderCls.includes("6b21a8") || outerBorderCls.includes("4c1d95")) {
    return "HARD";
  }
  if (outerBorderCls.includes("9d174d") || outerBorderCls.includes("881337")) {
    return "EXPERT";
  }
  return "EASY";
}

// Partially solved showcase matrix: [symbolId 1..9, isPlayerPlaced]
const COLOR_SHOWCASE_CELLS: ReadonlyArray<[number, boolean]> = [
  [5, false], [3, false], [0, false], [0, false], [7, true],  [0, false], [0, false], [1, false], [2, true],
  [6, false], [0, false], [2, true],  [1, false], [9, false], [5, false], [0, false], [0, false], [0, false],
  [0, false], [9, false], [8, false], [0, false], [0, false], [0, false], [0, false], [6, false], [0, false],
  [8, false], [0, false], [0, false], [0, false], [6, true],  [0, false], [0, false], [0, false], [3, false],
  [4, false], [0, false], [0, false], [8, false], [0, false], [3, true],  [0, false], [0, false], [1, false],
  [7, false], [0, false], [0, false], [0, false], [2, true],  [0, false], [0, false], [0, false], [6, false],
  [0, false], [6, false], [0, false], [0, false], [0, false], [0, false], [2, false], [8, false], [0, false],
  [0, false], [0, false], [0, false], [4, false], [1, false], [9, false], [0, false], [0, false], [5, true],
  [0, false], [0, false], [3, true],  [0, false], [8, false], [0, false], [0, false], [7, false], [9, false],
];

const FLOATING_CHIPS: ReadonlyArray<{
  val: number;
  posCls: string;
  sizeCls: string;
  anim: string;
}> = [
  {
    val: 1, // Rose-Berry Heart
    posCls: "-top-2.5 -left-2.5 sm:-top-3 sm:-left-3",
    sizeCls: "w-9 h-9 sm:w-10 sm:h-10",
    anim: "homeDigitBobA 3.1s ease-in-out infinite",
  },
  {
    val: 9, // Ocean-Sky Star
    posCls: "-top-2 -right-3 sm:-top-2.5 sm:-right-3.5",
    sizeCls: "w-9 h-9 sm:w-10 sm:h-10",
    anim: "homeDigitBobB 3.7s ease-in-out -0.9s infinite",
  },
  {
    val: 5, // Golden Amber Circle
    posCls: "-bottom-2.5 -right-2.5 sm:-bottom-3 sm:-right-3",
    sizeCls: "w-9 h-9 sm:w-10 sm:h-10",
    anim: "homeDigitBobC 4.2s ease-in-out -1.6s infinite",
  },
];

export const ColorSudokuHomePreview: React.FC<ColorSudokuHomePreviewProps> = ({
  darkMode,
  outerBorderCls,
  animState,
}) => {
  const activeR = 3;
  const activeC = 4;
  const highlightedSymbol = 6; // Preview Selected Pop state on symbol #6 (Green Star, keeping its own shape)
  const trayTheme = getColorSudokuTrayTheme(
    inferDifficultyFromOuterBorder(outerBorderCls),
    darkMode
  );

  const miniSlotShadow = darkMode
    ? "inset 0 1px 2.5px rgba(0, 0, 0, 0.65)"
    : "inset 0 1px 2px rgba(15, 23, 42, 0.18)";

  return (
    <>
      {/* Proportionate (~0.5x) Molded 3x3 Miniature Tray + 3x3 Color-Shape Symbols (Heart / Circle / Star) */}
      <div
        className="relative w-full h-full rounded-[18px] p-1 border grid grid-cols-3 grid-rows-3 gap-[2.5px] sm:gap-[3px] box-border overflow-hidden"
        style={{
          backgroundColor: trayTheme.trayBg,
          borderColor: trayTheme.trayBorder,
          boxShadow: trayTheme.trayShadow,
        }}
      >
        {Array.from({ length: 3 }).map((_, boxR) =>
          Array.from({ length: 3 }).map((_, boxC) => {
            const slotBg = trayTheme.slotEven;

            return (
              <div
                key={`preview-box-${boxR}-${boxC}`}
                style={{
                  backgroundColor: trayTheme.subBoxSeamBg,
                  ...(darkMode ? { boxShadow: `inset 0 0 2px 0.5px ${trayTheme.trayBg}` } : {}),
                }}
                className={`grid grid-cols-3 grid-rows-3 ${darkMode ? "gap-[1px] sm:gap-[1.5px]" : "gap-[1px]"} p-0 w-full h-full rounded-[3px] overflow-visible`}
              >
                {Array.from({ length: 3 }).map((_, subR) =>
                  Array.from({ length: 3 }).map((_, subC) => {
                    const r = boxR * 3 + subR;
                    const c = boxC * 3 + subC;
                    const idx = r * 9 + c;
                    const [val, isPlaced] = COLOR_SHOWCASE_CELLS[idx];
                    const isActive = r === activeR && c === activeC;
                    const isSibling =
                      !isActive &&
                      (r === activeR ||
                        c === activeC ||
                        (Math.floor(r / 3) === Math.floor(activeR / 3) &&
                          Math.floor(c / 3) === Math.floor(activeC / 3)));
                    const isCrosshairSocket = isSibling || (isActive && val !== 0);
                    const isTileSelected = val === highlightedSymbol;

                    const cellBg =
                      isActive && val === 0
                        ? trayTheme.activeEmptyBg
                        : isCrosshairSocket
                          ? trayTheme.crosshairBg
                          : slotBg;

                    const palette = val > 0 ? getColorSudokuSwatch(val, darkMode) : null;
                    const gradId = `hp-grad-${idx}`;
                    const clipId = `hp-clip-${idx}`;

                    const renderSvgSymbol = (svgPath: string, dotY: number) => (
                      <svg
                        viewBox="-3 -3 106 106"
                        shapeRendering="geometricPrecision"
                        className={`w-[86%] h-[86%] overflow-visible transform-gpu opacity-100 ${
                          isTileSelected ? "scale-[1.24]" : "scale-100"
                        }`}
                        style={
                          isTileSelected && darkMode && palette?.selectedGlow !== "none"
                            ? { filter: `drop-shadow(0 0 4px ${palette!.selectedRing})` }
                            : undefined
                        }
                      >
                        <defs>
                          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={palette!.gradientTop} />
                            <stop offset="100%" stopColor={palette!.gradientBottom} />
                          </linearGradient>
                          {isTileSelected && !darkMode && (
                            <clipPath id={clipId}>
                              <path d={svgPath} />
                            </clipPath>
                          )}
                        </defs>
                        <path d={svgPath} fill={`url(#${gradId})`} stroke="none" />
                        {isTileSelected && !darkMode && (
                          <path
                            d={svgPath}
                            clipPath={`url(#${clipId})`}
                            fill="none"
                            stroke="rgba(255, 255, 255, 0.96)"
                            strokeWidth="13.2"
                            strokeLinejoin="round"
                          />
                        )}
                        <path
                          d={svgPath}
                          fill="none"
                          stroke={isTileSelected ? palette!.selectedRing : palette!.border}
                          strokeWidth={isTileSelected ? "5.2" : "4.5"}
                          strokeLinejoin="round"
                        />
                        {isPlaced && (
                          <circle cx="50" cy={dotY} r="13" fill={palette!.lockDot} />
                        )}
                      </svg>
                    );

                    return (
                      <div
                        key={idx}
                        style={{
                          backgroundColor: cellBg,
                          boxShadow:
                            isActive && val === 0
                              ? darkMode
                                ? `${miniSlotShadow}, inset 0 0 0 1.5px ${trayTheme.activeEmptyBorder}`
                                : `inset 0 0 0 1.5px ${trayTheme.activeEmptyBorder}`
                              : isCrosshairSocket
                                ? darkMode
                                  ? `${miniSlotShadow}, inset 0 0 0 1px ${trayTheme.crosshairBorder}`
                                  : `inset 0 0 0 1px ${trayTheme.crosshairBorder}`
                                : miniSlotShadow,
                        }}
                        className={`relative flex items-center justify-center p-[1.5px] sm:p-[2px] rounded-[3px] leading-none select-none overflow-visible ${
                          isTileSelected ? "z-10" : ""
                        }`}
                      >
                        {palette &&
                          (palette.shape === "star" ? (
                            renderSvgSymbol(CHUBBY_STAR_PATH, 53)
                          ) : palette.shape === "heart" ? (
                            renderSvgSymbol(CHUBBY_HEART_PATH, 51)
                          ) : (
                            <span
                              className={`border flex items-center justify-center w-[80%] h-[80%] rounded-full transform-gpu opacity-100 ${
                                isTileSelected ? "scale-[1.24]" : "scale-100"
                              }`}
                              style={{
                                backgroundColor: palette.fill,
                                background: `linear-gradient(180deg, ${palette.gradientTop} 0%, ${palette.gradientBottom} 100%)`,
                                borderColor: isTileSelected
                                  ? palette.selectedRing
                                  : palette.border,
                                boxShadow: [
                                  isTileSelected && !darkMode
                                    ? "inset 0 0 0 1.3px rgba(255, 255, 255, 0.96)"
                                    : null,
                                  isPlaced
                                    ? `inset 0 1px 1.5px ${palette.topSpecular}, inset 0 -1.5px 2px ${palette.bevel}`
                                    : null,
                                ]
                                  .filter(Boolean)
                                  .join(", ") || undefined,
                              }}
                            >
                              {isPlaced && (
                                <span
                                  aria-hidden="true"
                                  className="w-[2.5px] h-[2.5px] sm:w-[3px] sm:h-[3px] rounded-full shrink-0"
                                  style={{ backgroundColor: palette.lockDot }}
                                />
                              )}
                            </span>
                          ))}
                      </div>
                    );
                  })
                )}
              </div>
            );
          })
        )}
      </div>

      {/* 3 Floating Player-Placed Chips (1: Rose-Berry Heart, 9: Ocean-Sky Star, 5: Golden Amber Circle) */}
      {FLOATING_CHIPS.map((chip) => {
        const swatch = getColorSudokuSwatch(chip.val, darkMode);
        const chipGradId = `hp-chip-grad-${chip.val}`;

        if (swatch.shape === "heart" || swatch.shape === "star") {
          const path =
            swatch.shape === "star" ? CHUBBY_STAR_PATH : CHUBBY_HEART_PATH;
          const dotY = swatch.shape === "star" ? 53 : 51;

          return (
            <div
              key={chip.val}
              aria-hidden="true"
              className={`home-3d-float-anim pointer-events-none absolute ${chip.posCls} ${chip.sizeCls} flex items-center justify-center`}
              style={{
                animation: chip.anim,
                animationPlayState: animState,
              }}
            >
              <svg
                viewBox="-3 -3 106 106"
                shapeRendering="geometricPrecision"
                className="w-full h-full overflow-visible"
                style={{
                  filter: darkMode
                    ? "drop-shadow(0 8px 14px rgba(0,0,0,0.55))"
                    : "drop-shadow(0 6px 10px rgba(15,23,42,0.16))",
                }}
              >
                <defs>
                  <linearGradient id={chipGradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={swatch.gradientTop} />
                    <stop offset="100%" stopColor={swatch.gradientBottom} />
                  </linearGradient>
                </defs>
                <path
                  d={path}
                  fill={`url(#${chipGradId})`}
                  stroke={swatch.border}
                  strokeWidth="4.5"
                  strokeLinejoin="round"
                />
                <circle cx="50" cy={dotY} r="10.2" fill={swatch.lockDot} />
              </svg>
            </div>
          );
        }

        return (
          <div
            key={chip.val}
            aria-hidden="true"
            className={`home-3d-float-anim pointer-events-none absolute ${chip.posCls} ${chip.sizeCls} border rounded-full flex items-center justify-center`}
            style={{
              backgroundColor: swatch.fill,
              background: `linear-gradient(180deg, ${swatch.gradientTop} 0%, ${swatch.gradientBottom} 100%)`,
              borderColor: swatch.border,
              boxShadow: darkMode
                ? `0 10px 22px rgba(0, 0, 0, 0.56), inset 0 2px 3px ${swatch.topSpecular}, inset 0 -3px 4px ${swatch.bevel}`
                : `0 8px 16px rgba(15, 23, 42, 0.16), inset 0 2px 3px ${swatch.topSpecular}, inset 0 -3px 4px ${swatch.bevel}`,
              animation: chip.anim,
              animationPlayState: animState,
            }}
          >
            <span
              aria-hidden="true"
              className="w-[6px] h-[6px] rounded-full shrink-0"
              style={{ backgroundColor: swatch.lockDot }}
            />
          </div>
        );
      })}
    </>
  );
};
