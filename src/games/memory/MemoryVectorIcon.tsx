import React from "react";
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

/** Boosts stroked vector line weights to 2.1–2.25 for crisp optical weight across 4×4 and 6×6 grids. */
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

export const MemoryVectorIcon: React.FC<MemoryVectorIconProps> = ({
  item,
  darkMode,
  className = "w-6 h-6",
  size,
}) => {
  const accentColor = darkMode ? item.hexDark : item.hexLight;

  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={className}
      style={
        size
          ? { color: accentColor, width: size, height: size }
          : { color: accentColor }
      }
      fill="none"
    >
      {item.primitives.map((prim, idx) => {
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
