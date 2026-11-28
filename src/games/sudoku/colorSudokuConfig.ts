export const ENABLE_COLOR_SUDOKU = true;
export const ENABLE_PERMANENT_STAR_SHAPE = false;

export type SudokuVariant = "classic" | "color" | "abc";
export type ColorSudokuShape = "heart" | "circle" | "star";

export function resolveSudokuVariant(variant?: string | null): SudokuVariant {
  if (ENABLE_COLOR_SUDOKU && variant === "color") {
    return "color";
  }
  if (variant === "abc") {
    return "abc";
  }
  return "classic";
}

export interface ColorSudokuModePalette {
  shape: ColorSudokuShape;
  fill: string;
  border: string;
  bevel: string;
  lockDot: string;
  selectedRing: string;
  selectedGlow: string;
}

export interface ColorSudokuSwatch {
  id: number;
  name: string;
  shape: ColorSudokuShape;
  light: ColorSudokuModePalette;
  dark: ColorSudokuModePalette;
}

const RED_LIGHT: Omit<ColorSudokuModePalette, "shape"> = {
  fill: "#DC3B3B",
  border: "#A32222",
  bevel: "rgba(127, 29, 29, 0.34)",
  lockDot: "rgba(255, 241, 242, 0.86)",
  selectedRing: "#7F1D1D",
  selectedGlow: "none",
};

const RED_DARK: Omit<ColorSudokuModePalette, "shape"> = {
  fill: "#D94444",
  border: "#992424",
  bevel: "rgba(95, 20, 20, 0.56)",
  lockDot: "rgba(254, 226, 226, 0.88)",
  selectedRing: "#FCA5A5",
  selectedGlow: "0 0 10px rgba(252, 165, 165, 0.42)",
};

const GREEN_LIGHT: Omit<ColorSudokuModePalette, "shape"> = {
  fill: "#1E9E5A",
  border: "#116B3B",
  bevel: "rgba(6, 78, 59, 0.36)",
  lockDot: "rgba(236, 253, 245, 0.86)",
  selectedRing: "#064E3B",
  selectedGlow: "none",
};

const GREEN_DARK: Omit<ColorSudokuModePalette, "shape"> = {
  fill: "#22A660",
  border: "#13683B",
  bevel: "rgba(6, 62, 46, 0.58)",
  lockDot: "rgba(209, 250, 229, 0.88)",
  selectedRing: "#86EFAC",
  selectedGlow: "0 0 10px rgba(134, 239, 172, 0.40)",
};

const BLUE_LIGHT: Omit<ColorSudokuModePalette, "shape"> = {
  fill: "#2F66D6",
  border: "#1C449E",
  bevel: "rgba(30, 58, 138, 0.38)",
  lockDot: "rgba(239, 246, 255, 0.88)",
  selectedRing: "#1E3A8A",
  selectedGlow: "none",
};

const BLUE_DARK: Omit<ColorSudokuModePalette, "shape"> = {
  fill: "#3B74E3",
  border: "#1F4B9E",
  bevel: "rgba(23, 45, 108, 0.58)",
  lockDot: "rgba(219, 234, 254, 0.90)",
  selectedRing: "#93C5FD",
  selectedGlow: "0 0 10px rgba(147, 197, 253, 0.42)",
};

/**
 * 3 Colors × 3 Shapes (9 Unique Symbols):
 * - 1, 2, 3 = Red (heart, circle, star)
 * - 4, 5, 6 = Green (heart, circle, star)
 * - 7, 8, 9 = Blue (heart, circle, star)
 * Given clues have NO center dot; Player-placed & Keypad tiles carry the centered dot.
 */
export const COLOR_SUDOKU_PALETTE: Record<number, ColorSudokuSwatch> = {
  1: {
    id: 1,
    name: "Red Heart",
    shape: "heart",
    light: { shape: "heart", ...RED_LIGHT },
    dark: { shape: "heart", ...RED_DARK },
  },
  2: {
    id: 2,
    name: "Red Circle",
    shape: "circle",
    light: { shape: "circle", ...RED_LIGHT },
    dark: { shape: "circle", ...RED_DARK },
  },
  3: {
    id: 3,
    name: "Red Star",
    shape: "star",
    light: { shape: "star", ...RED_LIGHT },
    dark: { shape: "star", ...RED_DARK },
  },
  4: {
    id: 4,
    name: "Green Heart",
    shape: "heart",
    light: { shape: "heart", ...GREEN_LIGHT },
    dark: { shape: "heart", ...GREEN_DARK },
  },
  5: {
    id: 5,
    name: "Green Circle",
    shape: "circle",
    light: { shape: "circle", ...GREEN_LIGHT },
    dark: { shape: "circle", ...GREEN_DARK },
  },
  6: {
    id: 6,
    name: "Green Star",
    shape: "star",
    light: { shape: "star", ...GREEN_LIGHT },
    dark: { shape: "star", ...GREEN_DARK },
  },
  7: {
    id: 7,
    name: "Blue Heart",
    shape: "heart",
    light: { shape: "heart", ...BLUE_LIGHT },
    dark: { shape: "heart", ...BLUE_DARK },
  },
  8: {
    id: 8,
    name: "Blue Circle",
    shape: "circle",
    light: { shape: "circle", ...BLUE_LIGHT },
    dark: { shape: "circle", ...BLUE_DARK },
  },
  9: {
    id: 9,
    name: "Blue Star",
    shape: "star",
    light: { shape: "star", ...BLUE_LIGHT },
    dark: { shape: "star", ...BLUE_DARK },
  },
};

