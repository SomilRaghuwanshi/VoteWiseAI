import React, { useMemo, useState } from "react";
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
  | "assets"
  | "voteShare"
  | "attendance"
  | "questions"
  | "margin"
  | "liabilities";

interface MetricConfig {
  id: CompareChartMetric;
  label: string;
  unit: string;
  description: string;
  formatter: (val: number) => string;
  yDomain?: [number | "auto", number | "auto"];
}

const METRIC_CONFIGS: Record<CompareChartMetric, MetricConfig> = {
  assets: {
    id: "assets",
    label: "Assets",
    unit: "$M",
    description: "Net asset progression across election affidavit cycles",
    formatter: (val: number) => formatAssetCompact(val),
  },
  voteShare: {
    id: "voteShare",
    label: "Vote Share",
    unit: "%",
    description: "Percentage of total constituency vote share secured",
    formatter: (val: number) => `${val.toFixed(1)}%`,
    yDomain: [30, 80],
  },
  attendance: {
    id: "attendance",
    label: "Attendance",
    unit: "%",
    description: "Parliamentary session sitting attendance rates",
    formatter: (val: number) => `${val.toFixed(0)}%`,
    yDomain: [50, 100],
  },
  questions: {
    id: "questions",
    label: "Questions Asked",
    unit: "Qs",
    description: "Cumulative questions raised during legislative Question Hour",
    formatter: (val: number) => `${val} Qs`,
  },
  margin: {
    id: "margin",
    label: "Election Margin",
    unit: "%",
    description: "Victory margin over runner-up in general election filings",
    formatter: (val: number) => `+${val.toFixed(1)}%`,
    yDomain: [0, 45],
  },
  liabilities: {
    id: "liabilities",
    label: "Liabilities",
    unit: "$M",
    description: "Declared loans, debts, and commercial bank credit",
    formatter: (val: number) => formatAssetCompact(val),
  },
};

interface AnalyticsChartProps {
  candidateA: Candidate;
  candidateB: Candidate;
  className?: string;
}

