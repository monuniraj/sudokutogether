import React, { useEffect, useMemo, useRef, useState } from "react";
import { getOrderedShelfGames } from "../../config/moLogicHost";
import type { MoLogicGameId } from "../../utils/gameThemeRegistry";
import {
  MEMORY_CARD_BACK_DIAMOND_PATH,
  MEMORY_CARD_ITEMS,
} from "../../games/memory/cardPacks";
import { MemoryVectorIcon } from "../../games/memory/MemoryVectorIcon";

export interface MoLogicGamesShelfProps {
  currentGameId: MoLogicGameId;
  darkMode: boolean;
  shelfTitle?: string;
  onSelectGame: (targetGame: MoLogicGameId) => void;
  resetKey?: number | string;
}

const SUDOKU_MINI_DIGITS: ReadonlyArray<{
  r: number;
  c: number;
  val: string;
  accent?: boolean;
}> = [
  { r: 0, c: 0, val: "4" },
  { r: 0, c: 2, val: "9" },
  { r: 1, c: 1, val: "7", accent: true },
  { r: 1, c: 2, val: "2" },
  { r: 2, c: 0, val: "5" },
  { r: 2, c: 1, val: "1" },
];

export const MoLogicGamesShelf: React.FC<MoLogicGamesShelfProps> = ({
  currentGameId,
  darkMode,
  shelfTitle = "MORE FROM MO LOGIC",
  onSelectGame,
  resetKey,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [isPageVisible, setIsPageVisible] = useState<boolean>(() =>
    typeof document === "undefined" ? true : document.visibilityState !== "hidden"
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  useEffect(() => {
    if (typeof document === "undefined") return;
    const onVisChange = () => setIsPageVisible(document.visibilityState !== "hidden");
    document.addEventListener("visibilitychange", onVisChange);
    return () => document.removeEventListener("visibilitychange", onVisChange);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (ev: MediaQueryListEvent) => setPrefersReducedMotion(ev.matches);
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  const shelfAnimState = isPageVisible && !prefersReducedMotion ? "running" : "paused";

  const orderedGames = useMemo(
    () => getOrderedShelfGames(currentGameId),
    [currentGameId]
  );

  // Always snap back to Position #1 (HOST_GAME_ID) on mount or return from gameplay/Settings
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = 0;
    }
  }, [currentGameId, resetKey]);

  if (orderedGames.length === 0) return null;

  return (
    <section
      aria-label={shelfTitle}
      className="w-full mt-2 sm:mt-3 shrink-0 select-none"
    >
      <style>{`
        @keyframes moShelfFloatA {
          0%, 100% { transform: translate3d(0, -3px, 0) rotate(-1deg); }
          50% { transform: translate3d(0, 3px, 0) rotate(1deg); }
        }
        @keyframes moShelfFloatB {
          0%, 100% { transform: translate3d(0, 3px, 0) rotate(1deg); }
          50% { transform: translate3d(0, -3px, 0) rotate(-1deg); }
        }
        @keyframes moShelfFloatC {
          0%, 100% { transform: translate3d(0, -2.5px, 0) rotate(-1.2deg); }
          50% { transform: translate3d(0, 2.5px, 0) rotate(1.2deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .mo-shelf-float-anim { animation: none !important; }
        }
      `}</style>
      <div className="flex items-center gap-3 px-1 mb-2 select-none">
        <span
          className={`h-px flex-1 ${
            darkMode ? "bg-white/10" : "bg-stone-300/70"
          }`}
        />
        <span
          className={`text-[10px] font-sans font-bold tracking-[0.2em] uppercase whitespace-nowrap ${
            darkMode ? "text-slate-400" : "text-[#6B5B8A]"
          }`}
        >
          {shelfTitle}
        </span>
        <span
          className={`h-px flex-1 ${
            darkMode ? "bg-white/10" : "bg-stone-300/70"
          }`}
        />
      </div>

      <div
        ref={scrollRef}
        data-mologic-games-shelf={currentGameId}
        className="overflow-x-auto flex gap-3.5 px-1 py-1.5 pb-3 scrollbar-hide no-scrollbar"
      >
        {orderedGames.map((entry) => {
          if (entry.id === "sudoku") {
            return (
              <button
                key="shelf-card-sudoku"
                id={`shelf-${currentGameId}-sudoku-card`}
                type="button"
                onClick={() => onSelectGame("sudoku")}
                className={`group relative overflow-hidden w-48 h-28 sm:h-32 shrink-0 rounded-3xl border-none p-4 flex flex-col items-start justify-between text-left cursor-pointer select-none transition-all duration-200 active:scale-[0.97] ${
                  darkMode
                    ? "bg-[#15251F] hover:bg-[#1B3028] shadow-[0_6px_20px_rgba(0,0,0,0.32)]"
                    : "bg-[#E7F7EF] hover:bg-[#D8F1E4] shadow-[0_6px_20px_rgba(6,95,70,0.06)]"
                }`}
              >
                {/* Top-Left Original Sudoku Sync Logo Badge + Bottom-Left Two-Tone Wordmark */}
                <div className="relative z-10 h-full flex flex-col items-start justify-between max-w-[116px]">
                  <div
                    className={`w-9 h-9 rounded-2xl p-1 overflow-hidden flex items-center justify-center shrink-0 ${
                      darkMode ? "bg-white/[0.08]" : "bg-white/90 shadow-xs"
                    }`}
                  >
                    <img
                      src="/logo.png"
                      alt=""
                      aria-hidden="true"
                      className="w-full h-full rounded-[11px] object-contain pointer-events-none select-none"
                    />
                  </div>

                  <span
                    className={`font-sans font-black text-xs sm:text-sm tracking-wider uppercase leading-none whitespace-nowrap ${
                      darkMode
                        ? "drop-shadow-[0_1px_2px_rgba(15,28,23,0.92)]"
                        : "drop-shadow-[0_1px_2px_rgba(231,247,239,0.95)]"
                    }`}
                  >
                    <span className={darkMode ? "text-slate-100" : "text-[#064E3B]"}>
                      {entry.titlePrimary}
                    </span>{" "}
                    <span className={darkMode ? "text-[#34D399]" : "text-[#059669]"}>
                      {entry.titleAccent}
                    </span>
                  </span>
                </div>

                {/* Right-Anchored Full-Size 3D Perspective-Tilted Sudoku Grid Diorama */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none z-0 absolute right-[14px] top-1/2 -translate-y-1/2 scale-100 w-[88px] h-[88px] flex items-center justify-center"
                >
                  <div
                    className="mo-shelf-float-anim relative w-full h-full flex items-center justify-center"
                    style={{
                      animation: "moShelfFloatC 4.1s ease-in-out -0.6s infinite",
                      animationPlayState: shelfAnimState,
                    }}
                  >
                  <div
                    style={{ transform: "rotate(-12deg) translate(-5px, 3px)" }}
                    className={`absolute w-[64px] h-[64px] sm:w-[72px] sm:h-[72px] rounded-[13px] ${
                      darkMode
                        ? "bg-[#0F1C17] border border-[#34D399]/20 shadow-[0_8px_18px_rgba(0,0,0,0.48)]"
                        : "bg-[#D1EFE0] border border-[#A7E3C6]/85 shadow-[0_6px_14px_rgba(6,95,70,0.08)]"
                    }`}
                  />

                  <div
                    style={{
                      transform:
                        "perspective(420px) rotateX(12deg) rotateY(-12deg) rotate(-5deg)",
                    }}
                    className={`relative w-[68px] h-[68px] sm:w-[76px] sm:h-[76px] p-[4px] rounded-[13px] transition-transform duration-300 group-hover:-translate-y-0.5 ${
                      darkMode
                        ? "bg-[#1A2E26] border border-emerald-400/25 shadow-[0_10px_22px_rgba(0,0,0,0.56)]"
                        : "bg-[#C7E7D6] border border-[#8FD4B1] shadow-[0_8px_20px_rgba(6,95,70,0.14)]"
                    }`}
                  >
                    <div className="w-full h-full grid grid-cols-3 grid-rows-3 gap-[2px] sm:gap-[2.5px]">
                      {Array.from({ length: 9 }, (_, idx) => {
                        const r = Math.floor(idx / 3);
                        const c = idx % 3;
                        const digit = SUDOKU_MINI_DIGITS.find(
                          (d) => d.r === r && d.c === c
                        );
                        return (
                          <div
                            key={`sudoku-mini-${r}-${c}`}
                            className={`w-full h-full rounded-[4px] flex items-center justify-center font-sans font-black text-[10px] sm:text-[11px] leading-none ${
                              digit?.accent
                                ? darkMode
                                  ? "bg-[#065F46] text-[#A7F3D0]"
                                  : "bg-[#CCF5E1] text-[#047857] shadow-[inset_0_0_0_1px_rgba(16,185,129,0.22)]"
                                : darkMode
                                  ? "bg-[#12201B] text-emerald-200/85"
                                  : "bg-white text-[#065F46]"
                            }`}
                          >
                            {digit?.val || ""}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  </div>
                </div>
              </button>
            );
          }

          if (entry.id === "blocks") {
            return (
              <button
                key="shelf-card-blocks"
                id={`shelf-${currentGameId}-blocks-card`}
                type="button"
                onClick={() => onSelectGame("blocks")}
                className={`group relative overflow-hidden w-48 h-28 sm:h-32 shrink-0 rounded-3xl border-none p-4 flex flex-col items-start justify-between text-left cursor-pointer select-none transition-all duration-200 active:scale-[0.97] ${
                  darkMode
                    ? "bg-[#1E2936] hover:bg-[#243242] shadow-[0_6px_20px_rgba(0,0,0,0.28)]"
                    : "bg-[#EAF4FB] hover:bg-[#DCEEF9] shadow-[0_6px_20px_rgba(30,41,59,0.05)]"
                }`}
              >
                <div className="relative z-10 h-full flex flex-col items-start justify-between max-w-[116px]">
                  <div
                    className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${
                      darkMode ? "bg-white/[0.06]" : "bg-white/80"
                    }`}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      className="w-5 h-5"
                      fill="none"
                    >
                      <rect x="3" y="3" width="5" height="5" rx="1.5" fill={darkMode ? "#7EB3DC" : "#78ADD4"} />
                      <rect x="9.5" y="3" width="5" height="5" rx="1.5" fill={darkMode ? "#93C5FD" : "#96C3E4"} />
                      <rect x="16" y="3" width="5" height="5" rx="1.5" fill={darkMode ? "#5D8FB5" : "#649CC7"} />
                      <rect x="3" y="9.5" width="5" height="5" rx="1.5" fill={darkMode ? "#93C5FD" : "#96C3E4"} />
                      <rect x="9.5" y="9.5" width="5" height="5" rx="1.5" fill={darkMode ? "#7EB3DC" : "#78ADD4"} />
                      <rect x="16" y="9.5" width="5" height="5" rx="1.5" fill={darkMode ? "#7EB3DC" : "#78ADD4"} />
                      <rect x="3" y="16" width="5" height="5" rx="1.5" fill={darkMode ? "#5D8FB5" : "#649CC7"} />
                      <rect x="9.5" y="16" width="5" height="5" rx="1.5" fill={darkMode ? "#93C5FD" : "#96C3E4"} />
                    </svg>
                  </div>

                  <span
                    className={`font-sans font-black text-xs sm:text-sm tracking-wider uppercase leading-none whitespace-nowrap ${
                      darkMode
                        ? "drop-shadow-[0_1px_2px_rgba(20,26,33,0.92)]"
                        : "drop-shadow-[0_1px_2px_rgba(234,244,251,0.92)]"
                    }`}
                  >
                    <span className={darkMode ? "text-slate-100" : "text-[#1E3A5F]"}>
                      {entry.titlePrimary}
                    </span>{" "}
                    <span className={darkMode ? "text-[#38BDF8]" : "text-[#2B8CEE]"}>
                      {entry.titleAccent}
                    </span>
                  </span>
                </div>

                <div
                  aria-hidden="true"
                  className="pointer-events-none z-0 absolute right-[14px] top-1/2 -translate-y-1/2 scale-100 w-[88px] h-[88px] flex items-center justify-center"
                >
                  <div
                    className="mo-shelf-float-anim relative w-full h-full flex items-center justify-center"
                    style={{
                      animation: "moShelfFloatA 3.5s ease-in-out infinite",
                      animationPlayState: shelfAnimState,
                    }}
                  >
                  <div
                    style={{ transform: "rotate(-13deg) translate(-4px, 3px)" }}
                    className={`absolute w-[66px] h-[66px] sm:w-[74px] sm:h-[74px] rounded-[13px] ${
                      darkMode
                        ? "bg-[#141D26] border border-[#38BDF8]/20 shadow-[0_8px_18px_rgba(0,0,0,0.45)]"
                        : "bg-[#DCEAF6]/90 border border-[#C4DCEF]/85 shadow-[0_6px_14px_rgba(30,41,59,0.06)]"
                    }`}
                  />

                  <div
                    style={{
                      transform:
                        "perspective(420px) rotateX(12deg) rotateY(-12deg) rotate(-6deg)",
                    }}
                    className={`relative w-[68px] h-[68px] sm:w-[76px] sm:h-[76px] p-[3.5px] rounded-[13px] transition-transform duration-300 group-hover:-translate-y-0.5 ${
                      darkMode
                        ? "bg-[#19222C] border border-slate-700/60 shadow-[0_10px_22px_rgba(0,0,0,0.56)]"
                        : "bg-[#D1E4F3] border border-[#B7D2E8]/80 shadow-[0_8px_20px_rgba(44,62,80,0.14)]"
                    }`}
                  >
                    <div className="w-full h-full grid grid-cols-6 grid-rows-6 gap-[2px]">
                      {Array.from({ length: 36 }, (_, idx) => {
                        const r = Math.floor(idx / 6);
                        const c = idx % 6;
                        const coord = `${r},${c}`;
                        const isAltBox = (Math.floor(r / 3) + Math.floor(c / 3)) % 2 === 1;

                        let tileFill: string | null = null;
                        if (coord === "0,0" || coord === "0,1" || coord === "1,0") {
                          tileFill = darkMode ? "bg-[#1FA1E8]" : "bg-sky-300";
                        } else if (coord === "1,3" || coord === "1,4" || coord === "2,3") {
                          tileFill = darkMode ? "bg-[#E8B417]" : "bg-yellow-300";
                        } else if (
                          coord === "3,0" ||
                          coord === "3,1" ||
                          coord === "3,2" ||
                          coord === "3,3" ||
                          coord === "3,4"
                        ) {
                          tileFill = darkMode ? "bg-[#20BD7A]" : "bg-emerald-400";
                        } else if (coord === "4,1" || coord === "4,2" || coord === "5,2") {
                          tileFill = darkMode ? "bg-[#E66A1C]" : "bg-orange-400";
                        }

                        const cellSurface = tileFill
                          ? `${tileFill} shadow-[inset_0_1px_1px_rgba(255,255,255,0.22)]`
                          : darkMode
                            ? isAltBox
                              ? "bg-[#283747]"
                              : "bg-[#0E141B]"
                            : isAltBox
                              ? "bg-[#BDD9EE]"
                              : "bg-white";

                        return (
                          <div
                            key={`shelf-block-cell-${coord}`}
                            className={`w-full h-full rounded-[24%] ${cellSurface}`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div
                    style={{ transform: "rotate(7deg)" }}
                    className="absolute -bottom-0.5 -right-0.5 grid grid-cols-2 grid-rows-2 gap-[2px] drop-shadow-[0_8px_12px_rgba(15,23,42,0.3)] transition-transform duration-300 group-hover:-translate-y-0.5"
                  >
                    <div
                      className={`w-[10px] h-[10px] sm:w-[11px] sm:h-[11px] rounded-[24%] ${
                        darkMode
                          ? "bg-[#1FA1E8] border border-[#147CB8]/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]"
                          : "bg-sky-300 border border-sky-400/75 shadow-[inset_0_1px_1px_rgba(255,255,255,0.65)]"
                      }`}
                    />
                    <div aria-hidden="true" />
                    <div
                      className={`w-[10px] h-[10px] sm:w-[11px] sm:h-[11px] rounded-[24%] ${
                        darkMode
                          ? "bg-[#1FA1E8] border border-[#147CB8]/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]"
                          : "bg-sky-300 border border-sky-400/75 shadow-[inset_0_1px_1px_rgba(255,255,255,0.65)]"
                      }`}
                    />
                    <div
                      className={`w-[10px] h-[10px] sm:w-[11px] sm:h-[11px] rounded-[24%] ${
                        darkMode
                          ? "bg-[#1FA1E8] border border-[#147CB8]/80 shadow-[inset_0_1px_1px_rgba(255,255,255,0.25)]"
                          : "bg-sky-300 border border-sky-400/75 shadow-[inset_0_1px_1px_rgba(255,255,255,0.65)]"
                      }`}
                    />
                  </div>
                  </div>
                </div>
              </button>
            );
          }

          return (
            <button
              key="shelf-card-memory"
              id={`shelf-${currentGameId}-memory-card`}
              type="button"
              onClick={() => onSelectGame("memory")}
              className={`group relative overflow-hidden w-48 h-28 sm:h-32 shrink-0 rounded-3xl border-none p-4 flex flex-col items-start justify-between text-left cursor-pointer select-none transition-all duration-200 active:scale-[0.97] ${
                darkMode
                  ? "bg-[#211C31] hover:bg-[#29223D] shadow-[0_6px_20px_rgba(0,0,0,0.28)]"
                  : "bg-[#F3EEFF] hover:bg-[#EAE1FF] shadow-[0_6px_20px_rgba(30,41,59,0.05)]"
              }`}
            >
              <div className="relative z-10 h-full flex flex-col items-start justify-between max-w-[122px]">
                <div
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${
                    darkMode ? "bg-white/[0.06]" : "bg-white/85"
                  }`}
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="w-5 h-5"
                    fill="none"
                  >
                    <rect
                      x="4"
                      y="6"
                      width="10"
                      height="13"
                      rx="2.6"
                      fill={darkMode ? "#7C5FD6" : "#B69FF8"}
                    />
                    <rect
                      x="10"
                      y="4"
                      width="10"
                      height="14"
                      rx="2.8"
                      fill={darkMode ? "#A78BFA" : "#7C3AED"}
                    />
                    <path
                      d="M15 8.2L17.4 11L15 13.8L12.6 11Z"
                      fill={darkMode ? "#1E1A2D" : "#FFFFFF"}
                    />
                  </svg>
                </div>

                <span
                  className={`font-sans font-black text-xs sm:text-sm tracking-wider uppercase leading-none whitespace-nowrap ${
                    darkMode
                      ? "drop-shadow-[0_1px_2px_rgba(19,17,28,0.92)]"
                      : "drop-shadow-[0_1px_2px_rgba(243,238,255,0.92)]"
                  }`}
                >
                  <span className={darkMode ? "text-slate-100" : "text-[#2E234D]"}>
                    {entry.titlePrimary}
                  </span>{" "}
                  <span className={darkMode ? "text-[#A78BFA]" : "text-[#7C3AED]"}>
                    {entry.titleAccent}
                  </span>
                </span>
              </div>

              <div
                aria-hidden="true"
                className="pointer-events-none z-0 absolute right-[14px] top-1/2 -translate-y-1/2 scale-100 w-[88px] h-[88px] flex items-center justify-center"
              >
                <div
                  className="mo-shelf-float-anim relative w-full h-full flex items-center justify-center"
                  style={{
                    animation: "moShelfFloatB 3.9s ease-in-out -1.1s infinite",
                    animationPlayState: shelfAnimState,
                  }}
                >
                <div
                  style={{ transform: "rotate(-13deg) translate(-12px, 4px)" }}
                  className={`absolute w-[48px] h-[62px] sm:w-[52px] sm:h-[68px] rounded-[24%] flex items-center justify-center ${
                    darkMode
                      ? "bg-[#2C2444] shadow-[0_8px_18px_rgba(0,0,0,0.48)]"
                      : "bg-[#E2D6FC] shadow-[0_8px_16px_rgba(124,58,237,0.14)]"
                  }`}
                >
                  <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
                    <path
                      d={MEMORY_CARD_BACK_DIAMOND_PATH}
                      fill={darkMode ? "#A78BFA" : "#7C3AED"}
                      opacity={0.72}
                    />
                  </svg>
                </div>

                <div
                  style={{
                    transform:
                      "perspective(420px) rotateX(10deg) rotateY(-12deg) rotate(8deg) translate(9px, -2px)",
                  }}
                  className={`relative w-[50px] h-[66px] sm:w-[56px] sm:h-[72px] rounded-[24%] flex items-center justify-center transition-transform duration-300 group-hover:-translate-y-0.5 ${
                    darkMode
                      ? "bg-[#1A1629] shadow-[0_12px_24px_rgba(0,0,0,0.58)]"
                      : "bg-[#FFFFFF] shadow-[0_10px_22px_rgba(91,33,182,0.14)]"
                  }`}
                >
                  <MemoryVectorIcon
                    item={MEMORY_CARD_ITEMS[0]}
                    darkMode={darkMode}
                    size={28}
                  />
                </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
