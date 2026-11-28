import React from "react";
import {
  getColorSudokuSwatch,
  type SudokuVariant,
} from "./colorSudokuConfig";
import { CHUBBY_HEART_PATH, CHUBBY_STAR_PATH } from "./ColorSudokuTile";

export interface SudokuTilePackEntry {
  id: string;
  variant: SudokuVariant;
  ariaLabel: string;
}

/**
 * Scalable registry of Sudoku tile packs (`123` · `♥●★` · `ABC`).
 * Future packs (e.g., fruits, gems) can append cleanly without changing strip layout logic.
 */
export const SUDOKU_TILE_PACKS: readonly SudokuTilePackEntry[] = [
  {
    id: "classic",
    variant: "classic",
    ariaLabel: "Classic Numbers (1 2 3)",
  },
  {
    id: "color",
    variant: "color",
    ariaLabel: "Color Shapes (Heart Circle Star)",
  },
  {
    id: "abc",
    variant: "abc",
    ariaLabel: "ABC Letters (A to I)",
  },
];

export interface SudokuTilePackStripProps {
  selectedVariant: SudokuVariant;
  onSelectVariant: (variant: SudokuVariant) => void;
  darkMode: boolean;
  size?: "default" | "compact";
  disabled?: boolean;
  tabIndex?: number;
  onPlayClick?: () => void;
  idPrefix?: string;
  className?: string;
}

export const SudokuTilePackStrip: React.FC<SudokuTilePackStripProps> = ({
  selectedVariant,
  onSelectVariant,
  darkMode,
  size = "default",
  disabled = false,
  tabIndex = 0,
  onPlayClick,
  idPrefix = "sudoku-pack-strip",
  className = "",
}) => {
  const isCompact = size === "compact";
  const pillHeightClass = isCompact ? "h-[34px] px-3 rounded-xl" : "h-[40px] px-3.5 rounded-xl";
  const iconSize = isCompact ? 14 : 16;

  const redHeart = getColorSudokuSwatch(1, darkMode);
  const greenCircle = getColorSudokuSwatch(5, darkMode);
  const blueStar = getColorSudokuSwatch(9, darkMode);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl ${
        disabled ? "pointer-events-none opacity-55" : ""
      } ${className}`}
    >
      <div
        role="tablist"
        aria-label="Sudoku Tile Packs"
        className={`flex items-center gap-1.5 overflow-x-auto snap-x snap-mandatory scroll-smooth px-1.5 py-1 [&::-webkit-scrollbar]:hidden [scrollbar-width:none] ${
          darkMode ? "bg-zinc-900/85" : "bg-stone-200/70"
        } rounded-2xl`}
      >
        {SUDOKU_TILE_PACKS.map((pack) => {
          const isSelected = selectedVariant === pack.variant;

          return (
            <button
              key={pack.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-label={pack.ariaLabel}
              id={`${idPrefix}-${pack.id}`}
              tabIndex={tabIndex}
              disabled={disabled}
              onClick={() => {
                if (disabled) return;
                onPlayClick?.();
                onSelectVariant(pack.variant);
              }}
              className={`snap-start flex-1 min-w-[78px] shrink-0 ${pillHeightClass} border-none flex items-center justify-center cursor-pointer transition-[background-color,box-shadow,opacity,transform] duration-150 select-none active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset ${
                isSelected
                  ? darkMode
                    ? "bg-zinc-800 text-white shadow-[0_3px_10px_rgba(0,0,0,0.48)] ring-1 ring-inset ring-white/10 opacity-100 focus-visible:ring-sky-400"
                    : "bg-white text-stone-900 shadow-[0_3px_10px_rgba(15,23,42,0.09)] ring-1 ring-inset ring-black/5 opacity-100 focus-visible:ring-sky-500"
                  : darkMode
                    ? "bg-transparent text-zinc-400 opacity-70 hover:opacity-95 hover:bg-zinc-800/45 focus-visible:ring-zinc-500"
                    : "bg-transparent text-stone-600 opacity-65 hover:opacity-95 hover:bg-white/45 focus-visible:ring-stone-400"
              }`}
            >
              {pack.variant === "classic" ? (
                <span
                  className={`font-mono font-black tracking-[0.15em] leading-none flex items-center justify-center pl-[0.15em] ${
                    isCompact ? "text-[13px]" : "text-[14px]"
                  } ${
                    isSelected
                      ? darkMode
                        ? "text-sky-300"
                        : "text-[#2B6CB0]"
                      : darkMode
                        ? "text-zinc-300"
                        : "text-stone-700"
                  }`}
                >
                  123
                </span>
              ) : pack.variant === "abc" ? (
                <span
                  className={`font-mono font-black tracking-[0.14em] leading-none flex items-center justify-center pl-[0.14em] ${
                    isCompact ? "text-[13px]" : "text-[14px]"
                  } ${
                    isSelected
                      ? darkMode
                        ? "text-sky-300"
                        : "text-[#2B6CB0]"
                      : darkMode
                        ? "text-zinc-300"
                        : "text-stone-700"
                  }`}
                >
                  ABC
                </span>
              ) : (
                <span
                  aria-hidden="true"
                  className="flex items-center justify-center gap-1.5"
                >
                  <svg
                    width={iconSize}
                    height={iconSize}
                    viewBox="0 0 100 100"
                    shapeRendering="geometricPrecision"
                    className="shrink-0"
                  >
                    <path
                      d={CHUBBY_HEART_PATH}
                      fill={redHeart.fill}
                      stroke={darkMode ? "none" : redHeart.border}
                      strokeWidth={darkMode ? "0" : "5"}
                      strokeLinejoin="round"
                    />
                  </svg>
                  <svg
                    width={iconSize}
                    height={iconSize}
                    viewBox="0 0 100 100"
                    shapeRendering="geometricPrecision"
                    className="shrink-0"
                  >
                    <circle
                      cx="50"
                      cy="50"
                      r="42"
                      fill={greenCircle.fill}
                      stroke={darkMode ? "none" : greenCircle.border}
                      strokeWidth={darkMode ? "0" : "5"}
                    />
                  </svg>
                  <svg
                    width={iconSize}
                    height={iconSize}
                    viewBox="0 0 100 100"
                    shapeRendering="geometricPrecision"
                    className="shrink-0"
                  >
                    <path
                      d={CHUBBY_STAR_PATH}
                      fill={blueStar.fill}
                      stroke={darkMode ? "none" : blueStar.border}
                      strokeWidth={darkMode ? "0" : "5"}
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Subtle Edge Fade Indicators without offscreen mask rasterization blur */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 w-2 bg-gradient-to-r to-transparent ${
          darkMode ? "from-zinc-900/70" : "from-stone-200/60"
        }`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 right-0 w-2 bg-gradient-to-l to-transparent ${
          darkMode ? "from-zinc-900/70" : "from-stone-200/60"
        }`}
      />
    </div>
  );
};

export default SudokuTilePackStrip;
