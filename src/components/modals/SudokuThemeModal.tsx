import React, { useMemo, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Lock, Moon, Palette, Sun, X } from "lucide-react";
import { applyThemeToggle } from "../../utils/themeFeedback";
import { triggerHapticTap } from "../../utils/haptics";
import { useTranslation } from "../../i18n/useTranslation";
import {
  getColorSudokuTrayTheme,
  type SudokuVariant,
} from "../../games/sudoku/colorSudokuConfig";
import {
  getFocusableElements,
  handleRovingMenuArrowKey,
  isEditableEventTarget,
  useTopmostModalKeyboardLayer,
} from "../../utils/keyboardControls";
import type { Difficulty } from "../game/SudokuBoard";

export type SudokuBoardStyle = "classic" | "molded";

const BOARD_STYLE_VARIANT_NOTES: Record<
  string,
  { lockedNote: string; activeNote: string; classicHint: string }
> = {
  en: {
    lockedNote: "Locked to Molded 3D for ♥●★ Shapes. Switch to 123 or ABC for Classic.",
    activeNote: "Applies to 123 & ABC. ♥●★ Shapes always uses Molded 3D.",
    classicHint: "123 · ABC only",
  },
  hi: {
    lockedNote: "♥●★ शेप्स के लिए Molded 3D लॉक है। Classic के लिए 123 या ABC चुनें।",
    activeNote: "123 और ABC पर लागू होता है। ♥●★ शेप्स हमेशा Molded 3D रखता है।",
    classicHint: "केवल 123 · ABC",
  },
  de: {
    lockedNote: "Für ♥●★ Formen fest auf Molded 3D. Für Classic zu 123 oder ABC wechseln.",
    activeNote: "Gilt für 123 & ABC. ♥●★ Formen nutzt immer Molded 3D.",
    classicHint: "Nur 123 · ABC",
  },
  ja: {
    lockedNote: "♥●★ シェイプは常に Molded 3D です。Classic は 123 / ABC で利用できます。",
    activeNote: "123 と ABC に適用されます。♥●★ シェイプは常に Molded 3D です。",
    classicHint: "123・ABC のみ",
  },
  ko: {
    lockedNote: "♥●★ 모양 모드는 Molded 3D로 고정됩니다. Classic은 123 또는 ABC에서 전환하세요.",
    activeNote: "123 및 ABC에 적용됩니다. ♥●★ 모양은 항상 Molded 3D를 사용합니다.",
    classicHint: "123 · ABC 전용",
  },
  es: {
    lockedNote: "Bloqueado en Molded 3D para ♥●★ Formas. Cambia a 123 o ABC para Classic.",
    activeNote: "Se aplica a 123 y ABC. ♥●★ Formas siempre usa Molded 3D.",
    classicHint: "Solo 123 · ABC",
  },
  fr: {
    lockedNote: "Verrouillé sur Molded 3D pour ♥●★ Formes. Passez à 123 ou ABC pour Classic.",
    activeNote: "S'applique à 123 et ABC. ♥●★ Formes utilise toujours Molded 3D.",
    classicHint: "123 · ABC uniquement",
  },
  it: {
    lockedNote: "Bloccato su Molded 3D per ♥●★ Forme. Passa a 123 o ABC per Classic.",
    activeNote: "Si applica a 123 e ABC. ♥●★ Forme usa sempre Molded 3D.",
    classicHint: "Solo 123 · ABC",
  },
  "pt-BR": {
    lockedNote: "Fixo em Molded 3D para ♥●★ Formas. Mude para 123 ou ABC para usar Classic.",
    activeNote: "Aplica-se a 123 e ABC. ♥●★ Formas sempre usa Molded 3D.",
    classicHint: "Apenas 123 · ABC",
  },
};

export const SUDOKU_BOARD_STYLE_STORAGE_KEY = "sudoku_board_style";

