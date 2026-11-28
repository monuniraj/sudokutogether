import React, { useId } from "react";
import type { MemoryCardItem } from "./memoryTypes";

export interface MemoryVectorIconProps {
  item: MemoryCardItem;
  darkMode: boolean;
  className?: string;
  size?: number;
}

/** Converts a 3-digit or 6-digit hex color to `rgba(r, g, b, alpha)` for 18% pastel halos. */
export function getPastelHaloBackground(hex: string, alpha = 0.18): string {
  const clean = hex.trim().replace(/^#/, "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean;
  if (full.length !== 6) {
    return `rgba(124, 58, 237, ${alpha})`;
  }
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if ([r, g, b].some((v) => Number.isNaN(v))) {
    return `rgba(124, 58, 237, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Boosts stroked vector line weights for fallback primitive items. */
function getOpticalStrokeWidth(stroke?: string, strokeWidth?: number): number | undefined {
  if (!stroke || stroke === "none") return strokeWidth;
  const normalized = stroke.toLowerCase();
  const isCutout = normalized === "#ffffff" || normalized === "white";
  const base = strokeWidth ?? (isCutout ? 1.75 : 2);
  if (isCutout) {
    return Number(Math.max(1.85, Math.min(2.1, base * 1.08)).toFixed(2));
  }
  return Number(Math.max(2.1, Math.min(2.25, base * 1.1)).toFixed(2));
}

const gRef = (uid: string, name: string) => `url(#${uid}-${name})`;

const ClayEye: React.FC<{ cx: number; cy: number; r?: number }> = ({
  cx,
  cy,
  r = 2.4,
}) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="#0F172A" />
    <circle
      cx={cx - r * 0.34}
      cy={cy - r * 0.34}
      r={Math.max(0.65, r * 0.36)}
      fill="#FFFFFF"
    />
    <circle
      cx={cx + r * 0.32}
      cy={cy + r * 0.32}
      r={Math.max(0.35, r * 0.16)}
      fill="#FFFFFF"
      opacity={0.55}
    />
  </g>
);

const WAVY_FLAG_PATH =
  "M6 12.2C14.5 8.8 33.5 15.6 42 12.2V34.8C33.5 38.2 14.5 31.4 6 34.8Z";

const WavyFlagShell: React.FC<{
  uid: string;
  darkMode: boolean;
  children: React.ReactNode;
}> = ({ uid, darkMode, children }) => {
  const clipId = `${uid}-fclip`;
  return (
    <g>
      <clipPath id={clipId}>
        <path d={WAVY_FLAG_PATH} />
      </clipPath>
      {/* Soft clay depth backing */}
      <path
        d="M6.6 13.6C15.1 10.2 34.1 17 42.6 13.6V36.2C34.1 39.6 15.1 32.8 6.6 36.2Z"
        fill={darkMode ? "#020617" : "#475569"}
        opacity={darkMode ? 0.55 : 0.22}
      />
      <g clipPath={`url(#${clipId})`}>
        {children}
        {/* Satin cloth ripple highlight & fold shadow */}
        <path d={WAVY_FLAG_PATH} fill={gRef(uid, "cloth")} />
      </g>
      {/* Crisp satin outline rim */}
      <path
        d={WAVY_FLAG_PATH}
        fill="none"
        stroke={darkMode ? "rgba(255,255,255,0.28)" : "rgba(15,23,42,0.16)"}
        strokeWidth={1.1}
      />
    </g>
  );
};

function renderStickerArtwork(
  id: string,
  uid: string,
  darkMode: boolean
): React.ReactNode | null {
  const shadowFill = darkMode ? "rgba(2,6,23,0.48)" : "rgba(15,23,42,0.14)";
  const rim = "rgba(255,255,255,0.45)";
  const softRim = "rgba(255,255,255,0.32)";

  switch (id) {
    // ==========================================
    // 1. NATURE (18 detailed 3D tactile stickers)
    // ==========================================
    case "nat-pine":
      return (
        <g>
          <ellipse cx={24} cy={41.5} rx={11} ry={2.4} fill={shadowFill} />
          <rect x={20.5} y={32} width={7} height={9} rx={2.5} fill={gRef(uid, "brown")} />
          <path d="M9 34C9 34 14 23 24 22C34 23 39 34 39 34C39 35.8 37.5 36.5 35.5 36.5H12.5C10.5 36.5 9 35.8 9 34Z" fill={gRef(uid, "forest")} />
          <path d="M12 26C12 26 16.5 16 24 15.5C31.5 16 36 26 36 26C36 27.6 34.5 28.2 32.8 28.2H15.2C13.5 28.2 12 27.6 12 26Z" fill={gRef(uid, "green")} />
          <path d="M15.5 17.8L24 6L32.5 17.8C32.5 19.2 31.2 19.8 29.8 19.8H18.2C16.8 19.8 15.5 19.2 15.5 17.8Z" fill={gRef(uid, "green")} />
          <path d="M18 16L24 7.5L25 17Z" fill="#FFFFFF" opacity={0.28} />
          <circle cx={24} cy={6.2} r={2} fill={gRef(uid, "gold")} />
        </g>
      );

    case "nat-leaf":
      return (
        <g>
          <ellipse cx={23} cy={40} rx={10} ry={2.4} fill={shadowFill} />
          <path
            d="M11 37C10.5 20 20.5 9.5 37.5 8.5C37.5 25.5 27.5 36.5 11 37Z"
            fill={gRef(uid, "green")}
          />
          <path
            d="M13 31C14 21 21 13 33 11C26 14 18 22 13 31Z"
            fill="#FFFFFF"
            opacity={0.32}
          />
          <path
            d="M9.5 38.5L32 15M18 29L17 21.5M23.5 23.5L22.5 17M19.5 27.5L27 26.5M24.5 22.5L31 21.5"
            stroke="#ECFDF5"
            strokeWidth={2}
            strokeLinecap="round"
            opacity={0.9}
          />
        </g>
      );

    case "nat-sun":
      return (
        <g>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <rect
              key={deg}
              x={22}
              y={5}
              width={4}
              height={7}
              rx={2}
              fill={gRef(uid, "orange")}
              transform={`rotate(${deg} 24 24)`}
            />
          ))}
          <circle cx={24} cy={24} r={11.5} fill={gRef(uid, "gold")} />
          <path
            d="M16 19C17.8 15.2 21.5 13.6 25.2 14.4"
            stroke="#FFFFFF"
            strokeWidth={2.4}
            strokeLinecap="round"
            opacity={0.62}
          />
          <circle cx={20} cy={22.5} r={1.4} fill="#92400E" />
          <circle cx={28} cy={22.5} r={1.4} fill="#92400E" />
          <path d="M21 26.8Q24 29.4 27 26.8" stroke="#92400E" strokeWidth={1.7} strokeLinecap="round" fill="none" />
        </g>
      );

    case "nat-cloud":
      return (
        <g>
          <ellipse cx={24} cy={38} rx={15} ry={2.6} fill={shadowFill} />
          <path
            d="M12.5 34H35.5C39.6 34 42.5 31 42.5 27.2C42.5 23.6 39.8 20.6 36.2 20.2C34.8 14.2 29.4 10.5 23.5 10.5C17.2 10.5 12.2 15.3 11.8 21.2C8.1 22 5.5 25 5.5 28.4C5.5 31.6 8.6 34 12.5 34Z"
            fill={gRef(uid, "sky")}
          />
          <path
            d="M14.5 32.5H34.5C38 32.5 40.5 30 40.5 27C40.5 23.8 38.2 21.5 35 21.2C33.8 16 29 12.6 23.8 12.6C18.3 12.6 13.9 16.8 13.6 22.1C10.5 22.7 8.2 25.1 8.2 28C8.2 30.6 11 32.5 14.5 32.5Z"
            fill={gRef(uid, "white")}
            opacity={0.85}
          />
          <path d="M17.5 16.2C19.8 14.2 23 13.6 26 14.4" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" opacity={0.85} />
        </g>
      );

    case "nat-drop":
      return (
        <g>
          <ellipse cx={24} cy={41.5} rx={8.5} ry={2.2} fill={shadowFill} />
          <path
            d="M24 6.5C24 6.5 11.5 20.5 11.5 28.8C11.5 35.5 17.1 40.5 24 40.5C30.9 40.5 36.5 35.5 36.5 28.8C36.5 20.5 24 6.5 24 6.5Z"
            fill={gRef(uid, "sky")}
          />
          <path
            d="M17.5 23.5C16.2 26.5 16 30.2 17.8 33.2"
            stroke="#FFFFFF"
            strokeWidth={2.8}
            strokeLinecap="round"
            opacity={0.65}
          />
          <circle cx={19.5} cy={20.5} r={1.6} fill="#FFFFFF" opacity={0.7} />
        </g>
      );

    case "nat-flower":
      return (
        <g>
          <ellipse cx={24} cy={40.5} rx={9.5} ry={2.2} fill={shadowFill} />
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx={24}
              cy={13}
              rx={6.2}
              ry={8.2}
              fill={gRef(uid, "pink")}
              transform={`rotate(${deg} 24 24)`}
            />
          ))}
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx={23}
              cy={11.5}
              rx={2.2}
              ry={3.2}
              fill="#FFFFFF"
              opacity={0.32}
              transform={`rotate(${deg} 24 24)`}
            />
          ))}
          <circle cx={24} cy={24} r={6.4} fill={gRef(uid, "gold")} />
          <circle cx={22} cy={22} r={2} fill="#FFFFFF" opacity={0.48} />
        </g>
      );

    case "nat-snow":
      return (
        <g>
          {[0, 60, 120].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 24 24)`}>
              <rect x={22.2} y={5.5} width={3.6} height={37} rx={1.8} fill={gRef(uid, "blue")} />
              <path d="M18.5 10.5L24 15.5L29.5 10.5M18.5 37.5L24 32.5L29.5 37.5" stroke={gRef(uid, "sky")} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </g>
          ))}
          <circle cx={24} cy={24} r={5} fill={gRef(uid, "sky")} />
          <circle cx={24} cy={24} r={2.4} fill="#FFFFFF" opacity={0.85} />
        </g>
      );

    case "nat-mountain":
      return (
        <g>
          <ellipse cx={24} cy={39.5} rx={17} ry={2.4} fill={shadowFill} />
          <path d="M5.5 38L18.5 12.5L30.5 38Z" fill={gRef(uid, "indigo")} />
          <path d="M21 38L31.5 18.5L42.5 38Z" fill={gRef(uid, "blue")} />
          <path d="M14.2 21L18.5 12.5L22.8 21L20.4 19.6L18.5 21.8L16.6 19.6Z" fill={gRef(uid, "white")} />
          <path d="M28.2 24.5L31.5 18.5L34.8 24.5L33 23.4L31.5 24.8L30 23.4Z" fill={gRef(uid, "white")} />
        </g>
      );

    case "nat-wave":
      return (
        <g>
          <ellipse cx={24} cy={39.5} rx={16} ry={2.4} fill={shadowFill} />
          <path
            d="M6.5 34.5C7 21.5 16 10.5 28.5 10.5C35.5 10.5 39 14.5 38.5 19C38 22.8 34.2 24.5 31 22.8C29 21.7 28.5 19.2 30.2 17.8C25.5 16.8 20.5 20.5 20.5 26C20.5 31 26.5 32.8 41 31.5V37H6.5Z"
            fill={gRef(uid, "sky")}
          />
          <path
            d="M11 32C11.5 22.5 18.5 13.8 28.5 13.8C32.5 13.8 35.2 15.4 35.8 17.6"
            stroke="#FFFFFF"
            strokeWidth={2.4}
            strokeLinecap="round"
            opacity={0.58}
            fill="none"
          />
          <circle cx={34.5} cy={13} r={1.8} fill="#FFFFFF" opacity={0.85} />
          <circle cx={39.5} cy={16} r={1.3} fill="#FFFFFF" opacity={0.75} />
        </g>
      );

    case "nat-bolt":
      return (
        <g>
          <ellipse cx={24} cy={41.5} rx={8} ry={2} fill={shadowFill} />
          <path
            d="M27.5 5.5L11.5 25.5H22.2L19.5 42.5L36.5 21H25.8Z"
            fill={gRef(uid, "gold")}
            stroke="#CA8A04"
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
          <path d="M26 9.5L15.5 23H21.5Z" fill="#FFFFFF" opacity={0.48} />
        </g>
      );

    case "nat-acorn":
      return (
        <g>
          <ellipse cx={24} cy={41} rx={9} ry={2.2} fill={shadowFill} />
          <path d="M13 21H35V26.5C35 33.8 30.2 39 24 40.5C17.8 39 13 33.8 13 26.5Z" fill={gRef(uid, "ginger")} />
          <path d="M16.5 24V27.5C16.5 31.5 18 34.5 20.5 36.2" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" opacity={0.4} fill="none" />
          <path d="M10.5 21.5C10.5 14.8 16.5 10.5 24 10.5C31.5 10.5 37.5 14.8 37.5 21.5C37.5 22.8 36.5 23.5 35 23.5H13C11.5 23.5 10.5 22.8 10.5 21.5Z" fill={gRef(uid, "brown")} />
          <path d="M24 10.8V6.2C24 6.2 26 5.5 27.5 6.5" stroke={gRef(uid, "cocoa")} strokeWidth={3} strokeLinecap="round" fill="none" />
          <path d="M15 16.5H33M18 13.5H30" stroke="#78350F" strokeWidth={1.3} opacity={0.45} strokeLinecap="round" />
        </g>
      );

    case "nat-mushroom":
      return (
        <g>
          <ellipse cx={24} cy={40.5} rx={11} ry={2.4} fill={shadowFill} />
          <rect x={18} y={24} width={12} height={15.5} rx={5} fill={gRef(uid, "white")} />
          <path d="M18 25H30V28.5C26 30 22 30 18 28.5Z" fill="#CBD5E1" opacity={0.65} />
          <path d="M7.5 25.5C7.5 14.2 14.8 7.5 24 7.5C33.2 7.5 40.5 14.2 40.5 25.5C40.5 27.2 39 28 36.5 28H11.5C9 28 7.5 27.2 7.5 25.5Z" fill={gRef(uid, "red")} />
          <circle cx={16} cy={17.5} r={3.2} fill={gRef(uid, "white")} />
          <circle cx={29.5} cy={15} r={2.6} fill={gRef(uid, "white")} />
          <circle cx={23.5} cy={22.5} r={2.1} fill={gRef(uid, "white")} />
          <circle cx={34} cy={22} r={1.8} fill={gRef(uid, "white")} />
          <path d="M13 13.5C15.5 11 19 9.6 22.5 9.6" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.48} />
        </g>
      );

    case "nat-cactus":
      return (
        <g>
          <ellipse cx={24} cy={40.5} rx={12} ry={2.4} fill={shadowFill} />
          <rect x={19} y={8} width={10} height={31} rx={5} fill={gRef(uid, "forest")} />
          <path d="M19 25H13.5C11.3 25 9.5 23.2 9.5 21V15.5C9.5 13.8 10.8 12.5 12.5 12.5C14.2 12.5 15.5 13.8 15.5 15.5V19.5H19Z" fill={gRef(uid, "green")} />
          <path d="M29 22H34.5C36.7 22 38.5 20.2 38.5 18V13.5C38.5 11.8 37.2 10.5 35.5 10.5C33.8 10.5 32.5 11.8 32.5 13.5V16.5H29Z" fill={gRef(uid, "green")} />
          <circle cx={24} cy={7.5} r={3} fill={gRef(uid, "pink")} />
          <circle cx={24} cy={7.5} r={1.1} fill="#FEF08A" />
          <path d="M22.5 13V34" stroke="#BBF7D0" strokeWidth={1.3} strokeDasharray="2 3" strokeLinecap="round" opacity={0.65} />
        </g>
      );

    case "nat-clover":
      return (
        <g>
          <ellipse cx={24} cy={40.5} rx={9} ry={2.1} fill={shadowFill} />
          <path d="M24 23V39.5C24 39.5 26 39 27.5 37.5" stroke={gRef(uid, "forest")} strokeWidth={3.2} strokeLinecap="round" fill="none" />
          <circle cx={17.5} cy={17.5} r={6.8} fill={gRef(uid, "green")} />
          <circle cx={30.5} cy={17.5} r={6.8} fill={gRef(uid, "green")} />
          <circle cx={17.5} cy={28.5} r={6.8} fill={gRef(uid, "forest")} />
          <circle cx={30.5} cy={28.5} r={6.8} fill={gRef(uid, "forest")} />
          <circle cx={15.5} cy={15} r={2.2} fill="#FFFFFF" opacity={0.35} />
          <circle cx={28.5} cy={15} r={2.2} fill="#FFFFFF" opacity={0.35} />
          <circle cx={24} cy={23} r={2.6} fill="#A7F3D0" />
        </g>
      );

    case "nat-pebble":
      return (
        <g>
          <ellipse cx={24} cy={38} rx={16.5} ry={2.8} fill={shadowFill} />
          <path
            d="M7.5 31C7.5 22.2 14.5 15.5 25 15.5C34.5 15.5 40.5 21.5 40.5 29.5C40.5 35.2 34.5 38 24 38C13.5 38 7.5 35.6 7.5 31Z"
            fill={gRef(uid, "slate")}
          />
          <path
            d="M11 26.5C12.5 20.5 18 17.5 25 17.5C32 17.5 36.8 21.2 37.5 26.5C34 29.5 28.5 30.5 22.5 30C17 29.5 12.8 28.5 11 26.5Z"
            fill={gRef(uid, "white")}
            opacity={0.42}
          />
          <path d="M14.5 23.5C17.5 20.8 21.5 20 25.5 20.6" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" opacity={0.68} />
          <ellipse cx={30.5} cy={30.5} rx={6.5} ry={3.8} fill={gRef(uid, "charcoal")} opacity={0.28} />
        </g>
      );

    case "nat-moon":
      return (
        <g>
          <ellipse cx={23} cy={40} rx={11} ry={2.2} fill={shadowFill} />
          <path
            d="M31.5 8.2C22.5 9.2 16 16.8 16 25.5C16 34 22.6 39.8 31.5 38.8C23.5 42.2 12.5 37.2 10.5 27.2C8.5 17.2 17 7.2 31.5 8.2Z"
            fill={gRef(uid, "violet")}
          />
          <path
            d="M16.5 15.5C14 19 13.5 24 14.6 28.5"
            stroke="#FFFFFF"
            strokeWidth={2.4}
            strokeLinecap="round"
            opacity={0.5}
          />
          <path d="M33 13L34.2 15.8L37 17L34.2 18.2L33 21L31.8 18.2L29 17L31.8 15.8Z" fill={gRef(uid, "gold")} />
          <circle cx={36.5} cy={25.5} r={1.6} fill={gRef(uid, "gold")} />
        </g>
      );

    case "nat-volcano":
      return (
        <g>
          <ellipse cx={24} cy={40} rx={17} ry={2.5} fill={shadowFill} />
          <path d="M6.5 38.5L18.2 17.5H29.8L41.5 38.5Z" fill={gRef(uid, "brown")} />
          <path d="M18.2 17.5H29.8L31.5 23.5L28 21.5L25.5 26L23 22L20 25L16.8 21.5Z" fill={gRef(uid, "orange")} />
          <circle cx={24} cy={12} r={4.2} fill={gRef(uid, "slate")} />
          <circle cx={19} cy={9} r={2.8} fill={gRef(uid, "white")} opacity={0.85} />
          <circle cx={29.5} cy={8.5} r={2.4} fill={gRef(uid, "white")} opacity={0.85} />
          <path d="M21.5 18L24 23.5L26.5 18" stroke="#FEF08A" strokeWidth={2} strokeLinecap="round" fill="none" />
        </g>
      );

    case "nat-rainbow":
      return (
        <g>
          <path d="M7.5 33C7.5 21.5 14.8 13 24 13C33.2 13 40.5 21.5 40.5 33" stroke={gRef(uid, "red")} strokeWidth={4.8} strokeLinecap="round" fill="none" />
          <path d="M11.8 33C11.8 24 17.2 17.2 24 17.2C30.8 17.2 36.2 24 36.2 33" stroke={gRef(uid, "gold")} strokeWidth={4.4} strokeLinecap="round" fill="none" />
          <path d="M16 33C16 26.5 19.6 21.5 24 21.5C28.4 21.5 32 26.5 32 33" stroke={gRef(uid, "sky")} strokeWidth={4.2} strokeLinecap="round" fill="none" />
          <path d="M6 34.5C6 31.5 8.5 29.5 11.5 29.8C12.8 27.8 15.8 27.8 17 30C18.8 30.2 20 31.8 20 34C20 36 18.2 37.2 16 37.2H9C7 37.2 6 36 6 34.5Z" fill={gRef(uid, "white")} />
          <path d="M28 34.5C28 31.5 30.5 29.5 33.5 29.8C34.8 27.8 37.8 27.8 39 30C40.8 30.2 42 31.8 42 34C42 36 40.2 37.2 38 37.2H31C29 37.2 28 36 28 34.5Z" fill={gRef(uid, "white")} />
        </g>
      );

    // ==========================================
    // 2. ANIMALS (18 detailed 3D tactile stickers)
    // ==========================================
    case "ani-cat":
      return (
        <g>
          <ellipse cx={24} cy={40} rx={13} ry={2.4} fill={shadowFill} />
          {/* Ears */}
          <path d="M9.5 20L10.8 7.8L20 14.5Z" fill={gRef(uid, "ginger")} stroke="#C2410C" strokeWidth={0.8} strokeLinejoin="round" />
          <path d="M38.5 20L37.2 7.8L28 14.5Z" fill={gRef(uid, "ginger")} stroke="#C2410C" strokeWidth={0.8} strokeLinejoin="round" />
          <path d="M11.8 17.5L12.5 10.6L18 14.8Z" fill="#FDA4AF" />
          <path d="M36.2 17.5L35.5 10.6L30 14.8Z" fill="#FDA4AF" />
          {/* Round chunky head */}
          <path
            d="M8.5 25C8.5 17 15.2 12 24 12C32.8 12 39.5 17 39.5 25C39.5 33 32.8 38.5 24 38.5C15.2 38.5 8.5 33 8.5 25Z"
            fill={gRef(uid, "ginger")}
          />
          {/* Cream cheeks */}
          <ellipse cx={20.5} cy={31} rx={4.5} ry={3.5} fill="#FEF3C7" opacity={0.92} />
          <ellipse cx={27.5} cy={31} rx={4.5} ry={3.5} fill="#FEF3C7" opacity={0.92} />
          {/* Tabby stripes */}
          <path d="M24 12.5V16.8M20.5 13L21.3 16.2M27.5 13L26.7 16.2" stroke="#B45309" strokeWidth={1.8} strokeLinecap="round" />
          {/* Top-left clay sheen */}
          <path d="M13 18.5C14.8 16.2 17.5 15 20 14.8" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.45} />
          {/* Glossy eyes + catchlights */}
          <ClayEye cx={17.5} cy={23.5} r={2.5} />
          <ClayEye cx={30.5} cy={23.5} r={2.5} />
          {/* Pink nose + smile */}
          <path d="M22.2 27.6H25.8L24 29.8Z" fill="#F43F5E" />
          <path d="M20.8 31.2Q22.4 33.2 24 31Q25.6 33.2 27.2 31.2" stroke="#78350F" strokeWidth={1.5} strokeLinecap="round" fill="none" />
          {/* Crisp left & right whiskers */}
          <path
            d="M6 25.5L13.5 27M5.5 29H13M6.5 32.5L13.5 31"
            stroke="#78350F"
            strokeWidth={1.45}
            strokeLinecap="round"
          />
          <path
            d="M42 25.5L34.5 27M42.5 29H35M41.5 32.5L34.5 31"
            stroke="#78350F"
            strokeWidth={1.45}
            strokeLinecap="round"
          />
        </g>
      );

    case "ani-owl":
      return (
        <g>
          <ellipse cx={24} cy={41.5} rx={11.5} ry={2.2} fill={shadowFill} />
          {/* Ear tufts */}
          <path d="M12 15L10.5 8L18 11.5Z" fill={gRef(uid, "violet")} />
          <path d="M36 15L37.5 8L30 11.5Z" fill={gRef(uid, "violet")} />
          {/* Body */}
          <rect x={10.5} y={10} width={27} height={29} rx={13} fill={gRef(uid, "violet")} />
          {/* Side wings */}
          <path d="M10.5 21C7.2 23 6.8 30 10.5 34.5C12.2 32 13 27 12 21.5Z" fill={gRef(uid, "indigo")} />
          <path d="M37.5 21C40.8 23 41.2 30 37.5 34.5C35.8 32 35 27 36 21.5Z" fill={gRef(uid, "indigo")} />
          {/* Belly oval */}
          <ellipse cx={24} cy={31} rx={8.5} ry={7} fill="#EDE9FE" />
          <path d="M19.5 29.5Q21.8 31.8 24 29.5Q26.2 31.8 28.5 29.5M20.5 33.5Q24 36 27.5 33.5" stroke="#8B5CF6" strokeWidth={1.4} strokeLinecap="round" fill="none" opacity={0.65} />
          {/* Layered eyes */}
          <circle cx={18.5} cy={19.5} r={5.2} fill={gRef(uid, "white")} />
          <circle cx={29.5} cy={19.5} r={5.2} fill={gRef(uid, "white")} />
          <ClayEye cx={18.8} cy={19.6} r={2.6} />
          <ClayEye cx={29.2} cy={19.6} r={2.6} />
          {/* Golden beak & feet */}
          <path d="M21.8 22.8H26.2L24 27Z" fill={gRef(uid, "gold")} />
          <path d="M18 39.2L16.5 41.5M19.5 39.2V41.8M28.5 39.2V41.8M30 39.2L31.5 41.5" stroke="#F59E0B" strokeWidth={1.8} strokeLinecap="round" />
        </g>
      );

    case "ani-fish":
      return (
        <g>
          <ellipse cx={24} cy={38} rx={13} ry={2.3} fill={shadowFill} />
          <path d="M6.5 24L14.5 16V32Z" fill={gRef(uid, "blue")} />
          <path d="M22 13L27 7.5L30.5 14.5Z" fill={gRef(uid, "blue")} />
          <path
            d="M12.5 24C15.5 14 29.5 12.5 40.5 24C29.5 35.5 15.5 34 12.5 24Z"
            fill={gRef(uid, "sky")}
          />
          <path d="M27.5 15.5C25 20 25 28 27.5 32.5" stroke="#BAE6FD" strokeWidth={2.2} fill="none" strokeLinecap="round" />
          <path d="M18 19C21 17 24 16.8 26.5 17.5" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.55} />
          <ClayEye cx={32.5} cy={22.2} r={2.2} />
          <path d="M35.5 26.5Q37.5 27.8 39 26" stroke="#0369A1" strokeWidth={1.5} strokeLinecap="round" fill="none" />
          <circle cx={42} cy={17} r={1.8} fill="#BAE6FD" />
          <circle cx={43.5} cy={12.5} r={1.3} fill="#E0F2FE" />
        </g>
      );

    case "ani-butterfly":
      return (
        <g>
          <ellipse cx={24} cy={40} rx={11} ry={2} fill={shadowFill} />
          {/* Upper wings */}
          <path d="M24 22C18.5 10.5 6.5 10.5 7 20C7.5 26.5 16.5 27.5 24 25.5Z" fill={gRef(uid, "pink")} />
          <path d="M24 22C29.5 10.5 41.5 10.5 41 20C40.5 26.5 31.5 27.5 24 25.5Z" fill={gRef(uid, "pink")} />
          {/* Lower wings */}
          <path d="M24 25.5C17 27 10.5 32 13 37.5C15.5 40.5 22 36 24 30.5Z" fill={gRef(uid, "violet")} />
          <path d="M24 25.5C31 27 37.5 32 35 37.5C32.5 40.5 26 36 24 30.5Z" fill={gRef(uid, "violet")} />
          {/* Wing spots */}
          <circle cx={14} cy={19} r={2.6} fill="#FEF08A" />
          <circle cx={34} cy={19} r={2.6} fill="#FEF08A" />
          <circle cx={17} cy={32.5} r={1.8} fill="#FFFFFF" opacity={0.75} />
          <circle cx={31} cy={32.5} r={1.8} fill="#FFFFFF" opacity={0.75} />
          {/* Body + antennae */}
          <rect x={22} y={14.5} width={4} height={21} rx={2} fill={gRef(uid, "charcoal")} />
          <path d="M22.5 15Q19 10 17 11.5M25.5 15Q29 10 31 11.5" stroke="#334155" strokeWidth={1.6} strokeLinecap="round" fill="none" />
        </g>
      );

    case "ani-paw":
      return (
        <g>
          <ellipse cx={24} cy={40} rx={12} ry={2.4} fill={shadowFill} />
          <ellipse cx={12} cy={19} rx={3.8} ry={5} transform="rotate(-18 12 19)" fill={gRef(uid, "orange")} />
          <ellipse cx={19.5} cy={12.8} rx={3.8} ry={5.2} transform="rotate(-6 19.5 12.8)" fill={gRef(uid, "orange")} />
          <ellipse cx={28.5} cy={12.8} rx={3.8} ry={5.2} transform="rotate(6 28.5 12.8)" fill={gRef(uid, "orange")} />
          <ellipse cx={36} cy={19} rx={3.8} ry={5} transform="rotate(18 36 19)" fill={gRef(uid, "orange")} />
          <path d="M14.5 30C14.5 24.5 18.8 21.5 24 21.5C29.2 21.5 33.5 24.5 33.5 30C33.5 35.5 29.2 38.5 24 38.5C18.8 38.5 14.5 35.5 14.5 30Z" fill={gRef(uid, "orange")} />
          <ellipse cx={24} cy={31.5} rx={5.2} ry={4} fill="#FFEDD5" opacity={0.75} />
          <circle cx={18.5} cy={11.5} r={1.1} fill="#FFFFFF" opacity={0.5} />
          <circle cx={27.5} cy={11.5} r={1.1} fill="#FFFFFF" opacity={0.5} />
        </g>
      );

    case "ani-feather":
      return (
        <g>
          <ellipse cx={23} cy={40.5} rx={10} ry={2} fill={shadowFill} />
          <path
            d="M37.5 8.5C25.5 8.5 16 17 12 31L8 39.5L16.5 35.5C30.5 31.5 39 22 37.5 8.5Z"
            fill={gRef(uid, "teal")}
          />
          <path
            d="M35.5 10.5C26 11.5 18.5 18.5 15 29C22 25 30 18.5 35.5 10.5Z"
            fill="#5EEAD4"
            opacity={0.55}
          />
          <path
            d="M9.5 38L33 14.5M20 27.5L17 20.5M26 21.5L23.5 15.5M22 25.5L29 27"
            stroke="#FFFFFF"
            strokeWidth={2}
            strokeLinecap="round"
            opacity={0.9}
          />
        </g>
      );

    case "ani-shell":
      return (
        <g>
          <ellipse cx={24} cy={40.5} rx={11} ry={2.2} fill={shadowFill} />
          <path
            d="M8.5 26C8.5 15 15.4 9.5 24 9.5C32.6 9.5 39.5 15 39.5 26L30.5 38.5H17.5Z"
            fill={gRef(uid, "rose")}
          />
          <path d="M17.5 36.5L14.5 14M21 36.5L20 11M24 36.5V10.5M27 36.5L28 11M30.5 36.5L33.5 14" stroke="#FFE4E6" strokeWidth={1.6} strokeLinecap="round" opacity={0.8} />
          <rect x={16.5} y={36} width={15} height={4} rx={2} fill="#FDA4AF" />
          <circle cx={24} cy={29.5} r={2.5} fill={gRef(uid, "white")} />
        </g>
      );

    case "ani-ladybug":
      return (
        <g>
          <ellipse cx={24} cy={40.5} rx={13} ry={2.4} fill={shadowFill} />
          {/* Legs & antennae */}
          <path d="M10 21L6.5 19M9 27H5.5M10.5 33L7 35.5M38 21L41.5 19M39 27H42.5M37.5 33L41 35.5" stroke="#334155" strokeWidth={2.2} strokeLinecap="round" />
          <path d="M20.5 11.5Q17.5 6.5 15 7.5M27.5 11.5Q30.5 6.5 33 7.5" stroke="#334155" strokeWidth={1.8} strokeLinecap="round" fill="none" />
          {/* Head */}
          <circle cx={24} cy={15} r={6.5} fill={gRef(uid, "charcoal")} />
          <ClayEye cx={21.5} cy={13.8} r={1.7} />
          <ClayEye cx={26.5} cy={13.8} r={1.7} />
          {/* Red domed shell */}
          <circle cx={24} cy={27} r={12.5} fill={gRef(uid, "red")} />
          <line x1={24} y1={15} x2={24} y2={39.2} stroke="#1E293B" strokeWidth={2.2} />
          <circle cx={17.5} cy={23.5} r={2.3} fill="#1E293B" />
          <circle cx={30.5} cy={23.5} r={2.3} fill="#1E293B" />
          <circle cx={18.5} cy={31.5} r={2} fill="#1E293B" />
          <circle cx={29.5} cy={31.5} r={2} fill="#1E293B" />
          <path d="M15 20.5C16.5 18 19 16.8 21 16.5" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.48} />
        </g>
      );

    case "ani-whale":
      return (
        <g>
          <ellipse cx={23} cy={39.5} rx={15} ry={2.4} fill={shadowFill} />
          {/* Water spout */}
          <path d="M21.5 14Q21 8.5 17.5 8M22.5 14Q23.5 8 27 8.5" stroke="#7DD3FC" strokeWidth={2.2} strokeLinecap="round" fill="none" />
          {/* Tail */}
          <path d="M35.5 26.5L42 19L43.5 23.5L39 27.5L43 30.5L38 32Z" fill={gRef(uid, "blue")} />
          {/* Body */}
          <path d="M7.5 26C7.5 17.8 14.5 13.5 24 13.5C32 13.5 37.5 18 37.5 26C37.5 32.5 31.5 36.5 22 36.5C13 36.5 7.5 32.8 7.5 26Z" fill={gRef(uid, "blue")} />
          {/* Cream ribbed belly */}
          <path d="M10.5 29.5C13 34.5 19.5 36.2 26.5 35.5C31 35 34.5 32.5 35.5 29.5H10.5Z" fill="#E0F2FE" />
          <ClayEye cx={15.5} cy={24} r={2.2} />
          <path d="M11 28.5Q14.5 30.5 18 28.5" stroke="#1E3A8A" strokeWidth={1.4} strokeLinecap="round" fill="none" />
          <path d="M14 18.5C17 16 21 15.2 24.5 15.6" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.45} />
        </g>
      );

    case "ani-fox":
      return (
        <g>
          <ellipse cx={24} cy={40} rx={12} ry={2.4} fill={shadowFill} />
          {/* Ears */}
          <path d="M9.5 21L10.5 8.5L20 15Z" fill={gRef(uid, "orange")} />
          <path d="M38.5 21L37.5 8.5L28 15Z" fill={gRef(uid, "orange")} />
          <path d="M11.8 18.2L12.5 11.2L17.8 15.2Z" fill="#1E293B" />
          <path d="M36.2 18.2L35.5 11.2L30.2 15.2Z" fill="#1E293B" />
          {/* Head */}
          <path d="M8.5 24C8.5 16.8 15.5 13 24 13C32.5 13 39.5 16.8 39.5 24C39.5 31 31.5 38.5 24 39C16.5 38.5 8.5 31 8.5 24Z" fill={gRef(uid, "orange")} />
          {/* White lower cheeks */}
          <path d="M8.8 25.2C13 25.5 18 28.5 24 38.8C15.5 38.2 9.2 31.5 8.8 25.2Z" fill={gRef(uid, "white")} />
          <path d="M39.2 25.2C35 25.5 30 28.5 24 38.8C32.5 38.2 38.8 31.5 39.2 25.2Z" fill={gRef(uid, "white")} />
          <ClayEye cx={18} cy={23} r={2.3} />
          <ClayEye cx={30} cy={23} r={2.3} />
          <circle cx={24} cy={31.2} r={2.3} fill="#0F172A" />
          <path d="M21 34Q24 36.2 27 34" stroke="#475569" strokeWidth={1.4} strokeLinecap="round" fill="none" />
        </g>
      );

    case "ani-bunny":
      return (
        <g>
          <ellipse cx={24} cy={41.5} rx={11} ry={2.2} fill={shadowFill} />
          {/* Tall ears */}
          <rect x={14.5} y={6} width={6.2} height={17} rx={3.1} fill={gRef(uid, "white")} stroke="#FBCFE8" strokeWidth={1} />
          <rect x={27.3} y={6} width={6.2} height={17} rx={3.1} fill={gRef(uid, "white")} stroke="#FBCFE8" strokeWidth={1} />
          <rect x={16.3} y={8.5} width={2.6} height={11} rx={1.3} fill={gRef(uid, "pink")} />
          <rect x={29.1} y={8.5} width={2.6} height={11} rx={1.3} fill={gRef(uid, "pink")} />
          {/* Plump head */}
          <circle cx={24} cy={29} r={11.5} fill={gRef(uid, "white")} stroke="#FBCFE8" strokeWidth={1} />
          <ellipse cx={16} cy={31} rx={2.5} ry={1.6} fill="#F9A8D4" opacity={0.75} />
          <ellipse cx={32} cy={31} rx={2.5} ry={1.6} fill="#F9A8D4" opacity={0.75} />
          <ClayEye cx={19.5} cy={27.5} r={2.3} />
          <ClayEye cx={28.5} cy={27.5} r={2.3} />
          <ellipse cx={24} cy={30.8} rx={2} ry={1.4} fill="#EC4899" />
          <path d="M21.5 33.2Q22.8 34.8 24 33.2Q25.2 34.8 26.5 33.2" stroke="#9D174D" strokeWidth={1.4} strokeLinecap="round" fill="none" />
        </g>
      );

    case "ani-duck":
      return (
        <g>
          <ellipse cx={25} cy={40} rx={12.5} ry={2.3} fill={shadowFill} />
          <path d="M13 24.5H34.5C37.5 24.5 39.5 27 38.8 30.8C37.8 35.5 33 38.5 25.5 38.5H18C12.5 38.5 9.5 34.5 9.5 30C9.5 26.8 11 24.5 13 24.5Z" fill={gRef(uid, "gold")} />
          <path d="M21 28.5C25.5 28 30 30.2 30.5 33.5C27.5 36.2 21.5 36.2 19 33.2C18.5 31 19.5 29 21 28.5Z" fill="#FEF08A" opacity={0.75} />
          <circle cx={19.5} cy={17.5} r={7.5} fill={gRef(uid, "gold")} />
          <path d="M12.5 18.5L6.5 20.5L12.5 22.8Z" fill={gRef(uid, "orange")} strokeLinejoin="round" />
          <ClayEye cx={17.8} cy={16.2} r={2} />
          <path d="M17 12.2C19 11 21.5 11.2 23 12.2" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" opacity={0.55} />
        </g>
      );

    case "ani-turtle":
      return (
        <g>
          <ellipse cx={23.5} cy={40} rx={15} ry={2.3} fill={shadowFill} />
          {/* Legs + head */}
          <rect x={12} y={30} width={5} height={8} rx={2.5} fill={gRef(uid, "green")} />
          <rect x={28} y={30} width={5} height={8} rx={2.5} fill={gRef(uid, "green")} />
          <circle cx={38.5} cy={26.5} r={5} fill={gRef(uid, "green")} />
          <ClayEye cx={39.8} cy={25} r={1.6} />
          {/* Domed shell */}
          <path d="M8.5 30C8.5 20 15.2 13.5 24 13.5C32.8 13.5 39.5 20 39.5 30H8.5Z" fill={gRef(uid, "forest")} />
          <path d="M18 19H30L33 25H15Z" fill="#34D399" opacity={0.42} />
          <rect x={7} y={29} width={34} height={4} rx={2} fill="#FEF08A" opacity={0.85} />
          <path d="M14 19C16.5 16.5 20 15.5 23.5 15.5" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.42} />
        </g>
      );

    case "ani-bird":
      return (
        <g>
          <ellipse cx={23} cy={40.5} rx={10} ry={2.1} fill={shadowFill} />
          <path d="M18 33V39M26.5 33V39M16 39H20M24.5 39H28.5" stroke="#EA580C" strokeWidth={2} strokeLinecap="round" />
          <path d="M36 17L42 18.5L36.5 21.5Z" fill={gRef(uid, "orange")} />
          <path d="M36.5 16.5C32 13.5 26 15.5 24 20.5C19 20.5 11.5 23.5 7 30.5H27C33.5 30.5 37.5 25.5 37.5 20.5Z" fill={gRef(uid, "sky")} />
          <path d="M16.5 24C21.5 22.5 26.5 24.5 27.5 28C23.5 30.5 17 30 14.5 27.5Z" fill={gRef(uid, "blue")} opacity={0.78} />
          <ClayEye cx={31.5} cy={18.5} r={1.8} />
        </g>
      );

    case "ani-bee":
      return (
        <g>
          <ellipse cx={24} cy={40.5} rx={11.5} ry={2.2} fill={shadowFill} />
          {/* Translucent pale-blue wings */}
          <ellipse cx={18} cy={15} rx={5.8} ry={7.2} transform="rotate(-22 18 15)" fill={gRef(uid, "sky")} opacity={0.72} />
          <ellipse cx={30} cy={15} rx={5.8} ry={7.2} transform="rotate(22 30 15)" fill={gRef(uid, "sky")} opacity={0.72} />
          <ellipse cx={17.5} cy={13.5} rx={2.2} ry={3} fill="#FFFFFF" opacity={0.62} />
          <ellipse cx={29.5} cy={13.5} rx={2.2} ry={3} fill="#FFFFFF" opacity={0.62} />
          {/* Stinger */}
          <path d="M36.5 26L41.5 28L36.5 30Z" fill="#1E293B" />
          {/* Plump golden body */}
          <rect x={10} y={19} width={27.5} height={18} rx={9} fill={gRef(uid, "gold")} />
          {/* Charcoal stripes */}
          <rect x={19.5} y={19.2} width={4.2} height={17.6} rx={1.5} fill="#1E293B" />
          <rect x={27.2} y={19.8} width={4.2} height={16.4} rx={1.5} fill="#1E293B" />
          {/* Antennae & smiling face */}
          <path d="M13 20Q10.5 14.5 8 15.5M16.5 19.5Q15.5 14 13.5 14" stroke="#1E293B" strokeWidth={1.7} strokeLinecap="round" fill="none" />
          <ClayEye cx={14.5} cy={25.5} r={2} />
          <path d="M12.5 30Q14.8 32 17 29.8" stroke="#1E293B" strokeWidth={1.4} strokeLinecap="round" fill="none" />
        </g>
      );

    case "ani-octopus":
      return (
        <g>
          <ellipse cx={24} cy={41} rx={13} ry={2.2} fill={shadowFill} />
          {/* Sculpted tentacles */}
          <path
            d="M14 27C10.5 32 8 36 10.5 38.5C12.5 39.5 15.5 36.5 17 31.5M20 29C19 34 18 38.5 20.5 39.5C22.5 40 23.5 36 24 31M28 29C29 34 30 38.5 27.5 39.5C25.5 40 24.5 36 24 31M34 27C37.5 32 40 36 37.5 38.5C35.5 39.5 32.5 36.5 31 31.5"
            stroke={gRef(uid, "violet")}
            strokeWidth={4.5}
            strokeLinecap="round"
            fill="none"
          />
          <circle cx={24} cy={19} r={11.5} fill={gRef(uid, "violet")} />
          <path d="M16 14.5C18.5 11.5 22 10.5 25.5 11" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" opacity={0.48} />
          <ClayEye cx={19.5} cy={19.5} r={2.4} />
          <ClayEye cx={28.5} cy={19.5} r={2.4} />
          <path d="M21.5 24Q24 26 26.5 24" stroke="#4C1D95" strokeWidth={1.6} strokeLinecap="round" fill="none" />
        </g>
      );

    case "ani-deer":
      return (
        <g>
          <ellipse cx={24} cy={41} rx={11} ry={2.2} fill={shadowFill} />
          {/* Sculpted multi-pronged antlers */}
          <path
            d="M17.5 16.5C14.5 13 11.5 9.5 11.5 5.5M14.5 13L9.5 12M16 10L16 6M30.5 16.5C33.5 13 36.5 9.5 36.5 5.5M33.5 13L38.5 12M32 10L32 6"
            stroke="#FEF3C7"
            strokeWidth={3}
            strokeLinecap="round"
            fill="none"
          />
          {/* Ears */}
          <ellipse cx={12.5} cy={20.5} rx={4.2} ry={2.5} transform="rotate(-18 12.5 20.5)" fill={gRef(uid, "brown")} />
          <ellipse cx={35.5} cy={20.5} rx={4.2} ry={2.5} transform="rotate(18 35.5 20.5)" fill={gRef(uid, "brown")} />
          {/* Warm brown sculpted face */}
          <path d="M14.5 22C14.5 16.5 18.8 14 24 14C29.2 14 33.5 16.5 33.5 22C33.5 29.5 29.5 38.5 24 39C18.5 38.5 14.5 29.5 14.5 22Z" fill={gRef(uid, "brown")} />
          <ellipse cx={24} cy={32.5} rx={5.8} ry={4.6} fill="#FDE68A" opacity={0.88} />
          <ClayEye cx={19.2} cy={23} r={2.2} />
          <ClayEye cx={28.8} cy={23} r={2.2} />
          <ellipse cx={24} cy={31.2} rx={2.4} ry={1.8} fill="#1E293B" />
          <circle cx={23.2} cy={30.7} r={0.7} fill="#FFFFFF" opacity={0.65} />
        </g>
      );

    case "ani-starfish":
      return (
        <g>
          <ellipse cx={24} cy={40.5} rx={12} ry={2.2} fill={shadowFill} />
          <path
            d="M24 6.5L29.2 17.5L41.2 19.2L32.4 27.6L34.6 39.6L24 33.8L13.4 39.6L15.6 27.6L6.8 19.2L18.8 17.5Z"
            fill={gRef(uid, "rose")}
            stroke="#BE123C"
            strokeWidth={1.2}
            strokeLinejoin="round"
          />
          <circle cx={24} cy={14} r={1.2} fill="#FFE4E6" />
          <circle cx={19} cy={21} r={1.2} fill="#FFE4E6" />
          <circle cx={29} cy={21} r={1.2} fill="#FFE4E6" />
          <ClayEye cx={20.8} cy={23.8} r={2} />
          <ClayEye cx={27.2} cy={23.8} r={2} />
          <path d="M21.8 27.5Q24 29.5 26.2 27.5" stroke="#881337" strokeWidth={1.4} strokeLinecap="round" fill="none" />
        </g>
      );

    // ==========================================
    // 3. FOOD (18 detailed 3D tactile stickers)
    // ==========================================
    case "foo-apple":
      return (
        <g>
          <ellipse cx={24} cy={40.5} rx={11} ry={2.3} fill={shadowFill} />
          <path d="M24 14.5V8.5C24 8.5 25.5 7 27.5 7.5" stroke="#78350F" strokeWidth={2.5} strokeLinecap="round" fill="none" />
          <path d="M24.5 11.5C25.5 7.5 31 6.5 33.5 9.5C31 12.5 26.5 13 24.5 11.5Z" fill={gRef(uid, "green")} />
          <path d="M24 14.5C18 12.5 10.5 16.5 10.5 25.5C10.5 34 16.5 39.5 21.8 39.5C23 39.5 24 38.6 24 38.6C24 38.6 25 39.5 26.2 39.5C31.5 39.5 37.5 34 37.5 25.5C37.5 16.5 30 12.5 24 14.5Z" fill={gRef(uid, "red")} />
          <path d="M15.5 19.5C14.2 22.5 14 26 15.2 29" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" opacity={0.5} />
        </g>
      );

    case "foo-cherry":
      return (
        <g>
          <ellipse cx={16.5} cy={40.5} rx={6.5} ry={2} fill={shadowFill} />
          <ellipse cx={31.5} cy={40.5} rx={6.5} ry={2} fill={shadowFill} />
          <path d="M16.5 27.5C17.5 18.5 22 11.5 27 8.5C28 13.5 30.5 20.5 31.5 27.5" stroke={gRef(uid, "forest")} strokeWidth={2.4} strokeLinecap="round" fill="none" />
          <path d="M26.5 9C29.5 6.5 34.5 7 36 10.5C32.5 12 28.5 11.2 26.5 9Z" fill={gRef(uid, "green")} />
          <circle cx={16.5} cy={32} r={7.2} fill={gRef(uid, "rose")} />
          <circle cx={31.5} cy={32} r={7.2} fill={gRef(uid, "rose")} />
          <circle cx={14} cy={29.5} r={2} fill="#FFFFFF" opacity={0.5} />
          <circle cx={29} cy={29.5} r={2} fill="#FFFFFF" opacity={0.5} />
        </g>
      );

    case "foo-lemon":
      return (
        <g>
          <ellipse cx={24} cy={38} rx={14} ry={2.4} fill={shadowFill} />
          <path d="M7 24C10.5 15 19.5 13 29 14.8C34.5 16 39.5 20 41 24C39.5 28 34.5 32 29 33.2C19.5 35 10.5 33 7 24Z" fill={gRef(uid, "gold")} />
          <path d="M13 20.5C17 17.5 23 16.8 28 17.8" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" opacity={0.62} />
          <path d="M35.5 15.5C36 10.5 41 9 43 12C40.5 15.5 37.5 16.2 35.5 15.5Z" fill={gRef(uid, "green")} />
        </g>
      );

    case "foo-melon":
      return (
        <g>
          <ellipse cx={24} cy={40} rx={15} ry={2.4} fill={shadowFill} />
          <path d="M7.5 19H40.5C40.5 29.5 33.1 38 24 38C14.9 38 7.5 29.5 7.5 19Z" fill={gRef(uid, "forest")} />
          <path d="M10.5 19.5H37.5C37.5 27.5 31.5 34.2 24 34.2C16.5 34.2 10.5 27.5 10.5 19.5Z" fill={gRef(uid, "rose")} />
          <ellipse cx={18} cy={25.5} rx={1.1} ry={1.7} fill="#1E293B" />
          <ellipse cx={24} cy={28.5} rx={1.1} ry={1.7} fill="#1E293B" />
          <ellipse cx={30} cy={25.5} rx={1.1} ry={1.7} fill="#1E293B" />
          <path d="M13 22H33" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" opacity={0.35} />
        </g>
      );

    case "foo-croissant":
      return (
        <g>
          <ellipse cx={24} cy={38} rx={15} ry={2.4} fill={shadowFill} />
          <path d="M7.5 30C9.5 18 16.5 14 24 14C31.5 14 38.5 18 40.5 30C36.5 33.5 31.5 31.5 29 28H19C16.5 31.5 11.5 33.5 7.5 30Z" fill={gRef(uid, "ginger")} />
          <path d="M18.5 14.5L16.8 28.5M29.5 14.5L31.2 28.5" stroke="#92400E" strokeWidth={2} strokeLinecap="round" opacity={0.5} />
          <path d="M19 17.5C21.5 16.2 26.5 16.2 29 17.5" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" opacity={0.5} />
        </g>
      );

    case "foo-coffee":
      return (
        <g>
          <ellipse cx={22} cy={40.5} rx={11.5} ry={2.2} fill={shadowFill} />
          <path d="M31.5 21H36C38.5 21 40.5 23 40.5 25.5C40.5 28 38.5 30 36 30H31.5" stroke={gRef(uid, "brown")} strokeWidth={3.5} fill="none" strokeLinecap="round" />
          <path d="M10.5 18H32.5V29.5C32.5 35 28 39 22.5 39H20.5C15 39 10.5 35 10.5 29.5Z" fill={gRef(uid, "brown")} />
          <ellipse cx={21.5} cy={18} rx={11} ry={2.6} fill="#3F210D" />
          <ellipse cx={21.5} cy={18} rx={7} ry={1.4} fill="#FDE68A" opacity={0.45} />
          <path d="M16 12Q14.5 9.5 16.5 7.5M22 12Q20.5 9.5 22.5 7.5M28 12Q26.5 9.5 28.5 7.5" stroke={darkMode ? "#E2E8F0" : "#94A3B8"} strokeWidth={1.8} strokeLinecap="round" fill="none" />
        </g>
      );

    case "foo-teacup":
      return (
        <g>
          <ellipse cx={22} cy={40} rx={13} ry={2.2} fill={shadowFill} />
          <ellipse cx={22} cy={36.5} rx={14} ry={2.6} fill={gRef(uid, "white")} stroke="#CBD5E1" strokeWidth={0.8} />
          <path d="M33.5 23.5H37C39 23.5 40.5 25 40.5 27C40.5 29 39 30.5 37 30.5H33.5" stroke={gRef(uid, "green")} strokeWidth={3} fill="none" />
          <path d="M9.5 21H34.5V27.5C34.5 33 30 37 24.5 37H19.5C14 37 9.5 33 9.5 27.5Z" fill={gRef(uid, "green")} />
          <ellipse cx={22} cy={21} rx={12.5} ry={2.8} fill="#ECFDF5" />
          <ellipse cx={22} cy={21} rx={9.5} ry={1.9} fill="#10B981" />
        </g>
      );

    case "foo-pretzel":
      return (
        <g>
          <ellipse cx={24} cy={39.5} rx={13} ry={2.2} fill={shadowFill} />
          <path
            d="M14.5 35.5C9 32.5 8 22.5 13 16.5C18 11.5 24 16.5 24 25C24 31.5 19.5 36.5 14.5 35.5ZM33.5 35.5C39 32.5 40 22.5 35 16.5C30 11.5 24 16.5 24 25C24 31.5 28.5 36.5 33.5 35.5Z"
            stroke={gRef(uid, "brown")}
            strokeWidth={5}
            strokeLinecap="round"
            fill="none"
          />
          <circle cx={14} cy={17.5} r={1.2} fill="#FFFFFF" />
          <circle cx={34} cy={17.5} r={1.2} fill="#FFFFFF" />
          <circle cx={24} cy={23.5} r={1.2} fill="#FFFFFF" />
        </g>
      );

    case "foo-cupcake":
      return (
        <g>
          <ellipse cx={24} cy={41} rx={10.5} ry={2.2} fill={shadowFill} />
          <path d="M13 25H35L31.5 39.5H16.5Z" fill={gRef(uid, "orange")} />
          <line x1={18} y1={26} x2={19.5} y2={38.5} stroke="#9A3412" strokeWidth={1.5} opacity={0.45} />
          <line x1={24} y1={26} x2={24} y2={38.5} stroke="#9A3412" strokeWidth={1.5} opacity={0.45} />
          <line x1={30} y1={26} x2={28.5} y2={38.5} stroke="#9A3412" strokeWidth={1.5} opacity={0.45} />
          <path d="M10.5 23.5C10.5 17 15.5 13 24 13C32.5 13 37.5 17 37.5 23.5C37.5 25.5 35.5 26.8 33 26.2C30.5 27.5 27 27.5 24 26.2C21 27.5 17.5 27.5 15 26.2C12.5 26.8 10.5 25.5 10.5 23.5Z" fill={gRef(uid, "pink")} />
          <circle cx={24} cy={10.5} r={3.5} fill={gRef(uid, "red")} />
          <circle cx={22.8} cy={9.3} r={1.1} fill="#FFFFFF" opacity={0.65} />
          <circle cx={17.5} cy={19.5} r={1.2} fill="#FEF08A" />
          <circle cx={29.5} cy={18.5} r={1.2} fill="#7DD3FC" />
        </g>
      );

    case "foo-berry":
      return (
        <g>
          <ellipse cx={24} cy={41.5} rx={8.5} ry={2.1} fill={shadowFill} />
          <path d="M13.5 18.5C13.5 13.5 18 11.5 24 11.5C30 11.5 34.5 13.5 34.5 18.5C34.5 28 28.5 38 24 40C19.5 38 13.5 28 13.5 18.5Z" fill={gRef(uid, "rose")} />
          <path d="M16 11.5L24 6.5L32 11.5L24 14.5Z" fill={gRef(uid, "green")} />
          <circle cx={19.5} cy={20} r={1} fill="#FEF08A" />
          <circle cx={28.5} cy={20} r={1} fill="#FEF08A" />
          <circle cx={24} cy={25} r={1} fill="#FEF08A" />
          <circle cx={20.5} cy={29.5} r={1} fill="#FEF08A" />
          <circle cx={27.5} cy={29.5} r={1} fill="#FEF08A" />
        </g>
      );

    case "foo-carrot":
      return (
        <g>
          <ellipse cx={21} cy={40} rx={9} ry={2} fill={shadowFill} />
          <path d="M31.5 15.5L36.5 8M33 17.5L40 14.5M29.5 14L31 7.5" stroke={gRef(uid, "green")} strokeWidth={2.8} strokeLinecap="round" fill="none" />
          <path d="M29 12.5L35.5 19L15.5 39L9 32.5Z" fill={gRef(uid, "orange")} />
          <path d="M26 18L29.5 21.5M21 23L24 26M16.5 28L18.5 30" stroke="#9A3412" strokeWidth={1.7} strokeLinecap="round" opacity={0.55} />
          <path d="M14 31L27 18" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.35} />
        </g>
      );

    case "foo-avocado":
      return (
        <g>
          <ellipse cx={24} cy={41.5} rx={10} ry={2.2} fill={shadowFill} />
          <path d="M16 18C16 11.5 19.6 7 24 7C28.4 7 32 11.5 32 18C32 23.5 35.5 27 35.5 32C35.5 37 30.4 40.5 24 40.5C17.6 40.5 12.5 37 12.5 32C12.5 27 16 23.5 16 18Z" fill={gRef(uid, "forest")} />
          <path d="M18 18.5C18 13.5 20.6 9.8 24 9.8C27.4 9.8 30 13.5 30 18.5C30 23.2 33 26.2 33 30.8C33 34.8 29 37.8 24 37.8C19 37.8 15 34.8 15 30.8C15 26.2 18 23.2 18 18.5Z" fill="#BEF264" />
          <circle cx={24} cy={30.2} r={5.4} fill={gRef(uid, "brown")} />
          <circle cx={22} cy={28.2} r={1.6} fill="#FFFFFF" opacity={0.4} />
        </g>
      );

    case "foo-pineapple":
      return (
        <g>
          <ellipse cx={24} cy={41.5} rx={10} ry={2.1} fill={shadowFill} />
          <path d="M18 16L14.5 9.5L21 13L24 6.5L27 13L33.5 9.5L30 16Z" fill={gRef(uid, "green")} />
          <rect x={14.5} y={16} width={19} height={24} rx={9.5} fill={gRef(uid, "gold")} />
          <path d="M18 22L30 33M30 22L18 33" stroke="#B45309" strokeWidth={1.6} strokeLinecap="round" opacity={0.48} />
          <path d="M18 20.5V28" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" opacity={0.4} />
        </g>
      );

    case "foo-cheese":
      return (
        <g>
          <ellipse cx={24} cy={38.5} rx={16} ry={2.4} fill={shadowFill} />
          <path d="M7.5 19.5L28 9.5L40.5 19.5V36H7.5Z" fill={gRef(uid, "gold")} />
          <path d="M7.5 19.5L28 9.5L40.5 19.5Z" fill="#FEF08A" />
          <circle cx={17} cy={27.5} r={3} fill="#D97706" opacity={0.65} />
          <circle cx={29.5} cy={30.5} r={2.3} fill="#D97706" opacity={0.65} />
          <circle cx={29} cy={22.5} r={1.8} fill="#D97706" opacity={0.55} />
        </g>
      );

    case "foo-pizza":
      return (
        <g>
          <ellipse cx={24} cy={41} rx={9} ry={2} fill={shadowFill} />
          <path d="M24 39.5L9 13H39Z" fill={gRef(uid, "gold")} />
          <path d="M8 12.5C18 9.5 30 9.5 40 12.5C40.8 15 39 16.5 36.5 16H11.5C9 16.5 7.2 15 8 12.5Z" fill={gRef(uid, "ginger")} />
          <circle cx={20} cy={21} r={2.8} fill={gRef(uid, "red")} />
          <circle cx={28} cy={20.5} r={2.5} fill={gRef(uid, "red")} />
          <circle cx={24} cy={28.5} r={2.5} fill={gRef(uid, "red")} />
        </g>
      );

    case "foo-donut":
      return (
        <g>
          <ellipse cx={24} cy={40} rx={13.5} ry={2.5} fill={shadowFill} />
          <circle cx={24} cy={24} r={14.5} fill={gRef(uid, "ginger")} />
          <path d="M10.5 23C10.5 15 16.5 9.5 24 9.5C31.5 9.5 37.5 15 37.5 23C36 26.5 33 26.5 30.5 24.5C28 27 25.5 27.5 24 26C21.5 27.5 19 27 17.5 24.8C14.5 26.5 12 26 10.5 23Z" fill={gRef(uid, "pink")} />
          <circle cx={24} cy={24} r={5} fill={darkMode ? "#182928" : "#FFFFFF"} />
          <rect x={16} y={14} width={3.5} height={1.4} rx={0.7} fill="#FEF08A" transform="rotate(-25 16 14)" />
          <rect x={28} y={13.5} width={3.5} height={1.4} rx={0.7} fill="#7DD3FC" transform="rotate(20 28 13.5)" />
          <rect x={31} y={19.5} width={3.5} height={1.4} rx={0.7} fill="#FFFFFF" transform="rotate(-15 31 19.5)" />
        </g>
      );

    case "foo-candy":
      return (
        <g>
          <ellipse cx={24} cy={37.5} rx={12} ry={2.2} fill={shadowFill} />
          <path d="M7.5 16.5L16.5 22.5V25.5L7.5 31.5Z" fill={gRef(uid, "pink")} />
          <path d="M40.5 16.5L31.5 22.5V25.5L40.5 31.5Z" fill={gRef(uid, "pink")} />
          <circle cx={24} cy={24} r={9.5} fill={gRef(uid, "rose")} />
          <path d="M18 18C20 21 28 27 30 30M18 30C20 27 28 21 30 18" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" opacity={0.7} />
        </g>
      );

    case "foo-cone":
      return (
        <g>
          <ellipse cx={24} cy={41.5} rx={8} ry={2} fill={shadowFill} />
          <path d="M16 23H32L24 41Z" fill={gRef(uid, "ginger")} />
          <path d="M19.5 26L26 32M27.5 26L21.5 32" stroke="#92400E" strokeWidth={1.4} opacity={0.45} />
          <circle cx={24} cy={17} r={8.8} fill={gRef(uid, "sky")} />
          <circle cx={19} cy={22.5} r={3.2} fill="#7DD3FC" />
          <circle cx={24} cy={23} r={3.2} fill="#7DD3FC" />
          <circle cx={29} cy={22.5} r={3.2} fill="#7DD3FC" />
          <circle cx={24} cy={8.8} r={2.5} fill={gRef(uid, "red")} />
          <path d="M18.5 14C20 11.8 22.2 10.8 24.5 10.8" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.58} />
        </g>
      );

    // ==========================================
    // 4. SPACE (18 detailed 3D tactile stickers)
    // ==========================================
    case "spa-planet":
      return (
        <g>
          <ellipse cx={24} cy={39.5} rx={13} ry={2.4} fill={shadowFill} />
          <path d="M7.5 28.5C13 33.5 35 22.5 40.5 17.5" stroke="#DDD6FE" strokeWidth={3.4} strokeLinecap="round" fill="none" opacity={0.55} />
          <circle cx={24} cy={24} r={10.5} fill={gRef(uid, "violet")} />
          <path d="M16.5 18.5C18.5 16 21.5 15 25 15.2" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" opacity={0.48} />
          <path d="M6.8 29.5C13.5 34.5 35.5 23.5 41.2 18.5" stroke={gRef(uid, "gold")} strokeWidth={2.8} strokeLinecap="round" fill="none" />
        </g>
      );

    case "spa-rocket":
      return (
        <g>
          <path d="M21 33H27L24 42.5Z" fill={gRef(uid, "orange")} />
          <path d="M17.5 26L11 33H18Z" fill={gRef(uid, "red")} />
          <path d="M30.5 26L37 33H30Z" fill={gRef(uid, "red")} />
          <path d="M24 6C30.8 13 32.5 23 29.5 32.5H18.5C15.5 23 17.2 13 24 6Z" fill={gRef(uid, "white")} stroke="#CBD5E1" strokeWidth={0.8} />
          <path d="M24 6C27.2 9.2 29 13 29.5 16.5H18.5C19 13 20.8 9.2 24 6Z" fill={gRef(uid, "indigo")} />
          <circle cx={24} cy={22} r={3.6} fill={gRef(uid, "sky")} stroke="#475569" strokeWidth={1.3} />
          <circle cx={22.8} cy={20.8} r={1.1} fill="#FFFFFF" opacity={0.75} />
        </g>
      );

    case "spa-star":
      return (
        <g>
          <ellipse cx={24} cy={41.5} rx={9} ry={2} fill={shadowFill} />
          <path d="M24 6.5L28.8 19.2L41.5 24L28.8 28.8L24 41.5L19.2 28.8L6.5 24L19.2 19.2Z" fill={gRef(uid, "gold")} />
          <path d="M24 12.5L26.8 21.2L35.5 24L26.8 26.8L24 35.5L21.2 26.8L12.5 24L21.2 21.2Z" fill="#FEF08A" opacity={0.8} />
          <circle cx={24} cy={24} r={2.5} fill="#FFFFFF" opacity={0.85} />
        </g>
      );

    case "spa-comet":
      return (
        <g>
          <path d="M20 23L37 9M25.5 28L40.5 16" stroke={gRef(uid, "sky")} strokeWidth={3.4} strokeLinecap="round" />
          <path d="M22.5 25.5L38 12.5" stroke="#BAE6FD" strokeWidth={2} strokeLinecap="round" />
          <circle cx={16.5} cy={31.5} r={8.2} fill={gRef(uid, "blue")} />
          <circle cx={14.5} cy={29.2} r={2} fill="#FFFFFF" opacity={0.45} />
          <circle cx={19.5} cy={33} r={1.4} fill="#93C5FD" />
        </g>
      );

    case "spa-telescope":
      return (
        <g>
          <ellipse cx={24} cy={40.5} rx={12} ry={2.2} fill={shadowFill} />
          <path d="M24 25L16 39.5M24 25L32 39.5M24 25V38" stroke={gRef(uid, "slate")} strokeWidth={2.8} strokeLinecap="round" />
          <path d="M9.5 22L34.5 11L37.5 18L12.5 29Z" fill={gRef(uid, "indigo")} />
          <rect x={33.5} y={10} width={5.5} height={9.5} rx={2} transform="rotate(-23 35.5 14)" fill={gRef(uid, "gold")} />
          <circle cx={38} cy={13.5} r={2.4} fill={gRef(uid, "sky")} />
        </g>
      );

    case "spa-satellite":
      return (
        <g>
          <rect x={5.5} y={20.5} width={11} height={7} rx={1.6} fill={gRef(uid, "blue")} />
          <rect x={31.5} y={20.5} width={11} height={7} rx={1.6} fill={gRef(uid, "blue")} />
          <line x1={11} y1={20.5} x2={11} y2={27.5} stroke="#93C5FD" strokeWidth={1.2} />
          <line x1={37} y1={20.5} x2={37} y2={27.5} stroke="#93C5FD" strokeWidth={1.2} />
          <rect x={18} y={18} width={12} height={12} rx={3} fill={gRef(uid, "teal")} />
          <path d="M24 30V36M19 37H29" stroke={gRef(uid, "slate")} strokeWidth={2.4} strokeLinecap="round" />
          <circle cx={24} cy={24} r={2.5} fill="#FEF08A" />
        </g>
      );

    case "spa-helmet":
      return (
        <g>
          <ellipse cx={24} cy={40.5} rx={12} ry={2.2} fill={shadowFill} />
          <circle cx={24} cy={22.5} r={13} fill={gRef(uid, "white")} stroke="#CBD5E1" strokeWidth={1} />
          <rect x={15} y={16.5} width={18} height={11} rx={5.2} fill={gRef(uid, "violet")} />
          <path d="M18 19.5C20 18.2 22.5 18 24.5 18.4" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.62} />
          <rect x={13.5} y={34} width={21} height={5.5} rx={2.8} fill={gRef(uid, "indigo")} />
          <circle cx={38} cy={22.5} r={2.2} fill={gRef(uid, "gold")} />
        </g>
      );

    case "spa-eclipse":
      return (
        <g>
          <circle cx={21} cy={24} r={12.5} fill={gRef(uid, "gold")} />
          <circle cx={27.5} cy={24} r={11.5} fill={gRef(uid, "charcoal")} stroke={darkMode ? "#60A5FA" : "#1E293B"} strokeWidth={1} />
          <path d="M16 14C12.5 17 11 21 11.5 25" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.65} />
        </g>
      );

    case "spa-orbit":
      return (
        <g>
          <ellipse cx={24} cy={24} rx={16.5} ry={7.5} transform="rotate(-24 24 24)" stroke={gRef(uid, "violet")} strokeWidth={2.4} fill="none" />
          <ellipse cx={24} cy={24} rx={16.5} ry={7.5} transform="rotate(24 24 24)" stroke={gRef(uid, "sky")} strokeWidth={2.4} fill="none" opacity={0.8} />
          <circle cx={24} cy={24} r={5.8} fill={gRef(uid, "gold")} />
          <circle cx={36.5} cy={15} r={3.2} fill={gRef(uid, "sky")} />
        </g>
      );

    case "spa-meteor":
      return (
        <g>
          <ellipse cx={24} cy={40} rx={13} ry={2.3} fill={shadowFill} />
          <path d="M14 11.5L30 8.5L39.5 18.5L35 34L19 39.5L8.5 26Z" fill={gRef(uid, "slate")} />
          <circle cx={19.5} cy={20.5} r={3.4} fill="#475569" />
          <circle cx={29} cy={28.5} r={2.6} fill="#475569" />
          <circle cx={27.5} cy={16.5} r={1.8} fill="#475569" />
          <path d="M16 14.5L27 12" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" opacity={0.45} />
        </g>
      );

    case "spa-constellation":
      return (
        <g>
          <path d="M10 31L19 15.5L29 23.5L38 11.5" stroke={gRef(uid, "indigo")} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx={10} cy={31} r={3.8} fill={gRef(uid, "gold")} />
          <circle cx={19} cy={15.5} r={4.2} fill={gRef(uid, "sky")} />
          <circle cx={29} cy={23.5} r={3.8} fill={gRef(uid, "gold")} />
          <circle cx={38} cy={11.5} r={4.2} fill={gRef(uid, "sky")} />
          <circle cx={10} cy={31} r={1.3} fill="#FFFFFF" />
          <circle cx={19} cy={15.5} r={1.4} fill="#FFFFFF" />
        </g>
      );

    case "spa-nebula":
      return (
        <g>
          <circle cx={24} cy={24} r={14} fill={gRef(uid, "violet")} opacity={0.25} />
          <path
            d="M24 24C24 20.5 26.8 18 30 18C34.5 18 38 21.5 38 26C38 32.5 32.5 38 26 38C17.2 38 10 30.8 10 22C10 13.2 17.2 7 26 7"
            stroke={gRef(uid, "violet")}
            strokeWidth={4.2}
            strokeLinecap="round"
            fill="none"
          />
          <circle cx={24} cy={24} r={3.5} fill={gRef(uid, "pink")} />
          <circle cx={34} cy={13} r={1.6} fill="#FEF08A" />
          <circle cx={14} cy={35} r={1.6} fill="#7DD3FC" />
        </g>
      );

    case "spa-crater":
      return (
        <g>
          <ellipse cx={24} cy={40} rx={12} ry={2.3} fill={shadowFill} />
          <circle cx={24} cy={24} r={14.5} fill={gRef(uid, "slate")} />
          <circle cx={18} cy={19} r={3.5} fill="#475569" opacity={0.65} />
          <circle cx={29.5} cy={27} r={4.2} fill="#475569" opacity={0.65} />
          <circle cx={27} cy={16} r={2.2} fill="#475569" opacity={0.65} />
          <path d="M14.5 16.5C16.5 13.5 19.5 11.8 23 11.5" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" opacity={0.55} />
        </g>
      );

    case "spa-solar":
      return (
        <g>
          <path d="M24 5.5L27.5 15H20.5ZM24 42.5L27.5 33H20.5ZM5.5 24L15 27.5V20.5ZM42.5 24L33 27.5V20.5Z" fill={gRef(uid, "orange")} />
          <circle cx={24} cy={24} r={9.5} fill={gRef(uid, "gold")} />
          <circle cx={24} cy={24} r={5.2} fill="#FFFFFF" opacity={0.45} />
        </g>
      );

    case "spa-ufo":
      return (
        <g>
          <ellipse cx={24} cy={40.5} rx={12} ry={2.2} fill={shadowFill} />
          <path d="M16 23C16 16.2 19.6 13 24 13C28.4 13 32 16.2 32 23Z" fill={gRef(uid, "sky")} />
          <path d="M19 16.5C20.5 14.8 22.5 14.2 24.5 14.5" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" opacity={0.65} />
          <ellipse cx={24} cy={25} rx={17} ry={5.5} fill={gRef(uid, "teal")} />
          <circle cx={14} cy={25.5} r={2} fill="#FEF08A" />
          <circle cx={24} cy={26.5} r={2} fill="#FEF08A" />
          <circle cx={34} cy={25.5} r={2} fill="#FEF08A" />
        </g>
      );

    case "spa-station":
      return (
        <g>
          <rect x={8} y={21.5} width={32} height={5} rx={2.5} fill={gRef(uid, "slate")} />
          <rect x={9.5} y={11.5} width={6} height={25} rx={2} fill={gRef(uid, "blue")} />
          <rect x={32.5} y={11.5} width={6} height={25} rx={2} fill={gRef(uid, "blue")} />
          <circle cx={24} cy={24} r={6.2} fill={gRef(uid, "white")} stroke="#475569" strokeWidth={1.4} />
          <circle cx={24} cy={24} r={2.5} fill={gRef(uid, "sky")} />
        </g>
      );

    case "spa-void":
      return (
        <g>
          <circle cx={24} cy={24} r={15.5} fill={gRef(uid, "indigo")} opacity={0.3} />
          <circle cx={24} cy={24} r={11.5} fill="none" stroke={gRef(uid, "violet")} strokeWidth={3.2} />
          <circle cx={24} cy={24} r={6.5} fill={gRef(uid, "charcoal")} stroke="#A78BFA" strokeWidth={1.4} />
          <path d="M13 24C16 19.5 32 19.5 35 24" stroke="#FDE047" strokeWidth={1.8} strokeLinecap="round" fill="none" opacity={0.8} />
        </g>
      );

    case "spa-shooting":
      return (
        <g>
          <path d="M8.5 38.5L23.5 23.5M14.5 40L26.5 28" stroke={gRef(uid, "orange")} strokeWidth={3.4} strokeLinecap="round" />
          <path
            d="M32 7.5L34.5 14.2L41.5 16L36 20.5L38 27.5L32 23.8L26 27.5L28 20.5L22.5 16L29.5 14.2Z"
            fill={gRef(uid, "gold")}
          />
          <circle cx={32} cy={17.5} r={2} fill="#FFFFFF" opacity={0.6} />
        </g>
      );

    // ==========================================
    // 5. WORLD FLAGS (18 Wavy 3D Satin Cloth Flags)
    // ==========================================
    case "flg-jp":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={8} width={38} height={32} fill="#F8FAFC" />
          <circle cx={24} cy={23.5} r={7.2} fill="#DC2626" />
        </WavyFlagShell>
      );

    case "flg-fr":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={8} width={13} height={32} fill="#1D4ED8" />
          <rect x={18} y={8} width={12} height={32} fill="#F8FAFC" />
          <rect x={30} y={8} width={13} height={32} fill="#DC2626" />
        </WavyFlagShell>
      );

    case "flg-it":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={8} width={13} height={32} fill="#16A34A" />
          <rect x={18} y={8} width={12} height={32} fill="#F8FAFC" />
          <rect x={30} y={8} width={13} height={32} fill="#DC2626" />
        </WavyFlagShell>
      );

    case "flg-de":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={9.5} width={38} height={9.5} fill="#1E293B" />
          <rect x={5} y={19} width={38} height={9.2} fill="#DC2626" />
          <rect x={5} y={28.2} width={38} height={10} fill="#FACC15" />
        </WavyFlagShell>
      );

    case "flg-in":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={9.5} width={38} height={9.5} fill="#FF9933" />
          <rect x={5} y={19} width={38} height={9.2} fill="#FFFFFF" />
          <rect x={5} y={28.2} width={38} height={10} fill="#138808" />
          {/* Crisp Ashoka Chakra */}
          <circle cx={24} cy={23.6} r={3.9} fill="none" stroke="#1D4ED8" strokeWidth={1.15} />
          {[0, 30, 60, 90, 120, 150].map((deg) => (
            <line
              key={deg}
              x1={24}
              y1={19.8}
              x2={24}
              y2={27.4}
              stroke="#1D4ED8"
              strokeWidth={0.7}
              transform={`rotate(${deg} 24 23.6)`}
            />
          ))}
          <circle cx={24} cy={23.6} r={0.95} fill="#1D4ED8" />
        </WavyFlagShell>
      );

    case "flg-br":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={8} width={38} height={32} fill="#16A34A" />
          <polygon points="24,13.5 38.5,23.5 24,33.5 9.5,23.5" fill="#FACC15" />
          <circle cx={24} cy={23.5} r={5.2} fill="#1D4ED8" />
          <path d="M19.2 22.8C22 21.8 26 22.8 28.8 24.4" stroke="#FFFFFF" strokeWidth={1.25} fill="none" />
        </WavyFlagShell>
      );

    case "flg-kr":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={8} width={38} height={32} fill="#F8FAFC" />
          <path d="M24 18A5.5 5.5 0 0 1 29.5 23.5H18.5A5.5 5.5 0 0 1 24 18Z" fill="#DC2626" />
          <path d="M24 29A5.5 5.5 0 0 1 18.5 23.5H29.5A5.5 5.5 0 0 1 24 29Z" fill="#1D4ED8" />
          <path d="M10.5 16.5L14 13M12 18L15.5 14.5M32.5 33L36 29.5M34 34.5L37.5 31M10.5 30.5L14 34M32.5 14L36 17.5" stroke="#1E293B" strokeWidth={1.5} strokeLinecap="round" />
        </WavyFlagShell>
      );

    case "flg-uk":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={8} width={38} height={32} fill="#1E3A8A" />
          <line x1={6} y1={11} x2={42} y2={36} stroke="#FFFFFF" strokeWidth={4.5} />
          <line x1={42} y1={11} x2={6} y2={36} stroke="#FFFFFF" strokeWidth={4.5} />
          <line x1={6} y1={11} x2={42} y2={36} stroke="#DC2626" strokeWidth={2} />
          <line x1={42} y1={11} x2={6} y2={36} stroke="#DC2626" strokeWidth={2} />
          <rect x={20.5} y={8} width={7} height={32} fill="#FFFFFF" />
          <rect x={5} y={20} width={38} height={7} fill="#FFFFFF" />
          <rect x={22} y={8} width={4} height={32} fill="#DC2626" />
          <rect x={5} y={21.5} width={38} height={4} fill="#DC2626" />
        </WavyFlagShell>
      );

    case "flg-ca":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={8} width={10} height={32} fill="#DC2626" />
          <rect x={15} y={8} width={18} height={32} fill="#FFFFFF" />
          <rect x={33} y={8} width={10} height={32} fill="#DC2626" />
          <polygon
            points="24,16 25.8,20.5 29.5,19.5 27.5,24 30,25.5 25,27 24.8,31 23.2,31 23,27 18,25.5 20.5,24 18.5,19.5 22.2,20.5"
            fill="#DC2626"
          />
        </WavyFlagShell>
      );

    case "flg-ch":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={8} width={38} height={32} fill="#DC2626" />
          <rect x={21.2} y={15.5} width={5.6} height={16} rx={0.8} fill="#FFFFFF" />
          <rect x={16} y={20.7} width={16} height={5.6} rx={0.8} fill="#FFFFFF" />
        </WavyFlagShell>
      );

    case "flg-se":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={8} width={38} height={32} fill="#0284C7" />
          <rect x={16} y={8} width={5.4} height={32} fill="#FACC15" />
          <rect x={5} y={21} width={38} height={5.4} fill="#FACC15" />
        </WavyFlagShell>
      );

    case "flg-no":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={8} width={38} height={32} fill="#DC2626" />
          <rect x={15} y={8} width={7.2} height={32} fill="#FFFFFF" />
          <rect x={5} y={20} width={38} height={7.2} fill="#FFFFFF" />
          <rect x={16.8} y={8} width={3.6} height={32} fill="#1E3A8A" />
          <rect x={5} y={21.8} width={38} height={3.6} fill="#1E3A8A" />
        </WavyFlagShell>
      );

    case "flg-gr":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={8} width={38} height={32} fill="#FFFFFF" />
          <rect x={5} y={10.5} width={38} height={3.8} fill="#0284C7" />
          <rect x={5} y={17.5} width={38} height={3.8} fill="#0284C7" />
          <rect x={5} y={24.5} width={38} height={3.8} fill="#0284C7" />
          <rect x={5} y={31.5} width={38} height={4.2} fill="#0284C7" />
          <rect x={5} y={9.5} width={16} height={15} fill="#0284C7" />
          <rect x={11.5} y={9.5} width={3.2} height={15} fill="#FFFFFF" />
          <rect x={5} y={15.5} width={16} height={3.2} fill="#FFFFFF" />
        </WavyFlagShell>
      );

    case "flg-es":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={9.5} width={38} height={7.5} fill="#DC2626" />
          <rect x={5} y={17} width={38} height={13} fill="#FACC15" />
          <rect x={5} y={30} width={38} height={8} fill="#DC2626" />
          <rect x={13} y={19.5} width={4.6} height={7} rx={1.4} fill="#B91C1C" />
          <circle cx={15.3} cy={19} r={1.8} fill="#D97706" />
        </WavyFlagShell>
      );

    case "flg-mx":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={8} width={13} height={32} fill="#15803D" />
          <rect x={18} y={8} width={12} height={32} fill="#FFFFFF" />
          <rect x={30} y={8} width={13} height={32} fill="#DC2626" />
          <circle cx={24} cy={23.5} r={3.6} fill="#92400E" />
          <path d="M21 25.5Q24 28 27 25.5" stroke="#16A34A" strokeWidth={1.3} fill="none" />
        </WavyFlagShell>
      );

    case "flg-au":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={8} width={38} height={32} fill="#1E3A8A" />
          <rect x={5} y={9} width={17} height={14} fill="#1E40AF" />
          <rect x={12} y={9} width={3} height={14} fill="#FFFFFF" />
          <rect x={5} y={14.5} width={17} height={3} fill="#FFFFFF" />
          <rect x={12.8} y={9} width={1.4} height={14} fill="#DC2626" />
          <rect x={5} y={15.3} width={17} height={1.4} fill="#DC2626" />
          <circle cx={33} cy={17} r={1.8} fill="#FFFFFF" />
          <circle cx={37} cy={23} r={1.4} fill="#FFFFFF" />
          <circle cx={31} cy={29} r={1.8} fill="#FFFFFF" />
          <circle cx={14} cy={29.5} r={2.2} fill="#FFFFFF" />
        </WavyFlagShell>
      );

    case "flg-fi":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={8} width={38} height={32} fill="#F8FAFC" />
          <rect x={15.5} y={8} width={5.8} height={32} fill="#1D4ED8" />
          <rect x={5} y={20.6} width={38} height={5.8} fill="#1D4ED8" />
        </WavyFlagShell>
      );

    case "flg-ar":
      return (
        <WavyFlagShell uid={uid} darkMode={darkMode}>
          <rect x={5} y={9.5} width={38} height={9.5} fill="#38BDF8" />
          <rect x={5} y={19} width={38} height={9.2} fill="#FFFFFF" />
          <rect x={5} y={28.2} width={38} height={10} fill="#38BDF8" />
          <circle cx={24} cy={23.6} r={3.6} fill="#F59E0B" />
          <circle cx={24} cy={23.6} r={2.2} fill="#FACC15" />
        </WavyFlagShell>
      );

    // ==========================================
    // 6. EVERYDAY (18 detailed 3D tactile stickers)
    // ==========================================
    case "evy-compass":
      return (
        <g>
          <ellipse cx={24} cy={41.5} rx={12} ry={2.2} fill={shadowFill} />
          <circle cx={24} cy={9} r={2.5} fill="none" stroke={gRef(uid, "slate")} strokeWidth={2.2} />
          <circle cx={24} cy={25} r={14} fill={gRef(uid, "teal")} />
          <circle cx={24} cy={25} r={10.5} fill={gRef(uid, "white")} />
          <polygon points="24,16 27.2,25 24,25 20.8,25" fill={gRef(uid, "red")} />
          <polygon points="24,34 27.2,25 24,25 20.8,25" fill={gRef(uid, "blue")} />
          <circle cx={24} cy={25} r={2} fill="#FACC15" />
        </g>
      );

    case "evy-key":
      return (
        <g>
          <ellipse cx={24} cy={38} rx={14} ry={2.2} fill={shadowFill} />
          <circle cx={15.5} cy={24} r={7.5} fill="none" stroke={gRef(uid, "gold")} strokeWidth={4.4} />
          <rect x={21.5} y={21.8} width={18} height={4.4} rx={2.2} fill={gRef(uid, "gold")} />
          <rect x={31} y={25.5} width={3.8} height={6} rx={1.2} fill={gRef(uid, "ginger")} />
          <rect x={36} y={25.5} width={3.6} height={5} rx={1.2} fill={gRef(uid, "ginger")} />
          <path d="M12.5 20.5C13.5 19 15 18.2 16.5 18.2" stroke="#FFFFFF" strokeWidth={1.6} strokeLinecap="round" opacity={0.65} />
        </g>
      );

    case "evy-umbrella":
      return (
        <g>
          <ellipse cx={24} cy={41.5} rx={10} ry={2} fill={shadowFill} />
          <path d="M24 8.5V35C24 37.8 26.2 39.2 28.5 39.2C30.2 39.2 31.4 38 31.6 36.4" stroke={gRef(uid, "ginger")} strokeWidth={3} strokeLinecap="round" fill="none" />
          <path d="M8 24.5C8 15 15.2 9.5 24 9.5C32.8 9.5 40 15 40 24.5C37.5 23 34.5 23 32 24.5C29.5 23 26.5 23 24 24.5C21.5 23 18.5 23 16 24.5C13.5 23 10.5 23 8 24.5Z" fill={gRef(uid, "violet")} />
          <path d="M16 24C16.5 15.5 20 10.5 24 9.8C20 10.5 12.5 15 11.5 23.5Z" fill="#C4B5FD" opacity={0.45} />
        </g>
      );

    case "evy-lantern":
      return (
        <g>
          <ellipse cx={24} cy={41.5} rx={10} ry={2} fill={shadowFill} />
          <path d="M18.5 14C18.5 9.8 20.8 7.5 24 7.5C27.2 7.5 29.5 9.8 29.5 14" stroke="#475569" strokeWidth={2.5} fill="none" />
          <rect x={14.5} y={13.5} width={19} height={22} rx={5} fill={gRef(uid, "orange")} />
          <rect x={18} y={17.5} width={12} height={14} rx={3} fill={gRef(uid, "gold")} />
          <path d="M24 20.5C24 20.5 21 23.5 21 25.5C21 27.2 22.3 28.5 24 28.5C25.7 28.5 27 27.2 27 25.5C27 23.5 24 20.5 24 20.5Z" fill="#FFFBEB" />
          <rect x={15} y={36.5} width={18} height={3.5} rx={1.7} fill="#334155" />
        </g>
      );

    case "evy-book":
      return (
        <g>
          <ellipse cx={24} cy={40.5} rx={13} ry={2.2} fill={shadowFill} />
          <rect x={10.5} y={8.5} width={27} height={30.5} rx={4} fill={gRef(uid, "blue")} />
          <rect x={10.5} y={8.5} width={6.5} height={30.5} rx={2.5} fill="#1E3A8A" />
          <rect x={21} y={14.5} width={12} height={7} rx={2} fill={gRef(uid, "white")} />
          <line x1={21} y1={26} x2={33} y2={26} stroke="#DBEAFE" strokeWidth={2.2} strokeLinecap="round" />
          <rect x={13.5} y={34.5} width={23.5} height={3.2} rx={1.5} fill="#F8FAFC" />
        </g>
      );

    case "evy-envelope":
      return (
        <g>
          <ellipse cx={24} cy={38} rx={15} ry={2.4} fill={shadowFill} />
          <rect x={7.5} y={12.5} width={33} height={23} rx={4.5} fill={gRef(uid, "sky")} />
          <path d="M9.5 14L24 26L38.5 14" stroke="#FFFFFF" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx={24} cy={25} r={3.6} fill={gRef(uid, "rose")} />
        </g>
      );

    case "evy-camera":
      return (
        <g>
          <ellipse cx={24} cy={39.5} rx={15} ry={2.4} fill={shadowFill} />
          <path d="M16.5 14.5L19.5 10H28.5L31.5 14.5Z" fill={gRef(uid, "indigo")} />
          <rect x={7.5} y={14.5} width={33} height={23} rx={5.5} fill={gRef(uid, "indigo")} />
          <circle cx={24} cy={26} r={7.2} fill={gRef(uid, "white")} />
          <circle cx={24} cy={26} r={4.5} fill={gRef(uid, "sky")} />
          <circle cx={22.2} cy={24.2} r={1.6} fill="#FFFFFF" opacity={0.78} />
          <circle cx={34.5} cy={19} r={1.8} fill="#FDE047" />
        </g>
      );

    case "evy-headphones":
      return (
        <g>
          <ellipse cx={24} cy={40} rx={13} ry={2.1} fill={shadowFill} />
          <path d="M11 28V22.5C11 15.2 16.8 9.5 24 9.5C31.2 9.5 37 15.2 37 22.5V28" stroke={gRef(uid, "violet")} strokeWidth={4.2} strokeLinecap="round" fill="none" />
          <rect x={7.5} y={23.5} width={7.5} height={13} rx={3.6} fill={gRef(uid, "violet")} />
          <rect x={33} y={23.5} width={7.5} height={13} rx={3.6} fill={gRef(uid, "violet")} />
          <rect x={13.5} y={25.5} width={2.2} height={9} rx={1.1} fill="#F472B6" />
          <rect x={32.3} y={25.5} width={2.2} height={9} rx={1.1} fill="#F472B6" />
        </g>
      );

    case "evy-clock":
      return (
        <g>
          <ellipse cx={24} cy={41} rx={12.5} ry={2.2} fill={shadowFill} />
          <circle cx={14} cy={11.5} r={4} fill={gRef(uid, "teal")} />
          <circle cx={34} cy={11.5} r={4} fill={gRef(uid, "teal")} />
          <circle cx={24} cy={25} r={13.5} fill={gRef(uid, "sky")} />
          <circle cx={24} cy={25} r={10.2} fill={gRef(uid, "white")} />
          <path d="M24 17.5V25L29.5 28.5" stroke="#0F172A" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <circle cx={24} cy={25} r={1.8} fill="#E11D48" />
        </g>
      );

    case "evy-bell":
      return (
        <g>
          <ellipse cx={24} cy={41} rx={10} ry={2.1} fill={shadowFill} />
          <circle cx={24} cy={36} r={3.6} fill={gRef(uid, "orange")} />
          <path d="M11 32.5H37L34 26.5V21C34 15.2 29.5 11 24 11C18.5 11 14 15.2 14 21V26.5Z" fill={gRef(uid, "gold")} />
          <circle cx={24} cy={9.5} r={2.2} fill={gRef(uid, "ginger")} />
          <path d="M17.5 18.5V25.5" stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" opacity={0.55} />
        </g>
      );

    case "evy-gem":
      return (
        <g>
          <ellipse cx={24} cy={41} rx={9} ry={2} fill={shadowFill} />
          <polygon points="14,10.5 34,10.5 41,20 24,39 7,20" fill={gRef(uid, "pink")} />
          <polygon points="18,10.5 30,10.5 31.5,20 16.5,20" fill="#FBCFE8" opacity={0.62} />
          <polygon points="16.5,20 31.5,20 24,39" fill="#EC4899" opacity={0.55} />
          <line x1={7.5} y1={20} x2={40.5} y2={20} stroke="#FFFFFF" strokeWidth={1.6} opacity={0.7} />
        </g>
      );

    case "evy-plane":
      return (
        <g>
          <ellipse cx={22} cy={40} rx={12} ry={2} fill={shadowFill} />
          <polygon points="6,23 41,9 30,38.5 21.5,28" fill={gRef(uid, "sky")} />
          <polygon points="21.5,28 41,9 25.5,33" fill="#0284C7" opacity={0.7} />
          <line x1={21.5} y1={28} x2={40} y2={10} stroke="#FFFFFF" strokeWidth={2} opacity={0.85} />
        </g>
      );

    case "evy-brush":
      return (
        <g>
          <path d="M28 8.5L39.5 20L21.5 38L10 26.5Z" fill={gRef(uid, "rose")} />
          <path d="M22.5 14L34 25.5" stroke={gRef(uid, "slate")} strokeWidth={4.2} />
          <path d="M10 26.5C8 31.5 7 36.5 7.5 40.5C11.5 41 16.5 40 21.5 38Z" fill={gRef(uid, "gold")} />
          <path d="M11 33L15 37" stroke="#FFFBEB" strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
        </g>
      );

    case "evy-scissors":
      return (
        <g>
          <line x1={17} y1={30} x2={33} y2={9.5} stroke={gRef(uid, "slate")} strokeWidth={3.8} strokeLinecap="round" />
          <line x1={31} y1={30} x2={15} y2={9.5} stroke={gRef(uid, "slate")} strokeWidth={3.8} strokeLinecap="round" />
          <circle cx={24} cy={21} r={1.8} fill="#1E293B" />
          <circle cx={14} cy={34.5} r={5.4} fill="none" stroke={gRef(uid, "sky")} strokeWidth={3.6} />
          <circle cx={34} cy={34.5} r={5.4} fill="none" stroke={gRef(uid, "rose")} strokeWidth={3.6} />
        </g>
      );

    case "evy-pack":
      return (
        <g>
          <ellipse cx={24} cy={41.5} rx={12} ry={2.2} fill={shadowFill} />
          <path d="M19 14.5V11C19 9 20.6 7.5 22.6 7.5H25.4C27.4 7.5 29 9 29 11V14.5" stroke={gRef(uid, "forest")} strokeWidth={3} fill="none" />
          <rect x={11} y={14} width={26} height={26} rx={6} fill={gRef(uid, "green")} />
          <rect x={15} y={24.5} width={18} height={11} rx={3} fill="#ECFDF5" opacity={0.85} />
          <line x1={15} y1={21.5} x2={33} y2={21.5} stroke="#FFFFFF" strokeWidth={2.2} strokeLinecap="round" />
        </g>
      );

    case "evy-glasses":
      return (
        <g>
          <ellipse cx={15} cy={35} rx={6.5} ry={1.8} fill={shadowFill} />
          <ellipse cx={33} cy={35} rx={6.5} ry={1.8} fill={shadowFill} />
          <circle cx={14.5} cy={25} r={7.8} fill={gRef(uid, "sky")} opacity={0.4} stroke={gRef(uid, "indigo")} strokeWidth={3.4} />
          <circle cx={33.5} cy={25} r={7.8} fill={gRef(uid, "sky")} opacity={0.4} stroke={gRef(uid, "indigo")} strokeWidth={3.4} />
          <path d="M22.2 24.5C23.5 23 24.5 23 25.8 24.5" stroke={gRef(uid, "indigo")} strokeWidth={3} strokeLinecap="round" fill="none" />
          <path d="M11 21.5L15 24.5M30 21.5L34 24.5" stroke="#FFFFFF" strokeWidth={1.8} strokeLinecap="round" opacity={0.78} />
        </g>
      );

    case "evy-trophy":
      return (
        <g>
          <ellipse cx={24} cy={41.5} rx={10} ry={2.1} fill={shadowFill} />
          <path d="M14 13.5H9.5V18.5C9.5 21 11.5 23 14.5 23" stroke={gRef(uid, "gold")} strokeWidth={3} fill="none" />
          <path d="M34 13.5H38.5V18.5C38.5 21 36.5 23 33.5 23" stroke={gRef(uid, "gold")} strokeWidth={3} fill="none" />
          <path d="M14 10H34V20C34 25.8 29.5 30 24 30C18.5 30 14 25.8 14 20Z" fill={gRef(uid, "gold")} />
          <rect x={21.5} y={29.5} width={5} height={6} fill={gRef(uid, "ginger")} />
          <rect x={16} y={35.5} width={16} height={4.5} rx={2} fill={gRef(uid, "brown")} />
          <polygon points="24,14.5 25.4,18 29,18.4 26.2,20.8 27,24.2 24,22.4 21,24.2 21.8,20.8 19,18.4 22.6,18" fill="#FFFBEB" opacity={0.85} />
        </g>
      );

    case "evy-music":
      return (
        <g>
          <ellipse cx={16} cy={39.5} rx={5.5} ry={1.8} fill={shadowFill} />
          <ellipse cx={32} cy={36.5} rx={5.5} ry={1.8} fill={shadowFill} />
          <path d="M19.5 34V12.5L35.5 9.5V31" stroke={gRef(uid, "violet")} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M19.5 12.5L35.5 9.5" stroke={gRef(uid, "pink")} strokeWidth={5.2} strokeLinecap="round" />
          <ellipse cx={15.5} cy={34.5} rx={5.2} ry={4.2} fill={gRef(uid, "violet")} />
          <ellipse cx={31.5} cy={31.5} rx={5.2} ry={4.2} fill={gRef(uid, "pink")} />
          <circle cx={14} cy={33} r={1.4} fill={rim} />
          <circle cx={30} cy={30} r={1.4} fill={softRim} />
        </g>
      );

    default:
      return null;
  }
}

export const MemoryVectorIcon: React.FC<MemoryVectorIconProps> = ({
  item,
  darkMode,
  className = "w-6 h-6",
  size,
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const accentColor = darkMode ? item.hexDark : item.hexLight;
  const sticker = renderStickerArtwork(item.id, uid, darkMode);

  return (
    <svg
      viewBox={sticker ? "0 0 48 48" : "0 0 24 24"}
      aria-hidden="true"
      className={className}
      style={
        size
          ? { color: accentColor, width: size, height: size }
          : { color: accentColor }
      }
      fill="none"
    >
      {sticker && (
        <defs>
          <linearGradient id={`${uid}-red`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#FF7A7A" />
            <stop offset="52%" stopColor="#EF4444" />
            <stop offset="100%" stopColor="#B91C1C" />
          </linearGradient>
          <linearGradient id={`${uid}-rose`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#FDA4AF" />
            <stop offset="52%" stopColor="#F43F5E" />
            <stop offset="100%" stopColor="#9F1239" />
          </linearGradient>
          <linearGradient id={`${uid}-orange`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#FDBA74" />
            <stop offset="52%" stopColor="#F97316" />
            <stop offset="100%" stopColor="#C2410C" />
          </linearGradient>
          <linearGradient id={`${uid}-ginger`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="52%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id={`${uid}-gold`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="52%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#CA8A04" />
          </linearGradient>
          <linearGradient id={`${uid}-green`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="52%" stopColor="#10B981" />
            <stop offset="100%" stopColor="#047857" />
          </linearGradient>
          <linearGradient id={`${uid}-forest`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#4ADE80" />
            <stop offset="55%" stopColor="#16A34A" />
            <stop offset="100%" stopColor="#14532D" />
          </linearGradient>
          <linearGradient id={`${uid}-teal`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#5EEAD4" />
            <stop offset="52%" stopColor="#14B8A6" />
            <stop offset="100%" stopColor="#0F766E" />
          </linearGradient>
          <linearGradient id={`${uid}-sky`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#BAE6FD" />
            <stop offset="52%" stopColor="#0EA5E9" />
            <stop offset="100%" stopColor="#0369A1" />
          </linearGradient>
          <linearGradient id={`${uid}-blue`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#93C5FD" />
            <stop offset="52%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#1E3A8A" />
          </linearGradient>
          <linearGradient id={`${uid}-indigo`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#C7D2FE" />
            <stop offset="52%" stopColor="#6366F1" />
            <stop offset="100%" stopColor="#312E81" />
          </linearGradient>
          <linearGradient id={`${uid}-violet`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#DDD6FE" />
            <stop offset="52%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#5B21B6" />
          </linearGradient>
          <linearGradient id={`${uid}-pink`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#FBCFE8" />
            <stop offset="52%" stopColor="#EC4899" />
            <stop offset="100%" stopColor="#9D174D" />
          </linearGradient>
          <linearGradient id={`${uid}-brown`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#D97706" />
            <stop offset="52%" stopColor="#92400E" />
            <stop offset="100%" stopColor="#451A03" />
          </linearGradient>
          <linearGradient id={`${uid}-cocoa`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#A16207" />
            <stop offset="55%" stopColor="#713F12" />
            <stop offset="100%" stopColor="#271506" />
          </linearGradient>
          <linearGradient id={`${uid}-slate`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="52%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id={`${uid}-white`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor="#F1F5F9" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>
          <linearGradient id={`${uid}-charcoal`} x1="15%" y1="10%" x2="85%" y2="95%">
            <stop offset="0%" stopColor="#64748B" />
            <stop offset="50%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
          <linearGradient id={`${uid}-cloth`} x1="0%" y1="0%" x2="100%" y2="12%">
            <stop offset="0%" stopColor="#0F172A" stopOpacity={0.14} />
            <stop offset="28%" stopColor="#FFFFFF" stopOpacity={0.28} />
            <stop offset="55%" stopColor="#0F172A" stopOpacity={0.16} />
            <stop offset="82%" stopColor="#FFFFFF" stopOpacity={0.2} />
            <stop offset="100%" stopColor="#0F172A" stopOpacity={0.14} />
          </linearGradient>
        </defs>
      )}
      {sticker ??
        item.primitives.map((prim, idx) => {
          const opticalStroke = getOpticalStrokeWidth(prim.stroke, prim.strokeWidth);
          if (prim.tag === "path") {
            return (
              <path
                key={idx}
                d={prim.d}
                fill={prim.fill ?? "none"}
                stroke={prim.stroke ?? "none"}
                strokeWidth={opticalStroke}
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={prim.opacity}
              />
            );
          }
          if (prim.tag === "circle") {
            return (
              <circle
                key={idx}
                cx={prim.cx}
                cy={prim.cy}
                r={prim.r}
                fill={prim.fill ?? "none"}
                stroke={prim.stroke ?? "none"}
                strokeWidth={opticalStroke}
                opacity={prim.opacity}
              />
            );
          }
          if (prim.tag === "rect") {
            return (
              <rect
                key={idx}
                x={prim.x}
                y={prim.y}
                width={prim.width}
                height={prim.height}
                rx={prim.rx}
                fill={prim.fill ?? "none"}
                stroke={prim.stroke ?? "none"}
                strokeWidth={opticalStroke}
                opacity={prim.opacity}
              />
            );
          }
          if (prim.tag === "polygon") {
            return (
              <polygon
                key={idx}
                points={prim.points}
                fill={prim.fill ?? "none"}
                stroke={prim.stroke ?? "none"}
                strokeWidth={opticalStroke}
                strokeLinejoin="round"
                opacity={prim.opacity}
              />
            );
          }
          return (
            <line
              key={idx}
              x1={prim.x1}
              y1={prim.y1}
              x2={prim.x2}
              y2={prim.y2}
              stroke={prim.stroke ?? "currentColor"}
              strokeWidth={getOpticalStrokeWidth(prim.stroke ?? "currentColor", prim.strokeWidth ?? 2)}
              strokeLinecap="round"
              opacity={prim.opacity}
            />
          );
        })}
    </svg>
  );
};
