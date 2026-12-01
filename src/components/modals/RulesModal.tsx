import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  Globe,
  ChevronDown,
  Volume2,
  Square,
  Check,
} from "lucide-react";
import { useTranslation } from "../../i18n/useTranslation";
import { Language } from "../../i18n/translations";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { MoModal } from "../../core/ui/MoModal";
import {
  DIFFICULTY_GRID_THEMES,
  type Difficulty,
} from "../game/SudokuBoard";
import {
  getColorSudokuTrayTheme,
  resolveSudokuVariant,
  type SudokuVariant,
} from "../../games/sudoku/colorSudokuConfig";
import { ColorSudokuTile } from "../../games/sudoku/ColorSudokuTile";
import {
  digitToAbcLetter,
  getAbcEmbossedGivenStyle,
} from "../../games/sudoku/abcSudokuConfig";

const NativeTTS = registerPlugin<any>("NativeTTS");

export interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
  darkMode: boolean;
  playClickSound: () => void;
  variant?: SudokuVariant;
  difficulty?: Difficulty;
}

const BCP47_TAGS: Record<Language, string> = {
  en: "en-US",
  hi: "hi-IN",
  de: "de-DE",
  ja: "ja-JP",
  ko: "ko-KR",
  es: "es-ES",
  fr: "fr-FR",
  it: "it-IT",
  "pt-BR": "pt-BR",
};

const DEMO_BOX_CLUES: ReadonlyArray<ReadonlyArray<number>> = [
  [3, 5, 9],
  [8, 1, 0],
  [4, 6, 2],
];

const DUPLICATE_CANDIDATE_VALUE = 5;
const CORRECT_TARGET_VALUE = 7;

const DEMO_STEP_DURATION_MS = 1600;

