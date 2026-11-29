import React, { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import { useTranslation } from "../../i18n/useTranslation";
import {
  fetchMemoryDailySelfStanding,
  getCachedMemoryDailySelfStanding,
  type MemoryDailyLeaderboardEntry,
} from "./memoryDailyCloud";

export interface MemoryDailyLeaderboardProps {
  entries: MemoryDailyLeaderboardEntry[];
  loading?: boolean;
  darkMode: boolean;
  dateKey?: string;
  userEntry?: MemoryDailyLeaderboardEntry | null;
  userRank?: number | null;
}

function formatLeaderboardMMSS(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const MemoryDailyLeaderboard: React.FC<MemoryDailyLeaderboardProps> = ({
  entries,
  loading = false,
  darkMode,
  dateKey,
  userEntry: userEntryProp,
  userRank: userRankProp,
}) => {
  const { t } = useTranslation();
  const hasSelfInTop20 = entries.some((entry) => entry.isSelf);
  const [resolvedStanding, setResolvedStanding] = useState<{
    userEntry: MemoryDailyLeaderboardEntry | null;
    userRank: number | null;
  }>(() => {
    const cached = getCachedMemoryDailySelfStanding(dateKey);
    return {
      userEntry: cached?.userEntry ?? null,
      userRank: cached?.userRank ?? null,
    };
  });

  useEffect(() => {
    if (userEntryProp !== undefined || hasSelfInTop20) return;
    const cached = getCachedMemoryDailySelfStanding(dateKey);
    if (cached) {
      setResolvedStanding({
        userEntry: cached.userEntry,
        userRank: cached.userRank,
      });
      return;
    }
    if (!dateKey) return;
    let cancelled = false;
    void fetchMemoryDailySelfStanding(dateKey).then((standing) => {
      if (!cancelled) {
        setResolvedStanding({
          userEntry: standing.userEntry,
          userRank: standing.userRank,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [entries, dateKey, userEntryProp, hasSelfInTop20]);

  const effectiveUserEntry =
    userEntryProp !== undefined ? userEntryProp : resolvedStanding.userEntry;
  const effectiveUserRank =
    userRankProp !== undefined ? userRankProp : resolvedStanding.userRank;
  const showPinnedSelfFooter =
    !hasSelfInTop20 &&
    Boolean(effectiveUserEntry) &&
    typeof effectiveUserRank === "number" &&
    effectiveUserRank > 20;

  return (
    <div
      id="memory-daily-global-top20"
      className={`rounded-2xl border-0 p-3 flex flex-col gap-2 ${
        darkMode
          ? "bg-[#181523] text-slate-100 shadow-[0_4px_14px_rgba(0,0,0,0.28)]"
          : "bg-[#F7F5FC] text-[#241B35] shadow-[0_4px_14px_rgba(30,27,75,0.05)]"
      }`}
    >
      <div className="flex items-center justify-between gap-2 px-0.5">
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider ${
            darkMode ? "text-[#C4B5FD]" : "text-[#6D28D9]"
          }`}
        >
          <Trophy className="w-3.5 h-3.5 shrink-0" />
          {t("memory_global_top20")}
        </span>
        {loading ? (
          <span className="text-[10px] font-semibold opacity-65">{t("memory_syncing")}</span>
        ) : (
          entries.length > 0 && (
            <span className="text-[10px] font-semibold opacity-60 tabular-nums">
              {entries.length === 1
                ? t("memory_player_singular", { count: entries.length })
                : t("memory_players_count", { count: entries.length })}
            </span>
          )
        )}
      </div>

      {loading && entries.length === 0 ? (
        <div className="py-4 text-center text-xs opacity-65">
          {t("memory_loading_top20")}
        </div>
      ) : entries.length === 0 ? (
        <div className="py-3.5 px-2 text-center text-[11px] opacity-65 leading-relaxed">
          {t("memory_empty_top20")}
        </div>
      ) : (
        <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pr-0.5">
          {entries.map((entry, idx) => (
            <div
              key={`${entry.id}-${idx}`}
              className={`px-3 py-2 rounded-xl border-0 flex items-center justify-between gap-2 text-xs transition-colors ${
                entry.isSelf
                  ? darkMode
                    ? "bg-[#312654] text-[#EDE9FE]"
                    : "bg-[#EAE3FF] text-[#4C1D95]"
                  : darkMode
                    ? "bg-[#231E35] text-slate-200"
                    : "bg-white text-[#241B35]"
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className={`w-5 text-[11px] font-black tabular-nums shrink-0 ${
                    idx === 0
                      ? darkMode
                        ? "text-amber-300"
                        : "text-amber-600"
                      : idx <= 2
                        ? darkMode
                          ? "text-[#C4B5FD]"
                          : "text-[#7C3AED]"
                        : "opacity-60"
                  }`}
                >
                  #{idx + 1}
                </span>
                <span className="font-bold truncate">
                  {entry.name}
                  {entry.isSelf ? " (You)" : ""}
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-right tabular-nums">
                <span className="text-[10px] opacity-70 hidden xs:inline sm:inline">
                  {entry.moves}m · {formatLeaderboardMMSS(entry.elapsedSeconds)} · {entry.accuracyPct}%
                </span>
                <span className="text-[10px] opacity-70 sm:hidden">
                  {entry.moves}m·{entry.elapsedSeconds}s·{entry.accuracyPct}%
                </span>
                <span className="font-black text-xs min-w-[3.2rem]">
                  {entry.score.toLocaleString()}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showPinnedSelfFooter && effectiveUserEntry && (
        <div
          id="memory-daily-pinned-you"
          className={`pt-1.5 border-t ${
            darkMode ? "border-[#3B2F63]/70" : "border-[#DDD6FE]/70"
          }`}
        >
          <div
            className={`px-3 py-2 rounded-xl border-0 flex items-center justify-between gap-2 text-xs ${
              darkMode
                ? "bg-[#312654] text-[#EDE9FE]"
                : "bg-[#EAE3FF] text-[#4C1D95]"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`min-w-[1.6rem] text-[11px] font-black tabular-nums shrink-0 ${
                  darkMode ? "text-[#C4B5FD]" : "text-[#7C3AED]"
                }`}
              >
                #{effectiveUserRank}
              </span>
              <span className="font-bold truncate">
                {effectiveUserEntry.name} (You)
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0 text-right tabular-nums">
              <span className="text-[10px] opacity-75 hidden xs:inline sm:inline">
                {effectiveUserEntry.moves}m · {formatLeaderboardMMSS(effectiveUserEntry.elapsedSeconds)} · {effectiveUserEntry.accuracyPct}%
              </span>
              <span className="text-[10px] opacity-75 sm:hidden">
                {effectiveUserEntry.moves}m·{effectiveUserEntry.elapsedSeconds}s·{effectiveUserEntry.accuracyPct}%
              </span>
              <span className="font-black text-xs min-w-[3.2rem]">
                {effectiveUserEntry.score.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
