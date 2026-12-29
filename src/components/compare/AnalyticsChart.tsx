import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Scale } from "lucide-react";
import { Candidate } from "@/types/candidate";
import { formatAssetCompact, cn } from "@/lib/utils";

export type CompareChartMetric =
  | "voteShare"
  | "votes"
  | "margin"
  | "assets"
  | "liabilities"
  | "attendance"
  | "questions";

interface MetricConfig {
  id: CompareChartMetric;
  label: string;
  unit: string;
  description: string;
  formatter: (val: number) => string;
  yDomain?: [number | "auto", number | "auto"];
}

const METRIC_CONFIGS: Record<CompareChartMetric, MetricConfig> = {
  voteShare: {
    id: "voteShare",
    label: "Vote Share",
    unit: "%",
    description: "Actual constituency vote share % secured in recorded elections",
    formatter: (val: number) => `${val.toFixed(1)}%`,
    yDomain: [0, "auto"],
  },
  votes: {
    id: "votes",
    label: "Votes Polled",
    unit: "Votes",
    description: "Total valid votes received across election cycles",
    formatter: (val: number) => `${Math.round(val).toLocaleString()}`,
    yDomain: [0, "auto"],
  },
  margin: {
    id: "margin",
    label: "Contest Margin",
    unit: "%",
    description: "Vote-share margin vs top rival in each recorded contest",
    formatter: (val: number) => `${val >= 0 ? "+" : ""}${val.toFixed(1)}%`,
    yDomain: ["auto", "auto"],
  },
  assets: {
    id: "assets",
    label: "Assets",
    unit: "$M",
    description: "Declared net assets across recorded affidavit disclosures",
    formatter: (val: number) => formatAssetCompact(val),
    yDomain: [0, "auto"],
  },
  liabilities: {
    id: "liabilities",
    label: "Liabilities",
    unit: "$M",
    description: "Declared loans, debts, and commercial bank credit",
    formatter: (val: number) => formatAssetCompact(val),
    yDomain: [0, "auto"],
  },
  attendance: {
    id: "attendance",
    label: "Attendance",
    unit: "%",
    description: "Parliamentary session sitting attendance rates",
    formatter: (val: number) => `${val.toFixed(0)}%`,
    yDomain: [0, 100],
  },
  questions: {
    id: "questions",
    label: "Questions Asked",
    unit: "Qs",
    description: "Recorded questions raised during legislative Question Hour",
    formatter: (val: number) => `${Math.round(val)} Qs`,
    yDomain: [0, "auto"],
  },
};

interface AnalyticsChartProps {
  candidateA: Candidate;
  candidateB: Candidate;
  className?: string;
}

