import type {
  ClassicGridSize,
  FlashTileCount,
  MemoryCardItem,
  MemoryCategoryId,
  MemoryFlashChipState,
  MemoryMode,
  MemoryTileState,
  SvgPrimitive,
} from "./memoryTypes";

export interface MemoryCategoryMeta {
  id: MemoryCategoryId;
  label: string;
  accentLight: string;
  accentDark: string;
  surfaceLight: string;
  surfaceDark: string;
}

export const MEMORY_CATEGORIES: readonly MemoryCategoryMeta[] = [
  {
    id: "nature",
    label: "Nature",
    accentLight: "#059669",
    accentDark: "#34D399",
    surfaceLight: "#ECFDF5",
    surfaceDark: "#122620",
  },
  {
    id: "animals",
    label: "Animals",
    accentLight: "#D97706",
    accentDark: "#FBBF24",
    surfaceLight: "#FEF3C7",
    surfaceDark: "#2A2012",
  },
  {
    id: "food",
    label: "Food",
    accentLight: "#E11D48",
    accentDark: "#FB7185",
    surfaceLight: "#FFE4E6",
    surfaceDark: "#2B151D",
  },
  {
    id: "space",
    label: "Space",
    accentLight: "#7C3AED",
    accentDark: "#A78BFA",
    surfaceLight: "#F3E8FF",
    surfaceDark: "#211936",
  },
  {
    id: "flags",
    label: "World Flags",
    accentLight: "#0284C7",
    accentDark: "#38BDF8",
    surfaceLight: "#E0F2FE",
    surfaceDark: "#132334",
  },
  {
    id: "everyday",
    label: "Everyday",
    accentLight: "#0D9488",
    accentDark: "#2DD4BF",
    surfaceLight: "#CCFBF1",
    surfaceDark: "#122827",
  },
] as const;

export const MEMORY_CARD_BACK_DIAMOND_PATH =
  "M12 3.5L14.5 9.5L20.5 12L14.5 14.5L12 20.5L9.5 14.5L3.5 12L9.5 9.5Z";
export const MEMORY_CARD_BACK_INNER_PATH =
  "M12 7.5L13.4 10.6L16.5 12L13.4 13.4L12 16.5L10.6 13.4L7.5 12L10.6 10.6Z";

const p = (d: string, fill = "currentColor"): SvgPrimitive => ({
  tag: "path",
  d,
  fill,
});
const ps = (d: string, stroke = "currentColor", strokeWidth = 2): SvgPrimitive => ({
  tag: "path",
  d,
  fill: "none",
  stroke,
  strokeWidth,
});
const c = (cx: number, cy: number, r: number, fill = "currentColor"): SvgPrimitive => ({
  tag: "circle",
  cx,
  cy,
  r,
  fill,
});
const cs = (cx: number, cy: number, r: number, stroke = "currentColor", strokeWidth = 2): SvgPrimitive => ({
  tag: "circle",
  cx,
  cy,
  r,
  fill: "none",
  stroke,
  strokeWidth,
});
const rc = (
  x: number,
  y: number,
  width: number,
  height: number,
  fill = "currentColor",
  rx = 0
): SvgPrimitive => ({
  tag: "rect",
  x,
  y,
  width,
  height,
  rx,
  fill,
});
const pg = (points: string, fill = "currentColor"): SvgPrimitive => ({
  tag: "polygon",
  points,
  fill,
});
const ln = (x1: number, y1: number, x2: number, y2: number, stroke = "currentColor", strokeWidth = 2): SvgPrimitive => ({
  tag: "line",
  x1,
  y1,
  x2,
  y2,
  stroke,
  strokeWidth,
});

