import React, { useEffect, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { ChevronRight, Eye, Gamepad2, Layers, Sparkles, Users, Zap } from "lucide-react";
import { MO_LOGIC_WEB_GAMES } from "../../utils/moLogicWebGames";
import type { CompliancePageType } from "../../components/legal/ComplianceScreen";

export interface MemorySyncWebGuideProps {
  isDark: boolean;
  onNavigateHome?: () => void;
  onNavigateLegal?: (page: CompliancePageType) => void;
  onNavigateWebPath?: (path: string) => void;
  onScrollToTop?: () => void;
}

const MEMORY_FAQ_ITEMS: ReadonlyArray<{ q: string; a: string }> = [
  {
    q: "What are the three game modes in Memory Sync?",
    a: "Memory Sync includes Classic (flip matching geometric vector icon pairs across 4×4, 4×5, or 6×4 grids), Smart Pair (connect a symbol tile to its translated word card across 9 languages), and Flash Match (memorize card positions across three escalating waves and recall pairs sequentially or against the clock).",
  },
  {
    q: "How do Smart Pairs and Card Packs work?",
    a: "Smart Pair links each clean vector icon with its matching localized label card and accent bar. You can play with a single themed deck—such as Nature, Animals, Food, Space, Flags, or Everyday—or mix multiple packs together in any board size.",
  },
  {
    q: "How do Flash Match Peek and Waves stay fair in multiplayer?",
    a: "In solo play you can trigger an optional Quick Peek before or during a wave, while multiplayer rooms default to fair No Peek rules unless the room host toggles Peek on. Both players receive the exact same seeded deck and card order so scores reflect pure recall speed and accuracy.",
  },
  {
    q: "Can I compete on a shared Daily Seed or private Room Code?",
    a: "Yes. Every player gets the same deterministic Daily Seed in Smart 4×4 mode once per calendar day, and you can also create a 6-digit Room Code (with optional PIN lock) so friends can race asynchronously or live from any browser or Android device.",
  },
  {
    q: "Are my Memory Sync records kept separate from Sudoku Sync and Block Sync?",
    a: "Yes. Memory Sync saves its own local drawer and cloud sync statistics independently while sharing your unified Mo Logic profile, Friends list, Recent Players, and 6-digit multiplayer invite flow.",
  },
];

const MEMORY_FAQ_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: MEMORY_FAQ_ITEMS.map((item) => ({
    "@type": "Question",
    name: item.q,
    acceptedAnswer: {
      "@type": "Answer",
      text: item.a,
    },
  })),
};

const MEMORY_FAQ_SCRIPT_ID = "memory-sync-faq-jsonld";