export const AnalyticsChart: React.FC<AnalyticsChartProps> = React.memo(({
  candidateA,
  candidateB,
  className,
}) => {
  const hasVoteShare =
    (candidateA.electionHistory || []).some((h) => (h.voteSharePct ?? 0) > 0) ||
    (candidateB.electionHistory || []).some((h) => (h.voteSharePct ?? 0) > 0);
  const hasVotes =
    (candidateA.electionHistory || []).some((h) => (h.votes ?? 0) > 0) ||
    (candidateB.electionHistory || []).some((h) => (h.votes ?? 0) > 0);

  const defaultMetric: CompareChartMetric =
    candidateA.netAssetsMillions > 0 || candidateB.netAssetsMillions > 0
      ? "assets"
      : hasVoteShare
      ? "voteShare"
      : hasVotes
      ? "votes"
      : "voteShare";
  const [activeMetric, setActiveMetric] = useState<CompareChartMetric>(defaultMetric);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 639px)");
    const onChange = (e: MediaQueryListEvent) => setIsMobileViewport(e.matches);
    setIsMobileViewport(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // Build exact chronological timeline from real electionHistory of Candidate A and Candidate B
  const chartData = useMemo(() => {
    const historyA = candidateA.electionHistory || [];
    const historyB = candidateB.electionHistory || [];

    const groupByYear = (list: typeof historyA) => {
      const map = new Map<string, (typeof historyA)>();
      for (const h of list) {
        if (!h.year) continue;
        const arr = map.get(h.year) || [];
        arr.push(h);
        map.set(h.year, arr);
      }
      return map;
    };

    const byYearA = groupByYear(historyA);
    const byYearB = groupByYear(historyB);

    const yearsSet = new Set<string>([
      ...historyA.map((h) => h.year).filter(Boolean),
      ...historyB.map((h) => h.year).filter(Boolean),
    ]);

    const sortedYears = Array.from(yearsSet).sort(
      (a, b) => (parseInt(a, 10) || 0) - (parseInt(b, 10) || 0)
    );

    if (sortedYears.length === 0) {
      sortedYears.push("Latest");
    }

    const valA = candidateA.netAssetsMillions ?? 0;
    const valB = candidateB.netAssetsMillions ?? 0;
    const liabA = candidateA.liabilitiesMillions ?? 0;
    const liabB = candidateB.liabilitiesMillions ?? 0;
    const attA = candidateA.attendanceRate ?? 0;
    const attB = candidateB.attendanceRate ?? 0;
    const qA = candidateA.questionsAsked ?? 0;
    const qB = candidateB.questionsAsked ?? 0;

    return sortedYears.map((year) => {
      const entriesA = byYearA.get(year);
      const entriesB = byYearB.get(year);

      const extractYearShare = (entries: typeof historyA | undefined): number | null => {
        if (!entries || entries.length === 0) return null;
        const shares = entries
          .map((e) => {
            if (typeof e.voteSharePct === "number" && e.voteSharePct > 0) return e.voteSharePct;
            if (e.voteShare && e.voteShare.includes("%")) {
              const parsed = parseFloat(e.voteShare);
              return Number.isNaN(parsed) ? 0 : parsed;
            }
            return 0;
          })
          .filter((s) => s > 0);
        if (shares.length === 0) return 0;
        const avg = shares.reduce((acc, s) => acc + s, 0) / shares.length;
        return Number(avg.toFixed(1));
      };

      const sumVotes = (entries: typeof historyA | undefined): number | null => {
        if (!entries || entries.length === 0) return null;
        return entries.reduce((sum, e) => sum + (e.votes ?? 0), 0);
      };

      const avgMargin = (entries: typeof historyA | undefined): number | null => {
        if (!entries || entries.length === 0) return null;
        const avg = entries.reduce((sum, e) => sum + (e.marginPct ?? 0), 0) / entries.length;
        return Number(avg.toFixed(1));
      };

      const contestedA = Boolean(entriesA && entriesA.length > 0) || sortedYears[0] === "Latest";
      const contestedB = Boolean(entriesB && entriesB.length > 0) || sortedYears[0] === "Latest";

      return {
        year,
        voteShareA: extractYearShare(entriesA),
        voteShareB: extractYearShare(entriesB),
        votesA: sumVotes(entriesA),
        votesB: sumVotes(entriesB),
        marginA: avgMargin(entriesA),
        marginB: avgMargin(entriesB),
        assetsA: contestedA ? +valA.toFixed(2) : null,
        assetsB: contestedB ? +valB.toFixed(2) : null,
        liabilitiesA: contestedA ? +liabA.toFixed(2) : null,
        liabilitiesB: contestedB ? +liabB.toFixed(2) : null,
        attendanceA: contestedA ? +attA.toFixed(0) : null,
        attendanceB: contestedB ? +attB.toFixed(0) : null,
        questionsA: contestedA ? qA : null,
        questionsB: contestedB ? qB : null,
      };
    });
  }, [candidateA, candidateB]);

  const activeConfig = METRIC_CONFIGS[activeMetric];
  const keyA = `${activeMetric}A`;
  const keyB = `${activeMetric}B`;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[24px] border border-[#D9D5FF] bg-white/95 p-5 shadow-[0_8px_30px_rgba(76,47,229,0.06)] backdrop-blur-2xl sm:p-7",
        className
      )}
    >
      {/* Top subtle highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#6D4EFF]/40 to-transparent"
      />

      {/* Header Strip & Metric Tabs */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#D9D5FF]/70 pb-5 lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-[#4C2FE5]" />
            <h3 className="font-display text-base font-bold text-[#1A1745] sm:text-lg">
              Comparative Longitudinal Analytics
            </h3>
          </div>
          <p className="mt-1 text-xs text-[#5F6388]">{activeConfig.description}</p>
        </div>

        {/* Metric Tabs */}
        <div className="no-scrollbar flex max-w-full min-w-0 items-center gap-1.5 overflow-x-auto rounded-full border border-[#D9D5FF] bg-[#F3F0FF] p-1.5">
          {(Object.keys(METRIC_CONFIGS) as CompareChartMetric[]).map((metricKey) => {
            const config = METRIC_CONFIGS[metricKey];
            const isSelected = activeMetric === metricKey;

            return (
              <button
                key={metricKey}
                type="button"
                onClick={() => setActiveMetric(metricKey)}
                className={cn(
                  "relative shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C2FE5]",
                  isSelected
                    ? "text-white shadow-sm"
                    : "text-[#5F6388] hover:bg-white/70 hover:text-[#1A1745]"
                )}
              >
                {isSelected && (
                  <motion.div
                    layoutId="activeCompareChartTab"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] shadow-[0_6px_16px_rgba(76,47,229,0.28)]"
                  />
                )}
                <span className="relative z-10">{config.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Candidate Legend Badges */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#4C2FE5] shadow-[0_0_8px_rgba(76,47,229,0.45)]" />
            <span className="max-w-[150px] truncate font-semibold text-[#1A1745]">
              {candidateA.name}
            </span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#8B6CFF] shadow-[0_0_8px_rgba(139,108,255,0.45)]" />
            <span className="max-w-[150px] truncate font-semibold text-[#1A1745]">
              {candidateB.name}
            </span>
          </span>
        </div>

        <span className="text-[11px] text-[#5F6388]">
          Source: Live TCPD & Election Result Records
        </span>
      </div>

      {/* ONE Interactive Recharts Graph */}
      <div className="mt-6 h-[220px] w-full sm:h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 12, right: 12, left: 6, bottom: 0 }}
          >
            <defs>
              <linearGradient id="gradCompareA" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4C2FE5" stopOpacity={0.28} />
                <stop offset="80%" stopColor="#4C2FE5" stopOpacity={0.05} />
                <stop offset="100%" stopColor="#4C2FE5" stopOpacity={0.0} />
              </linearGradient>

              <linearGradient id="gradCompareB" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#8B6CFF" stopOpacity={0.28} />
                <stop offset="80%" stopColor="#8B6CFF" stopOpacity={0.05} />
                <stop offset="100%" stopColor="#8B6CFF" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid
              vertical={false}
              stroke="rgba(26, 23, 69, 0.08)"
              strokeDasharray="3 3"
            />

            <XAxis
              dataKey="year"
              stroke="rgba(26, 23, 69, 0.15)"
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              tick={{ fill: "#5F6388", fontSize: isMobileViewport ? 11 : 12, fontWeight: 500 }}
              dy={8}
            />

            <YAxis
              stroke="rgba(26, 23, 69, 0.15)"
              tickLine={false}
              axisLine={false}
              domain={activeConfig.yDomain || [0, "auto"]}
              tick={{ fill: "#5F6388", fontSize: isMobileViewport ? 10 : 11 }}
              tickFormatter={activeConfig.formatter}
              width={isMobileViewport ? 52 : 68}
              dx={-4}
            />

            <Tooltip
              cursor={{
                stroke: "rgba(76, 47, 229, 0.25)",
                strokeWidth: 1.5,
                strokeDasharray: "4 4",
              }}
              content={({ active, payload, label }) => {
                if (active && payload && payload.length > 0) {
                  const row = payload[0].payload as Record<string, number | string | null>;
                  const valA = row[keyA] as number | null;
                  const valB = row[keyB] as number | null;

                  return (
                    <div className="max-w-[calc(100vw-32px)] rounded-xl border border-[#D9D5FF] bg-white/95 p-3.5 shadow-[0_14px_34px_rgba(76,47,229,0.16)] backdrop-blur-xl">
                      <div className="border-b border-[#D9D5FF]/70 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#5F6388]">
                        {label} Election Cycle
                      </div>

                      <div className="mt-2 space-y-2">
                        <div className="flex items-center justify-between gap-4">
                          <span className="flex items-center gap-1.5 text-xs text-[#5F6388]">
                            <span className="h-2 w-2 rounded-full bg-[#4C2FE5]" />
                            <span className="max-w-[120px] truncate">{candidateA.name}</span>
                          </span>
                          <span className="font-display text-xs font-bold text-[#1A1745]">
                            {typeof valA === "number"
                              ? activeConfig.formatter(valA)
                              : "No contest"}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-4">
                          <span className="flex items-center gap-1.5 text-xs text-[#5F6388]">
                            <span className="h-2 w-2 rounded-full bg-[#8B6CFF]" />
                            <span className="max-w-[120px] truncate">{candidateB.name}</span>
                          </span>
                          <span className="font-display text-xs font-bold text-[#1A1745]">
                            {typeof valB === "number"
                              ? activeConfig.formatter(valB)
                              : "No contest"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />

            <Area
              type="monotone"
              dataKey={keyA}
              name={candidateA.name}
              stroke="#4C2FE5"
              strokeWidth={2.5}
              fill="url(#gradCompareA)"
              connectNulls={true}
              dot={{ r: 4, fill: "#4C2FE5", stroke: "#ffffff", strokeWidth: 1.5 }}
              activeDot={{ r: 5.5, fill: "#4C2FE5", stroke: "#ffffff", strokeWidth: 2 }}
              isAnimationActive={true}
              animationDuration={650}
              animationEasing="ease-in-out"
            />

            <Area
              type="monotone"
              dataKey={keyB}
              name={candidateB.name}
              stroke="#8B6CFF"
              strokeWidth={2.5}
              fill="url(#gradCompareB)"
              connectNulls={true}
              dot={{ r: 4, fill: "#8B6CFF", stroke: "#ffffff", strokeWidth: 1.5 }}
              activeDot={{ r: 5.5, fill: "#8B6CFF", stroke: "#ffffff", strokeWidth: 2 }}
              isAnimationActive={true}
              animationDuration={650}
              animationEasing="ease-in-out"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Footer Strip */}
      <div className="mt-4 flex flex-wrap items-center justify-between border-t border-[#D9D5FF]/70 pt-3 text-[11px] text-[#5F6388]">
        <span className="flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
          Synced to Actual Candidate Election Years & Vote Totals
        </span>
        <span>Switch tabs above to inspect individual metrics</span>
      </div>
    </div>
  );
});
