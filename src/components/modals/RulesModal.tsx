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

// Exact canonical solved 9x9 grid centered on (4, 4) = 5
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

// Sparse realistic clues for Slide 2 (11 clues excluding 2, 5, 7 from Row 4 / Col 4 / Center Box)
const SLIDE2_SPARSE_CLUES = new Set<string>([
  "1,4",
  "3,4",
  "3,5",
  "4,0",
  "4,2",
  "4,3",
  "4,5",
  "4,8",
  "5,3",
  "5,5",
  "6,4",
]);

const ALL_KEYPAD_VALUES: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
const SLIDE2_NOTE_KEYS: readonly number[] = [2, 5, 7];

const SLIDE0_UNIT_MS = 2700;
const SLIDE0_TOTAL_MS = SLIDE0_UNIT_MS * 3;
const SLIDE1_CYCLE_MS = 3600;
const SLIDE2_CYCLE_MS = 3500;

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
  const [slide0StartUnit, setSlide0StartUnit] = useState<0 | 1 | 2>(0);
  const [slide0Ms, setSlide0Ms] = useState<number>(() =>
    prefersReducedMotionMedia() ? 2000 : 0
  );
  const [slide1Ms, setSlide1Ms] = useState<number>(() =>
    prefersReducedMotionMedia() ? 2400 : 0
  );
  const [slide2Ms, setSlide2Ms] = useState<number>(() =>
    prefersReducedMotionMedia() ? 3000 : 0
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
    setSlide0StartUnit(0);
    setSlide0Ms(prefersReducedMotionMedia() ? 2000 : 0);
    setSlide1Ms(prefersReducedMotionMedia() ? 2400 : 0);
    setSlide2Ms(prefersReducedMotionMedia() ? 3000 : 0);
    setCycleEpoch((k) => k + 1);
    setIsLangDropdownOpen(false);
  }, [isOpen, variant]);

  // Slide 0: Active missing-cell fill loop across Row -> Column -> 3x3 Box (2700ms each)
  useEffect(() => {
    if (!isOpen || slideIndex !== 0) return;
    if (reducedMotion) {
      setSlide0Ms(slide0StartUnit * SLIDE0_UNIT_MS + 2000);
      return;
    }
    if (!isPageVisible) return;
    const offsetMs = slide0StartUnit * SLIDE0_UNIT_MS;
    setSlide0Ms(offsetMs);
    const startAt = performance.now();
    const id = window.setInterval(() => {
      const elapsed = (offsetMs + (performance.now() - startAt)) % SLIDE0_TOTAL_MS;
      setSlide0Ms(elapsed);
    }, 60);
    return () => window.clearInterval(id);
  }, [isOpen, slideIndex, slide0StartUnit, isPageVisible, reducedMotion, cycleEpoch, activeVariant]);

  // Slide 1: No Repeats + Triple Combo loop (3600ms cycle)
  useEffect(() => {
    if (!isOpen || slideIndex !== 1) return;
    if (reducedMotion) {
      setSlide1Ms(2400);
      return;
    }
    if (!isPageVisible) return;
    setSlide1Ms(0);
    const startAt = performance.now();
    const id = window.setInterval(() => {
      const elapsed = (performance.now() - startAt) % SLIDE1_CYCLE_MS;
      setSlide1Ms(elapsed);
    }, 60);
    return () => window.clearInterval(id);
  }, [isOpen, slideIndex, isPageVisible, reducedMotion, cycleEpoch, activeVariant]);

  // Slide 2: Notes Mode loop (3500ms cycle)
  useEffect(() => {
    if (!isOpen || slideIndex !== 2) return;
    if (reducedMotion) {
      setSlide2Ms(3000);
      return;
    }
    if (!isPageVisible) return;
    setSlide2Ms(0);
    const startAt = performance.now();
    const id = window.setInterval(() => {
      const elapsed = (performance.now() - startAt) % SLIDE2_CYCLE_MS;
      setSlide2Ms(elapsed);
    }, 60);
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

  // Slide 0 derived sub-beat (0=Row, 1=Column, 2=3x3 Box)
  const slide0Unit = (Math.floor(slide0Ms / SLIDE0_UNIT_MS) % 3) as 0 | 1 | 2;
  const slide0SubMs = slide0Ms % SLIDE0_UNIT_MS;
  const slide0KeyPressed = slideIndex === 0 && slide0SubMs >= 750 && slide0SubMs < 1250;
  const slide0UnitSolved = slideIndex === 0 && slide0SubMs >= 1250;

  // Slide 1 derived phase state (0..700 select -> 700..1700 red 8 conflict -> 1700..3600 blue 5 combo)
  const slide1IsConflict = slideIndex === 1 && slide1Ms >= 700 && slide1Ms < 1700;
  const slide1IsCombo = slideIndex === 1 && slide1Ms >= 1700;

  // Slide 2 derived Notes phase state
  const slide2NotesOn = slideIndex === 2 && slide2Ms >= 350;
  const slide2NotesTapping = slideIndex === 2 && slide2Ms >= 350 && slide2Ms < 700;
  const slide2VisibleNotes: readonly number[] =
    slideIndex === 2
      ? SLIDE2_NOTE_KEYS.filter((_, idx) => slide2Ms >= 750 + idx * 650)
      : [];
  const slide2PressedKey =
    slideIndex === 2
      ? SLIDE2_NOTE_KEYS.find(
        (_, idx) => slide2Ms >= 750 + idx * 650 && slide2Ms < 750 + (idx + 1) * 650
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
    const inRow4 = r === 4;
    const inCol4 = c === 4;

    // Determine whether this cell belongs to the active teaching zone (all others stay empty)
    let isFocalCell = false;
    if (slideIndex === 0) {
      isFocalCell =
        slide0Unit === 0 ? inRow4 : slide0Unit === 1 ? inCol4 : inCenterBox;
    } else if (slideIndex === 1) {
      isFocalCell = inRow4 || inCol4 || inCenterBox;
    } else {
      isFocalCell = isTarget || SLIDE2_SPARSE_CLUES.has(`${r},${c}`);
    }

    // Resolve value & fixed-clue vs user-placed ink
    let cellValue = 0;
    let isOriginalClue = true;

    if (isTarget) {
      isOriginalClue = false;
      if (slideIndex === 0 && slide0UnitSolved) {
        cellValue = 5;
      } else if (slideIndex === 1) {
        cellValue = slide1IsConflict ? 8 : slide1IsCombo ? 5 : 0;
      }
    } else if (isFocalCell) {
      cellValue = solvedVal;
      isOriginalClue = true;
    }

    const isConflictCell =
      slideIndex === 1 && slide1IsConflict && (isTarget || (r === 4 && c === 3));

    const isUnitSolvedSweep =
      (slideIndex === 0 && slide0UnitSolved && isFocalCell) ||
      (slideIndex === 1 && slide1IsCombo && isFocalCell);

    const sweepDelayMs = isUnitSolvedSweep
      ? slideIndex === 0
        ? slide0Unit === 0
          ? `${c * 38}ms`
          : slide0Unit === 1
            ? `${r * 38}ms`
            : `${Math.round(Math.hypot(r - 4, c - 4) * 55)}ms`
        : `${Math.round(Math.hypot(r - 4, c - 4) * 45)}ms`
      : "0ms";

    const isTargetSelected =
      isTarget &&
      ((slideIndex === 0 && !slide0UnitSolved) ||
        (slideIndex === 1 && !slide1IsConflict && !slide1IsCombo) ||
        slideIndex === 2);

    const isCrosshair =
      !isTarget &&
      !isUnitSolvedSweep &&
      !isConflictCell &&
      ((slideIndex === 0 && isFocalCell) ||
        (slideIndex === 1 && !slide1IsConflict && isFocalCell) ||
        (slideIndex === 2 && (inRow4 || inCol4 || inCenterBox)));

    const isEmptyBackgroundCell = !isFocalCell && !isCrosshair;

    // Slide 2 mini candidate sub-grid inside target (4, 4)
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
                  <svg
                    viewBox="0 0 100 100"
                    className="w-[7.5px] h-[7.5px] sm:w-[8.5px] sm:h-[8.5px]"
                    aria-hidden="true"
                  >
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
                    className="w-[7px] h-[7px] sm:w-[7.5px] sm:h-[7.5px] rounded-full border"
                    style={{ backgroundColor: swatch.fill, borderColor: swatch.border }}
                  />
                )}
              </div>
            );
          }
          return (
            <div key={idx} className="w-full h-full flex items-center justify-center">
              <span
                className="font-sans font-bold text-[9.5px] sm:text-[10.5px] leading-none"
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
      } else if (isUnitSolvedSweep) {
        cellBgStyle = {
          backgroundColor: darkMode ? "rgba(16,185,129,0.28)" : "rgba(16,185,129,0.20)",
          boxShadow: `${colorTrayTheme.slotEvenShadow}, inset 0 0 0 1.5px rgba(16,185,129,0.60)`,
          transitionDelay: sweepDelayMs,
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
          className={`relative aspect-square rounded-[4px] sm:rounded-[5px] flex items-center justify-center p-[1px] select-none transition-all duration-200 ${isEmptyBackgroundCell ? "opacity-45" : "opacity-100"
            }`}
        >
          {cellValue > 0 &&
            (activeVariant === "color" ? (
              <div className="w-[84%] h-[84%] flex items-center justify-center">
                <ColorSudokuTile
                  value={cellValue}
                  darkMode={darkMode}
                  isOriginalClue={isOriginalClue}
                  isPrimarySelected={isTarget && isUnitSolvedSweep}
                  isColorHighlighted={isTarget && isUnitSolvedSweep}
                  isMistake={isConflictCell}
                  isConflict={isConflictCell}
                  sizeVariant="board"
                />
              </div>
            ) : (
              <span
                className={
                  isConflictCell
                    ? darkMode
                      ? "text-rose-300 handwriting font-black text-[23px] sm:text-[25px] leading-none"
                      : "text-rose-700 handwriting font-black text-[23px] sm:text-[25px] leading-none"
                    : isOriginalClue
                      ? "font-sans font-extrabold text-[19px] sm:text-[21px] leading-none"
                      : darkMode
                        ? "text-[#38bdf8] handwriting font-bold text-[24px] sm:text-[26px] leading-none"
                        : "text-[#2B6CB0] handwriting font-bold text-[24px] sm:text-[26px] leading-none"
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

    // Classic 9x9 cell matching authentic SudokuBoard.tsx visual DNA
    let borderClasses = "";
    if (c === 2 || c === 5) borderClasses += ` border-r-[2px] ${classicHeavyBorderR}`;
    else if (c < 8) borderClasses += ` border-r ${classicLightBorderR}`;
    if (r === 2 || r === 5) borderClasses += ` border-b-[2px] ${classicHeavyBorderB}`;
    else if (r < 8) borderClasses += ` border-b ${classicLightBorderB}`;

    let classicStyle: React.CSSProperties = {};
    if (isConflictCell) {
      classicStyle = { backgroundColor: darkMode ? "#881337" : "#fee2e2" };
    } else if (isUnitSolvedSweep) {
      classicStyle = {
        backgroundColor: darkMode ? "rgba(16,185,129,0.32)" : "rgba(16,185,129,0.22)",
        transitionDelay: sweepDelayMs,
      };
    } else if (isTargetSelected) {
      classicStyle = {
        backgroundColor: darkMode ? diffTheme.activeCell.dark : diffTheme.activeCell.light,
      };
    } else if (isCrosshair) {
      classicStyle = {
        backgroundColor: darkMode ? diffTheme.crosshair.dark : "#FFFFFF",
      };
    }

    return (
      <div
        key={`classic-${r}-${c}`}
        style={classicStyle}
        className={`relative aspect-square flex items-center justify-center select-none transition-colors duration-200 ${borderClasses} ${isEmptyBackgroundCell
          ? darkMode
            ? "bg-white/[0.02]"
            : "bg-black/[0.025]"
          : ""
          } ${isTargetSelected
            ? darkMode
              ? "ring-2 ring-inset ring-emerald-400/75"
              : "ring-2 ring-inset ring-emerald-600/75"
            : ""
          }`}
      >
        {cellValue > 0 && (
          <span
            className={
              isConflictCell
                ? darkMode
                  ? "text-rose-300 handwriting font-black text-[25px] sm:text-[27px] leading-none"
                  : "text-rose-700 handwriting font-black text-[25px] sm:text-[27px] leading-none"
                : isOriginalClue
                  ? darkMode
                    ? "text-[#F8FAFC] font-sans font-semibold text-[20px] sm:text-[22px] leading-none"
                    : "text-stone-900 font-sans font-semibold text-[20px] sm:text-[22px] leading-none"
                  : darkMode
                    ? "text-[#38bdf8] handwriting font-bold text-[25px] sm:text-[27px] leading-none"
                    : "text-[#2B6CB0] handwriting font-bold text-[25px] sm:text-[27px] leading-none"
            }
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
        <div className="w-[74%] h-[74%] flex items-center justify-center">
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
        <span className="font-sans font-bold text-[15px] sm:text-[16px] leading-none">
          {digitToAbcLetter(val)}
        </span>
      );
    }
    return (
      <span className="font-sans font-bold text-[15px] sm:text-[16px] leading-none">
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
      panelClassName="fixed! inset-0! sm:relative! sm:inset-auto! h-[100dvh]! sm:h-auto! max-h-[100dvh]! sm:max-h-[92dvh]! rounded-none! sm:rounded-3xl! pt-[max(8px,env(safe-area-inset-top))] sm:pt-0 pb-[max(14px,env(safe-area-inset-bottom))] sm:pb-0"
      surfaceClassName={`flex flex-col justify-between shadow-2xl border-none ${darkMode ? "bg-[#121318] text-stone-100" : "bg-[#FDFBF7] text-stone-900"
        }`}
    >
      {/* 1. Top Utility Bar */}
      <div className="shrink-0 px-4 py-1.5 flex items-center justify-between gap-2">
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              playClickSound();
              setIsLangDropdownOpen((prev) => !prev);
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold transition-all border-none outline-none cursor-pointer active:scale-95 ${darkMode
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
                className={`absolute top-full left-0 mt-1.5 z-30 w-48 rounded-xl shadow-2xl py-1.5 border-none overflow-hidden backdrop-blur-md ${darkMode ? "bg-zinc-900/95 text-stone-200" : "bg-white/95 text-stone-800"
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

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleAudio}
            title={isPlaying ? "Stop Narration" : "Listen to Rules"}
            aria-label={isPlaying ? "Stop Narration" : "Listen to Rules"}
            className={`w-8 h-8 rounded-full border-none cursor-pointer transition-all active:scale-95 flex items-center justify-center ${isPlaying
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
            className={`px-3 py-1.5 rounded-full border-none cursor-pointer font-sans text-xs font-bold transition-colors active:scale-95 ${darkMode
              ? "bg-zinc-800 text-stone-300 hover:bg-zinc-700"
              : "bg-stone-200/80 text-stone-700 hover:bg-stone-300/80"
              }`}
          >
            {t("sudoku_htp_skip")}
          </button>
        </div>
      </div>

      {/* 2. Variant Switcher */}
      <div className="shrink-0 px-4 pb-1.5 flex justify-center">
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

      {/* 3. Swipeable Center Stage (9x9 Board + Aligned Full 9-Key Strip + Dedicated Pill Slot) */}
      <div
        className="flex-1 min-h-0 flex flex-col items-center justify-center px-3 py-1 select-none"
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
        {/* 9x9 Teaching Board */}
        <div
          className={
            isMoldedDemo
              ? "w-[min(88vw,340px,43dvh)] aspect-square grid grid-cols-3 grid-rows-3 gap-[3px] p-1 rounded-[16px] border box-border transition-colors duration-200"
              : `w-[min(88vw,340px,43dvh)] aspect-square grid grid-cols-9 p-0 rounded-xl overflow-hidden border-[2px] box-border transition-colors duration-200 ${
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

        {/* Full Authentic 9-Key Row (1–9 / 9 Shapes / A–I) Aligned 1-to-1 with Board */}
        <div className="w-[min(88vw,340px,43dvh)] grid grid-cols-9 gap-1 sm:gap-1.5 mt-3.5">
          {ALL_KEYPAD_VALUES.map((keyVal) => {
            const baseKeyCls = darkMode
              ? "bg-zinc-800 text-stone-200 border border-zinc-700"
              : "bg-white text-stone-800 shadow-xs border border-stone-200";

            let keyStateCls = baseKeyCls;
            if (slideIndex === 0) {
              const isMissingPiece = keyVal === 5;
              if (isMissingPiece) {
                keyStateCls = darkMode
                  ? `bg-emerald-800/80 text-emerald-100 ring-2 ring-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.3)] ${
                      slide0KeyPressed ? "scale-95" : "scale-105"
                    }`
                  : `bg-emerald-100 text-emerald-900 ring-2 ring-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.28)] ${
                      slide0KeyPressed ? "scale-95" : "scale-105"
                    }`;
              } else {
                keyStateCls = `${baseKeyCls} opacity-40`;
              }
            } else if (slideIndex === 1) {
              if (slide1IsConflict && keyVal === 8) {
                keyStateCls = darkMode
                  ? "bg-rose-900/75 text-rose-200 ring-2 ring-rose-400 shadow-sm scale-105"
                  : "bg-rose-100 text-rose-700 ring-2 ring-rose-500 shadow-sm scale-105";
              } else if (slide1IsCombo && keyVal === 5) {
                keyStateCls = darkMode
                  ? "bg-emerald-700/80 text-emerald-100 ring-2 ring-emerald-400 shadow-sm scale-105"
                  : "bg-emerald-100 text-emerald-800 ring-2 ring-emerald-500 shadow-sm scale-105";
              }
            } else {
              const isActiveCandPress = slide2PressedKey === keyVal;
              const isAddedCand = slide2VisibleNotes.includes(keyVal);
              if (isActiveCandPress) {
                keyStateCls = darkMode
                  ? "bg-sky-800/85 text-sky-100 ring-2 ring-sky-400 shadow-sm scale-105"
                  : "bg-sky-100 text-sky-800 ring-2 ring-sky-500 shadow-sm scale-105";
              } else if (isAddedCand) {
                keyStateCls = darkMode
                  ? "bg-sky-900/45 text-sky-200 border border-sky-500/50 ring-1 ring-sky-400/40"
                  : "bg-sky-50 text-sky-800 border border-sky-300 ring-1 ring-sky-400/50";
              }
            }

            return (
              <div
                key={keyVal}
                className={`aspect-square rounded-lg flex items-center justify-center transition-all duration-150 select-none ${keyStateCls}`}
              >
                {renderMiniKeyFace(keyVal)}
              </div>
            );
          })}
        </div>

        {/* Dedicated Centered Status / Pill Slot (Zero Vertical Shift Across Slides & Phases) */}
        <div className="w-[min(88vw,340px,43dvh)] min-h-[30px] mt-2.5 flex items-center justify-center gap-2">
          {slideIndex === 0 ? (
            [
              { id: 0 as const, label: t("sudoku_htp_pill_row") },
              { id: 1 as const, label: t("sudoku_htp_pill_col") },
              { id: 2 as const, label: t("sudoku_htp_pill_box") },
            ].map((pill) => {
              const isUnitActive = slide0Unit === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => {
                    playClickSound();
                    setSlide0StartUnit(pill.id);
                    setCycleEpoch((k) => k + 1);
                  }}
                  className={`px-3 py-1 rounded-full text-[11px] font-extrabold border-none cursor-pointer transition-all active:scale-95 ${
                    isUnitActive
                      ? darkMode
                        ? "bg-emerald-600/35 text-emerald-200 ring-1 ring-emerald-400/70"
                        : "bg-emerald-100 text-emerald-900 ring-1 ring-emerald-500/60"
                      : darkMode
                        ? "bg-zinc-800/80 text-zinc-400 hover:text-zinc-200"
                        : "bg-stone-200/75 text-stone-600 hover:text-stone-900"
                  }`}
                >
                  {pill.label}
                </button>
              );
            })
          ) : slideIndex === 1 ? (
            slide1IsConflict ? (
              <span
                aria-hidden="true"
                className={`inline-flex items-center justify-center px-3 h-[26px] rounded-full shadow-xs transition-all duration-150 ${
                  darkMode
                    ? "bg-rose-900/75 text-rose-200 ring-1 ring-rose-400/70"
                    : "bg-rose-100 text-rose-700 ring-1 ring-rose-400/70"
                }`}
              >
                <X className="w-3.5 h-3.5 stroke-[3]" />
              </span>
            ) : slide1IsCombo ? (
              <span
                className={`inline-flex items-center px-3.5 h-[26px] rounded-full text-[11px] font-black uppercase tracking-wider shadow-sm transition-all duration-150 ${
                  darkMode
                    ? "bg-emerald-600 text-white ring-1 ring-emerald-300/60"
                    : "bg-emerald-600 text-white ring-1 ring-emerald-300"
                }`}
              >
                {t("sudoku_htp_combo_badge")}
              </span>
            ) : (
              <span aria-hidden="true" className="h-[26px]" />
            )
          ) : (
            <div
              className={`px-3.5 h-[28px] rounded-full inline-flex items-center gap-1.5 text-[11.5px] font-extrabold transition-all duration-150 ${
                slide2NotesOn
                  ? `bg-emerald-600 text-white border border-emerald-500 shadow-sm ${
                      slide2NotesTapping ? "scale-95 ring-2 ring-emerald-300" : ""
                    }`
                  : darkMode
                    ? "bg-zinc-800 text-zinc-200 border border-zinc-700"
                    : "bg-stone-100 text-stone-700 border border-stone-300"
              }`}
            >
              <Pencil className="w-3.5 h-3.5 shrink-0" />
              <span>{t("sudoku_htp_notes_label")}</span>
            </div>
          )}
        </div>

        {/* Variant-Aware Concise Caption */}
        <div className="w-[min(88vw,340px,43dvh)] mt-2 min-h-[40px] flex items-center justify-center text-center">
          <p
            key={`${activeVariant}-${slideIndex}`}
            className={`font-sans text-xs sm:text-[13px] font-semibold leading-snug m-0 px-1 ${darkMode ? "text-stone-300" : "text-stone-700"
              }`}
          >
            {activeCaptionText}
          </p>
        </div>
      </div>

      {/* 4. Bottom Navigation Dock */}
      <div className="shrink-0 px-5 pt-1.5 pb-1 sm:pb-3.5 flex items-center justify-between">
        <button
          id="sudoku-rules-prev-btn"
          type="button"
          aria-label={t("back")}
          onClick={() => {
            if (slideIndex > 0) goToSlide((slideIndex - 1) as 0 | 1 | 2);
          }}
          className={`w-10 h-10 rounded-full border-none flex items-center justify-center transition-all cursor-pointer active:scale-95 ${slideIndex === 0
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
                className={`h-2 rounded-full border-none cursor-pointer transition-all duration-200 ${isActiveDot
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
            className={`w-10 h-10 rounded-full border-none flex items-center justify-center cursor-pointer transition-all active:scale-95 ${darkMode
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
            className={`px-4 h-10 rounded-full border-none inline-flex items-center gap-1.5 font-sans font-black text-xs tracking-wide cursor-pointer transition-all active:scale-95 ${darkMode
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