function prefersReducedMotionMedia(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const getBestVoiceForLocale = (targetLang: string): SpeechSynthesisVoice | null => {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  const bcp47 = targetLang.toLowerCase();
  const langPrefix = bcp47.split("-")[0];

  const matchingVoices = voices.filter((v) => {
    const vLang = v.lang.toLowerCase().replace("_", "-");
    return vLang === bcp47 || vLang.startsWith(langPrefix);
  });

  const candidates = matchingVoices.length > 0 ? matchingVoices : voices;
  const priorityKeywords = ["natural", "neural", "online", "aria", "jenny", "samantha", "google", "microsoft"];
  const avoidKeywords = ["david", "espeak"];

  for (const kw of priorityKeywords) {
    const found = candidates.find((v) => v.name.toLowerCase().includes(kw));
    if (found) return found;
  }

  const nonAvoided = candidates.filter((v) => !avoidKeywords.some((akw) => v.name.toLowerCase().includes(akw)));
  return nonAvoided[0] || candidates[0] || null;
};

export const RulesModal: React.FC<RulesModalProps> = ({
  isOpen,
  onClose,
  darkMode,
  playClickSound,
  variant = "classic",
  difficulty = "EASY" as Difficulty,
}) => {
  const { t, language, setLanguage, languages } = useTranslation();
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const [activeVariant, setActiveVariant] = useState<SudokuVariant>(() =>
    resolveSudokuVariant(variant)
  );
  const [demoStep, setDemoStep] = useState<0 | 1 | 2>(() =>
    prefersReducedMotionMedia() ? 2 : 0
  );
  const [loopEpoch, setLoopEpoch] = useState<number>(0);
  const [isPageVisible, setIsPageVisible] = useState<boolean>(() =>
    typeof document === "undefined" ? true : !document.hidden
  );
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const currentLangObj = languages.find((l) => l.code === language);
  const activeDiff: Difficulty = (
    difficulty && difficulty in DIFFICULTY_GRID_THEMES ? difficulty : "EASY"
  ) as Difficulty;

  useEffect(() => {
    if (typeof document === "undefined") return;
    const handleVisibility = () => {
      setIsPageVisible(!document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setActiveVariant(resolveSudokuVariant(variant));
    setDemoStep(prefersReducedMotionMedia() ? 2 : 0);
    setLoopEpoch((k) => k + 1);
    setIsLangDropdownOpen(false);
  }, [isOpen, variant]);

  useEffect(() => {
    if (!isOpen || !isPageVisible || prefersReducedMotionMedia()) return;
    const intervalId = window.setInterval(() => {
      setDemoStep((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
    }, DEMO_STEP_DURATION_MS);
    return () => window.clearInterval(intervalId);
  }, [isOpen, isPageVisible, loopEpoch, activeVariant]);

  useEffect(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      const loadVoices = () => {
        window.speechSynthesis.getVoices();
      };
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (Capacitor.isNativePlatform()) {
      NativeTTS.stop().catch(() => {});
    } else if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopAudio();
    }
    return () => {
      stopAudio();
    };
  }, [isOpen, stopAudio]);

  const handleClose = useCallback(() => {
    playClickSound();
    stopAudio();
    setIsLangDropdownOpen(false);
    onClose();
  }, [onClose, playClickSound, stopAudio]);

  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isLangDropdownOpen) {
          e.preventDefault();
          e.stopPropagation();
          setIsLangDropdownOpen(false);
          return;
        }
        e.preventDefault();
        e.stopPropagation();
        handleClose();
      }
    };
    window.addEventListener("keydown", handleKey, true);
    return () => window.removeEventListener("keydown", handleKey, true);
  }, [handleClose, isLangDropdownOpen, isOpen]);

  const handleToggleAudio = () => {
    playClickSound();
    if (isPlaying) {
      stopAudio();
      return;
    }

    const narrationText = `${t("howToPlayTitle")}. ${t("sudoku_htp_step1")} ${t("sudoku_htp_step2")} ${t("sudoku_htp_step3")} ${t("classicRulesDesc")}`;
    const targetBcp47 = BCP47_TAGS[language] || "en-US";

    if (Capacitor.isNativePlatform()) {
      setIsPlaying(true);
      NativeTTS.speak({ text: narrationText, lang: targetBcp47 })
        .then(() => setIsPlaying(false))
        .catch(() => setIsPlaying(false));
      return;
    }

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(narrationText);
    utterance.lang = targetBcp47;
    utterance.rate = 1.02;
    utterance.pitch = 1.08;
    utterance.volume = 1.0;

    const bestVoice = getBestVoiceForLocale(targetBcp47);
    if (bestVoice) {
      utterance.voice = bestVoice;
    }

    utterance.onstart = () => setIsPlaying(true);
    utterance.onend = () => setIsPlaying(false);
    utterance.onerror = () => setIsPlaying(false);

    window.speechSynthesis.resume();
    window.speechSynthesis.speak(utterance);
  };

  const diffTheme = DIFFICULTY_GRID_THEMES[activeDiff] || DIFFICULTY_GRID_THEMES.EASY;
  const colorTrayTheme = getColorSudokuTrayTheme(activeDiff, darkMode);
  const abcGivenStyle = getAbcEmbossedGivenStyle(activeDiff, darkMode);

  const classicOuterBorderCls = darkMode
    ? activeDiff === "EASY"
      ? "border-[#0b6b52]"
      : activeDiff === "MEDIUM"
        ? "border-[#7c3207]"
        : activeDiff === "HARD"
          ? "border-[#4c1d95]"
          : "border-[#881337]"
    : activeDiff === "EASY"
      ? "border-[#065f46]/55"
      : activeDiff === "MEDIUM"
        ? "border-[#854d0e]/55"
        : activeDiff === "HARD"
          ? "border-[#6b21a8]/55"
          : "border-[#9d174d]/55";

  const classicLightBorderR = darkMode
    ? activeDiff === "EASY"
      ? "border-r-[#054031]"
      : activeDiff === "MEDIUM"
        ? "border-r-[#532004]"
        : activeDiff === "HARD"
          ? "border-r-[#31126b]"
          : "border-r-[#58061d]"
    : activeDiff === "EASY"
      ? "border-r-[#065f46]/32"
      : activeDiff === "MEDIUM"
        ? "border-r-[#854d0e]/32"
        : activeDiff === "HARD"
          ? "border-r-[#6b21a8]/32"
          : "border-r-[#9d174d]/32";

  const classicLightBorderB = darkMode
    ? activeDiff === "EASY"
      ? "border-b-[#054031]"
      : activeDiff === "MEDIUM"
        ? "border-b-[#532004]"
        : activeDiff === "HARD"
          ? "border-b-[#31126b]"
          : "border-b-[#58061d]"
    : activeDiff === "EASY"
      ? "border-b-[#065f46]/32"
      : activeDiff === "MEDIUM"
        ? "border-b-[#854d0e]/32"
        : activeDiff === "HARD"
          ? "border-b-[#6b21a8]/32"
          : "border-b-[#9d174d]/32";

  const stepCaption =
    demoStep === 0
      ? t("sudoku_htp_step1")
      : demoStep === 1
        ? t("sudoku_htp_step2")
        : t("sudoku_htp_step3");

  const variantTabs: ReadonlyArray<{ id: SudokuVariant; label: string }> = [
    { id: "classic", label: t("sudoku_htp_tab_classic") },
    { id: "color", label: t("sudoku_htp_tab_shape") },
    { id: "abc", label: t("sudoku_htp_tab_abc") },
  ];

  const isMoldedDemo = activeVariant === "color" || activeVariant === "abc";

  return (
    <MoModal
      isOpen={isOpen}
      onClose={handleClose}
      variant="center"
      zIndexClass="z-[10000]"
      maxWidthClass="max-w-lg"
      ariaLabel={t("howToPlayTitle")}
      overflowClassName="overflow-hidden"
      surfaceClassName={`max-h-[88dvh] flex flex-col overflow-hidden border-none shadow-2xl ${
        darkMode ? "bg-[#18181c] text-stone-100" : "bg-[#FDFBF7] text-stone-900"
      }`}
    >
      {/* Modal Header */}
      <div
        className={`shrink-0 px-4 py-3.5 flex items-center justify-between gap-2 border-none ${
          darkMode ? "bg-zinc-900/65" : "bg-stone-100/75"
        }`}
      >
        {/* Top Left Language Selector Pill */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setIsLangDropdownOpen((prev) => !prev);
            }}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-bold transition-all border-none outline-none cursor-pointer active:scale-95 ${
              darkMode
                ? "bg-zinc-800 text-stone-200 hover:bg-zinc-700 shadow-sm"
                : "bg-stone-200/80 text-stone-800 hover:bg-stone-300/80 shadow-xs"
            }`}
            aria-label="Select Language"
          >
            <Globe className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="truncate max-w-[78px]">{currentLangObj?.nativeName || "English"}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                isLangDropdownOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {isLangDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-10 cursor-default"
                onClick={() => setIsLangDropdownOpen(false)}
              />
              <div
                className={`absolute top-full left-0 mt-1.5 z-20 w-48 rounded-xl shadow-2xl py-1.5 border-none overflow-hidden backdrop-blur-md ${
                  darkMode ? "bg-zinc-900/95 text-stone-200" : "bg-white/95 text-stone-800"
                }`}
              >
                {languages.map((langOpt) => (
                  <button
                    key={langOpt.code}
                    type="button"
                    onClick={() => {
                      playClickSound();
                      stopAudio();
                      setLanguage(langOpt.code);
                      setIsLangDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3.5 py-2 text-xs font-medium transition-colors flex items-center justify-between border-none cursor-pointer ${
                      language === langOpt.code
                        ? darkMode
                          ? "bg-amber-500/20 text-amber-300 font-bold"
                          : "bg-amber-100 text-amber-900 font-bold"
                        : darkMode
                          ? "hover:bg-zinc-800 text-stone-300"
                          : "hover:bg-amber-50/60 text-stone-700"
                    }`}
                  >
                    <span>{langOpt.nativeName}</span>
                    {language === langOpt.code && (
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                    )}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Title */}
        <h3
          className={`font-sans font-black text-sm sm:text-base truncate ${
            darkMode ? "text-stone-100" : "text-stone-800"
          }`}
        >
          {t("howToPlayTitle")}
        </h3>

        {/* Voice-Read & Close */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleToggleAudio}
            title={isPlaying ? "Stop Narration" : "Listen to Rules"}
            aria-label={isPlaying ? "Stop Narration" : "Listen to Rules"}
            className={`p-2 rounded-full border-none cursor-pointer transition-all active:scale-95 flex items-center justify-center ${
              isPlaying
                ? "bg-amber-500 text-white shadow-md shadow-amber-500/40 animate-pulse ring-2 ring-amber-400"
                : darkMode
                  ? "bg-zinc-800 text-amber-400 hover:bg-zinc-700"
                  : "bg-amber-100 text-amber-800 hover:bg-amber-200"
            }`}
          >
            {isPlaying ? (
              <Square className="w-4 h-4 fill-current" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleClose}
            className={`p-2 rounded-full border-none cursor-pointer hover:opacity-80 active:scale-95 transition-all flex items-center justify-center ${
              darkMode
                ? "bg-zinc-800 text-stone-300 hover:bg-zinc-700"
                : "bg-stone-200 text-stone-600 hover:bg-stone-300"
            }`}
            aria-label="Close Rules"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-5 pt-4 pb-4 flex flex-col items-center gap-3.5">
        {/* Variant Switcher Pill Bar */}
        <div
          role="tablist"
          aria-label="Sudoku Variants"
          className={`inline-flex items-center p-1 rounded-full gap-1 ${
            darkMode ? "bg-zinc-900" : "bg-stone-200/75"
          }`}
        >
          {variantTabs.map((tab) => {
            const isTabActive = activeVariant === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isTabActive}
                onClick={() => {
                  playClickSound();
                  setActiveVariant(tab.id);
                  setDemoStep(prefersReducedMotionMedia() ? 2 : 0);
                  setLoopEpoch((k) => k + 1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold tracking-tight border-none cursor-pointer transition-all active:scale-95 ${
                  isTabActive
                    ? darkMode
                      ? "bg-[#0e8365] text-white shadow-sm"
                      : "bg-white text-stone-900 shadow-sm"
                    : darkMode
                      ? "bg-transparent text-stone-400 hover:text-stone-200"
                      : "bg-transparent text-stone-600 hover:text-stone-900"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Zoomed Authentic 3x3 Animated Board (174x174px) */}
        <div className="relative py-1 flex items-center justify-center">
          {/* Outer Completion Ring / Glow on Beat 3 */}
          <div
            className={`relative rounded-[20px] p-1 transition-all duration-300 ${
              demoStep === 2
                ? darkMode
                  ? "ring-2 ring-emerald-400/80 shadow-[0_0_24px_rgba(52,211,153,0.28)]"
                  : "ring-2 ring-emerald-500/80 shadow-[0_0_24px_rgba(16,185,129,0.24)]"
                : ""
            }`}
          >
            {/* Status Badge Overlay (Beat 2 Conflict X / Beat 3 Solved Check) */}
            {demoStep === 1 && (
              <span
                aria-hidden="true"
                className="absolute -top-2 -right-2 z-30 w-6 h-6 rounded-full bg-rose-500 text-white shadow-md flex items-center justify-center"
              >
                <X className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            )}
            {demoStep === 2 && (
              <span
                aria-hidden="true"
                className="absolute -top-2 -right-2 z-30 w-6 h-6 rounded-full bg-emerald-500 text-white shadow-md flex items-center justify-center"
              >
                <Check className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            )}

            <div
              className={
                isMoldedDemo
                  ? "w-[174px] h-[174px] grid grid-cols-3 grid-rows-3 gap-[3px] p-1.5 rounded-[18px] border box-border transition-colors duration-200"
                  : `w-[174px] h-[174px] grid grid-cols-3 grid-rows-3 p-0 rounded-xl overflow-hidden border-[2.4px] box-border transition-colors duration-200 ${
                      darkMode ? "bg-zinc-900" : "bg-white"
                    } ${classicOuterBorderCls}`
              }
              style={
                isMoldedDemo
                  ? {
                      backgroundColor: colorTrayTheme.subBoxSeamBg,
                      borderColor: colorTrayTheme.trayBorder,
                      boxShadow: colorTrayTheme.trayShadow,
                    }
                  : {
                      boxShadow: darkMode
                        ? "0 6px 20px rgba(0,0,0,0.45)"
                        : "0 6px 20px rgba(6,95,70,0.08)",
                    }
              }
            >
              {DEMO_BOX_CLUES.map((row, r) =>
                row.map((baseClue, c) => {
                  const isTargetCell = r === 1 && c === 2;
                  const cellVal = isTargetCell
                    ? demoStep === 0
                      ? 0
                      : demoStep === 1
                        ? DUPLICATE_CANDIDATE_VALUE
                        : CORRECT_TARGET_VALUE
                    : baseClue;
                  const isOriginalClue = !isTargetCell;
                  const isConflict =
                    demoStep === 1 &&
                    (isTargetCell || baseClue === DUPLICATE_CANDIDATE_VALUE);
                  const isSolvedTarget = demoStep === 2 && isTargetCell;
                  const isActiveEmpty = demoStep === 0 && isTargetCell;

                  if (activeVariant === "color") {
                    const cellBgStyle: React.CSSProperties = isConflict
                      ? {
                          backgroundColor: darkMode
                            ? "rgba(244, 63, 94, 0.24)"
                            : "rgba(244, 63, 94, 0.16)",
                          boxShadow: `${colorTrayTheme.slotEvenShadow}, inset 0 0 0 1.5px rgba(244, 63, 94, 0.55)`,
                        }
                      : isActiveEmpty
                        ? {
                            backgroundColor: colorTrayTheme.activeEmptyBg,
                            boxShadow: darkMode
                              ? `${colorTrayTheme.slotEvenShadow}, inset 0 0 0 2px ${colorTrayTheme.activeEmptyBorder}`
                              : `inset 0 0 0 2px ${colorTrayTheme.activeEmptyBorder}`,
                          }
                        : {
                            backgroundColor: colorTrayTheme.slotEven,
                            boxShadow: colorTrayTheme.slotEvenShadow,
                          };

                    return (
                      <div
                        key={`demo-color-${r}-${c}`}
                        style={cellBgStyle}
                        className="relative rounded-[6px] flex items-center justify-center p-[3px] select-none transition-all duration-200"
                      >
                        {cellVal > 0 && (
                          <ColorSudokuTile
                            value={cellVal}
                            darkMode={darkMode}
                            isOriginalClue={isOriginalClue}
                            isPrimarySelected={isSolvedTarget}
                            isColorHighlighted={isSolvedTarget}
                            isMistake={isConflict}
                            isConflict={isConflict}
                            sizeVariant="board"
                          />
                        )}
                      </div>
                    );
                  }

                  if (activeVariant === "abc") {
                    const abcBgStyle: React.CSSProperties = isConflict
                      ? {
                          backgroundColor: darkMode
                            ? "rgba(244, 63, 94, 0.24)"
                            : "rgba(244, 63, 94, 0.16)",
                          boxShadow: `${colorTrayTheme.slotEvenShadow}, inset 0 0 0 1.5px rgba(244, 63, 94, 0.55)`,
                        }
                      : isActiveEmpty
                        ? {
                            backgroundColor: colorTrayTheme.activeEmptyBg,
                            boxShadow: `${colorTrayTheme.slotEvenShadow}, inset 0 0 0 2px ${colorTrayTheme.activeEmptyBorder}`,
                          }
                        : isSolvedTarget
                          ? {
                              backgroundColor: darkMode
                                ? diffTheme.activeCell.dark
                                : diffTheme.activeCell.light,
                              boxShadow: `${colorTrayTheme.slotEvenShadow}, inset 0 0 0 2px ${colorTrayTheme.activeEmptyBorder}`,
                            }
                          : {
                              backgroundColor: colorTrayTheme.slotEven,
                              boxShadow: colorTrayTheme.slotEvenShadow,
                            };

                    return (
                      <div
                        key={`demo-abc-${r}-${c}`}
                        style={abcBgStyle}
                        className="relative rounded-[6px] flex items-center justify-center select-none transition-all duration-200"
                      >
                        {cellVal > 0 && (
                          <span
                            className={
                              isConflict
                                ? darkMode
                                  ? "text-rose-300 handwriting font-black text-[26px] leading-none animate-pulse"
                                  : "text-rose-700 handwriting font-black text-[26px] leading-none animate-pulse"
                                : isOriginalClue
                                  ? "font-sans font-extrabold tracking-tight text-[24px] leading-none"
                                  : darkMode
                                    ? "text-[#38bdf8] handwriting font-extrabold text-[28px] leading-none"
                                    : "text-[#2B6CB0] handwriting font-normal text-[28px] leading-none"
                            }
                            style={
                              isOriginalClue && !isConflict
                                ? {
                                    color: abcGivenStyle.color,
                                    textShadow: abcGivenStyle.textShadow,
                                  }
                                : undefined
                            }
                          >
                            {digitToAbcLetter(cellVal)}
                          </span>
                        )}
                      </div>
                    );
                  }

                  // Classic 1-9 cell matching exact SudokuBoard.tsx Classic DNA
                  const hairlineR =
                    c < 2
                      ? `${darkMode ? "border-r-[1.5px]" : "border-r"} ${classicLightBorderR}`
                      : "";
                  const hairlineB =
                    r < 2
                      ? `${darkMode ? "border-b-[1.5px]" : "border-b"} ${classicLightBorderB}`
                      : "";

                  const classicCellStyle: React.CSSProperties = isConflict
                    ? {
                        backgroundColor: darkMode ? "#881337" : "#fee2e2",
                      }
                    : isActiveEmpty || isSolvedTarget
                      ? {
                          backgroundColor: darkMode
                            ? diffTheme.activeCell.dark
                            : diffTheme.activeCell.light,
                        }
                      : darkMode
                        ? {}
                        : {
                            backgroundColor: diffTheme.crosshair.light,
                          };

                  return (
                    <div
                      key={`demo-classic-${r}-${c}`}
                      style={classicCellStyle}
                      className={`relative flex items-center justify-center select-none transition-colors duration-200 ${hairlineR} ${hairlineB} ${
                        !isConflict && !isActiveEmpty && !isSolvedTarget && darkMode
                          ? "bg-zinc-900"
                          : ""
                      }`}
                    >
                      {cellVal > 0 && (
                        <span
                          className={
                            isConflict
                              ? darkMode
                                ? "text-rose-300 handwriting font-black text-[28px] leading-none animate-pulse"
                                : "text-rose-700 handwriting font-black text-[28px] leading-none animate-pulse"
                              : isOriginalClue
                                ? darkMode
                                  ? "text-[#F8FAFC] font-sans font-normal text-[24px] leading-none"
                                  : "text-stone-900 font-sans font-normal text-[24px] leading-none"
                                : darkMode
                                  ? "text-[#38bdf8] handwriting font-extrabold text-[28px] leading-none"
                                  : "text-[#2B6CB0] handwriting font-normal text-[28px] leading-none"
                          }
                        >
                          {cellVal}
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Dynamic Step Caption + Tappable Step Dots */}
        <div className="w-full max-w-[360px] flex flex-col items-center gap-2 text-center">
          <p
            key={`${activeVariant}-${demoStep}`}
            className={`font-sans text-xs sm:text-[13px] font-bold leading-snug min-h-[34px] flex items-center justify-center m-0 ${
              demoStep === 1
                ? darkMode
                  ? "text-rose-300"
                  : "text-rose-700"
                : demoStep === 2
                  ? darkMode
                    ? "text-emerald-300"
                    : "text-emerald-700"
                  : darkMode
                    ? "text-stone-200"
                    : "text-stone-800"
            }`}
          >
            {stepCaption}
          </p>

          <div className="flex items-center gap-2" role="group" aria-label="Demo steps">
            {[0, 1, 2].map((stepIdx) => {
              const isCurrentStep = demoStep === stepIdx;
              return (
                <button
                  key={stepIdx}
                  type="button"
                  aria-label={`Step ${stepIdx + 1}`}
                  aria-pressed={isCurrentStep}
                  onClick={() => {
                    playClickSound();
                    setDemoStep(stepIdx as 0 | 1 | 2);
                    setLoopEpoch((k) => k + 1);
                  }}
                  className={`h-2 rounded-full border-none cursor-pointer transition-all duration-200 ${
                    isCurrentStep
                      ? darkMode
                        ? "w-6 bg-emerald-400"
                        : "w-6 bg-emerald-600"
                      : darkMode
                        ? "w-2 bg-zinc-700 hover:bg-zinc-600"
                        : "w-2 bg-stone-300 hover:bg-stone-400"
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* 2 Compact Rule Chips */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div
            className={`px-3.5 py-2.5 rounded-xl flex items-start gap-2 ${
              darkMode ? "bg-[#0c4a6e]/25 text-sky-100" : "bg-[#E0F2FE]/70 text-[#0369A1]"
            }`}
          >
            <span className="text-xs font-black shrink-0 mt-0.5">3×3</span>
            <span className="font-sans text-[11.5px] leading-snug font-medium">
              {t("classicRulesDesc")}
            </span>
          </div>
          <div
            className={`px-3.5 py-2.5 rounded-xl flex items-start gap-2 ${
              darkMode
                ? "bg-[#064e3b]/25 text-emerald-100"
                : "bg-[#E6F4EA]/75 text-[#135236]"
            }`}
          >
            <span className="text-xs font-black shrink-0 mt-0.5">✎</span>
            <span className="font-sans text-[11.5px] leading-snug font-medium">
              {t("tip2Desc")}
            </span>
          </div>
        </div>
      </div>

      {/* Pinned Primary Bottom CTA */}
      <div
        className={`shrink-0 px-5 pb-4 pt-2 border-t ${
          darkMode ? "border-white/10" : "border-stone-200/70"
        }`}
      >
        <button
          id="sudoku-rules-got-it-btn"
          type="button"
          onClick={handleClose}
          className={`w-full min-h-[46px] rounded-2xl border-none font-sans font-black text-sm tracking-wide cursor-pointer transition-transform active:scale-[0.98] ${
            darkMode
              ? "bg-[#0e8365] hover:bg-[#10b981] text-white shadow-[0_8px_22px_rgba(16,185,129,0.28)]"
              : "bg-[#059669] hover:bg-[#047857] text-white shadow-[0_8px_22px_rgba(5,150,105,0.24)]"
          }`}
        >
          {t("sudoku_htp_got_it")}
        </button>
      </div>
    </MoModal>
  );
};
