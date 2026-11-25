import React from "react";
import { MEMORY_CARD_BACK_DIAMOND_PATH } from "./cardPacks";

export interface MemorySyncLogoProps {
  size?: number;
  isDarkMode?: boolean;
  className?: string;
}

/**
 * Pastel paired-card emblem for Memory Sync across shared Mo Logic modals.
 */
export const MemorySyncLogo: React.FC<MemorySyncLogoProps> = ({
  size = 32,
  isDarkMode = false,
  className = "",
}) => {
  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 rounded-xl flex items-center justify-center overflow-hidden select-none ${
        isDarkMode
          ? "bg-[#282042] shadow-[0_2px_8px_rgba(0,0,0,0.45)]"
          : "bg-[#EFEAFF] shadow-[0_2px_8px_rgba(124,58,237,0.12)]"
      } ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 36 36"
        className="w-[82%] h-[82%]"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <g transform="rotate(-10 15 18)">
          <rect
            x="7"
            y="8"
            width="13"
            height="17"
            rx="3.5"
            fill={isDarkMode ? "#382D5C" : "#DDD6FE"}
          />
        </g>
        <g transform="rotate(8 21 18)">
          <rect
            x="15"
            y="9"
            width="14"
            height="18"
            rx="4"
            fill={isDarkMode ? "#A78BFA" : "#7C3AED"}
          />
          <g transform="translate(15 11) scale(0.58)">
            <path d={MEMORY_CARD_BACK_DIAMOND_PATH} fill="#FFFFFF" opacity="0.92" />
          </g>
        </g>
      </svg>
    </div>
  );
};
