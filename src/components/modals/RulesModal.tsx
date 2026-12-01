import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  X,
  Globe,
  ChevronDown,
  Volume2,
  Square,
  Check,
  ArrowLeft,
  ArrowRight,
  Pencil,
} from "lucide-react";
import { useTranslation } from "../../i18n/useTranslation";
import { Language } from "../../i18n/translations";
import { Capacitor, registerPlugin } from "@capacitor/core";
import { MoModal } from "../../core/ui/MoModal";
import {
  DIFFICULTY_GRID_THEMES,
  NOTE_BADGE_TEXT,
  type Difficulty,
} from "../game/SudokuBoard";
import {
  getColorSudokuSwatch,
  getColorSudokuTrayTheme,
  resolveSudokuVariant,
  type SudokuVariant,
} from "../../games/sudoku/colorSudokuConfig";
import {
  CHUBBY_HEART_PATH,
  CHUBBY_STAR_PATH,
  ColorSudokuTile,
} from "../../games/sudoku/ColorSudokuTile";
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

// Exact canonical solved 9x9 grid used across all 3 animated onboarding slides
const SOLUTION_GRID: ReadonlyArray<ReadonlyArray<number>> = [
  [5, 3, 4, 6, 7, 8, 9, 1, 2],
  [6, 7, 2, 1, 9, 5, 3, 4, 8],
  [1, 9, 8, 3, 4, 2, 5, 6, 7],
  [8, 5, 9, 7, 6, 1, 4, 2, 3],
  [4, 2, 6, 8, 5, 3, 7, 9, 1],
  [7, 1, 3, 9, 2, 4, 8, 5, 6],
  [9, 6, 1, 5, 3, 7, 2, 8, 4],
  [2, 8, 7, 4, 1, 9, 6, 3, 5],
  [3, 4, 5, 2, 8, 6, 1, 7, 9],
];

const SLIDE1_KEYPAD_VALUES: readonly number[] = [3, 5, 7, 8, 9];
const SLIDE2_NOTE_KEYS: readonly number[] = [2, 5, 7];