export function getColorSudokuSwatch(
  value: number,
  darkMode: boolean
): ColorSudokuModePalette {
  const swatch = COLOR_SUDOKU_PALETTE[value] || COLOR_SUDOKU_PALETTE[1];
  return darkMode ? swatch.dark : swatch.light;
}

export type ColorSudokuDifficultyKey = "EASY" | "MEDIUM" | "HARD" | "EXPERT";

export interface ColorSudokuTrayTheme {
  trayBg: string;
  subBoxSeamBg: string;
  trayBorder: string;
  trayShadow: string;
  slotEven: string;
  slotOdd: string;
  slotEvenShadow: string;
  slotOddShadow: string;
  crosshairBg: string;
  crosshairBorder: string;
  activeEmptyBorder: string;
  activeEmptyBg: string;
}

/**
 * 2-Tone Molded 3x3 Skeleton with lifted Dark `subBoxSeamBg` (strictly dimmer than `trayBg`)
 * and uniform `slotEven` resting slots + solid `crosshairBg` sockets.
 */
export const COLOR_SUDOKU_TRAY_THEMES: Record<
  ColorSudokuDifficultyKey,
  Record<"light" | "dark", ColorSudokuTrayTheme>
> = {
  EASY: {
    light: {
      trayBg: "#7EC8AA",
      subBoxSeamBg: "#78C3A4",
      trayBorder: "#6EC3A2",
      trayShadow: "0 12px 32px rgba(6, 95, 70, 0.11)",
      slotEven: "#F6FBF9",
      slotOdd: "#F6FBF9",
      slotEvenShadow:
        "inset 0 1.5px 2.5px rgba(6, 78, 59, 0.16), inset 0 1px 1px rgba(6, 78, 59, 0.10)",
      slotOddShadow:
        "inset 0 1.5px 2.5px rgba(6, 78, 59, 0.16), inset 0 1px 1px rgba(6, 78, 59, 0.10)",
      crosshairBg: "#D6F3E7",
      crosshairBorder: "rgba(46, 168, 120, 0.26)",
      activeEmptyBorder: "#059669",
      activeEmptyBg: "#C5EBDC",
    },
    dark: {
      trayBg: "#215645",
      subBoxSeamBg: "#194436",
      trayBorder: "#25604D",
      trayShadow: "0 14px 36px rgba(0, 0, 0, 0.58)",
      slotEven: "#091914",
      slotOdd: "#091914",
      slotEvenShadow:
        "inset 0 2px 4px rgba(0, 0, 0, 0.72), inset 0 1px 1.5px rgba(0, 0, 0, 0.45)",
      slotOddShadow:
        "inset 0 2px 4px rgba(0, 0, 0, 0.72), inset 0 1px 1.5px rgba(0, 0, 0, 0.45)",
      crosshairBg: "#17372D",
      crosshairBorder: "rgba(52, 211, 153, 0.42)",
      activeEmptyBorder: "#34D399",
      activeEmptyBg: "#17372D",
    },
  },
  MEDIUM: {
    light: {
      trayBg: "#D7B462",
      subBoxSeamBg: "#CFA952",
      trayBorder: "#D5B159",
      trayShadow: "0 12px 32px rgba(133, 77, 14, 0.11)",
      slotEven: "#FDFBF3",
      slotOdd: "#FDFBF3",
      slotEvenShadow:
        "inset 0 1.5px 2.5px rgba(120, 53, 15, 0.16), inset 0 1px 1px rgba(120, 53, 15, 0.10)",
      slotOddShadow:
        "inset 0 1.5px 2.5px rgba(120, 53, 15, 0.16), inset 0 1px 1px rgba(120, 53, 15, 0.10)",
      crosshairBg: "#F6E9C6",
      crosshairBorder: "rgba(201, 138, 26, 0.26)",
      activeEmptyBorder: "#D97706",
      activeEmptyBg: "#F1E0AA",
    },
    dark: {
      trayBg: "#523E22",
      subBoxSeamBg: "#3E2E1A",
      trayBorder: "#5A4221",
      trayShadow: "0 14px 36px rgba(0, 0, 0, 0.58)",
      slotEven: "#171109",
      slotOdd: "#171109",
      slotEvenShadow:
        "inset 0 2px 4px rgba(0, 0, 0, 0.72), inset 0 1px 1.5px rgba(0, 0, 0, 0.45)",
      slotOddShadow:
        "inset 0 2px 4px rgba(0, 0, 0, 0.72), inset 0 1px 1.5px rgba(0, 0, 0, 0.45)",
      crosshairBg: "#362713",
      crosshairBorder: "rgba(251, 191, 36, 0.44)",
      activeEmptyBorder: "#FBBF24",
      activeEmptyBg: "#362713",
    },
  },
  HARD: {
    light: {
      trayBg: "#9A7CE4",
      subBoxSeamBg: "#9172DE",
      trayBorder: "#9F82E8",
      trayShadow: "0 12px 32px rgba(107, 33, 168, 0.12)",
      slotEven: "#FAF8FE",
      slotOdd: "#FAF8FE",
      slotEvenShadow:
        "inset 0 1.5px 2.5px rgba(88, 28, 135, 0.16), inset 0 1px 1px rgba(88, 28, 135, 0.10)",
      slotOddShadow:
        "inset 0 1.5px 2.5px rgba(88, 28, 135, 0.16), inset 0 1px 1px rgba(88, 28, 135, 0.10)",
      crosshairBg: "#E5DAF8",
      crosshairBorder: "rgba(126, 92, 214, 0.26)",
      activeEmptyBorder: "#7C3AED",
      activeEmptyBg: "#D9C9F0",
    },
    dark: {
      trayBg: "#433166",
      subBoxSeamBg: "#342650",
      trayBorder: "#4B3775",
      trayShadow: "0 14px 36px rgba(0, 0, 0, 0.58)",
      slotEven: "#130E1D",
      slotOdd: "#130E1D",
      slotEvenShadow:
        "inset 0 2px 4px rgba(0, 0, 0, 0.72), inset 0 1px 1.5px rgba(0, 0, 0, 0.45)",
      slotOddShadow:
        "inset 0 2px 4px rgba(0, 0, 0, 0.72), inset 0 1px 1.5px rgba(0, 0, 0, 0.45)",
      crosshairBg: "#2E2246",
      crosshairBorder: "rgba(167, 139, 250, 0.44)",
      activeEmptyBorder: "#A78BFA",
      activeEmptyBg: "#2E2246",
    },
  },
  EXPERT: {
    light: {
      trayBg: "#D685A1",
      subBoxSeamBg: "#CE7996",
      trayBorder: "#DC87A4",
      trayShadow: "0 12px 32px rgba(157, 23, 77, 0.11)",
      slotEven: "#FEF7F9",
      slotOdd: "#FEF7F9",
      slotEvenShadow:
        "inset 0 1.5px 2.5px rgba(136, 19, 55, 0.16), inset 0 1px 1px rgba(136, 19, 55, 0.10)",
      slotOddShadow:
        "inset 0 1.5px 2.5px rgba(136, 19, 55, 0.16), inset 0 1px 1px rgba(136, 19, 55, 0.10)",
      crosshairBg: "#F7D8E3",
      crosshairBorder: "rgba(206, 77, 120, 0.26)",
      activeEmptyBorder: "#E11D48",
      activeEmptyBg: "#F0C4D1",
    },
    dark: {
      trayBg: "#5B2B3E",
      subBoxSeamBg: "#462130",
      trayBorder: "#642E44",
      trayShadow: "0 14px 36px rgba(0, 0, 0, 0.58)",
      slotEven: "#190B11",
      slotOdd: "#190B11",
      slotEvenShadow:
        "inset 0 2px 4px rgba(0, 0, 0, 0.72), inset 0 1px 1.5px rgba(0, 0, 0, 0.45)",
      slotOddShadow:
        "inset 0 2px 4px rgba(0, 0, 0, 0.72), inset 0 1px 1.5px rgba(0, 0, 0, 0.45)",
      crosshairBg: "#3D1D2A",
      crosshairBorder: "rgba(251, 113, 133, 0.44)",
      activeEmptyBorder: "#FB7185",
      activeEmptyBg: "#3D1D2A",
    },
  },
};

export function getColorSudokuTrayTheme(
  difficulty: string,
  darkMode: boolean
): ColorSudokuTrayTheme {
  const key = difficulty.toUpperCase() as ColorSudokuDifficultyKey;
  const entry = COLOR_SUDOKU_TRAY_THEMES[key] || COLOR_SUDOKU_TRAY_THEMES.EASY;
  return darkMode ? entry.dark : entry.light;
}