export const MEMORY_CARD_ITEMS: readonly MemoryCardItem[] = [
  // ==========================================
  // 1. NATURE (18 distinct offline items)
  // ==========================================
  {
    id: "nat-pine",
    category: "nature",
    label: "Pine",
    hexLight: "#059669",
    hexDark: "#34D399",
    primitives: [pg("12,3 5,11 9,11 4,17 20,17 15,11 19,11"), rc(10.5, 17, 3, 4, "currentColor", 1)],
  },
  {
    id: "nat-leaf",
    category: "nature",
    label: "Leaf",
    hexLight: "#16A34A",
    hexDark: "#4ADE80",
    primitives: [
      p("M5 19C5 10 11 4 19 4C19 12 13 18 5 19Z"),
      ln(5, 19, 15, 9, "#FFFFFF", 1.6),
    ],
  },
  {
    id: "nat-sun",
    category: "nature",
    label: "Sun",
    hexLight: "#D97706",
    hexDark: "#FBBF24",
    primitives: [
      c(12, 12, 4.5),
      ln(12, 3, 12, 5.5),
      ln(12, 18.5, 12, 21),
      ln(3, 12, 5.5, 12),
      ln(18.5, 12, 21, 12),
      ln(5.6, 5.6, 7.4, 7.4),
      ln(16.6, 16.6, 18.4, 18.4),
      ln(18.4, 5.6, 16.6, 7.4),
      ln(7.4, 16.6, 5.6, 18.4),
    ],
  },
  {
    id: "nat-cloud",
    category: "nature",
    label: "Cloud",
    hexLight: "#0284C7",
    hexDark: "#38BDF8",
    primitives: [
      p("M6.5 18H18C20.2 18 21.5 16.4 21.5 14.5C21.5 12.6 20 11.1 18.1 11C17.4 7.9 14.7 6 11.8 6C8.6 6 6.2 8.4 6 11.4C4.2 11.8 3 13.3 3 15C3 16.8 4.5 18 6.5 18Z"),
    ],
  },
  {
    id: "nat-drop",
    category: "nature",
    label: "Raindrop",
    hexLight: "#0EA5E9",
    hexDark: "#7DD3FC",
    primitives: [p("M12 3C12 3 6 10.5 6 14.8C6 18.2 8.7 21 12 21C15.3 21 18 18.2 18 14.8C18 10.5 12 3 12 3Z")],
  },
  {
    id: "nat-flower",
    category: "nature",
    label: "Blossom",
    hexLight: "#DB2777",
    hexDark: "#F472B6",
    primitives: [
      c(12, 6, 3),
      c(17.5, 10, 3),
      c(15.5, 16.5, 3),
      c(8.5, 16.5, 3),
      c(6.5, 10, 3),
      c(12, 12, 2.6, "#FDE68A"),
    ],
  },
  {
    id: "nat-snow",
    category: "nature",
    label: "Snowflake",
    hexLight: "#2563EB",
    hexDark: "#60A5FA",
    primitives: [
      ln(12, 3, 12, 21),
      ln(4.2, 7.5, 19.8, 16.5),
      ln(19.8, 7.5, 4.2, 16.5),
      c(12, 12, 2.2),
    ],
  },
  {
    id: "nat-mountain",
    category: "nature",
    label: "Mountain",
    hexLight: "#4F46E5",
    hexDark: "#818CF8",
    primitives: [pg("3,19 9.5,7 14,15 16.5,11 21,19")],
  },
  {
    id: "nat-wave",
    category: "nature",
    label: "Wave",
    hexLight: "#0891B2",
    hexDark: "#22D3EE",
    primitives: [
      ps("M3 10C5.5 7.5 8.5 7.5 11 10C13.5 12.5 16.5 12.5 21 10", "currentColor", 2.4),
      ps("M3 15.5C5.5 13 8.5 13 11 15.5C13.5 18 16.5 18 21 15.5", "currentColor", 2.4),
    ],
  },
  {
    id: "nat-bolt",
    category: "nature",
    label: "Lightning",
    hexLight: "#CA8A04",
    hexDark: "#FACC15",
    primitives: [pg("13,2 5,13 11,13 10,22 19,10 13,10")],
  },
  {
    id: "nat-acorn",
    category: "nature",
    label: "Acorn",
    hexLight: "#B45309",
    hexDark: "#F59E0B",
    primitives: [
      p("M6 11C6 7.8 8.7 5.5 12 5.5C15.3 5.5 18 7.8 18 11H6Z"),
      ln(12, 3, 12, 5.5),
      p("M7.5 12H16.5V14.5C16.5 17.8 14.5 20.2 12 21C9.5 20.2 7.5 17.8 7.5 14.5V12Z"),
    ],
  },
  {
    id: "nat-mushroom",
    category: "nature",
    label: "Mushroom",
    hexLight: "#E11D48",
    hexDark: "#FB7185",
    primitives: [
      p("M4 13C4 7.5 7.6 4 12 4C16.4 4 20 7.5 20 13H4Z"),
      rc(9.5, 13, 5, 7, "currentColor", 1.8),
      c(9, 9, 1.3, "#FFFFFF"),
      c(14.5, 10, 1.1, "#FFFFFF"),
    ],
  },
  {
    id: "nat-cactus",
    category: "nature",
    label: "Cactus",
    hexLight: "#15803D",
    hexDark: "#4ADE80",
    primitives: [
      rc(10, 4, 4, 16, "currentColor", 2),
      ps("M10 13H7C5.9 13 5 12.1 5 11V8", "currentColor", 2.4),
      ps("M14 11H17C18.1 11 19 10.1 19 9V7", "currentColor", 2.4),
    ],
  },
  {
    id: "nat-clover",
    category: "nature",
    label: "Clover",
    hexLight: "#10B981",
    hexDark: "#34D399",
    primitives: [
      c(9, 8.5, 3.3),
      c(15, 8.5, 3.3),
      c(9, 14, 3.3),
      c(15, 14, 3.3),
      ps("M12 14V20.5", "currentColor", 2),
    ],
  },
  {
    id: "nat-pebble",
    category: "nature",
    label: "Stone",
    hexLight: "#475569",
    hexDark: "#94A3B8",
    primitives: [
      p("M4 15.5C4 11.2 7.5 8.5 12.5 8.5C17.2 8.5 20 11 20 15C20 18 17 19.5 12 19.5C7 19.5 4 18.2 4 15.5Z"),
      ps("M8 13.5C9.5 12.2 12 12 14 12.5", "#FFFFFF", 1.6),
    ],
  },
  {
    id: "nat-moon",
    category: "nature",
    label: "Crescent",
    hexLight: "#7C3AED",
    hexDark: "#C4B5FD",
    primitives: [p("M15.8 4.4C11.4 4.8 8 8.5 8 13C8 17.5 11.4 20.6 15.8 20.2C11.9 21.8 6.5 19.3 5.5 14.2C4.5 9.2 8.7 4.2 15.8 4.4Z")],
  },
  {
    id: "nat-volcano",
    category: "nature",
    label: "Peak",
    hexLight: "#EA580C",
    hexDark: "#FB923C",
    primitives: [
      pg("3,20 9,9 15,9 21,20"),
      c(12, 5.5, 2.2),
      c(9.5, 4, 1.2),
      c(15, 4.3, 1.3),
    ],
  },
  {
    id: "nat-rainbow",
    category: "nature",
    label: "Rainbow",
    hexLight: "#9333EA",
    hexDark: "#C084FC",
    primitives: [
      ps("M4 18C4 12.5 7.6 8 12 8C16.4 8 20 12.5 20 18", "currentColor", 2.3),
      ps("M7.5 18C7.5 14.5 9.5 11.8 12 11.8C14.5 11.8 16.5 14.5 16.5 18", "currentColor", 2),
      ps("M10.5 18C10.5 16.2 11.2 15.2 12 15.2C12.8 15.2 13.5 16.2 13.5 18", "currentColor", 1.8),
    ],
  },

  // ==========================================
  // 2. ANIMALS (18 distinct offline items)
  // ==========================================
  {
    id: "ani-cat",
    category: "animals",
    label: "Cat",
    hexLight: "#D97706",
    hexDark: "#FBBF24",
    primitives: [
      pg("5,11 6,4 10,8 14,8 18,4 19,11"),
      p("M5 10.5C5 15.5 8 19.5 12 19.5C16 19.5 19 15.5 19 10.5H5Z"),
      c(9.5, 13, 1.1, "#FFFFFF"),
      c(14.5, 13, 1.1, "#FFFFFF"),
    ],
  },
  {
    id: "ani-owl",
    category: "animals",
    label: "Owl",
    hexLight: "#7C3AED",
    hexDark: "#A78BFA",
    primitives: [
      p("M6 11C6 7.2 8.7 5 12 5C15.3 5 18 7.2 18 11V16C18 18.8 15.3 20.5 12 20.5C8.7 20.5 6 18.8 6 16V11Z"),
      c(9.4, 10.5, 1.8, "#FFFFFF"),
      c(14.6, 10.5, 1.8, "#FFFFFF"),
      pg("11,13 13,13 12,15", "#FBBF24"),
    ],
  },
  {
    id: "ani-fish",
    category: "animals",
    label: "Fish",
    hexLight: "#0284C7",
    hexDark: "#38BDF8",
    primitives: [
      p("M3 12L7.5 8.5V15.5L3 12Z"),
      p("M7 12C8.5 7.5 15.5 7 20.5 12C15.5 17 8.5 16.5 7 12Z"),
      c(16.5, 11.2, 1.1, "#FFFFFF"),
    ],
  },
  {
    id: "ani-butterfly",
    category: "animals",
    label: "Butterfly",
    hexLight: "#DB2777",
    hexDark: "#F472B6",
    primitives: [
      p("M12 11C9.5 6 4 6 4 10.5C4 13.5 8.5 14 12 13Z"),
      p("M12 11C14.5 6 20 6 20 10.5C20 13.5 15.5 14 12 13Z"),
      p("M12 13C8.5 14 5.5 16.5 6.5 19C8 20.5 11 18 12 15.5Z"),
      p("M12 13C15.5 14 18.5 16.5 17.5 19C16 20.5 13 18 12 15.5Z"),
      rc(11.2, 7, 1.6, 11, "currentColor", 0.8),
    ],
  },
  {
    id: "ani-paw",
    category: "animals",
    label: "Paw",
    hexLight: "#EA580C",
    hexDark: "#FB923C",
    primitives: [
      c(6.5, 9.5, 1.8),
      c(10, 6.5, 1.9),
      c(14, 6.5, 1.9),
      c(17.5, 9.5, 1.8),
      p("M8 14.5C8 12.2 9.8 11 12 11C14.2 11 16 12.2 16 14.5C16 17.2 14.2 19 12 19C9.8 19 8 17.2 8 14.5Z"),
    ],
  },
  {
    id: "ani-feather",
    category: "animals",
    label: "Feather",
    hexLight: "#0D9488",
    hexDark: "#2DD4BF",
    primitives: [
      p("M18.5 4.5C13 4.5 8.5 8.5 6.5 15.5L4.5 19.5L8.5 17.5C15.5 15.5 19.5 11 18.5 4.5Z"),
      ln(5, 19, 16, 8, "#FFFFFF", 1.5),
    ],
  },
  {
    id: "ani-shell",
    category: "animals",
    label: "Shell",
    hexLight: "#E11D48",
    hexDark: "#FDA4AF",
    primitives: [
      p("M4 13.5C4 8.5 7.6 5.5 12 5.5C16.4 5.5 20 8.5 20 13.5L15 19.5H9L4 13.5Z"),
      ln(12, 6, 12, 19, "#FFFFFF", 1.3),
      ln(8.5, 7, 10.5, 19, "#FFFFFF", 1.3),
      ln(15.5, 7, 13.5, 19, "#FFFFFF", 1.3),
    ],
  },
  {
    id: "ani-ladybug",
    category: "animals",
    label: "Ladybug",
    hexLight: "#DC2626",
    hexDark: "#F87171",
    primitives: [
      c(12, 13.5, 6.5),
      p("M9 7.5C9 5.5 10.3 4.5 12 4.5C13.7 4.5 15 5.5 15 7.5H9Z"),
      ln(12, 7.5, 12, 20, "#FFFFFF", 1.5),
      c(9.2, 12, 1, "#FFFFFF"),
      c(14.8, 12, 1, "#FFFFFF"),
      c(9.6, 16, 1, "#FFFFFF"),
      c(14.4, 16, 1, "#FFFFFF"),
    ],
  },
  {
    id: "ani-whale",
    category: "animals",
    label: "Whale",
    hexLight: "#2563EB",
    hexDark: "#60A5FA",
    primitives: [
      p("M4 13C4 9.2 7.5 7 12.5 7C16 7 18.5 8.8 18.5 12.5H20.5L21.5 10L22 14.5H17C16 17 13 18.5 9.5 18.5C6.2 18.5 4 16.3 4 13Z"),
      c(8.5, 12, 1, "#FFFFFF"),
    ],
  },
  {
    id: "ani-fox",
    category: "animals",
    label: "Fox",
    hexLight: "#EA580C",
    hexDark: "#FDBA74",
    primitives: [
      pg("5,6 10,9.5 14,9.5 19,6 19,14 12,20 5,14"),
      c(9.5, 13, 1, "#FFFFFF"),
      c(14.5, 13, 1, "#FFFFFF"),
    ],
  },
  {
    id: "ani-bunny",
    category: "animals",
    label: "Bunny",
    hexLight: "#EC4899",
    hexDark: "#F9A8D4",
    primitives: [
      rc(7.5, 3, 3, 8, "currentColor", 1.5),
      rc(13.5, 3, 3, 8, "currentColor", 1.5),
      c(12, 14.5, 5.5),
      c(10, 14, 1, "#FFFFFF"),
      c(14, 14, 1, "#FFFFFF"),
    ],
  },
  {
    id: "ani-duck",
    category: "animals",
    label: "Duck",
    hexLight: "#CA8A04",
    hexDark: "#FDE047",
    primitives: [
      c(9.5, 8.5, 3.5),
      pg("5.5,8.5 3,9.5 6,10.8", "#F97316"),
      p("M8 12.5H17.5C19 12.5 20 13.8 19.5 15.5C18.8 18 16.5 19.5 13 19.5H10C7.5 19.5 6 17.5 6 15C6 13.6 6.8 12.5 8 12.5Z"),
    ],
  },
  {
    id: "ani-turtle",
    category: "animals",
    label: "Turtle",
    hexLight: "#16A34A",
    hexDark: "#4ADE80",
    primitives: [
      p("M5 14.5C5 10.2 8.2 7.5 12 7.5C15.8 7.5 19 10.2 19 14.5H5Z"),
      c(20, 13, 2),
      rc(7, 15, 2.5, 3.5, "currentColor", 1),
      rc(14.5, 15, 2.5, 3.5, "currentColor", 1),
    ],
  },
  {
    id: "ani-bird",
    category: "animals",
    label: "Songbird",
    hexLight: "#0EA5E9",
    hexDark: "#7DD3FC",
    primitives: [
      p("M19 7.5C16.5 6 13.5 7 12.5 9.5C10 9.5 6.5 11 4.5 14.5H14.5C17.5 14.5 19.5 12 19.5 9.5L21.5 8.5L19 7.5Z"),
      ln(10, 14.5, 10, 19),
      ln(13.5, 14.5, 13.5, 19),
    ],
  },
  {
    id: "ani-bee",
    category: "animals",
    label: "Bee",
    hexLight: "#D97706",
    hexDark: "#FCD34D",
    primitives: [
      c(9.5, 8.5, 2.8, "currentColor"),
      c(14.5, 8.5, 2.8, "currentColor"),
      rc(7.5, 11, 9, 7, "currentColor", 3.5),
      ln(10.5, 11, 10.5, 18, "#FFFFFF", 1.5),
      ln(13.5, 11, 13.5, 18, "#FFFFFF", 1.5),
    ],
  },
  {
    id: "ani-octopus",
    category: "animals",
    label: "Octopus",
    hexLight: "#9333EA",
    hexDark: "#C084FC",
    primitives: [
      c(12, 9.5, 5.2),
      ps("M7 14C6 17 5 18.5 4.5 19.5", "currentColor", 2),
      ps("M10 14.5C9.5 17 9 18.8 8.5 20", "currentColor", 2),
      ps("M14 14.5C14.5 17 15 18.8 15.5 20", "currentColor", 2),
      ps("M17 14C18 17 19 18.5 19.5 19.5", "currentColor", 2),
      c(10, 9.5, 1, "#FFFFFF"),
      c(14, 9.5, 1, "#FFFFFF"),
    ],
  },
  {
    id: "ani-deer",
    category: "animals",
    label: "Stag",
    hexLight: "#B45309",
    hexDark: "#FBBF24",
    primitives: [
      pg("8,11 16,11 14,19 10,19"),
      ps("M9.5 11L6 4.5M7.8 8L5 8.5M14.5 11L18 4.5M16.2 8L19 8.5", "currentColor", 2),
    ],
  },
  {
    id: "ani-starfish",
    category: "animals",
    label: "Starfish",
    hexLight: "#E11D48",
    hexDark: "#FB7185",
    primitives: [
      pg("12,3 14.6,8.8 20.8,9.5 16.1,13.7 17.4,19.8 12,16.7 6.6,19.8 7.9,13.7 3.2,9.5 9.4,8.8"),
      c(12, 12, 1.2, "#FFFFFF"),
    ],
  },

  // ==========================================
  // 3. FOOD (18 distinct offline items)
  // ==========================================
  {
    id: "foo-apple",
    category: "food",
    label: "Apple",
    hexLight: "#DC2626",
    hexDark: "#F87171",
    primitives: [
      p("M12 7.5C9 6.5 5.5 8.5 5.5 13C5.5 17.2 8.5 20.5 11 20.5C11.6 20.5 12 20 12 20C12 20 12.4 20.5 13 20.5C15.5 20.5 18.5 17.2 18.5 13C18.5 8.5 15 6.5 12 7.5Z"),
      ps("M12 7.5V4.5C13.5 4 14.5 4.2 15.5 5", "#16A34A", 2),
    ],
  },
  {
    id: "foo-cherry",
    category: "food",
    label: "Cherry",
    hexLight: "#E11D48",
    hexDark: "#FB7185",
    primitives: [
      c(8, 16.5, 3.6),
      c(16, 16.5, 3.6),
      ps("M8 13C8.5 8.5 11.5 5 14 4.5C14.5 7 15.5 10.5 16 13", "#16A34A", 2),
    ],
  },
  {
    id: "foo-lemon",
    category: "food",
    label: "Lemon",
    hexLight: "#CA8A04",
    hexDark: "#FDE047",
    primitives: [
      p("M4 12C6 7.5 10.5 6.5 15 7.5C17.5 8 19.5 10 20 12C19.5 14 17.5 16 15 16.5C10.5 17.5 6 16.5 4 12Z"),
      c(18.5, 7, 1.8, "#16A34A"),
    ],
  },
  {
    id: "foo-melon",
    category: "food",
    label: "Melon",
    hexLight: "#16A34A",
    hexDark: "#4ADE80",
    primitives: [
      p("M4 10H20C20 15 16.4 19 12 19C7.6 19 4 15 4 10Z", "#E11D48"),
      ps("M4 10C4 15 7.6 19 12 19C16.4 19 20 15 20 10", "currentColor", 2.5),
      c(9.5, 13, 0.9, "#FFFFFF"),
      c(12, 14.5, 0.9, "#FFFFFF"),
      c(14.5, 13, 0.9, "#FFFFFF"),
    ],
  },
  {
    id: "foo-croissant",
    category: "food",
    label: "Croissant",
    hexLight: "#D97706",
    hexDark: "#FBBF24",
    primitives: [
      p("M4 15C5 9.5 8.5 7.5 12 7.5C15.5 7.5 19 9.5 20 15C18 16.5 15.5 15.5 14.5 14H9.5C8.5 15.5 6 16.5 4 15Z"),
      ln(9.5, 8.5, 8.5, 14, "#FFFFFF", 1.3),
      ln(14.5, 8.5, 15.5, 14, "#FFFFFF", 1.3),
    ],
  },
  {
    id: "foo-coffee",
    category: "food",
    label: "Coffee",
    hexLight: "#92400E",
    hexDark: "#F59E0B",
    primitives: [
      p("M5 9H16V15C16 17.8 13.8 20 11 20H10C7.2 20 5 17.8 5 15V9Z"),
      ps("M16 10.5H18C19.1 10.5 20 11.4 20 12.5C20 13.6 19.1 14.5 18 14.5H16", "currentColor", 2),
      ln(8.5, 4.5, 8.5, 7),
      ln(12.5, 4.5, 12.5, 7),
    ],
  },
  {
    id: "foo-teacup",
    category: "food",
    label: "Matcha",
    hexLight: "#059669",
    hexDark: "#34D399",
    primitives: [
      p("M4 11H18V14C18 16.8 15.8 19 13 19H9C6.2 19 4 16.8 4 14V11Z"),
      ln(6, 20.5, 16, 20.5),
      ps("M18 12H19.5C20.3 12 21 12.7 21 13.5C21 14.3 20.3 15 19.5 15H18", "currentColor", 1.8),
    ],
  },
  {
    id: "foo-pretzel",
    category: "food",
    label: "Pretzel",
    hexLight: "#B45309",
    hexDark: "#FDBA74",
    primitives: [
      ps("M7 18C4.5 16.5 4 12 6.5 9C9 6.5 12 9 12 13C12 16 9.5 18.5 7 18Z", "currentColor", 2.2),
      ps("M17 18C19.5 16.5 20 12 17.5 9C15 6.5 12 9 12 13C12 16 14.5 18.5 17 18Z", "currentColor", 2.2),
    ],
  },
  {
    id: "foo-cupcake",
    category: "food",
    label: "Cupcake",
    hexLight: "#DB2777",
    hexDark: "#F472B6",
    primitives: [
      p("M6 12C6 8.5 8.7 6 12 6C15.3 6 18 8.5 18 12H6Z"),
      pg("6.5,13 17.5,13 15.5,20 8.5,20"),
      c(12, 4.5, 1.5, "#E11D48"),
    ],
  },
  {
    id: "foo-berry",
    category: "food",
    label: "Berry",
    hexLight: "#E11D48",
    hexDark: "#FB7185",
    primitives: [
      p("M6.5 10C6.5 7.5 9 6.5 12 6.5C15 6.5 17.5 7.5 17.5 10C17.5 14.5 14.5 19.5 12 20.5C9.5 19.5 6.5 14.5 6.5 10Z"),
      pg("8,6 12,3.5 16,6 12,7.5", "#16A34A"),
    ],
  },
  {
    id: "foo-carrot",
    category: "food",
    label: "Carrot",
    hexLight: "#EA580C",
    hexDark: "#FB923C",
    primitives: [
      p("M14.5 6.5L17.5 9.5L7.5 19.5L4.5 16.5L14.5 6.5Z"),
      ps("M16 7.5L18.5 4M16.5 8.5L20 7", "#16A34A", 2),
    ],
  },
  {
    id: "foo-avocado",
    category: "food",
    label: "Avocado",
    hexLight: "#15803D",
    hexDark: "#4ADE80",
    primitives: [
      p("M8 10C8 6.5 9.8 4 12 4C14.2 4 16 6.5 16 10C16 13 17.5 14.5 17.5 16.8C17.5 19.2 15 20.8 12 20.8C9 20.8 6.5 19.2 6.5 16.8C6.5 14.5 8 13 8 10Z"),
      c(12, 15.8, 2.5, "#92400E"),
    ],
  },
  {
    id: "foo-pineapple",
    category: "food",
    label: "Pineapple",
    hexLight: "#CA8A04",
    hexDark: "#FACC15",
    primitives: [
      pg("9,8 12,3 15,8", "#16A34A"),
      rc(7.5, 8.5, 9, 12, "currentColor", 4.5),
      ln(9, 12, 15, 16, "#FFFFFF", 1.2),
      ln(15, 12, 9, 16, "#FFFFFF", 1.2),
    ],
  },
  {
    id: "foo-cheese",
    category: "food",
    label: "Cheese",
    hexLight: "#EAB308",
    hexDark: "#FDE047",
    primitives: [
      pg("4,10 14,5 20,10 20,18 4,18"),
      c(9.5, 14, 1.4, "#FFFFFF"),
      c(15, 15.5, 1.1, "#FFFFFF"),
      c(14.5, 11.5, 1, "#FFFFFF"),
    ],
  },
  {
    id: "foo-pizza",
    category: "food",
    label: "Pizza",
    hexLight: "#EA580C",
    hexDark: "#FB923C",
    primitives: [
      pg("12,20 4.5,6.5 19.5,6.5"),
      c(10.5, 11, 1.3, "#FFFFFF"),
      c(14, 10.5, 1.2, "#FFFFFF"),
      c(12, 14.5, 1.2, "#FFFFFF"),
    ],
  },
  {
    id: "foo-donut",
    category: "food",
    label: "Donut",
    hexLight: "#9333EA",
    hexDark: "#C084FC",
    primitives: [c(12, 12, 7.5), c(12, 12, 2.7, "#FFFFFF")],
  },
  {
    id: "foo-candy",
    category: "food",
    label: "Candy",
    hexLight: "#EC4899",
    hexDark: "#F472B6",
    primitives: [
      c(12, 12, 4.5),
      pg("4,8 8,11 8,13 4,16"),
      pg("20,8 16,11 16,13 20,16"),
    ],
  },
  {
    id: "foo-cone",
    category: "food",
    label: "Gelato",
    hexLight: "#0EA5E9",
    hexDark: "#7DD3FC",
    primitives: [
      c(12, 8.5, 4.5),
      pg("8,11.5 16,11.5 12,21"),
    ],
  },

  // ==========================================
  // 4. SPACE (18 distinct offline items)
  // ==========================================
  {
    id: "spa-planet",
    category: "space",
    label: "Saturn",
    hexLight: "#7C3AED",
    hexDark: "#A78BFA",
    primitives: [
      c(12, 12, 5),
      ps("M3.5 14.5C7 16.8 17 11.2 20.5 9.5", "currentColor", 2.2),
    ],
  },
  {
    id: "spa-rocket",
    category: "space",
    label: "Rocket",
    hexLight: "#4F46E5",
    hexDark: "#818CF8",
    primitives: [
      p("M12 3C15.5 6.5 16.5 11.5 15 16H9C7.5 11.5 8.5 6.5 12 3Z"),
      pg("9,13 5.5,16.5 9,16.5"),
      pg("15,13 18.5,16.5 15,16.5"),
      c(12, 10, 1.5, "#FFFFFF"),
      pg("10.5,16.5 13.5,16.5 12,21", "#F59E0B"),
    ],
  },
  {
    id: "spa-star",
    category: "space",
    label: "North Star",
    hexLight: "#D97706",
    hexDark: "#FBBF24",
    primitives: [p(MEMORY_CARD_BACK_DIAMOND_PATH)],
  },
  {
    id: "spa-comet",
    category: "space",
    label: "Comet",
    hexLight: "#0284C7",
    hexDark: "#38BDF8",
    primitives: [
      c(8, 16, 3.8),
      ln(10, 11.5, 18.5, 4.5),
      ln(12.5, 14, 20, 8),
    ],
  },
  {
    id: "spa-telescope",
    category: "space",
    label: "Telescope",
    hexLight: "#4338CA",
    hexDark: "#A5B4FC",
    primitives: [
      pg("5,11 17.5,5.5 19,9 6.5,14.5"),
      ln(12, 12.5, 8.5, 20),
      ln(12, 12.5, 15.5, 20),
    ],
  },
  {
    id: "spa-satellite",
    category: "space",
    label: "Satellite",
    hexLight: "#0891B2",
    hexDark: "#22D3EE",
    primitives: [
      rc(9.5, 9.5, 5, 5, "currentColor", 1.2),
      rc(3, 10.5, 5, 3, "currentColor", 0.8),
      rc(16, 10.5, 5, 3, "currentColor", 0.8),
      ps("M12 14.5V18M9.5 18H14.5", "currentColor", 1.8),
    ],
  },
  {
    id: "spa-helmet",
    category: "space",
    label: "Astronaut",
    hexLight: "#6D28D9",
    hexDark: "#C4B5FD",
    primitives: [
      c(12, 11.5, 6.5),
      rc(8, 9, 8, 5, "#FFFFFF", 2.2),
      rc(7, 18, 10, 2.5, "currentColor", 1.2),
    ],
  },
  {
    id: "spa-eclipse",
    category: "space",
    label: "Eclipse",
    hexLight: "#1D4ED8",
    hexDark: "#93C5FD",
    primitives: [
      cs(10, 12, 5.5, "currentColor", 2.2),
      c(14.5, 12, 5.5),
    ],
  },
  {
    id: "spa-orbit",
    category: "space",
    label: "Orbit",
    hexLight: "#7C3AED",
    hexDark: "#A78BFA",
    primitives: [
      c(12, 12, 2.5),
      cs(12, 12, 7.5, "currentColor", 1.8),
      c(17.5, 7, 1.8),
    ],
  },
  {
    id: "spa-meteor",
    category: "space",
    label: "Asteroid",
    hexLight: "#64748B",
    hexDark: "#CBD5E1",
    primitives: [
      pg("7,6 15,4.5 19.5,9.5 17.5,17 9.5,19.5 4.5,13"),
      c(10, 10.5, 1.4, "#FFFFFF"),
      c(14.5, 14, 1.1, "#FFFFFF"),
    ],
  },
  {
    id: "spa-constellation",
    category: "space",
    label: "Gemini",
    hexLight: "#6366F1",
    hexDark: "#A5B4FC",
    primitives: [
      ln(5, 15, 9.5, 8),
      ln(9.5, 8, 14.5, 11.5),
      ln(14.5, 11.5, 19, 6),
      c(5, 15, 1.8),
      c(9.5, 8, 1.8),
      c(14.5, 11.5, 1.8),
      c(19, 6, 1.8),
    ],
  },
  {
    id: "spa-nebula",
    category: "space",
    label: "Nebula",
    hexLight: "#9333EA",
    hexDark: "#D8B4FE",
    primitives: [
      ps("M12 12C12 10.3 13.4 9 15 9C17.2 9 19 10.8 19 13C19 16.3 16.3 19 13 19C8.6 19 5 15.4 5 11C5 6.6 8.6 3.5 13 3.5", "currentColor", 2.2),
    ],
  },
  {
    id: "spa-crater",
    category: "space",
    label: "Moon",
    hexLight: "#475569",
    hexDark: "#E2E8F0",
    primitives: [
      c(12, 12, 7.5),
      c(9, 10, 1.5, "#FFFFFF"),
      c(14.5, 13.5, 1.8, "#FFFFFF"),
      c(13.5, 8.5, 1, "#FFFFFF"),
    ],
  },
  {
    id: "spa-solar",
    category: "space",
    label: "Nova",
    hexLight: "#EA580C",
    hexDark: "#FB923C",
    primitives: [
      c(12, 12, 3.2),
      pg("12,2.5 13.5,7 10.5,7"),
      pg("12,21.5 13.5,17 10.5,17"),
      pg("2.5,12 7,13.5 7,10.5"),
      pg("21.5,12 17,13.5 17,10.5"),
    ],
  },
  {
    id: "spa-ufo",
    category: "space",
    label: "Saucer",
    hexLight: "#0D9488",
    hexDark: "#2DD4BF",
    primitives: [
      p("M8 12C8 8.7 9.8 7 12 7C14.2 7 16 8.7 16 12H8Z"),
      rc(3.5, 11.5, 17, 4, "currentColor", 2),
      c(8, 13.5, 0.9, "#FFFFFF"),
      c(12, 13.5, 0.9, "#FFFFFF"),
      c(16, 13.5, 0.9, "#FFFFFF"),
    ],
  },
  {
    id: "spa-station",
    category: "space",
    label: "Orbiter",
    hexLight: "#2563EB",
    hexDark: "#60A5FA",
    primitives: [
      rc(4, 11, 16, 2, "currentColor", 1),
      rc(5, 6, 2.5, 12, "currentColor", 1),
      rc(16.5, 6, 2.5, 12, "currentColor", 1),
      c(12, 12, 2.8),
    ],
  },
  {
    id: "spa-void",
    category: "space",
    label: "Horizon",
    hexLight: "#5B21B6",
    hexDark: "#A78BFA",
    primitives: [
      cs(12, 12, 7.5, "currentColor", 1.8),
      cs(12, 12, 4.8, "currentColor", 1.8),
      c(12, 12, 2.3),
    ],
  },
  {
    id: "spa-shooting",
    category: "space",
    label: "Meteor",
    hexLight: "#D97706",
    hexDark: "#FDE047",
    primitives: [
      pg("16,4 17.2,7.2 20.5,8.2 17.8,10.3 18.8,13.5 16,11.8 13.2,13.5 14.2,10.3 11.5,8.2 14.8,7.2"),
      ln(4, 19, 11, 12),
      ln(7.5, 20, 12.5, 15),
    ],
  },

  // ==========================================
  // 5. WORLD FLAGS (18 distinct offline items)
  // ==========================================
  {
    id: "flg-jp",
    category: "flags",
    label: "Japan",
    hexLight: "#DC2626",
    hexDark: "#F87171",
    primitives: [rc(2.5, 5, 19, 14, "#F8FAFC", 2.2), c(12, 12, 3.6, "#DC2626")],
  },
  {
    id: "flg-fr",
    category: "flags",
    label: "France",
    hexLight: "#2563EB",
    hexDark: "#60A5FA",
    primitives: [
      rc(2.5, 5, 6.4, 14, "#1D4ED8", 1.5),
      rc(8.8, 5, 6.4, 14, "#F8FAFC"),
      rc(15.1, 5, 6.4, 14, "#DC2626", 1.5),
    ],
  },
  {
    id: "flg-it",
    category: "flags",
    label: "Italy",
    hexLight: "#16A34A",
    hexDark: "#4ADE80",
    primitives: [
      rc(2.5, 5, 6.4, 14, "#16A34A", 1.5),
      rc(8.8, 5, 6.4, 14, "#F8FAFC"),
      rc(15.1, 5, 6.4, 14, "#DC2626", 1.5),
    ],
  },
  {
    id: "flg-de",
    category: "flags",
    label: "Germany",
    hexLight: "#CA8A04",
    hexDark: "#FACC15",
    primitives: [
      rc(2.5, 5, 19, 4.7, "#1E293B", 1.2),
      rc(2.5, 9.6, 19, 4.8, "#DC2626"),
      rc(2.5, 14.3, 19, 4.7, "#FACC15", 1.2),
    ],
  },
  {
    id: "flg-in",
    category: "flags",
    label: "India",
    hexLight: "#EA580C",
    hexDark: "#FB923C",
    primitives: [
      rc(2.5, 5, 19, 4.7, "#F97316", 1.2),
      rc(2.5, 9.6, 19, 4.8, "#F8FAFC"),
      rc(2.5, 14.3, 19, 4.7, "#16A34A", 1.2),
      cs(12, 12, 1.9, "#1D4ED8", 1.3),
    ],
  },
  {
    id: "flg-br",
    category: "flags",
    label: "Brazil",
    hexLight: "#16A34A",
    hexDark: "#4ADE80",
    primitives: [
      rc(2.5, 5, 19, 14, "#16A34A", 2.2),
      pg("12,7 19,12 12,17 5,12", "#FACC15"),
      c(12, 12, 2.7, "#1D4ED8"),
    ],
  },
  {
    id: "flg-kr",
    category: "flags",
    label: "South Korea",
    hexLight: "#2563EB",
    hexDark: "#60A5FA",
    primitives: [
      rc(2.5, 5, 19, 14, "#F8FAFC", 2.2),
      p("M12 8.5A3.5 3.5 0 0 1 15.5 12H8.5A3.5 3.5 0 0 1 12 8.5Z", "#DC2626"),
      p("M12 15.5A3.5 3.5 0 0 1 8.5 12H15.5A3.5 3.5 0 0 1 12 15.5Z", "#1D4ED8"),
      ln(5.5, 8.5, 7.5, 7, "#1E293B", 1.4),
      ln(16.5, 17, 18.5, 15.5, "#1E293B", 1.4),
    ],
  },
  {
    id: "flg-uk",
    category: "flags",
    label: "United Kingdom",
    hexLight: "#1D4ED8",
    hexDark: "#60A5FA",
    primitives: [
      rc(2.5, 5, 19, 14, "#1E3A8A", 2.2),
      ln(3, 5.5, 21, 18.5, "#F8FAFC", 2.4),
      ln(21, 5.5, 3, 18.5, "#F8FAFC", 2.4),
      rc(10.2, 5, 3.6, 14, "#F8FAFC"),
      rc(2.5, 10.2, 19, 3.6, "#F8FAFC"),
      rc(10.8, 5, 2.4, 14, "#DC2626"),
      rc(2.5, 10.8, 19, 2.4, "#DC2626"),
    ],
  },
  {
    id: "flg-ca",
    category: "flags",
    label: "Canada",
    hexLight: "#DC2626",
    hexDark: "#F87171",
    primitives: [
      rc(2.5, 5, 5, 14, "#DC2626", 1.5),
      rc(7.5, 5, 9, 14, "#F8FAFC"),
      rc(16.5, 5, 5, 14, "#DC2626", 1.5),
      pg("12,8 13.5,11 15.5,10.5 14,13.5 12,15.5 10,13.5 8.5,10.5 10.5,11", "#DC2626"),
    ],
  },
  {
    id: "flg-ch",
    category: "flags",
    label: "Switzerland",
    hexLight: "#DC2626",
    hexDark: "#F87171",
    primitives: [
      rc(4, 5, 16, 14, "#DC2626", 2.2),
      rc(10.4, 8, 3.2, 8, "#F8FAFC", 0.5),
      rc(8, 10.4, 8, 3.2, "#F8FAFC", 0.5),
    ],
  },
  {
    id: "flg-se",
    category: "flags",
    label: "Sweden",
    hexLight: "#0284C7",
    hexDark: "#38BDF8",
    primitives: [
      rc(2.5, 5, 19, 14, "#0284C7", 2.2),
      rc(8, 5, 2.8, 14, "#FACC15"),
      rc(2.5, 10.6, 19, 2.8, "#FACC15"),
    ],
  },
  {
    id: "flg-no",
    category: "flags",
    label: "Norway",
    hexLight: "#DC2626",
    hexDark: "#F87171",
    primitives: [
      rc(2.5, 5, 19, 14, "#DC2626", 2.2),
      rc(7.5, 5, 3.8, 14, "#F8FAFC"),
      rc(2.5, 10.1, 19, 3.8, "#F8FAFC"),
      rc(8.4, 5, 2, 14, "#1E3A8A"),
      rc(2.5, 11, 19, 2, "#1E3A8A"),
    ],
  },
  {
    id: "flg-gr",
    category: "flags",
    label: "Greece",
    hexLight: "#0284C7",
    hexDark: "#38BDF8",
    primitives: [
      rc(2.5, 5, 19, 14, "#F8FAFC", 2.2),
      rc(2.5, 5, 19, 2.4, "#0284C7", 1),
      rc(2.5, 9.6, 19, 2.4, "#0284C7"),
      rc(2.5, 14.2, 19, 2.4, "#0284C7"),
      rc(2.5, 5, 8, 7.5, "#0284C7", 1),
      rc(5.7, 5, 1.6, 7.5, "#F8FAFC"),
      rc(2.5, 8, 8, 1.6, "#F8FAFC"),
    ],
  },
  {
    id: "flg-es",
    category: "flags",
    label: "Spain",
    hexLight: "#DC2626",
    hexDark: "#F87171",
    primitives: [
      rc(2.5, 5, 19, 3.8, "#DC2626", 1.2),
      rc(2.5, 8.8, 19, 6.4, "#FACC15"),
      rc(2.5, 15.2, 19, 3.8, "#DC2626", 1.2),
      rc(6.5, 10.5, 2.2, 3, "#B91C1C", 0.7),
    ],
  },
  {
    id: "flg-mx",
    category: "flags",
    label: "Mexico",
    hexLight: "#16A34A",
    hexDark: "#4ADE80",
    primitives: [
      rc(2.5, 5, 6.4, 14, "#15803D", 1.5),
      rc(8.8, 5, 6.4, 14, "#F8FAFC"),
      rc(15.1, 5, 6.4, 14, "#DC2626", 1.5),
      c(12, 12, 1.8, "#92400E"),
    ],
  },
  {
    id: "flg-au",
    category: "flags",
    label: "Australia",
    hexLight: "#1E40AF",
    hexDark: "#60A5FA",
    primitives: [
      rc(2.5, 5, 19, 14, "#1E3A8A", 2.2),
      rc(2.5, 5, 8.5, 7, "#1E40AF", 1),
      rc(6, 5, 1.5, 7, "#F8FAFC"),
      rc(2.5, 7.8, 8.5, 1.5, "#F8FAFC"),
      c(16.5, 9, 1.2, "#F8FAFC"),
      c(18.2, 12.2, 1, "#F8FAFC"),
      c(15, 15, 1.2, "#F8FAFC"),
      c(7, 15, 1.4, "#F8FAFC"),
    ],
  },
  {
    id: "flg-fi",
    category: "flags",
    label: "Finland",
    hexLight: "#1D4ED8",
    hexDark: "#93C5FD",
    primitives: [
      rc(2.5, 5, 19, 14, "#F8FAFC", 2.2),
      rc(7.5, 5, 3, 14, "#1D4ED8"),
      rc(2.5, 10.5, 19, 3, "#1D4ED8"),
    ],
  },
  {
    id: "flg-ar",
    category: "flags",
    label: "Argentina",
    hexLight: "#0EA5E9",
    hexDark: "#7DD3FC",
    primitives: [
      rc(2.5, 5, 19, 4.7, "#38BDF8", 1.2),
      rc(2.5, 9.6, 19, 4.8, "#F8FAFC"),
      rc(2.5, 14.3, 19, 4.7, "#38BDF8", 1.2),
      c(12, 12, 1.8, "#F59E0B"),
    ],
  },

  // ==========================================
  // 6. EVERYDAY (18 distinct offline items)
  // ==========================================
  {
    id: "evy-compass",
    category: "everyday",
    label: "Compass",
    hexLight: "#0D9488",
    hexDark: "#2DD4BF",
    primitives: [
      cs(12, 12, 7.5, "currentColor", 2),
      pg("12,7 14.2,12 12,17 9.8,12"),
      c(12, 12, 1, "#FFFFFF"),
    ],
  },
  {
    id: "evy-key",
    category: "everyday",
    label: "Key",
    hexLight: "#D97706",
    hexDark: "#FBBF24",
    primitives: [
      cs(8, 12, 3.5, "currentColor", 2.2),
      ln(11.5, 12, 20, 12, "currentColor", 2.2),
      ln(17, 12, 17, 15.5, "currentColor", 2.2),
      ln(20, 12, 20, 15, "currentColor", 2.2),
    ],
  },
  {
    id: "evy-umbrella",
    category: "everyday",
    label: "Umbrella",
    hexLight: "#7C3AED",
    hexDark: "#A78BFA",
    primitives: [
      p("M4 12C4 7.6 7.6 4.5 12 4.5C16.4 4.5 20 7.6 20 12H4Z"),
      ps("M12 12V18C12 19.4 13.1 20 14.2 20C15 20 15.6 19.5 15.8 18.8", "currentColor", 2),
    ],
  },
  {
    id: "evy-lantern",
    category: "everyday",
    label: "Lantern",
    hexLight: "#EA580C",
    hexDark: "#FB923C",
    primitives: [
      rc(7.5, 7, 9, 11, "currentColor", 2.5),
      rc(9.5, 9, 5, 7, "#FEF08A", 1.2),
      ps("M9.5 7C9.5 5 10.6 4 12 4C13.4 4 14.5 5 14.5 7", "currentColor", 1.8),
      ln(8, 20, 16, 20),
    ],
  },
  {
    id: "evy-book",
    category: "everyday",
    label: "Book",
    hexLight: "#2563EB",
    hexDark: "#60A5FA",
    primitives: [
      rc(5.5, 4.5, 13, 15, "currentColor", 2),
      ln(9, 4.5, 9, 19.5, "#FFFFFF", 1.8),
      ln(11.5, 9, 16, 9, "#FFFFFF", 1.5),
    ],
  },
  {
    id: "evy-envelope",
    category: "everyday",
    label: "Letter",
    hexLight: "#0284C7",
    hexDark: "#38BDF8",
    primitives: [
      rc(4, 6.5, 16, 11, "currentColor", 2),
      ps("M4.5 7L12 13L19.5 7", "#FFFFFF", 1.8),
    ],
  },
  {
    id: "evy-camera",
    category: "everyday",
    label: "Camera",
    hexLight: "#4F46E5",
    hexDark: "#818CF8",
    primitives: [
      rc(4, 7.5, 16, 11.5, "currentColor", 2.5),
      pg("8.5,7.5 10,5 14,5 15.5,7.5"),
      c(12, 13.2, 3, "#FFFFFF"),
      c(12, 13.2, 1.5),
    ],
  },
  {
    id: "evy-headphones",
    category: "everyday",
    label: "Audio",
    hexLight: "#9333EA",
    hexDark: "#C084FC",
    primitives: [
      ps("M5 14V11.5C5 7.6 8.1 4.5 12 4.5C15.9 4.5 19 7.6 19 11.5V14", "currentColor", 2.2),
      rc(4, 12.5, 3.5, 6, "currentColor", 1.5),
      rc(16.5, 12.5, 3.5, 6, "currentColor", 1.5),
    ],
  },
  {
    id: "evy-clock",
    category: "everyday",
    label: "Clock",
    hexLight: "#0891B2",
    hexDark: "#22D3EE",
    primitives: [
      cs(12, 12, 7.5, "currentColor", 2.2),
      ln(12, 7.5, 12, 12, "currentColor", 2),
      ln(12, 12, 15.5, 14, "currentColor", 2),
    ],
  },
  {
    id: "evy-bell",
    category: "everyday",
    label: "Bell",
    hexLight: "#CA8A04",
    hexDark: "#FACC15",
    primitives: [
      p("M6 16H18L16.5 13.5V10.5C16.5 8 14.5 6 12 6C9.5 6 7.5 8 7.5 10.5V13.5L6 16Z"),
      c(12, 18.5, 1.8),
    ],
  },
  {
    id: "evy-gem",
    category: "everyday",
    label: "Gem",
    hexLight: "#DB2777",
    hexDark: "#F472B6",
    primitives: [
      pg("7,5 17,5 20.5,10 12,19.5 3.5,10"),
      ln(4, 10, 20, 10, "#FFFFFF", 1.3),
      ln(9, 5, 12, 19, "#FFFFFF", 1.3),
      ln(15, 5, 12, 19, "#FFFFFF", 1.3),
    ],
  },
  {
    id: "evy-plane",
    category: "everyday",
    label: "Origami",
    hexLight: "#0EA5E9",
    hexDark: "#7DD3FC",
    primitives: [
      pg("3,11.5 20.5,4.5 15,19.5 11,14"),
      ln(11, 14, 20.5, 4.5, "#FFFFFF", 1.4),
    ],
  },
  {
    id: "evy-brush",
    category: "everyday",
    label: "Brush",
    hexLight: "#E11D48",
    hexDark: "#FB7185",
    primitives: [
      pg("14,4 20,10 11,19 5,13"),
      p("M5 13C4.2 15.5 3.8 18 4 20C6 20.2 8.5 19.8 11 19L5 13Z"),
    ],
  },
  {
    id: "evy-scissors",
    category: "everyday",
    label: "Shears",
    hexLight: "#64748B",
    hexDark: "#94A3B8",
    primitives: [
      cs(7, 17, 2.5, "currentColor", 2),
      cs(17, 17, 2.5, "currentColor", 2),
      ln(8.5, 15, 16, 4.5, "currentColor", 2),
      ln(15.5, 15, 8, 4.5, "currentColor", 2),
    ],
  },
  {
    id: "evy-pack",
    category: "everyday",
    label: "Satchel",
    hexLight: "#16A34A",
    hexDark: "#4ADE80",
    primitives: [
      rc(5.5, 7, 13, 13, "currentColor", 3),
      ps("M9.5 7V5.5C9.5 4.4 10.4 3.5 11.5 3.5H12.5C13.6 3.5 14.5 4.4 14.5 5.5V7", "currentColor", 2),
      ln(8, 12.5, 16, 12.5, "#FFFFFF", 1.6),
    ],
  },
  {
    id: "evy-glasses",
    category: "everyday",
    label: "Frames",
    hexLight: "#4338CA",
    hexDark: "#A5B4FC",
    primitives: [
      cs(7.5, 12.5, 3.5, "currentColor", 2.2),
      cs(16.5, 12.5, 3.5, "currentColor", 2.2),
      ln(11, 12.5, 13, 12.5, "currentColor", 2),
    ],
  },
  {
    id: "evy-trophy",
    category: "everyday",
    label: "Trophy",
    hexLight: "#D97706",
    hexDark: "#FBBF24",
    primitives: [
      p("M7 5H17V10C17 12.8 14.8 15 12 15C9.2 15 7 12.8 7 10V5Z"),
      ln(12, 15, 12, 19),
      ln(8.5, 19.5, 15.5, 19.5),
      ps("M7 6.5H4.5V9C4.5 10.2 5.5 11 7 11", "currentColor", 1.8),
      ps("M17 6.5H19.5V9C19.5 10.2 18.5 11 17 11", "currentColor", 1.8),
    ],
  },
  {
    id: "evy-music",
    category: "everyday",
    label: "Celesta",
    hexLight: "#7C3AED",
    hexDark: "#A78BFA",
    primitives: [
      c(8, 17, 2.5),
      c(16, 15.5, 2.5),
      ln(10.2, 17, 10.2, 6.5, "currentColor", 2),
      ln(18.2, 15.5, 18.2, 5, "currentColor", 2),
      ln(10.2, 6.5, 18.2, 5, "currentColor", 2.6),
    ],
  },
];

