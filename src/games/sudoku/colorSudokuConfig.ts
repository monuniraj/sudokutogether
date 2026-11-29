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
  gradientTop: string;
  gradientBottom: string;
  topSpecular: string;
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

// Group 1 (1, 2, 3): Juicy Rose-Berry (was Red)
const RED_LIGHT: Omit<ColorSudokuModePalette, "shape"> = {
  fill: "#F43F5E",
  gradientTop: "#FB5672",
  gradientBottom: "#E11D48",
  topSpecular: "rgba(255, 255, 255, 0.44)",
  border: "#9F1239",
  bevel: "rgba(136, 19, 55, 0.34)",
  lockDot: "rgba(255, 255, 255, 0.94)",
  selectedRing: "#881337",
  selectedGlow: "none",
};

const RED_DARK: Omit<ColorSudokuModePalette, "shape"> = {
  fill: "#F43F5E",
  gradientTop: "#FB4E6B",
  gradientBottom: "#E11D48",
  topSpecular: "rgba(255, 255, 255, 0.26)",
  border: "#881337",
  bevel: "rgba(136, 19, 55, 0.56)",
  lockDot: "rgba(255, 255, 255, 0.94)",
  selectedRing: "#FDA4AF",
  selectedGlow: "0 0 10px rgba(253, 164, 175, 0.44)",
};

// Group 3 (4, 5, 6): Rich Golden Amber (was Green)
const GREEN_LIGHT: Omit<ColorSudokuModePalette, "shape"> = {
  fill: "#F59E0B",
  gradientTop: "#FBBF24",
  gradientBottom: "#D97706",
  topSpecular: "rgba(255, 255, 255, 0.48)",
  border: "#92400E",
  bevel: "rgba(120, 53, 15, 0.34)",
  lockDot: "rgba(255, 255, 255, 0.96)",
  selectedRing: "#78350F",
  selectedGlow: "none",
};

const GREEN_DARK: Omit<ColorSudokuModePalette, "shape"> = {
  fill: "#F59E0B",
  gradientTop: "#FBBF24",
  gradientBottom: "#D97706",
  topSpecular: "rgba(255, 255, 255, 0.28)",
  border: "#78350F",
  bevel: "rgba(120, 53, 15, 0.56)",
  lockDot: "rgba(255, 255, 255, 0.96)",
  selectedRing: "#FDE68A",
  selectedGlow: "0 0 10px rgba(253, 230, 138, 0.42)",
};

// Group 2 (7, 8, 9): Vibrant Ocean Sky (was Blue)
const BLUE_LIGHT: Omit<ColorSudokuModePalette, "shape"> = {
  fill: "#0EA5E9",
  gradientTop: "#38BDF8",
  gradientBottom: "#0284C7",
  topSpecular: "rgba(255, 255, 255, 0.46)",
  border: "#0369A1",
  bevel: "rgba(7, 89, 133, 0.34)",
  lockDot: "rgba(255, 255, 255, 0.94)",
  selectedRing: "#075985",
  selectedGlow: "none",
};

const BLUE_DARK: Omit<ColorSudokuModePalette, "shape"> = {
  fill: "#0EA5E9",
  gradientTop: "#38BDF8",
  gradientBottom: "#0284C7",
  topSpecular: "rgba(255, 255, 255, 0.26)",
  border: "#075985",
  bevel: "rgba(7, 89, 133, 0.56)",
  lockDot: "rgba(255, 255, 255, 0.94)",
  selectedRing: "#7DD3FC",
  selectedGlow: "0 0 10px rgba(125, 211, 252, 0.44)",
};

/**
 * 3 Colors × 3 Shapes (9 Unique Symbols — Mo Logic Option A):
 * - 1, 2, 3 = Rose-Berry (heart, circle, star)
 * - 4, 5, 6 = Golden Amber (heart, circle, star)
 * - 7, 8, 9 = Ocean Sky (heart, circle, star)
 * Given clues have NO center dot; Player-placed & Keypad tiles carry the centered dot.
 */
export const COLOR_SUDOKU_PALETTE: Record<number, ColorSudokuSwatch> = {
  1: {
    id: 1,
    name: "Rose Heart",
    shape: "heart",
    light: { shape: "heart", ...RED_LIGHT },
    dark: { shape: "heart", ...RED_DARK },
  },
  2: {
    id: 2,
    name: "Rose Circle",
    shape: "circle",
    light: { shape: "circle", ...RED_LIGHT },
    dark: { shape: "circle", ...RED_DARK },
  },
  3: {
    id: 3,
    name: "Rose Star",
    shape: "star",
    light: { shape: "star", ...RED_LIGHT },
    dark: { shape: "star", ...RED_DARK },
  },
  4: {
    id: 4,
    name: "Amber Heart",
    shape: "heart",
    light: { shape: "heart", ...GREEN_LIGHT },
    dark: { shape: "heart", ...GREEN_DARK },
  },
  5: {
    id: 5,
    name: "Amber Circle",
    shape: "circle",
    light: { shape: "circle", ...GREEN_LIGHT },
    dark: { shape: "circle", ...GREEN_DARK },
  },
  6: {
    id: 6,
    name: "Amber Star",
    shape: "star",
    light: { shape: "star", ...GREEN_LIGHT },
    dark: { shape: "star", ...GREEN_DARK },
  },
  7: {
    id: 7,
    name: "Sky Heart",
    shape: "heart",
    light: { shape: "heart", ...BLUE_LIGHT },
    dark: { shape: "heart", ...BLUE_DARK },
  },
  8: {
    id: 8,
    name: "Sky Circle",
    shape: "circle",
    light: { shape: "circle", ...BLUE_LIGHT },
    dark: { shape: "circle", ...BLUE_DARK },
  },
  9: {
    id: 9,
    name: "Sky Star",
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
