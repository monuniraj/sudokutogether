import React from "react";
import { Trophy } from "lucide-react";
import { useTranslation } from "../../i18n/useTranslation";
import type { MemoryDailyLeaderboardEntry } from "./memoryDailyCloud";

export interface MemoryDailyLeaderboardProps {
  entries: MemoryDailyLeaderboardEntry[];
  loading?: boolean;
  darkMode: boolean;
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
}) => {
  const { t } = useTranslation();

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
    </div>
  );
};