const SLIDE0_CYCLE_MS = 1400;
const SLIDE1_CYCLE_MS = 3600;
const SLIDE2_CYCLE_MS = 3400;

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
  const [slideIndex, setSlideIndex] = useState<0 | 1 | 2>(0);
  const [slide0Focus, setSlide0Focus] = useState<0 | 1 | 2>(0);
  const [slide1Ms, setSlide1Ms] = useState<number>(() =>
    prefersReducedMotionMedia() ? 2200 : 0
  );
  const [slide2Ms, setSlide2Ms] = useState<number>(() =>
    prefersReducedMotionMedia() ? 2900 : 0
  );
  const [cycleEpoch, setCycleEpoch] = useState<number>(0);
  const [isPageVisible, setIsPageVisible] = useState<boolean>(() =>
    typeof document === "undefined" ? true : !document.hidden
  );

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const currentLangObj = languages.find((l) => l.code === language);
  const activeDiff: Difficulty = (
    difficulty && difficulty in DIFFICULTY_GRID_THEMES ? difficulty : "EASY"
  ) as Difficulty;
  const reducedMotion = prefersReducedMotionMedia();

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
    setSlideIndex(0);
    setSlide0Focus(0);
    setSlide1Ms(prefersReducedMotionMedia() ? 2200 : 0);
    setSlide2Ms(prefersReducedMotionMedia() ? 2900 : 0);
    setCycleEpoch((k) => k + 1);
    setIsLangDropdownOpen(false);
  }, [isOpen, variant]);

  // Slide 0 traveling focus loop (1400ms per zone: Row -> Col -> 3x3 Box)
  useEffect(() => {
    if (!isOpen || slideIndex !== 0 || !isPageVisible || reducedMotion) return;
    const id = window.setInterval(() => {
      setSlide0Focus((prev) => ((prev + 1) % 3) as 0 | 1 | 2);
    }, SLIDE0_CYCLE_MS);
    return () => window.clearInterval(id);
  }, [isOpen, slideIndex, isPageVisible, reducedMotion, cycleEpoch, activeVariant]);

  // Slide 1 Fill / Conflict / Combo loop (3600ms cycle)
  useEffect(() => {
    if (!isOpen || slideIndex !== 1) return;
    if (reducedMotion) {
      setSlide1Ms(2200);
      return;
    }
    if (!isPageVisible) return;
    setSlide1Ms(0);
    const startAt = performance.now();
    const id = window.setInterval(() => {
      const elapsed = (performance.now() - startAt) % SLIDE1_CYCLE_MS;
      setSlide1Ms(elapsed);
    }, 80);
    return () => window.clearInterval(id);
  }, [isOpen, slideIndex, isPageVisible, reducedMotion, cycleEpoch, activeVariant]);

  // Slide 2 Notes Mode loop (3400ms cycle)
  useEffect(() => {
    if (!isOpen || slideIndex !== 2) return;
    if (reducedMotion) {
      setSlide2Ms(2900);
      return;
    }
    if (!isPageVisible) return;
    setSlide2Ms(0);
    const startAt = performance.now();
    const id = window.setInterval(() => {
      const elapsed = (performance.now() - startAt) % SLIDE2_CYCLE_MS;
      setSlide2Ms(elapsed);
    }, 80);
    return () => window.clearInterval(id);
  }, [isOpen, slideIndex, isPageVisible, reducedMotion, cycleEpoch, activeVariant]);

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
      NativeTTS.stop().catch(() => { });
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

  const goToSlide = useCallback(
    (nextSlide: 0 | 1 | 2) => {
      playClickSound();
      setSlideIndex(nextSlide);
      setCycleEpoch((k) => k + 1);
    },
    [playClickSound]
  );

  // Keyboard navigation: Esc, ArrowLeft/Right, Enter (advances slides, dismisses on Slide 2)
  useEffect(() => {
    if (!isOpen || typeof window === "undefined") return;
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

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
        return;
      }

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        e.stopPropagation();
        setSlideIndex((prev) => (prev > 0 ? ((prev - 1) as 0 | 1 | 2) : prev));
        setCycleEpoch((k) => k + 1);
        return;
      }

      if (e.key === "ArrowRight") {
        e.preventDefault();
        e.stopPropagation();
        setSlideIndex((prev) => (prev < 2 ? ((prev + 1) as 0 | 1 | 2) : prev));
        setCycleEpoch((k) => k + 1);
        return;
      }

      if (e.key === "Enter" && !target?.closest("button, a, [role='tab']")) {
        e.preventDefault();
        e.stopPropagation();
        if (slideIndex < 2) {
          setSlideIndex((prev) => ((prev + 1) as 0 | 1 | 2));
          setCycleEpoch((k) => k + 1);
        } else {
          handleClose();
        }
      }
    };
    window.addEventListener("keydown", handleKey, true);
    return () => window.removeEventListener("keydown", handleKey, true);
  }, [handleClose, isLangDropdownOpen, isOpen, slideIndex]);

  const handleToggleAudio = () => {
    playClickSound();
    if (isPlaying) {
      stopAudio();
      return;
    }

    const s1Text =
      activeVariant === "color"
        ? t("sudoku_htp_s1_shape")
        : activeVariant === "abc"
          ? t("sudoku_htp_s1_abc")
          : t("sudoku_htp_s1_classic");
    const s2Text =
      activeVariant === "color"
        ? t("sudoku_htp_s2_shape")
        : activeVariant === "abc"
          ? t("sudoku_htp_s2_abc")
          : t("sudoku_htp_s2_classic");
    const s3Text =
      activeVariant === "color"
        ? t("sudoku_htp_s3_shape")
        : activeVariant === "abc"
          ? t("sudoku_htp_s3_abc")
          : t("sudoku_htp_s3_classic");

    const narrationText = `${t("howToPlayTitle")}. ${s1Text} ${s2Text} ${s3Text}`;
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
  const noteBadgeColors = NOTE_BADGE_TEXT[activeDiff] || NOTE_BADGE_TEXT.EASY;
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

  const classicHeavyBorderR = darkMode
    ? activeDiff === "EASY"
      ? "border-r-[#0b6b52]"
      : activeDiff === "MEDIUM"
        ? "border-r-[#7c3207]"
        : activeDiff === "HARD"
          ? "border-r-[#4c1d95]"
          : "border-r-[#881337]"
    : activeDiff === "EASY"
      ? "border-r-[#065f46]/55"
      : activeDiff === "MEDIUM"
        ? "border-r-[#854d0e]/55"
        : activeDiff === "HARD"
          ? "border-r-[#6b21a8]/55"
          : "border-r-[#9d174d]/55";

  const classicHeavyBorderB = darkMode
    ? activeDiff === "EASY"
      ? "border-b-[#0b6b52]"
      : activeDiff === "MEDIUM"
        ? "border-b-[#7c3207]"
        : activeDiff === "HARD"
          ? "border-b-[#4c1d95]"
          : "border-b-[#881337]"
    : activeDiff === "EASY"
      ? "border-b-[#065f46]/55"
      : activeDiff === "MEDIUM"
        ? "border-b-[#854d0e]/55"
        : activeDiff === "HARD"
          ? "border-b-[#6b21a8]/55"
          : "border-b-[#9d174d]/55";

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

  const variantTabs: ReadonlyArray<{ id: SudokuVariant; label: string }> = [
    { id: "classic", label: t("sudoku_htp_tab_classic") },
    { id: "color", label: t("sudoku_htp_tab_shape") },
    { id: "abc", label: t("sudoku_htp_tab_abc") },
  ];

  const isMoldedDemo = activeVariant === "color" || activeVariant === "abc";

  // Slide 1 derived phase state
  const slide1IsConflict = slideIndex === 1 && slide1Ms >= 800 && slide1Ms < 1700;
  const slide1IsCombo = slideIndex === 1 && slide1Ms >= 1700;
  const slide1PressedKey = slide1IsConflict ? 8 : slide1IsCombo ? 5 : null;

  // Slide 2 derived Notes phase state
  const slide2NotesOn = slideIndex === 2 && slide2Ms >= 350;
  const slide2VisibleNotes: readonly number[] =
    slideIndex === 2
      ? SLIDE2_NOTE_KEYS.filter((_, idx) => slide2Ms >= 700 + idx * 650)
      : [];
  const slide2PressedKey =
    slideIndex === 2
      ? SLIDE2_NOTE_KEYS.find(
          (_, idx) => slide2Ms >= 700 + idx * 650 && slide2Ms < 700 + (idx + 1) * 650
        ) ?? null
      : null;

  const activeCaptionText =
    slideIndex === 0
      ? activeVariant === "color"
        ? t("sudoku_htp_s1_shape")
        : activeVariant === "abc"
          ? t("sudoku_htp_s1_abc")
          : t("sudoku_htp_s1_classic")
      : slideIndex === 1
        ? activeVariant === "color"
          ? t("sudoku_htp_s2_shape")
          : activeVariant === "abc"
            ? t("sudoku_htp_s2_abc")
            : t("sudoku_htp_s2_classic")
        : activeVariant === "color"
          ? t("sudoku_htp_s3_shape")
          : activeVariant === "abc"
            ? t("sudoku_htp_s3_abc")
            : t("sudoku_htp_s3_classic");

  const renderBoardCell = (r: number, c: number) => {
    const solvedVal = SOLUTION_GRID[r][c];
    const isTarget = r === 4 && c === 4;
    const inCenterBox = r >= 3 && r <= 5 && c >= 3 && c <= 5;
    const isFocalUnit = r === 4 || c === 4 || inCenterBox;

    // Value resolution across Slides 0, 1, 2
    let cellValue = solvedVal;
    let isOriginalClue = true;

    if (slideIndex === 1 && isTarget) {
      cellValue = slide1IsConflict ? 8 : slide1IsCombo ? 5 : 0;
      isOriginalClue = false;
    } else if (slideIndex === 2 && isTarget) {
      cellValue = 0;
      isOriginalClue = false;
    }

    const isSlide0Row = slideIndex === 0 && r === 1;
    const isSlide0Col = slideIndex === 0 && c === 1;
    const isSlide0Box = slideIndex === 0 && r >= 6 && c >= 6;

    const isConflictCell =
      slideIndex === 1 && slide1IsConflict && (isTarget || (r === 4 && c === 3));
    const isComboCell = slideIndex === 1 && slide1IsCombo && isFocalUnit;
    const isDimmedOuter = slideIndex >= 1 && !isFocalUnit;
    const isCrosshair =
      (slideIndex === 1 && !slide1IsConflict && !slide1IsCombo && isFocalUnit && !isTarget) ||
      (slideIndex === 2 && isFocalUnit && !isTarget);
    const isTargetSelected =
      (slideIndex === 1 && !slide1IsConflict && isTarget) ||
      (slideIndex === 2 && isTarget);

    // Slide 0 zone overlay color
    let zoneBgCls = "";
    if (slideIndex === 0) {
      const prioritizeCol = isSlide0Col && (slide0Focus === 1 || !isSlide0Row);
      if (prioritizeCol) {
        zoneBgCls = darkMode
          ? slide0Focus === 1
            ? "bg-rose-400/28 ring-1 ring-inset ring-rose-300/60"
            : "bg-rose-400/18"
          : slide0Focus === 1
            ? "bg-rose-400/30 ring-1 ring-inset ring-rose-500/55"
            : "bg-rose-400/20";
      } else if (isSlide0Row) {
        zoneBgCls = darkMode
          ? slide0Focus === 0
            ? "bg-amber-400/28 ring-1 ring-inset ring-amber-300/60"
            : "bg-amber-400/18"
          : slide0Focus === 0
            ? "bg-amber-400/30 ring-1 ring-inset ring-amber-500/55"
            : "bg-amber-400/20";
      } else if (isSlide0Box) {
        zoneBgCls = darkMode
          ? slide0Focus === 2
            ? "bg-emerald-400/28 ring-1 ring-inset ring-emerald-300/60"
            : "bg-emerald-400/18"
          : slide0Focus === 2
            ? "bg-emerald-400/30 ring-1 ring-inset ring-emerald-500/55"
            : "bg-emerald-400/20";
      }
    }

    const comboDistDelay = isComboCell
      ? `${Math.round(Math.hypot(r - 4, c - 4) * 45)}ms`
      : "0ms";

    // Notes mini sub-grid inside target cell on Slide 2
    const showSlide2Notes =
      slideIndex === 2 && isTarget && slide2VisibleNotes.length > 0;

    const renderNotesSubgrid = () => (
      <div className="absolute inset-0 z-10 grid grid-cols-3 grid-rows-3 p-[2px] pointer-events-none select-none">
        {Array.from({ length: 9 }).map((_, idx) => {
          const cand = idx + 1;
          const active = slide2VisibleNotes.includes(cand);
          if (!active) return <div key={idx} />;
          if (activeVariant === "color") {
            const swatch = getColorSudokuSwatch(cand, darkMode);
            const path =
              swatch.shape === "star"
                ? CHUBBY_STAR_PATH
                : swatch.shape === "heart"
                  ? CHUBBY_HEART_PATH
                  : null;
            return (
              <div key={idx} className="w-full h-full flex items-center justify-center">
                {path ? (
                  <svg viewBox="0 0 100 100" className="w-[82%] h-[82%]" aria-hidden="true">
                    <path
                      d={path}
                      fill={swatch.fill}
                      stroke={swatch.border}
                      strokeWidth="10"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <span
                    className="w-[70%] h-[70%] rounded-full border"
                    style={{ backgroundColor: swatch.fill, borderColor: swatch.border }}
                  />
                )}
              </div>
            );
          }
          return (
            <div key={idx} className="w-full h-full flex items-center justify-center">
              <span
                className="font-sans font-bold text-[8px] sm:text-[9px] leading-none"
                style={{
                  color: darkMode ? noteBadgeColors.dark : noteBadgeColors.light,
                }}
              >
                {activeVariant === "abc" ? digitToAbcLetter(cand) : cand}
              </span>
            </div>
          );
        })}
      </div>
    );

    if (isMoldedDemo) {
      let cellBgStyle: React.CSSProperties = {
        backgroundColor: colorTrayTheme.slotEven,
        boxShadow: colorTrayTheme.slotEvenShadow,
      };
      if (isConflictCell) {
        cellBgStyle = {
          backgroundColor: darkMode ? "rgba(244,63,94,0.28)" : "rgba(244,63,94,0.18)",
          boxShadow: `${colorTrayTheme.slotEvenShadow}, inset 0 0 0 1.5px rgba(244,63,94,0.65)`,
        };
      } else if (isComboCell) {
        cellBgStyle = {
          backgroundColor: darkMode ? "rgba(16,185,129,0.26)" : "rgba(16,185,129,0.18)",
          boxShadow: `${colorTrayTheme.slotEvenShadow}, inset 0 0 0 1.5px rgba(16,185,129,0.55)`,
          transitionDelay: comboDistDelay,
        };
      } else if (isTargetSelected) {
        cellBgStyle = {
          backgroundColor: colorTrayTheme.activeEmptyBg,
          boxShadow: `${colorTrayTheme.slotEvenShadow}, inset 0 0 0 2px ${colorTrayTheme.activeEmptyBorder}`,
        };
      } else if (isCrosshair) {
        cellBgStyle = {
          backgroundColor: colorTrayTheme.crosshairBg,
          boxShadow: `${colorTrayTheme.slotEvenShadow}, inset 0 0 0 1px ${colorTrayTheme.crosshairBorder}`,
        };
      }

      return (
        <div
          key={`molded-${r}-${c}`}
          style={cellBgStyle}
          className={`relative aspect-square rounded-[4px] sm:rounded-[5px] flex items-center justify-center p-[1.5px] select-none transition-all duration-200 ${
            isDimmedOuter ? "opacity-35" : "opacity-100"
          }`}
        >
          {zoneBgCls && (
            <div className={`absolute inset-0 rounded-[inherit] pointer-events-none ${zoneBgCls}`} />
          )}
          {cellValue > 0 &&
            (activeVariant === "color" ? (
              <ColorSudokuTile
                value={cellValue}
                darkMode={darkMode}
                isOriginalClue={isOriginalClue}
                isPrimarySelected={isTarget && slide1IsCombo}
                isColorHighlighted={isTarget && slide1IsCombo}
                isMistake={isConflictCell}
                isConflict={isConflictCell}
                sizeVariant="board"
              />
            ) : (
              <span
                className={
                  isConflictCell
                    ? darkMode
                      ? "text-rose-300 handwriting font-black text-[17px] sm:text-[19px] leading-none"
                      : "text-rose-700 handwriting font-black text-[17px] sm:text-[19px] leading-none"
                    : isOriginalClue
                      ? "font-sans font-extrabold text-[14px] sm:text-[16px] leading-none"
                      : darkMode
                        ? "text-[#38bdf8] handwriting font-extrabold text-[18px] sm:text-[20px] leading-none"
                        : "text-[#2B6CB0] handwriting font-normal text-[18px] sm:text-[20px] leading-none"
                }
                style={
                  isOriginalClue && !isConflictCell
                    ? { color: abcGivenStyle.color, textShadow: abcGivenStyle.textShadow }
                    : undefined
                }
              >
                {digitToAbcLetter(cellValue)}
              </span>
            ))}
          {showSlide2Notes && renderNotesSubgrid()}
          {isTarget && isConflictCell && (
            <span
              aria-hidden="true"
              className="absolute -top-1.5 -right-1.5 z-20 w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center shadow"
            >
              <X className="w-2.5 h-2.5 stroke-[3]" />
            </span>
          )}
        </div>
      );
    }

    // Classic 9x9 cell matching SudokuBoard.tsx DNA
    let borderClasses = "";
    if (c === 2 || c === 5) borderClasses += ` border-r-[2px] ${classicHeavyBorderR}`;
    else if (c < 8) borderClasses += ` border-r ${classicLightBorderR}`;
    if (r === 2 || r === 5) borderClasses += ` border-b-[2px] ${classicHeavyBorderB}`;
    else if (r < 8) borderClasses += ` border-b ${classicLightBorderB}`;

    let classicStyle: React.CSSProperties = {};
    if (isConflictCell) {
      classicStyle = { backgroundColor: darkMode ? "#881337" : "#fee2e2" };
    } else if (isComboCell) {
      classicStyle = {
        backgroundColor: darkMode ? "rgba(16,185,129,0.30)" : "rgba(16,185,129,0.22)",
        transitionDelay: comboDistDelay,
      };
    } else if (isTargetSelected) {
      classicStyle = {
        backgroundColor: darkMode ? diffTheme.activeCell.dark : diffTheme.activeCell.light,
      };
    } else if (isCrosshair) {
      classicStyle = {
        backgroundColor: darkMode ? diffTheme.crosshair.dark : "#FFFFFF",
      };
    } else if (!darkMode) {
      classicStyle = { backgroundColor: diffTheme.crosshair.light };
    }

    return (
      <div
        key={`classic-${r}-${c}`}
        style={classicStyle}
        className={`relative aspect-square flex items-center justify-center select-none transition-all duration-200 ${borderClasses} ${
          darkMode && !isConflictCell && !isComboCell && !isTargetSelected && !isCrosshair
            ? "bg-zinc-900"
            : ""
        }`}
      >
        {zoneBgCls && <div className={`absolute inset-0 pointer-events-none ${zoneBgCls}`} />}
        {cellValue > 0 && (
          <span
            className={`${isDimmedOuter ? "opacity-35" : "opacity-100"} ${
              isConflictCell
                ? darkMode
                  ? "text-rose-300 handwriting font-black text-[18px] sm:text-[20px] leading-none"
                  : "text-rose-700 handwriting font-black text-[18px] sm:text-[20px] leading-none"
                : isOriginalClue
                  ? darkMode
                    ? "text-[#F8FAFC] font-sans font-medium text-[14px] sm:text-[16px] leading-none"
                    : "text-stone-900 font-sans font-medium text-[14px] sm:text-[16px] leading-none"
                  : darkMode
                    ? "text-[#38bdf8] handwriting font-extrabold text-[18px] sm:text-[20px] leading-none"
                    : "text-[#2B6CB0] handwriting font-normal text-[18px] sm:text-[20px] leading-none"
            }`}
          >
            {cellValue}
          </span>
        )}
        {showSlide2Notes && renderNotesSubgrid()}
        {isTarget && isConflictCell && (
          <span
            aria-hidden="true"
            className="absolute -top-1.5 -right-1.5 z-20 w-4 h-4 rounded-full bg-rose-500 text-white flex items-center justify-center shadow"
          >
            <X className="w-2.5 h-2.5 stroke-[3]" />
          </span>
        )}
      </div>
    );
  };

  const renderMiniKeyFace = (val: number) => {
    if (activeVariant === "color") {
      return (
        <div className="w-6 h-6 sm:w-7 sm:h-7 flex items-center justify-center">
          <ColorSudokuTile
            value={val}
            darkMode={darkMode}
            isOriginalClue={false}
            sizeVariant="board"
          />
        </div>
      );
    }
    if (activeVariant === "abc") {
      return (
        <span className="font-sans font-extrabold text-sm sm:text-base leading-none">
          {digitToAbcLetter(val)}
        </span>
      );
    }
    return (
      <span className="font-sans font-extrabold text-sm sm:text-base leading-none">
        {val}
      </span>
    );
  };

  return (
    <MoModal
      isOpen={isOpen}
      onClose={handleClose}
      variant="center"
      zIndexClass="z-[10000]"
      maxWidthClass="max-w-none sm:max-w-[440px]"
      ariaLabel={t("howToPlayTitle")}
      overflowClassName="overflow-y-auto sm:overflow-hidden"
      panelClassName="fixed! inset-0! sm:relative! sm:inset-auto! h-[100dvh]! sm:h-auto! max-h-[100dvh]! sm:max-h-[92dvh]! rounded-none! sm:rounded-3xl! pt-[max(12px,env(safe-area-inset-top))] sm:pt-0 pb-[max(18px,env(safe-area-inset-bottom))] sm:pb-0"
      surfaceClassName={`flex flex-col justify-between shadow-2xl border-none ${
        darkMode ? "bg-[#121318] text-stone-100" : "bg-[#FDFBF7] text-stone-900"
      }`}
    >
      {/* 1. Top Utility Bar */}
      <div className="shrink-0 px-4 py-2 flex items-center justify-between gap-2">
        {/* Language Pill */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setIsLangDropdownOpen((prev) => !prev);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all border-none outline-none cursor-pointer active:scale-95 ${
              darkMode
                ? "bg-zinc-800 text-stone-200 hover:bg-zinc-700"
                : "bg-stone-200/80 text-stone-800 hover:bg-stone-300/80"
            }`}
            aria-label="Select Language"
          >
            <Globe className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="truncate max-w-[92px]">{currentLangObj?.nativeName || "English"}</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform duration-200 ${isLangDropdownOpen ? "rotate-180" : ""
                }`}
            />
          </button>

          {isLangDropdownOpen && (
            <>
              <div
                className="fixed inset-0 z-20 cursor-default"
                onClick={() => setIsLangDropdownOpen(false)}
              />
              <div
                className={`absolute top-full left-0 mt-1.5 z-30 w-48 rounded-xl shadow-2xl py-1.5 border-none overflow-hidden backdrop-blur-md ${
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
                    className={`w-full text-left px-3.5 py-2 text-xs font-medium transition-colors flex items-center justify-between border-none cursor-pointer ${language === langOpt.code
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

        {/* Voice-Read + Crisp Skip */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleAudio}
            title={isPlaying ? "Stop Narration" : "Listen to Rules"}
            aria-label={isPlaying ? "Stop Narration" : "Listen to Rules"}
            className={`w-8 h-8 rounded-full border-none cursor-pointer transition-all active:scale-95 flex items-center justify-center ${
              isPlaying
                ? "bg-amber-500 text-white shadow-md shadow-amber-500/40 animate-pulse ring-2 ring-amber-400"
                : darkMode
                  ? "bg-zinc-800 text-amber-400 hover:bg-zinc-700"
                  : "bg-amber-100 text-amber-800 hover:bg-amber-200"
            }`}
          >
            {isPlaying ? (
              <Square className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            id="sudoku-rules-skip-btn"
            type="button"
            onClick={handleClose}
            className={`px-3 py-1.5 rounded-full border-none cursor-pointer font-sans text-xs font-bold transition-colors active:scale-95 ${
              darkMode
                ? "bg-zinc-800 text-stone-300 hover:bg-zinc-700"
                : "bg-stone-200/80 text-stone-700 hover:bg-stone-300/80"
            }`}
          >
            {t("sudoku_htp_skip")}
          </button>
        </div>
      </div>

      {/* 2. Variant Switcher */}
      <div className="shrink-0 px-4 pb-2 flex justify-center">
        <div
          role="tablist"
          aria-label="Sudoku Variants"
          className={`inline-flex items-center p-1 rounded-full gap-1 ${darkMode ? "bg-zinc-900" : "bg-stone-200/75"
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
                  setCycleEpoch((k) => k + 1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold tracking-tight border-none cursor-pointer transition-all active:scale-95 ${isTabActive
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
      </div>

      {/* 3. Swipeable Center Stage (9x9 Board + Fixed-Height Caption & Mini Controls) */}
      <div
        className="flex-1 min-h-0 flex flex-col items-center justify-center px-3 select-none"
        onTouchStart={(e) => {
          const touch = e.touches[0];
          if (touch) {
            touchStartRef.current = { x: touch.clientX, y: touch.clientY };
          }
        }}
        onTouchEnd={(e) => {
          if (!touchStartRef.current) return;
          const touch = e.changedTouches[0];
          const start = touchStartRef.current;
          touchStartRef.current = null;
          if (!touch) return;
          const deltaX = touch.clientX - start.x;
          const deltaY = touch.clientY - start.y;
          if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
            if (deltaX < 0 && slideIndex < 2) {
              goToSlide((slideIndex + 1) as 0 | 1 | 2);
            } else if (deltaX > 0 && slideIndex > 0) {
              goToSlide((slideIndex - 1) as 0 | 1 | 2);
            }
          }
        }}
      >
        {/* Full Authentic 9x9 Board */}
        <div
          className={
            isMoldedDemo
              ? "w-[min(88vw,340px,45dvh)] aspect-square grid grid-cols-3 grid-rows-3 gap-[3px] p-1 rounded-[16px] border box-border transition-colors duration-200"
              : `w-[min(88vw,340px,45dvh)] aspect-square grid grid-cols-9 p-0 rounded-xl overflow-hidden border-[2px] box-border transition-colors duration-200 ${
                  darkMode ? "bg-zinc-900" : "bg-white"
                } ${classicOuterBorderCls}`
          }
          style={
            isMoldedDemo
              ? {
                  backgroundColor: colorTrayTheme.trayBg,
                  borderColor: colorTrayTheme.trayBorder,
                  boxShadow: colorTrayTheme.trayShadow,
                }
              : {
                  boxShadow: darkMode
                    ? "0 8px 26px rgba(0,0,0,0.5)"
                    : "0 8px 26px rgba(6,95,70,0.08)",
                }
          }
        >
          {isMoldedDemo
            ? Array.from({ length: 3 }).map((_, boxR) =>
                Array.from({ length: 3 }).map((__, boxC) => (
                  <div
                    key={`demo-box-${boxR}-${boxC}`}
                    style={{ backgroundColor: colorTrayTheme.subBoxSeamBg }}
                    className="grid grid-cols-3 grid-rows-3 gap-[1.5px] sm:gap-[2px] rounded-[5px] overflow-visible"
                  >
                    {Array.from({ length: 3 }).map((___, subR) =>
                      Array.from({ length: 3 }).map((____, subC) =>
                        renderBoardCell(boxR * 3 + subR, boxC * 3 + subC)
                      )
                    )}
                  </div>
                ))
              )
            : SOLUTION_GRID.map((row, r) => row.map((_, c) => renderBoardCell(r, c)))}
        </div>

        {/* Fixed-Height Caption & Mini Control Zone (zero layout jump across slides) */}
        <div className="min-h-[118px] w-full max-w-[340px] mt-3 flex flex-col items-center justify-start gap-2.5 text-center">
          {slideIndex === 0 && (
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition-all ${
                  slide0Focus === 0
                    ? darkMode
                      ? "bg-amber-400/30 text-amber-200 ring-1 ring-amber-300/70"
                      : "bg-amber-100 text-amber-900 ring-1 ring-amber-500/60"
                    : darkMode
                      ? "bg-amber-400/15 text-amber-300/80"
                      : "bg-amber-50 text-amber-800/80"
                }`}
              >
                {t("sudoku_htp_pill_row")}
              </span>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition-all ${
                  slide0Focus === 1
                    ? darkMode
                      ? "bg-rose-400/30 text-rose-200 ring-1 ring-rose-300/70"
                      : "bg-rose-100 text-rose-900 ring-1 ring-rose-500/60"
                    : darkMode
                      ? "bg-rose-400/15 text-rose-300/80"
                      : "bg-rose-50 text-rose-800/80"
                }`}
              >
                {t("sudoku_htp_pill_col")}
              </span>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold transition-all ${
                  slide0Focus === 2
                    ? darkMode
                      ? "bg-emerald-400/30 text-emerald-200 ring-1 ring-emerald-300/70"
                      : "bg-emerald-100 text-emerald-900 ring-1 ring-emerald-500/60"
                    : darkMode
                      ? "bg-emerald-400/15 text-emerald-300/80"
                      : "bg-emerald-50 text-emerald-800/80"
                }`}
              >
                {t("sudoku_htp_pill_box")}
              </span>
            </div>
          )}

          {slideIndex === 1 && (
            <div className="flex items-center justify-center gap-2">
              <div className="flex items-center gap-1.5">
                {SLIDE1_KEYPAD_VALUES.map((keyVal) => {
                  const isPressed = slide1PressedKey === keyVal;
                  const isBadPress = isPressed && slide1IsConflict;
                  const isGoodPress = isPressed && slide1IsCombo;
                  return (
                    <div
                      key={keyVal}
                      className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-all duration-150 ${
                        isBadPress
                          ? darkMode
                            ? "bg-rose-900/70 text-rose-200 ring-2 ring-rose-400 scale-95"
                            : "bg-rose-100 text-rose-700 ring-2 ring-rose-500 scale-95"
                          : isGoodPress
                            ? darkMode
                              ? "bg-emerald-700/70 text-emerald-100 ring-2 ring-emerald-400 scale-95"
                              : "bg-emerald-100 text-emerald-800 ring-2 ring-emerald-500 scale-95"
                            : darkMode
                              ? "bg-zinc-800 text-stone-200"
                              : "bg-white text-stone-800 shadow-xs ring-1 ring-stone-200"
                      }`}
                    >
                      {renderMiniKeyFace(keyVal)}
                    </div>
                  );
                })}
              </div>

              {slide1IsCombo && (
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-xs animate-pulse ${
                    darkMode
                      ? "bg-emerald-500/25 text-emerald-300 ring-1 ring-emerald-400/50"
                      : "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-400"
                  }`}
                >
                  {t("sudoku_htp_combo_badge")}
                </span>
              )}
            </div>
          )}

          {slideIndex === 2 && (
            <div className="flex items-center justify-center gap-2">
              <div
                className={`px-2.5 h-9 sm:h-10 rounded-xl inline-flex items-center gap-1.5 text-xs font-extrabold transition-all duration-200 ${
                  slide2NotesOn
                    ? darkMode
                      ? "bg-[#0e8365] text-white ring-2 ring-emerald-400/70 shadow-sm"
                      : "bg-[#059669] text-white ring-2 ring-emerald-400 shadow-sm"
                    : darkMode
                      ? "bg-zinc-800 text-stone-400"
                      : "bg-stone-200/80 text-stone-600"
                }`}
              >
                <Pencil className="w-3.5 h-3.5 shrink-0" />
                <span>{t("sudoku_htp_notes_label")}</span>
              </div>

              <div className="flex items-center gap-1.5">
                {SLIDE2_NOTE_KEYS.map((candVal) => {
                  const isActivePress = slide2PressedKey === candVal;
                  const isAdded = slide2VisibleNotes.includes(candVal);
                  return (
                    <div
                      key={candVal}
                      className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center transition-all duration-150 ${
                        isActivePress
                          ? darkMode
                            ? "bg-sky-800/70 text-sky-100 ring-2 ring-sky-400 scale-95"
                            : "bg-sky-100 text-sky-800 ring-2 ring-sky-500 scale-95"
                          : isAdded
                            ? darkMode
                              ? "bg-sky-900/40 text-sky-200 ring-1 ring-sky-500/40"
                              : "bg-sky-50 text-sky-800 ring-1 ring-sky-300"
                            : darkMode
                              ? "bg-zinc-800 text-stone-300"
                              : "bg-white text-stone-800 shadow-xs ring-1 ring-stone-200"
                      }`}
                    >
                      {renderMiniKeyFace(candVal)}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <p
            key={`${activeVariant}-${slideIndex}`}
            className={`font-sans text-xs sm:text-[13px] font-semibold leading-snug m-0 px-1 ${
              darkMode ? "text-stone-300" : "text-stone-700"
            }`}
          >
            {activeCaptionText}
          </p>
        </div>
      </div>

      {/* 4. Bottom Navigation Dock */}
      <div className="shrink-0 px-5 pt-2 pb-1 sm:pb-4 flex items-center justify-between">
        <button
          id="sudoku-rules-prev-btn"
          type="button"
          aria-label={t("back")}
          onClick={() => {
            if (slideIndex > 0) goToSlide((slideIndex - 1) as 0 | 1 | 2);
          }}
          className={`w-10 h-10 rounded-full border-none flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
            slideIndex === 0
              ? "opacity-0 pointer-events-none"
              : darkMode
                ? "bg-zinc-800 text-stone-200 hover:bg-zinc-700"
                : "bg-stone-200/85 text-stone-800 hover:bg-stone-300/85"
          }`}
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        {/* Progress Dots */}
        <div className="flex items-center gap-2" role="group" aria-label="Guide Slides">
          {[0, 1, 2].map((idx) => {
            const isActiveDot = slideIndex === idx;
            return (
              <button
                key={idx}
                type="button"
                aria-label={`Slide ${idx + 1}`}
                aria-pressed={isActiveDot}
                onClick={() => goToSlide(idx as 0 | 1 | 2)}
                className={`h-2 rounded-full border-none cursor-pointer transition-all duration-200 ${
                  isActiveDot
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

        {slideIndex < 2 ? (
          <button
            id="sudoku-rules-next-btn"
            type="button"
            aria-label="Next"
            onClick={() => goToSlide((slideIndex + 1) as 0 | 1 | 2)}
            className={`w-10 h-10 rounded-full border-none flex items-center justify-center cursor-pointer transition-all active:scale-95 ${
              darkMode
                ? "bg-[#0e8365] hover:bg-[#10b981] text-white shadow-md"
                : "bg-[#059669] hover:bg-[#047857] text-white shadow-md"
            }`}
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            id="sudoku-rules-got-it-btn"
            type="button"
            onClick={handleClose}
            className={`px-4 h-10 rounded-full border-none inline-flex items-center gap-1.5 font-sans font-black text-xs tracking-wide cursor-pointer transition-all active:scale-95 ${
              darkMode
                ? "bg-[#0e8365] hover:bg-[#10b981] text-white shadow-[0_6px_18px_rgba(16,185,129,0.28)]"
                : "bg-[#059669] hover:bg-[#047857] text-white shadow-[0_6px_18px_rgba(5,150,105,0.24)]"
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
            <span>{t("sudoku_htp_got_it")}</span>
          </button>
        )}
      </div>
    </MoModal>
  );
};