export const MemorySyncWebGuide: React.FC<MemorySyncWebGuideProps> = ({
  isDark,
  onNavigateHome,
  onNavigateLegal,
  onNavigateWebPath,
  onScrollToTop,
}) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    if (Capacitor.isNativePlatform() || typeof document === "undefined") return;
    let scriptEl = document.getElementById(MEMORY_FAQ_SCRIPT_ID) as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement("script");
      scriptEl.id = MEMORY_FAQ_SCRIPT_ID;
      scriptEl.type = "application/ld+json";
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify(MEMORY_FAQ_JSON_LD);

    return () => {
      const existing = document.getElementById(MEMORY_FAQ_SCRIPT_ID);
      if (existing && existing.parentNode) {
        existing.parentNode.removeChild(existing);
      }
    };
  }, []);

  if (Capacitor.isNativePlatform()) {
    return null;
  }

  const otherGames = MO_LOGIC_WEB_GAMES.filter((game) => game.id !== "memory");

  const cardSurface = isDark
    ? "bg-[#1B1728]/92 text-slate-100 shadow-[0_8px_28px_rgba(0,0,0,0.34)]"
    : "bg-white/92 text-[#241B35] shadow-[0_8px_28px_rgba(91,53,213,0.06)]";

  const mutedText = isDark ? "text-slate-300" : "text-[#4D4265]";

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    handler?: () => void
  ) => {
    if (!handler) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    handler();
  };

  return (
    <section
      id="memory-sync-web-editorial-guide"
      aria-label="Memory Sync Strategy Guide and FAQs"
      className={`w-full border-t transition-colors duration-300 ${
        isDark
          ? "bg-[#13111C] text-slate-100 border-violet-900/40"
          : "bg-[#F3EFFC] text-[#241B35] border-[#E4DCF7]"
      }`}
    >
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 flex flex-col gap-8 select-text">
        {/* Intro Card */}
        <article className={`p-6 sm:p-8 rounded-3xl border-0 ${cardSurface}`}>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                isDark ? "bg-violet-500/20 text-violet-200" : "bg-[#EDE9FE] text-[#5B21B6]"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              Mo Logic Studio Guide
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold ${
                isDark ? "bg-zinc-800 text-slate-300" : "bg-[#F7F5FC] text-[#5B4E78]"
              }`}
            >
              Classic · Smart Pair · Flash Match
            </span>
          </div>

          <h1 className="text-xl sm:text-3xl font-black tracking-tight leading-tight mb-3">
            Memory Sync — Focused Pattern Recall, Bilingual Word Pairs &amp; Multiplayer Races
          </h1>
          <p className={`text-sm leading-relaxed mb-5 ${mutedText}`}>
            Memory Sync by Mo Logic reimagines concentration card play around crisp Silk-Porcelain and Lavender-Violet tactile tiles, calibrated audio cues, and deterministic room seeds. Whether you prefer calm Classic pair flipping across 4×4, 4×5, or 6×4 layouts, verbal-visual matching in Smart Pair mode, or structured three-wave recall inside Flash Match, every match rewards observation, rhythm, and clean sweep accuracy.
          </p>

          {onScrollToTop && (
            <button
              type="button"
              onClick={onScrollToTop}
              className={`px-6 py-3 rounded-2xl border-0 font-bold text-xs sm:text-sm uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer transition-all active:scale-[0.98] ${
                isDark
                  ? "bg-[#7C3AED] hover:bg-[#8B5CF6] text-white shadow-[0_6px_18px_rgba(124,58,237,0.3)]"
                  : "bg-[#6D28D9] hover:bg-[#5B21B6] text-white shadow-[0_6px_18px_rgba(109,40,217,0.22)]"
              }`}
            >
              <span>Back to Memory Sync Deck</span>
            </button>
          )}
        </article>

        {/* Three Mode & Strategy Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Pillar 1 */}
          <article className={`p-6 rounded-3xl border-0 flex flex-col gap-3 ${cardSurface}`}>
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                isDark ? "bg-violet-500/20 text-violet-300" : "bg-[#EDE9FE] text-[#6D28D9]"
              }`}
            >
              <Layers className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-black tracking-tight">
              1. Classic 4×4, 4×5 &amp; 6×4 Grids
            </h2>
            <p className={`text-xs sm:text-sm leading-relaxed ${mutedText}`}>
              Begin Classic boards by scanning rows clockwise from top-left corners so unflipped tiles never blur together. A 4×4 layout (8 pairs) encourages tight short-term tracking, while 4×5 (10 pairs) and 6×4 (12 pairs) reward grouping symbols by dominant silhouette and underline accent color before committing your second flip.
            </p>
          </article>

          {/* Pillar 2 */}
          <article className={`p-6 rounded-3xl border-0 flex flex-col gap-3 ${cardSurface}`}>
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                isDark ? "bg-sky-500/20 text-sky-300" : "bg-[#E0F2FE] text-[#0369A1]"
              }`}
            >
              <Zap className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-black tracking-tight">
              2. Smart Pairs &amp; Flash Match Recall
            </h2>
            <p className={`text-xs sm:text-sm leading-relaxed ${mutedText}`}>
              Smart Pair splits each match into a clean geometric icon and a translated word capsule across all 9 supported studio languages—turning spatial recall into active cross-coding. In Flash Match, memorize the board brief before tiles flip face down across three waves, anchoring two landmark pairs first, then pairing outer edges under the timer.
            </p>
          </article>

          {/* Pillar 3 */}
          <article className={`p-6 rounded-3xl border-0 flex flex-col gap-3 ${cardSurface}`}>
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                isDark ? "bg-emerald-500/20 text-emerald-300" : "bg-[#D1FAE5] text-[#065F46]"
              }`}
            >
              <Users className="w-5 h-5" />
            </div>
            <h2 className="text-base sm:text-lg font-black tracking-tight">
              3. Daily Seeds &amp; Asynchronous Rooms
            </h2>
            <p className={`text-xs sm:text-sm leading-relaxed ${mutedText}`}>
              Play the daily Smart 4×4 Seed once per day for global comparison, or host a private multiplayer room with a 6-digit Room Code and optional PIN. Hosts control grid size, card pack selection, and fair No Peek settings so friends can challenge each other live or asynchronously across web and Android with identical layouts.
            </p>
          </article>
        </div>

        {/* Fair Play & Strategy Checklist Strip */}
        <article className={`p-6 rounded-3xl border-0 flex flex-col sm:flex-row items-start sm:items-center gap-4 ${cardSurface}`}>
          <div
            className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
              isDark ? "bg-violet-500/20 text-violet-300" : "bg-[#EDE9FE] text-[#6D28D9]"
            }`}
          >
            <Eye className="w-5 h-5" />
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="text-sm sm:text-base font-black tracking-tight">
              Practical Recall Rhythm: Chain Streaks Without Guessing
            </h2>
            <p className={`text-xs sm:text-sm leading-relaxed ${mutedText}`}>
              Accuracy weighs heavily alongside completion speed. Whenever you reveal a new word or icon early, mentally link its pack theme (Nature, Animals, Food, Space, Flags, or Everyday) with its row coordinate before exploring unfamiliar corners—minimizing wasted flips and building high-accuracy streak bonuses across 9 languages.
            </p>
          </div>
        </article>

        {/* Cross-Game Hub */}
        {otherGames.length > 0 && (
          <section
            id="memory-more-games-hub"
            aria-label="More Games by Mo Logic"
            className={`p-6 rounded-3xl border-0 ${cardSurface}`}
          >
            <div className="flex items-center gap-2.5 mb-4">
              <Gamepad2
                className={`w-5 h-5 shrink-0 ${
                  isDark ? "text-violet-300" : "text-[#6D28D9]"
                }`}
              />
              <h2 className="text-base sm:text-lg font-black uppercase tracking-wide">
                More Games by Mo Logic
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {otherGames.map((game) => (
                <a
                  key={game.id}
                  href={game.path}
                  onClick={(e) =>
                    handleLinkClick(e, () =>
                      game.path === "/"
                        ? onNavigateHome?.()
                        : onNavigateWebPath?.(game.path)
                    )
                  }
                  className={`p-4 rounded-2xl border-0 no-underline flex flex-col justify-between gap-2 transition-all hover:-translate-y-0.5 ${
                    isDark
                      ? "bg-[#241E36] hover:bg-[#2B2440] text-slate-100"
                      : "bg-[#F7F5FC] hover:bg-[#EDE9FE] text-[#241B35]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-sm tracking-tight">{game.name}</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        isDark ? "bg-violet-500/20 text-violet-200" : "bg-white text-[#5B21B6]"
                      }`}
                    >
                      {game.badge}
                    </span>
                  </div>
                  <p className={`text-xs leading-relaxed ${mutedText}`}>{game.shortTagline}</p>
                </a>
              ))}
            </div>
          </section>
        )}

        {/* Frequently Asked Questions */}
        <section
          id="memory-web-faq-section"
          aria-label="Memory Sync Frequently Asked Questions"
          className={`p-6 sm:p-8 rounded-3xl border-0 ${cardSurface}`}
        >
          <div className="flex items-center gap-2.5 mb-4">
            <Sparkles
              className={`w-5 h-5 shrink-0 ${isDark ? "text-violet-300" : "text-[#6D28D9]"}`}
            />
            <h2 className="text-base sm:text-xl font-black uppercase tracking-tight">
              Memory Sync Frequently Asked Questions
            </h2>
          </div>

          <div className="flex flex-col divide-y divide-violet-200/50 dark:divide-violet-900/40">
            {MEMORY_FAQ_ITEMS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q} className="py-3 first:pt-1 last:pb-1">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full flex items-center justify-between gap-3 text-left font-bold text-xs sm:text-sm py-1.5 bg-transparent border-none cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 transition-transform duration-150 ${
                        isOpen ? "rotate-90" : "rotate-0"
                      }`}
                    />
                  </button>
                  <p
                    className={`mt-1.5 text-xs sm:text-sm leading-relaxed ${mutedText} ${
                      isOpen ? "block" : "sr-only"
                    }`}
                  >
                    {faq.a}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Cross-Game + Legal Footer */}
        <footer
          className={`w-full pt-6 border-t border-dashed flex flex-col items-center gap-3 text-center text-xs ${
            isDark
              ? "border-violet-900/50 text-slate-400"
              : "border-[#D9CEFA] text-[#5B4E78]"
          }`}
        >
          <nav
            aria-label="Mo Logic Games and Legal Links"
            className="flex flex-wrap justify-center gap-x-5 gap-y-2 font-semibold"
          >
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, onNavigateHome)}
              className="hover:underline text-violet-700 dark:text-violet-300"
            >
              Play Sudoku Sync
            </a>
            <a
              href="/blocks"
              onClick={(e) => handleLinkClick(e, () => onNavigateWebPath?.("/blocks"))}
              className="hover:underline text-violet-700 dark:text-violet-300"
            >
              Play Block Sync
            </a>
            <a
              href="/about"
              onClick={(e) => handleLinkClick(e, () => onNavigateLegal?.("about"))}
              className="hover:underline"
            >
              About Us
            </a>
            <a
              href="/contact"
              onClick={(e) => handleLinkClick(e, () => onNavigateLegal?.("contact"))}
              className="hover:underline"
            >
              Contact Us
            </a>
            <a
              href="/privacy"
              onClick={(e) => handleLinkClick(e, () => onNavigateLegal?.("privacy"))}
              className="hover:underline"
            >
              Privacy Policy
            </a>
            <a
              href="/terms"
              onClick={(e) => handleLinkClick(e, () => onNavigateLegal?.("terms"))}
              className="hover:underline"
            >
              Terms of Service
            </a>
          </nav>
          <span className="font-mono text-[11px] opacity-80">
            © 2026 Mo Logic · Sudoku Sync, Block Sync &amp; Memory Sync. All rights reserved.
          </span>
        </footer>
      </div>
    </section>
  );
};
