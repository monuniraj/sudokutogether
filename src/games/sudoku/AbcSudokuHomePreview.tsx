import React from "react";
import {
  getColorSudokuTrayTheme,
  type ColorSudokuDifficultyKey,
} from "./colorSudokuConfig";
import { digitToAbcLetter, getAbcEmbossedGivenStyle } from "./abcSudokuConfig";
import { DIFFICULTY_GRID_THEMES } from "../../components/game/SudokuBoard";

export interface AbcSudokuHomePreviewProps {
  darkMode: boolean;
  difficulty: ColorSudokuDifficultyKey;
  boardStyle?: "classic" | "molded";
  animState: "running" | "paused";
}

// Mirrors classic & color showcase matrix: [digit 1..9 -> A..I, isUserInk]
const ABC_SHOWCASE_CELLS: ReadonlyArray<[number, boolean]> = [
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

export const AbcSudokuHomePreview: React.FC<AbcSudokuHomePreviewProps> = ({
  darkMode,
  difficulty,
  boardStyle = "classic",
  animState,
}) => {
  const activeR = 3;
  const activeC = 4;
  const highlightedDigit = 6; // 'F'
  const diffTheme = DIFFICULTY_GRID_THEMES[difficulty] || DIFFICULTY_GRID_THEMES.EASY;
  const trayTheme = getColorSudokuTrayTheme(difficulty, darkMode);
  const embossedGivenStyle = getAbcEmbossedGivenStyle(difficulty, darkMode);

  const heavyBorderR = darkMode
    ? (difficulty === "EASY" ? "border-r-[#0b6b52]" : difficulty === "MEDIUM" ? "border-r-[#7c3207]" : difficulty === "HARD" ? "border-r-[#4c1d95]" : "border-r-[#881337]")
    : (difficulty === "EASY" ? "border-r-[#065f46]/55" : difficulty === "MEDIUM" ? "border-r-[#854d0e]/55" : difficulty === "HARD" ? "border-r-[#6b21a8]/55" : "border-r-[#9d174d]/55");
  const heavyBorderB = darkMode
    ? (difficulty === "EASY" ? "border-b-[#0b6b52]" : difficulty === "MEDIUM" ? "border-b-[#7c3207]" : difficulty === "HARD" ? "border-b-[#4c1d95]" : "border-b-[#881337]")
    : (difficulty === "EASY" ? "border-b-[#065f46]/55" : difficulty === "MEDIUM" ? "border-b-[#854d0e]/55" : difficulty === "HARD" ? "border-b-[#6b21a8]/55" : "border-b-[#9d174d]/55");
  const lightBorderR = darkMode
    ? (difficulty === "EASY" ? "border-r-[#054031]" : difficulty === "MEDIUM" ? "border-r-[#532004]" : difficulty === "HARD" ? "border-r-[#31126b]" : "border-r-[#58061d]")
    : (difficulty === "EASY" ? "border-r-[#065f46]/32" : difficulty === "MEDIUM" ? "border-r-[#854d0e]/32" : difficulty === "HARD" ? "border-r-[#6b21a8]/32" : "border-r-[#9d174d]/32");
  const lightBorderB = darkMode
    ? (difficulty === "EASY" ? "border-b-[#054031]" : difficulty === "MEDIUM" ? "border-b-[#532004]" : difficulty === "HARD" ? "border-b-[#31126b]" : "border-b-[#58061d]")
    : (difficulty === "EASY" ? "border-b-[#065f46]/32" : difficulty === "MEDIUM" ? "border-b-[#854d0e]/32" : difficulty === "HARD" ? "border-b-[#6b21a8]/32" : "border-b-[#9d174d]/32");
  const outerBorderCls = darkMode
    ? (difficulty === "EASY" ? "border-[#0b6b52]" : difficulty === "MEDIUM" ? "border-[#7c3207]" : difficulty === "HARD" ? "border-[#4c1d95]" : "border-[#881337]")
    : (difficulty === "EASY" ? "border-[#065f46]/55" : difficulty === "MEDIUM" ? "border-[#854d0e]/55" : difficulty === "HARD" ? "border-[#6b21a8]/55" : "border-[#9d174d]/55");

  const miniSlotShadow = darkMode
    ? "inset 0 1px 2.5px rgba(0, 0, 0, 0.65)"
    : "inset 0 1px 2px rgba(15, 23, 42, 0.18)";

  return (
    <>
      {boardStyle === "molded" ? (
        /* Molded 3x3 ABC Home Preview Tray matching live SudokuBoard ABC geometry & ink */
        <div
          className="relative w-full h-full rounded-[18px] p-1 border grid grid-cols-3 grid-rows-3 gap-[2.5px] sm:gap-[3px] box-border overflow-visible"
          style={{
            backgroundColor: trayTheme.trayBg,
            borderColor: trayTheme.trayBorder,
            boxShadow: trayTheme.trayShadow,
          }}
        >
          {Array.from({ length: 3 }).map((_, boxR) =>
            Array.from({ length: 3 }).map((_, boxC) => (
              <div
                key={`abc-preview-box-${boxR}-${boxC}`}
                style={{
                  backgroundColor: trayTheme.subBoxSeamBg,
                  ...(darkMode ? { boxShadow: `inset 0 0 2px 0.5px ${trayTheme.trayBg}` } : {}),
                }}
                className={`grid grid-cols-3 grid-rows-3 ${darkMode ? "gap-[1px] sm:gap-[1.5px]" : "gap-[1px]"} p-0 w-full h-full min-w-0 min-h-0 rounded-[3px] overflow-visible`}
              >
                {Array.from({ length: 3 }).map((_, subR) =>
                  Array.from({ length: 3 }).map((_, subC) => {
                    const r = boxR * 3 + subR;
                    const c = boxC * 3 + subC;
                    const idx = r * 9 + c;
                    const [val, isUserInk] = ABC_SHOWCASE_CELLS[idx];
                    const isActive = r === activeR && c === activeC;
                    const isSibling =
                      !isActive &&
                      (r === activeR ||
                        c === activeC ||
                        (Math.floor(r / 3) === Math.floor(activeR / 3) &&
                          Math.floor(c / 3) === Math.floor(activeC / 3)));
                    const isIdentical = !isActive && val === highlightedDigit;
                    const isCrosshairSocket = isSibling || (isActive && val !== 0);

                    const cellBg = isActive
                      ? val !== 0
                        ? darkMode
                          ? diffTheme.activeCell.dark
                          : diffTheme.activeCell.light
                        : trayTheme.activeEmptyBg
                      : isIdentical
                        ? darkMode
                          ? diffTheme.identical.dark
                          : diffTheme.identical.light
                        : isCrosshairSocket
                          ? trayTheme.crosshairBg
                          : trayTheme.slotEven;

                    const cellShadow = isActive
                      ? `${miniSlotShadow}, inset 0 0 0 1.5px ${trayTheme.activeEmptyBorder}`
                      : isIdentical
                        ? `${miniSlotShadow}, inset 0 0 0 1px ${trayTheme.activeEmptyBorder}`
                        : isCrosshairSocket
                          ? `${miniSlotShadow}, inset 0 0 0 1px ${trayTheme.crosshairBorder}`
                          : miniSlotShadow;

                    return (
                      <div
                        key={idx}
                        style={{
                          backgroundColor: cellBg,
                          boxShadow: cellShadow,
                        }}
                        className="flex items-center justify-center min-w-0 min-h-0 rounded-[3px] p-0 leading-none select-none overflow-visible"
                      >
                        {val !== 0 && (
                          <span
                            className={`leading-none ${
                              isUserInk
                                ? darkMode
                                  ? "text-[#38bdf8] handwriting font-normal text-[17.5px] sm:text-[21.5px]"
                                  : "text-[#2B6CB0] handwriting font-normal text-[17.5px] sm:text-[21.5px]"
                                : "font-sans font-extrabold tracking-tight text-[16px] sm:text-[19.5px]"
                            }`}
                            style={
                              !isUserInk
                                ? {
                                    color: embossedGivenStyle.color,
                                    textShadow: embossedGivenStyle.textShadow,
                                  }
                                : undefined
                            }
                          >
                            {digitToAbcLetter(val)}
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        /* Classic Airy Thin-Line ABC Home Preview matching live SudokuBoard classic mode */
        <div
          className={`relative w-full h-full rounded-2xl overflow-visible grid grid-cols-9 grid-rows-9 box-border border-[2px] ${outerBorderCls} ${
            darkMode ? "bg-[#18181B]" : "bg-[#FAF8F5]"
          }`}
          style={{
            boxShadow: darkMode
              ? "inset 0 1px 0 rgba(255,255,255,0.12), 0 14px 28px rgba(0,0,0,0.55)"
              : "inset 0 1px 0 rgba(255,255,255,0.9), 0 14px 28px rgba(15,23,42,0.1)",
          }}
        >
          {ABC_SHOWCASE_CELLS.map(([val, isUserInk], idx) => {
            const r = Math.floor(idx / 9);
            const c = idx % 9;
            const isActive = r === activeR && c === activeC;
            const isSibling =
              !isActive &&
              (r === activeR ||
                c === activeC ||
                (Math.floor(r / 3) === Math.floor(activeR / 3) &&
                  Math.floor(c / 3) === Math.floor(activeC / 3)));
            const isIdentical = !isActive && val === highlightedDigit;

            const cellStyle: React.CSSProperties = isActive
              ? {
                  backgroundColor: darkMode
                    ? diffTheme.activeCell.dark
                    : diffTheme.activeCell.light,
                }
              : isIdentical
                ? {
                    backgroundColor: darkMode
                      ? diffTheme.identical.dark
                      : diffTheme.identical.light,
                  }
                : isSibling
                  ? darkMode
                    ? { backgroundColor: diffTheme.crosshair.dark }
                    : { backgroundColor: "#FFFFFF" }
                  : !darkMode
                    ? { backgroundColor: diffTheme.crosshair.light }
                    : { backgroundColor: "#18181B" };

            const cornerRadiusClass =
              r === 0 && c === 0
                ? "rounded-tl-[14px]"
                : r === 0 && c === 8
                  ? "rounded-tr-[14px]"
                  : r === 8 && c === 0
                    ? "rounded-bl-[14px]"
                    : r === 8 && c === 8
                      ? "rounded-br-[14px]"
                      : "";

            const borders = `${
              c === 2 || c === 5
                ? `border-r-[1.8px] ${heavyBorderR}`
                : c === 8
                  ? "border-r-0"
                  : `border-r ${lightBorderR}`
            } ${
              r === 2 || r === 5
                ? `border-b-[1.8px] ${heavyBorderB}`
                : r === 8
                  ? "border-b-0"
                  : `border-b ${lightBorderB}`
            }`;

            return (
              <div
                key={idx}
                style={cellStyle}
                className={`flex items-center justify-center min-w-0 min-h-0 p-0 leading-none select-none overflow-visible ${cornerRadiusClass} ${borders}`}
              >
                {val !== 0 && (
                  <span
                    className={`leading-none ${
                      isUserInk
                        ? darkMode
                          ? "text-[#38bdf8] handwriting font-normal text-[17.5px] sm:text-[21.5px]"
                          : "text-[#2B6CB0] handwriting font-normal text-[17.5px] sm:text-[21.5px]"
                        : darkMode
                          ? "text-[#F8FAFC] font-sans font-normal text-[16px] sm:text-[19.5px]"
                          : "text-stone-900 font-sans font-normal text-[16px] sm:text-[19.5px]"
                    }`}
                  >
                    {digitToAbcLetter(val)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Three Floating Flat Blue Player-Typed ABC Chips ('G'=7, 'C'=3, 'B'=2) */}
      <div
        aria-hidden="true"
        className={`home-3d-float-anim pointer-events-none absolute -top-2.5 -left-2.5 sm:-top-3 sm:-left-3 w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center ${
          darkMode
            ? "bg-[#18181B]/95 border border-[#38bdf8]/35 text-[#38bdf8] shadow-[0_10px_22px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.18)]"
            : "bg-[#FAF8F5]/95 border border-[#2B6CB0]/25 text-[#2B6CB0] shadow-[0_10px_22px_rgba(43,108,176,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]"
        }`}
        style={{
          animation: "homeDigitBobA 3.1s ease-in-out infinite",
          animationPlayState: animState,
        }}
      >
        <span className="handwriting font-bold text-lg sm:text-xl leading-none">
          G
        </span>
      </div>

      <div
        aria-hidden="true"
        className={`home-3d-float-anim pointer-events-none absolute -top-2 -right-3 sm:-top-2.5 sm:-right-3.5 w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center ${
          darkMode
            ? "bg-[#18181B]/95 border border-[#38bdf8]/35 text-[#38bdf8] shadow-[0_10px_22px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.18)]"
            : "bg-[#FAF8F5]/95 border border-[#2B6CB0]/25 text-[#2B6CB0] shadow-[0_10px_22px_rgba(43,108,176,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]"
        }`}
        style={{
          animation: "homeDigitBobB 3.7s ease-in-out -0.9s infinite",
          animationPlayState: animState,
        }}
      >
        <span className="handwriting font-bold text-base sm:text-lg leading-none">
          C
        </span>
      </div>

      <div
        aria-hidden="true"
        className={`home-3d-float-anim pointer-events-none absolute -bottom-2.5 -right-2.5 sm:-bottom-3 sm:-right-3 w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center ${
          darkMode
            ? "bg-[#18181B]/95 border border-[#38bdf8]/35 text-[#38bdf8] shadow-[0_10px_22px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.18)]"
            : "bg-[#FAF8F5]/95 border border-[#2B6CB0]/25 text-[#2B6CB0] shadow-[0_10px_22px_rgba(43,108,176,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]"
        }`}
        style={{
          animation: "homeDigitBobC 4.2s ease-in-out -1.6s infinite",
          animationPlayState: animState,
        }}
      >
        <span className="handwriting font-bold text-lg sm:text-xl leading-none">
          B
        </span>
      </div>
    </>
  );
};
