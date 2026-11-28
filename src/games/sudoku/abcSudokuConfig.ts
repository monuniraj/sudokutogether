import type { ColorSudokuDifficultyKey, SudokuVariant } from "./colorSudokuConfig";

export const ENABLE_ABC_SUDOKU = true;

const ABC_LETTERS: readonly string[] = ["A", "B", "C", "D", "E", "F", "G", "H", "I"];

export interface AbcEmbossedGivenStyle {
  color: string;
  textShadow: string;
}

const ABC_EMBOSSED_GIVEN_THEMES: Record<
  ColorSudokuDifficultyKey,
  Record<"light" | "dark", AbcEmbossedGivenStyle>
> = {
  EASY: {
    light: {
      color: "#064E3B",
      textShadow:
        "-0.75px -0.75px 0 rgba(255, 255, 255, 0.92), 1px 1px 0 rgba(6, 78, 59, 0.22)",
    },
    dark: {
      color: "#D1FAE5",
      textShadow:
        "-0.75px -0.75px 0 rgba(255, 255, 255, 0.20), 1px 1px 0 rgba(0, 0, 0, 0.85)",
    },
  },
  MEDIUM: {
    light: {
      color: "#78350F",
      textShadow:
        "-0.75px -0.75px 0 rgba(255, 255, 255, 0.92), 1px 1px 0 rgba(120, 53, 15, 0.22)",
    },
    dark: {
      color: "#FEF08A",
      textShadow:
        "-0.75px -0.75px 0 rgba(255, 255, 255, 0.20), 1px 1px 0 rgba(0, 0, 0, 0.85)",
    },
  },
  HARD: {
    light: {
      color: "#4C1D95",
      textShadow:
        "-0.75px -0.75px 0 rgba(255, 255, 255, 0.92), 1px 1px 0 rgba(76, 29, 149, 0.22)",
    },
    dark: {
      color: "#EDE9FE",
      textShadow:
        "-0.75px -0.75px 0 rgba(255, 255, 255, 0.20), 1px 1px 0 rgba(0, 0, 0, 0.85)",
    },
  },
  EXPERT: {
    light: {
      color: "#881337",
      textShadow:
        "-0.75px -0.75px 0 rgba(255, 255, 255, 0.92), 1px 1px 0 rgba(136, 19, 55, 0.22)",
    },
    dark: {
      color: "#FFE4E6",
      textShadow:
        "-0.75px -0.75px 0 rgba(255, 255, 255, 0.20), 1px 1px 0 rgba(0, 0, 0, 0.85)",
    },
  },
};

/**
 * Returns crisp 0px-blur letterpress/embossed color and 1px highlight+depth text-shadow
 * strictly for pre-filled Given ABC clues calibrated to the active difficulty theme.
 */
export function getAbcEmbossedGivenStyle(
  difficulty: string,
  darkMode: boolean
): AbcEmbossedGivenStyle {
  const key = (difficulty?.toUpperCase() as ColorSudokuDifficultyKey) || "EASY";
  const theme = ABC_EMBOSSED_GIVEN_THEMES[key] || ABC_EMBOSSED_GIVEN_THEMES.EASY;
  return darkMode ? theme.dark : theme.light;
}

/**
 * Isolated ABC (A–I) tile pack mapping.
 * Underlying board values remain canonical digits 1..9 so solver, seed generation,
 * hint/mistake rules, and multiplayer rooms stay 100% deterministic and identical.
 */
export function digitToAbcLetter(digit: number): string {
  if (digit >= 1 && digit <= 9) {
    return ABC_LETTERS[digit - 1];
  }
  return digit ? String(digit) : "";
}

/** Maps A..I (case-insensitive) back to canonical digit 1..9. */
export function abcLetterToDigit(letter: string): number | null {
  const upper = letter.trim().toUpperCase();
  const idx = ABC_LETTERS.indexOf(upper);
  return idx !== -1 ? idx + 1 : null;
}

/**
 * Returns the short variant suffix tag for non-Classic invite cards and push notifications.
 * Classic returns empty string so Classic notification strings stay 100% unchanged.
 */
export function getSudokuVariantTag(variant?: SudokuVariant | string | null): string {
  if (variant === "color") return "Shapes";
  if (variant === "abc") return "ABC";
  return "";
}