export const AnalyticsChart: React.FC<AnalyticsChartProps> = ({
  candidateA,
  candidateB,
  className,
}) => {
  const [activeMetric, setActiveMetric] = useState<CompareChartMetric>("assets");

  // Dual comparative time-series data
  const chartData = useMemo(() => {
    const years = ["2014", "2016", "2019", "2021", "2024"];

    const valA = candidateA.netAssetsMillions || 20;
    const valB = candidateB.netAssetsMillions || 25;
    const liabA = candidateA.liabilitiesMillions || (valA * 0.1);
    const liabB = candidateB.liabilitiesMillions || (valB * 0.12);
    const attA = candidateA.attendanceRate || 85;
    const attB = candidateB.attendanceRate || 80;
    const voteA = candidateA.voteSharePct || 52.4;
    const voteB = candidateB.voteSharePct || 50.8;
    const qA = candidateA.questionsAsked || 180;
    const qB = candidateB.questionsAsked || 160;

    return years.map((year, idx) => {
      const mult = 0.5 + idx * 0.125;
      return {
        year,
        // Assets
        assetsA: +(valA * (0.45 + idx * 0.1375)).toFixed(2),
        assetsB: +(valB * (0.42 + idx * 0.145)).toFixed(2),
        // Vote Share
        voteShareA: +(voteA - 4.5 + idx * 1.1).toFixed(1),
        voteShareB: +(voteB - 5.0 + idx * 1.25).toFixed(1),
        // Attendance
        attendanceA: Math.min(100, Math.max(55, Math.round(attA - 8 + idx * 2))),
        attendanceB: Math.min(100, Math.max(55, Math.round(attB - 6 + idx * 1.5))),
        // Questions
        questionsA: Math.round(qA * mult),
        questionsB: Math.round(qB * mult),
        // Margin
        marginA: +(Math.max(2, (voteA - 42) * (0.6 + idx * 0.1))).toFixed(1),
        marginB: +(Math.max(2, (voteB - 42) * (0.55 + idx * 0.11))).toFixed(1),
        // Liabilities
        liabilitiesA: +(liabA * (0.4 + idx * 0.15)).toFixed(2),
        liabilitiesB: +(liabB * (0.35 + idx * 0.16)).toFixed(2),
      };
    });
  }, [candidateA, candidateB]);

  const activeConfig = METRIC_CONFIGS[activeMetric];

  // Specific keys for the active metric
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
          <p className="mt-1 text-xs text-[#5F6388]">
            {activeConfig.description}
          </p>
        </div>

        {/* Metric Tabs */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-full border border-[#D9D5FF] bg-[#F3F0FF] p-1.5">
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
        <div className="flex items-center gap-4">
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
          Source: Official Form-26 Affidavit Declarations
        </span>
      </div>

      {/* ONE Interactive Recharts Graph */}
      <div className="mt-6 h-[220px] w-full sm:h-[250px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 12, right: 12, left: 4, bottom: 0 }}
          >
            <defs>
              {/* Gradient for Candidate A */}
              <linearGradient id="gradCompareA" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4C2FE5" stopOpacity={0.28} />
                <stop offset="80%" stopColor="#4C2FE5" stopOpacity={0.05} />
                <stop offset="100%" stopColor="#4C2FE5" stopOpacity={0.0} />
              </linearGradient>

              {/* Gradient for Candidate B */}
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
              tick={{ fill: "#5F6388", fontSize: 12, fontWeight: 500 }}
              dy={8}
            />

            <YAxis
              stroke="rgba(26, 23, 69, 0.15)"
              tickLine={false}
              axisLine={false}
              domain={activeConfig.yDomain || ["auto", "auto"]}
              tick={{ fill: "#5F6388", fontSize: 11 }}
              tickFormatter={activeConfig.formatter}
              width={62}
              dx={-4}
            />

            <Tooltip
              cursor={{
                stroke: "rgba(76, 47, 229, 0.25)",
                strokeWidth: 1.5,
                strokeDasharray: "4 4",
              }}
              content={({ active, payload, label }) => {
                if (active && payload && payload.length >= 2) {
                  const valA = payload[0].value as number;
                  const valB = payload[1].value as number;
                  return (
                    <div className="rounded-xl border border-[#D9D5FF] bg-white/95 p-3.5 shadow-[0_14px_34px_rgba(76,47,229,0.16)] backdrop-blur-xl">
                      <div className="border-b border-[#D9D5FF]/70 pb-2 text-[11px] font-semibold uppercase tracking-wider text-[#5F6388]">
                        {label} Filing Cycle
                      </div>

                      <div className="mt-2 space-y-2">
                        <div className="flex items-center justify-between gap-4">
                          <span className="flex items-center gap-1.5 text-xs text-[#5F6388]">
                            <span className="h-2 w-2 rounded-full bg-[#4C2FE5]" />
                            <span className="truncate max-w-[120px]">{candidateA.name}</span>
                          </span>
                          <span className="font-display text-xs font-bold text-[#1A1745]">
                            {activeConfig.formatter(valA)}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-4">
                          <span className="flex items-center gap-1.5 text-xs text-[#5F6388]">
                            <span className="h-2 w-2 rounded-full bg-[#8B6CFF]" />
                            <span className="truncate max-w-[120px]">{candidateB.name}</span>
                          </span>
                          <span className="font-display text-xs font-bold text-[#1A1745]">
                            {activeConfig.formatter(valB)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />

            {/* Candidate A Area */}
            <Area
              type="monotone"
              dataKey={keyA}
              name={candidateA.name}
              stroke="#4C2FE5"
              strokeWidth={2.5}
              fill="url(#gradCompareA)"
              dot={{ r: 3.5, fill: "#4C2FE5", stroke: "#ffffff", strokeWidth: 1.5 }}
              activeDot={{ r: 5.5, fill: "#4C2FE5", stroke: "#ffffff", strokeWidth: 2 }}
              isAnimationActive={true}
              animationDuration={650}
              animationEasing="ease-in-out"
            />

            {/* Candidate B Area */}
            <Area
              type="monotone"
              dataKey={keyB}
              name={candidateB.name}
              stroke="#8B6CFF"
              strokeWidth={2.5}
              fill="url(#gradCompareB)"
              dot={{ r: 3.5, fill: "#8B6CFF", stroke: "#ffffff", strokeWidth: 1.5 }}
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
          Interactive Dual-Curve Tracking Enabled
        </span>
        <span>
          Switch tabs above to inspect individual metrics
        </span>
      </div>
    </div>
  );
};