export function loadSudokuBoardStyle(): SudokuBoardStyle {
  if (typeof window === "undefined") return "classic";
  try {
    const raw = window.localStorage.getItem(SUDOKU_BOARD_STYLE_STORAGE_KEY);
    return raw === "molded" ? "molded" : "classic";
  } catch {
    return "classic";
  }
}

export function saveSudokuBoardStyle(style: SudokuBoardStyle): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SUDOKU_BOARD_STYLE_STORAGE_KEY, style);
  } catch {
    // Ignore storage quota / private mode failures
  }
}

export interface SudokuThemeModalProps {
  isOpen: boolean;
  onClose: () => void;
  darkMode: boolean;
  onSetDarkMode: (dark: boolean) => void;
  boardStyle: SudokuBoardStyle;
  onSelectBoardStyle: (style: SudokuBoardStyle) => void;
  activeDifficulty?: Difficulty;
  activeVariant?: SudokuVariant;
  soundEffects: boolean;
  vibrations: boolean;
  playClickSound: () => void;
}

interface ColorThemeOption {
  readonly id: "light" | "dark";
  readonly isDark: boolean;
  readonly labelKey: "themeLight" | "themeDark";
  readonly swatchBg: string;
  readonly swatchInk: string;
  readonly ringClass: string;
}