export const MEMORY_HERO_SHOWCASE_IDS = [
  "spa-planet",
  "flg-jp",
  "nat-leaf",
  "evy-music",
] as const;

export function hashMemorySeed(input: string | number): number {
  const str = String(input);
  let hash = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash || 1337;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleDeterministic<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function getPairCountForConfig(
  mode: MemoryMode,
  size: ClassicGridSize | FlashTileCount
): number {
  if (mode === "flash") {
    if (size === 8 || size === 10 || size === 6) return size;
    if (size === "4x5") return 8;
    if (size === "6x6") return 10;
    return 6;
  }
  if (size === "4x5") return 10;
  if (size === "6x6") return 18;
  return 8;
}

export function getGridColumnsForConfig(
  mode: MemoryMode,
  size: ClassicGridSize | FlashTileCount
): number {
  if (mode === "flash") {
    if (size === 10) return 5;
    if (size === 8) return 4;
    return 3;
  }
  if (size === "6x6") return 6;
  if (size === "4x5") return 5;
  return 4;
}

export interface SeededMemoryDeck {
  seedHash: number;
  pairCount: number;
  tiles: MemoryTileState[];
  chips: MemoryFlashChipState[];
}

export function createSeededMemoryDeck(
  seed: number | string,
  mode: MemoryMode,
  size: ClassicGridSize | FlashTileCount,
  categories: readonly MemoryCategoryId[]
): SeededMemoryDeck {
  const seedHash = hashMemorySeed(seed);
  const rng = mulberry32(seedHash);
  const pairCount = getPairCountForConfig(mode, size);

  const activeCategorySet = new Set<MemoryCategoryId>(
    categories.length > 0 ? categories : ["nature", "animals", "food", "space", "flags", "everyday"]
  );
  const pool = MEMORY_CARD_ITEMS.filter((item) => activeCategorySet.has(item.category));
  const safePool = pool.length >= pairCount ? pool : MEMORY_CARD_ITEMS;

  const pickedItems = shuffleDeterministic(safePool, rng).slice(0, pairCount);

  if (mode === "flash") {
    const shuffledTopItems = shuffleDeterministic(pickedItems, rng);
    const shuffledChipItems = shuffleDeterministic(pickedItems, rng);

    const tiles: MemoryTileState[] = shuffledTopItems.map((item, idx) => ({
      uid: `tile-flash-${idx}-${item.id}`,
      pairId: item.id,
      item,
      tileIndex: idx,
      kind: "flash-slot",
      isFaceUp: false,
      isMatched: false,
      slotNumber: idx + 1,
    }));

    const chips: MemoryFlashChipState[] = shuffledChipItems.map((item, idx) => ({
      uid: `chip-flash-${idx}-${item.id}`,
      pairId: item.id,
      item,
      isMatched: false,
    }));

    return { seedHash, pairCount, tiles, chips };
  }

  const rawCards: Omit<MemoryTileState, "tileIndex">[] = [];
  pickedItems.forEach((item) => {
    rawCards.push({
      uid: `card-a-${item.id}`,
      pairId: item.id,
      item,
      kind: "icon",
      isFaceUp: false,
      isMatched: false,
    });
    rawCards.push({
      uid: `card-b-${item.id}`,
      pairId: item.id,
      item,
      kind: mode === "smart" ? "label" : "icon",
      isFaceUp: false,
      isMatched: false,
    });
  });

  const shuffledTiles: MemoryTileState[] = shuffleDeterministic(rawCards, rng).map(
    (card, idx) => ({
      ...card,
      tileIndex: idx,
    })
  );

  return {
    seedHash,
    pairCount,
    tiles: shuffledTiles,
    chips: [],
  };
}