const COLOR_THEME_OPTIONS: readonly ColorThemeOption[] = [
  {
    id: "light",
    isDark: false,
    labelKey: "themeLight",
    swatchBg: "#FDFBF7",
    swatchInk: "#1E1E1E",
    ringClass: "ring-sky-500",
  },
  {
    id: "dark",
    isDark: true,
    labelKey: "themeDark",
    swatchBg: "#18181B",
    swatchInk: "#F4F4F5",
    ringClass: "ring-sky-400",
  },
];

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export const SudokuThemeModal: React.FC<SudokuThemeModalProps> = ({
  isOpen,
  onClose,
  darkMode,
  onSetDarkMode,
  boardStyle,
  onSelectBoardStyle,
  activeDifficulty = "EASY",
  activeVariant = "classic",
  soundEffects,
  vibrations,
  playClickSound,
}) => {
  const { t, language } = useTranslation();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);
  const previewTray = useMemo(
    () => getColorSudokuTrayTheme(activeDifficulty, darkMode),
    [activeDifficulty, darkMode]
  );
  const isColorShapesActive = activeVariant === "color";
  const isClassicSelected = !isColorShapesActive && boardStyle === "classic";
  const isMoldedSelected = isColorShapesActive || boardStyle === "molded";
  const variantNotes = BOARD_STYLE_VARIANT_NOTES[language] || BOARD_STYLE_VARIANT_NOTES.en;

  useTopmostModalKeyboardLayer(isOpen, {
    id: "sudoku-theme-modal",
    priority: 44,
    containerRef: dialogRef,
    restoreFocus: true,
    trapFocus: true,
    onEscape: () => {
      playClickSound();
      onClose();
      return true;
    },
    onBackspace: () => {
      playClickSound();
      onClose();
      return true;
    },
    onKeyDown: (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isEditableEventTarget(e.target)) {
        return false;
      }
      if (
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight" ||
        e.key === "Home" ||
        e.key === "End"
      ) {
        const focusables = getFocusableElements(dialogRef.current);
        if (handleRovingMenuArrowKey(e, focusables, "both")) {
          const nextEl = document.activeElement as HTMLElement | null;
          nextEl?.scrollIntoView({ block: "nearest", behavior: "smooth" });
          return true;
        }
      }
      return false;
    },
  });

  const handleSelectColorTheme = (targetDark: boolean) => {
    if (darkMode === targetDark) {
      triggerHapticTap(vibrations);
      return;
    }
    applyThemeToggle(targetDark, onSetDarkMode, soundEffects, vibrations);
  };

  const handleSelectStyle = (targetStyle: SudokuBoardStyle) => {
    if (isColorShapesActive && targetStyle === "classic") {
      triggerHapticTap(vibrations);
      return;
    }
    playClickSound();
    triggerHapticTap(vibrations);
    onSelectBoardStyle(targetStyle);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="sudoku-theme-backdrop"
          initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={{ duration: reducedMotion ? 0.06 : 0.2, ease: "easeOut" }}
          className="fixed inset-0 z-[10025] bg-black/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            className="absolute inset-0 cursor-pointer"
            onClick={() => {
              playClickSound();
              onClose();
            }}
          />

          <motion.div
            ref={dialogRef}
            id="sudoku-theme-modal"
            role="dialog"
            aria-modal="true"
            aria-label={t("themeLabel")}
            initial={
              reducedMotion
                ? { opacity: 1, y: 0, scale: 1 }
                : { opacity: 0, y: 20, scale: 0.96 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 16, scale: 0.96 }
            }
            transition={{
              duration: reducedMotion ? 0.06 : 0.22,
              ease: [0.16, 1, 0.3, 1],
            }}
            style={{ willChange: "transform, opacity" }}
            className={`relative z-10 w-full sm:max-w-[400px] max-h-[85dvh] overflow-y-auto overscroll-contain rounded-t-[28px] sm:rounded-[28px] p-5 sm:p-6 pb-[max(20px,env(safe-area-inset-bottom,0px))] shadow-[0_24px_60px_rgba(0,0,0,0.28)] select-none flex flex-col gap-5 ${
              darkMode
                ? "bg-[#18181B] text-zinc-100 border-t sm:border border-white/10"
                : "bg-[#FDFBF7] text-stone-900 border-t sm:border border-stone-200/80"
            }`}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                    darkMode ? "bg-sky-500/20 text-sky-300" : "bg-sky-100 text-sky-700"
                  }`}
                >
                  <Palette className="w-4 h-4" strokeWidth={2.2} />
                </div>
                <h3 className="text-base sm:text-lg font-sans font-black tracking-tight m-0">
                  {t("themeLabel")}
                </h3>
              </div>

              <button
                type="button"
                id="sudoku-theme-close-btn"
                onClick={() => {
                  playClickSound();
                  onClose();
                }}
                aria-label={t("closeTooltip")}
                title={t("closeTooltip")}
                className={`w-8 h-8 rounded-full border-0 flex items-center justify-center cursor-pointer transition-transform active:scale-90 ${
                  darkMode
                    ? "bg-white/10 hover:bg-white/15 text-zinc-300"
                    : "bg-stone-200/70 hover:bg-stone-200 text-stone-700"
                }`}
              >
                <X className="w-4 h-4" strokeWidth={2.4} />
              </button>
            </div>

            {/* Section 1: Color Theme (Scalable grid ready for Sepia, Midnight, etc.) */}
            <div className="flex flex-col gap-2.5">
              <span
                className={`text-[11px] font-bold uppercase tracking-wider ${
                  darkMode ? "text-zinc-400" : "text-stone-500"
                }`}
              >
                {t("themeColorThemeSection")}
              </span>

              <div className="grid grid-cols-2 gap-2.5">
                {COLOR_THEME_OPTIONS.map((opt) => {
                  const isSelected = darkMode === opt.isDark;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      id={`theme-color-${opt.id}-btn`}
                      aria-pressed={isSelected}
                      onClick={() => handleSelectColorTheme(opt.isDark)}
                      className={`relative rounded-2xl p-3 border-0 text-left cursor-pointer transition-all duration-150 active:scale-[0.98] flex flex-col gap-2.5 ${
                        isSelected
                          ? darkMode
                            ? `bg-white/10 ring-2 ${opt.ringClass} shadow-[0_6px_18px_rgba(56,189,248,0.16)]`
                            : `bg-white ring-2 ${opt.ringClass} shadow-[0_6px_18px_rgba(2,132,199,0.12)]`
                          : darkMode
                            ? "bg-white/[0.04] hover:bg-white/[0.08]"
                            : "bg-stone-100/80 hover:bg-stone-200/70"
                      }`}
                    >
                      <div className="w-full flex items-center justify-between">
                        <span
                          className="w-8 h-8 rounded-xl flex items-center justify-center shadow-xs border border-black/10"
                          style={{
                            backgroundColor: opt.swatchBg,
                            color: opt.swatchInk,
                          }}
                        >
                          {opt.isDark ? (
                            <Moon className="w-4 h-4" strokeWidth={2.2} />
                          ) : (
                            <Sun className="w-4 h-4" strokeWidth={2.2} />
                          )}
                        </span>

                        {isSelected && (
                          <span
                            className={`w-5 h-5 rounded-full flex items-center justify-center ${
                              darkMode
                                ? "bg-sky-400 text-zinc-950"
                                : "bg-sky-600 text-white"
                            }`}
                          >
                            <Check className="w-3 h-3" strokeWidth={3} />
                          </span>
                        )}
                      </div>

                      <span className="text-xs sm:text-sm font-bold leading-tight">
                        {t(opt.labelKey)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section 2: Board Style (Classic vs Molded 3D; Color Shapes ♥●★ stays Molded 3D) */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[11px] font-bold uppercase tracking-wider ${
                    darkMode ? "text-zinc-400" : "text-stone-500"
                  }`}
                >
                  {t("themeBoardStyleSection")}
                </span>
                {isColorShapesActive && (
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide ${
                      darkMode
                        ? "bg-amber-500/15 text-amber-300"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    <Lock className="w-2.5 h-2.5 shrink-0" strokeWidth={2.5} />
                    <span>♥●★</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {/* Classic Thin-Line Grid */}
                <button
                  type="button"
                  id="theme-board-style-classic-btn"
                  aria-pressed={isClassicSelected}
                  aria-disabled={isColorShapesActive}
                  disabled={isColorShapesActive}
                  onClick={() => handleSelectStyle("classic")}
                  className={`relative rounded-2xl p-3 border-0 text-left transition-all duration-150 flex flex-col gap-2.5 ${
                    isColorShapesActive
                      ? darkMode
                        ? "bg-white/[0.03] opacity-45 cursor-not-allowed"
                        : "bg-stone-100/60 opacity-50 cursor-not-allowed"
                      : isClassicSelected
                        ? darkMode
                          ? "bg-white/10 ring-2 ring-sky-400 shadow-[0_6px_18px_rgba(56,189,248,0.16)] cursor-pointer active:scale-[0.98]"
                          : "bg-white ring-2 ring-sky-500 shadow-[0_6px_18px_rgba(2,132,199,0.12)] cursor-pointer active:scale-[0.98]"
                        : darkMode
                          ? "bg-white/[0.04] hover:bg-white/[0.08] cursor-pointer active:scale-[0.98]"
                          : "bg-stone-100/80 hover:bg-stone-200/70 cursor-pointer active:scale-[0.98]"
                  }`}
                >
                  <div className="w-full flex items-center justify-between">
                    {/* Miniature Airy Classic Grid */}
                    <div
                      className={`w-11 h-11 rounded-lg grid grid-cols-3 grid-rows-3 overflow-hidden border-[1.5px] ${
                        darkMode
                          ? "bg-zinc-900 border-emerald-700"
                          : "bg-white border-emerald-700/55"
                      }`}
                    >
                      {Array.from({ length: 9 }, (_, i) => (
                        <span
                          key={i}
                          className={`flex items-center justify-center text-[8px] font-bold leading-none ${
                            i % 3 < 2
                              ? darkMode
                                ? "border-r border-emerald-800/70"
                                : "border-r border-emerald-700/25"
                              : ""
                          } ${
                            i < 6
                              ? darkMode
                                ? "border-b border-emerald-800/70"
                                : "border-b border-emerald-700/25"
                              : ""
                          } ${
                            i === 4
                              ? darkMode
                                ? "bg-emerald-700 text-white"
                                : "bg-emerald-200 text-emerald-950"
                              : darkMode
                                ? "text-zinc-200"
                                : "text-stone-700"
                          }`}
                        >
                          {i === 0 ? "5" : i === 4 ? "A" : i === 8 ? "9" : ""}
                        </span>
                      ))}
                    </div>

                    {isClassicSelected && (
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          darkMode ? "bg-sky-400 text-zinc-950" : "bg-sky-600 text-white"
                        }`}
                      >
                        <Check className="w-3 h-3" strokeWidth={3} />
                      </span>
                    )}
                  </div>

                  <div className="flex flex-col gap-0.5">
                    <span className="text-xs sm:text-sm font-bold leading-tight">
                      {t("themeBoardClassic")}
                    </span>
                    {isColorShapesActive && (
                      <span
                        className={`text-[10px] font-medium leading-tight ${
                          darkMode ? "text-zinc-400" : "text-stone-500"
                        }`}
                      >
                        {variantNotes.classicHint}
                      </span>
                    )}
                  </div>
                </button>

                {/* Molded 3D Sockets Grid */}
                <button
                  type="button"
                  id="theme-board-style-molded-btn"
                  aria-pressed={isMoldedSelected}
                  onClick={() => handleSelectStyle("molded")}
                  className={`relative rounded-2xl p-3 border-0 text-left cursor-pointer transition-all duration-150 active:scale-[0.98] flex flex-col gap-2.5 ${
                    isMoldedSelected
                      ? darkMode
                        ? "bg-white/10 ring-2 ring-sky-400 shadow-[0_6px_18px_rgba(56,189,248,0.16)]"
                        : "bg-white ring-2 ring-sky-500 shadow-[0_6px_18px_rgba(2,132,199,0.12)]"
                      : darkMode
                        ? "bg-white/[0.04] hover:bg-white/[0.08]"
                        : "bg-stone-100/80 hover:bg-stone-200/70"
                  }`}
                >
                  <div className="w-full flex items-center justify-between">
                    {/* Miniature Molded 3D Socket Tray */}
                    <div
                      className="w-11 h-11 rounded-[10px] p-1 grid grid-cols-3 grid-rows-3 gap-[2px] border box-border"
                      style={{
                        backgroundColor: previewTray.trayBg,
                        borderColor: previewTray.trayBorder,
                      }}
                    >
                      {Array.from({ length: 9 }, (_, i) => (
                        <span
                          key={i}
                          className="rounded-[2.5px] flex items-center justify-center text-[7.5px] font-extrabold leading-none"
                          style={{
                            backgroundColor:
                              i === 4 ? previewTray.activeEmptyBg : previewTray.slotEven,
                            boxShadow:
                              i === 4
                                ? `${previewTray.slotEvenShadow}, inset 0 0 0 1px ${previewTray.activeEmptyBorder}`
                                : previewTray.slotEvenShadow,
                            color: darkMode ? "#D1FAE5" : "#065F46",
                          }}
                        >
                          {i === 0 ? "5" : i === 4 ? "A" : i === 8 ? "9" : ""}
                        </span>
                      ))}
                    </div>

                    {isMoldedSelected && (
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center ${
                          darkMode ? "bg-sky-400 text-zinc-950" : "bg-sky-600 text-white"
                        }`}
                      >
                        {isColorShapesActive ? (
                          <Lock className="w-2.5 h-2.5" strokeWidth={3} />
                        ) : (
                          <Check className="w-3 h-3" strokeWidth={3} />
                        )}
                      </span>
                    )}
                  </div>

                  <span className="text-xs sm:text-sm font-bold leading-tight">
                    {t("themeBoardMolded")}
                  </span>
                </button>
              </div>

              <p
                id="theme-board-style-variant-note"
                className={`m-0 text-[11px] leading-snug ${
                  darkMode ? "text-zinc-400" : "text-stone-500"
                }`}
              >
                {isColorShapesActive ? variantNotes.lockedNote : variantNotes.activeNote}
              </p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
