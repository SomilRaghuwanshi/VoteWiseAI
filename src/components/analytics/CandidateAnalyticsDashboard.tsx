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
import {
  Award,
  Coins,
  GraduationCap,
  Scale,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Users,
} from "lucide-react";
import { CandidateProfile } from "@/types/candidate";
import { formatAssetCompact, cn } from "@/lib/utils";

export type AnalyticsMetric =
  | "voteShare"
  | "votes"
  | "assets"
  | "education"
  | "attendance"
  | "questions"
  | "committee"
  | "liabilities";

interface MetricConfig {
  id: AnalyticsMetric;
  label: string;
  unit: string;
  strokeColor: string;
  fillGradientId: string;
  description: string;
  formatter: (val: number) => string;
  yDomain?: [number | "auto", number | "auto"];
  ticks?: number[];
}

const METRIC_CONFIGS: Record<AnalyticsMetric, MetricConfig> = {
  voteShare: {
    id: "voteShare",
    label: "Vote Share",
    unit: "%",
    strokeColor: "#22C55E",
    fillGradientId: "gradVoteShare",
    description: "Actual constituency vote percentage computed from TCPD election results",
    formatter: (val: number) => `${val.toFixed(1)}%`,
    yDomain: [0, "auto"],
  },
  votes: {
    id: "votes",
    label: "Votes Polled",
    unit: "Votes",
    strokeColor: "#4C2FE5",
    fillGradientId: "gradAssets",
    description: "Total valid votes polled per recorded election cycle",
    formatter: (val: number) => `${Math.round(val).toLocaleString()}`,
    yDomain: [0, "auto"],
  },
  assets: {
    id: "assets",
    label: "Assets",
    unit: "$M",
    strokeColor: "#4C2FE5",
    fillGradientId: "gradAssets",
    description: "Declared net assets across recorded affidavit disclosures",
    formatter: (val: number) => formatAssetCompact(val),
    yDomain: [0, "auto"],
  },
  education: {
    id: "education",
    label: "Education",
    unit: "Tier",
    strokeColor: "#6D4EFF",
    fillGradientId: "gradEducation",
    description: "Academic qualification milestone tier declared in candidate records",
    formatter: (val: number) => {
      const levels: Record<number, string> = {
        0: "Undisclosed",
        1: "Secondary",
        2: "Higher Sec.",
        3: "Bachelor's",
        4: "Master's / Postgrad",
        5: "Doctorate / Prof.",
      };
      return levels[Math.round(val)] || `Tier ${val}`;
    },
    yDomain: [0, 5],
    ticks: [0, 1, 2, 3, 4, 5],
  },
  attendance: {
    id: "attendance",
    label: "Attendance",
    unit: "%",
    strokeColor: "#8B6CFF",
    fillGradientId: "gradAttendance",
    description: "Parliamentary legislative sitting attendance rate",
    formatter: (val: number) => `${val.toFixed(0)}%`,
    yDomain: [0, 100],
  },
  questions: {
    id: "questions",
    label: "Questions Asked",
    unit: "Q",
    strokeColor: "#4C2FE5",
    fillGradientId: "gradQuestions",
    description: "Recorded questions raised during legislative Question Hour",
    formatter: (val: number) => `${Math.round(val)} Qs`,
    yDomain: [0, "auto"],
  },
  committee: {
    id: "committee",
    label: "Committee Participation",
    unit: "Mtgs",
    strokeColor: "#6D4EFF",
    fillGradientId: "gradCommittee",
    description: "Recorded standing and consultative committee memberships",
    formatter: (val: number) => `${Math.round(val)}`,
    yDomain: [0, "auto"],
  },
  liabilities: {
    id: "liabilities",
    label: "Liabilities",
    unit: "$M",
    strokeColor: "#EF4444",
    fillGradientId: "gradLiabilities",
    description: "Declared bank credit, loans, and financial liabilities",
    formatter: (val: number) => formatAssetCompact(val),
    yDomain: [0, "auto"],
  },
};

function resolveEducationTier(education?: string): number {
  const eduLower = (education || "").toLowerCase().trim();
  if (!eduLower || eduLower === "not disclosed" || eduLower === "undisclosed") return 0;
  if (eduLower.includes("ph.d") || eduLower.includes("doctor") || eduLower.includes("barrister")) {
    return 5;
  }
  if (
    eduLower.includes("m.") ||
    eduLower.includes("master") ||
    eduLower.includes("postgrad") ||
    eduLower.includes("chartered") ||
    eduLower.includes("m.b.a") ||
    eduLower.includes("m.phil") ||
    eduLower.includes("m.tech") ||
    eduLower.includes("m.p.p")
  ) {
    return 4;
  }
  if (eduLower.includes("grad") || eduLower.includes("b.") || eduLower.includes("bachelor")) {
    return 3;
  }
  if (eduLower.includes("12th") || eduLower.includes("higher")) {
    return 2;
  }
  if (eduLower.includes("matric") || eduLower.includes("10th") || eduLower.includes("secondary")) {
    return 1;
  }
  return 3;
}

function extractVoteSharePct(entry: CandidateProfile["electionHistory"][number]): number {
  if (typeof entry.voteSharePct === "number" && entry.voteSharePct > 0) {
    return entry.voteSharePct;
  }
  if (entry.voteShare && entry.voteShare.includes("%")) {
    const parsed = parseFloat(entry.voteShare);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

interface CandidateAnalyticsDashboardProps {
  candidate: CandidateProfile;
  className?: string;
}

export const CandidateAnalyticsDashboard: React.FC<CandidateAnalyticsDashboardProps> = React.memo(({
  candidate,
  className,
}) => {
  const hasVoteShare = (candidate.electionHistory || []).some(
    (entry) => extractVoteSharePct(entry) > 0
  );
  const hasVotes = (candidate.electionHistory || []).some(
    (entry) => typeof entry.votes === "number" && entry.votes > 0
  );

  const defaultMetric: AnalyticsMetric =
    candidate.netAssetsMillions > 0
      ? "assets"
      : hasVoteShare
      ? "voteShare"
      : hasVotes
      ? "votes"
      : "voteShare";
  const [activeMetric, setActiveMetric] = useState<AnalyticsMetric>(defaultMetric);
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

  // Build accurate chronological series directly from DB electionHistory & candidate disclosures
  const timeSeriesData = useMemo(() => {
    const netAssets = candidate.netAssetsMillions ?? 0;
    const liabilities = candidate.liabilitiesMillions ?? 0;
    const attendance = candidate.attendanceRate ?? 0;
    const eduTier = resolveEducationTier(candidate.education);
    const questions = (candidate as { questionsAsked?: number }).questionsAsked ?? 0;
    const committee = (candidate as { committeeMemberships?: number }).committeeMemberships ?? 0;

    const sortedHistory = [...(candidate.electionHistory || [])].sort(
      (a, b) => (parseInt(a.year, 10) || 0) - (parseInt(b.year, 10) || 0)
    );

    if (sortedHistory.length > 0) {
      const assetMap = new Map<string, number>();
      for (const a of candidate.assetHistory || []) {
        assetMap.set(String(a.year), a.value);
      }

      const yearCounts = new Map<string, number>();
      for (const entry of sortedHistory) {
        yearCounts.set(entry.year, (yearCounts.get(entry.year) || 0) + 1);
      }

      return sortedHistory.map((entry) => {
        const assetVal = assetMap.has(entry.year) ? assetMap.get(entry.year)! : netAssets;
        const axisLabel =
          (yearCounts.get(entry.year) || 0) > 1
            ? `${entry.year} · ${entry.constituency.slice(0, 12)}`
            : entry.year;

        return {
          year: axisLabel,
          rawYear: entry.year,
          constituency: entry.constituency,
          result: entry.result,
          voteShare: +extractVoteSharePct(entry).toFixed(1),
          votes: entry.votes ?? 0,
          assets: +assetVal.toFixed(2),
          education: eduTier,
          attendance: +attendance.toFixed(0),
          questions,
          committee,
          liabilities: +liabilities.toFixed(2),
        };
      });
    }

    if (candidate.assetHistory && candidate.assetHistory.length > 0) {
      return candidate.assetHistory.map((a) => ({
        year: String(a.year),
        constituency: candidate.constituency,
        result: "Recorded" as const,
        voteShare: 0,
        votes: 0,
        assets: +a.value.toFixed(2),
        education: eduTier,
        attendance: +attendance.toFixed(0),
        questions,
        committee,
        liabilities: +liabilities.toFixed(2),
      }));
    }

    return [
      {
        year: "Latest",
        constituency: candidate.constituency,
        result: "Recorded" as const,
        voteShare: 0,
        votes: 0,
        assets: +netAssets.toFixed(2),
        education: eduTier,
        attendance: +attendance.toFixed(0),
        questions,
        committee,
        liabilities: +liabilities.toFixed(2),
      },
    ];
  }, [candidate]);

  const activeConfig = METRIC_CONFIGS[activeMetric];

  const latestPoint = timeSeriesData[timeSeriesData.length - 1];
  const firstPoint = timeSeriesData[0];
  const currentMetricValue = latestPoint[activeMetric];
  const initialMetricValue = firstPoint[activeMetric];

  const percentageDelta =
    timeSeriesData.length > 1 && initialMetricValue !== 0
      ? (((currentMetricValue - initialMetricValue) / Math.abs(initialMetricValue)) * 100).toFixed(1)
      : "0.0";
  const isPositiveGrowth = parseFloat(percentageDelta) >= 0;

  const chartData = useMemo(() => {
    return timeSeriesData.map((d) => ({
      year: d.year,
      constituency: d.constituency,
      result: d.result,
      value: d[activeMetric],
    }));
  }, [timeSeriesData, activeMetric]);

  const latestHistory = candidate.electionHistory?.[0];
  const latestVoteShareDisplay = latestHistory
    ? latestHistory.voteSharePct && latestHistory.voteSharePct > 0
      ? `${latestHistory.voteSharePct.toFixed(1)}%`
      : latestHistory.voteShare === "Unopposed"
      ? "Unopposed"
      : "N/A"
    : "N/A";
  const latestVotesSub =
    latestHistory && typeof latestHistory.votes === "number" && latestHistory.votes > 0
      ? `${latestHistory.year} · ${latestHistory.votes.toLocaleString()} votes`
      : latestHistory
      ? `${latestHistory.year} · ${latestHistory.result}`
      : "No contest recorded";

  const educationDegree = candidate.education.split(",")[0].trim();
  const educationSub =
    candidate.education.split(",")[1]?.trim() ||
    (educationDegree === "Not Disclosed" ? "Awaiting affidavit sync" : "Verified Credential");

  const rangeLabel =
    timeSeriesData.length > 1
      ? `${firstPoint.year}–${latestPoint.year} recorded`
      : `${latestPoint.year} cycle`;

  return (
    <div className={cn("space-y-6", className)}>
      {/* 1. KPI CARDS ROW */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {/* KPI 1: Total Assets */}
        <div className="group relative overflow-hidden rounded-[20px] border border-[#D9D5FF] bg-white/95 p-4 shadow-glass transition-all duration-300 hover:border-[#8B6CFF] hover:bg-[#F3F0FF]/50">
          <div className="flex items-center justify-between text-xs text-[#5F6388]">
            <span className="font-bold uppercase tracking-wider text-[11px]">Total Assets</span>
            <Coins className="h-4 w-4 text-[#4C2FE5]" />
          </div>
          <div className="mt-2.5 font-display text-xl font-extrabold tracking-tight text-[#1A1745] sm:text-2xl">
            {candidate.netAssetsMillions > 0
              ? formatAssetCompact(candidate.netAssetsMillions)
              : "N/A"}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs">
            <span className="text-[11px] text-[#5F6388]">
              {candidate.netAssetsMillions > 0
                ? `${candidate.assetGrowthPct >= 0 ? "+" : ""}${candidate.assetGrowthPct}% growth`
                : "Form-26 pending"}
            </span>
          </div>
        </div>

        {/* KPI 2: Education */}
        <div className="group relative overflow-hidden rounded-[20px] border border-[#D9D5FF] bg-white/95 p-4 shadow-glass transition-all duration-300 hover:border-[#8B6CFF] hover:bg-[#F3F0FF]/50">
          <div className="flex items-center justify-between text-xs text-[#5F6388]">
            <span className="font-bold uppercase tracking-wider text-[11px]">Education</span>
            <GraduationCap className="h-4 w-4 text-[#6D4EFF]" />
          </div>
          <div
            className="mt-2.5 truncate font-display text-lg font-extrabold tracking-tight text-[#1A1745] sm:text-xl"
            title={candidate.education}
          >
            {educationDegree}
          </div>
          <div className="mt-2 truncate text-[11px] text-[#5F6388]" title={educationSub}>
            {educationSub}
          </div>
        </div>

        {/* KPI 3: Vote Share */}
        <div className="group relative overflow-hidden rounded-[20px] border border-[#D9D5FF] bg-white/95 p-4 shadow-glass transition-all duration-300 hover:border-[#8B6CFF] hover:bg-[#F3F0FF]/50">
          <div className="flex items-center justify-between text-xs text-[#5F6388]">
            <span className="font-bold uppercase tracking-wider text-[11px]">Vote Share</span>
            <Award className="h-4 w-4 text-[#22C55E]" />
          </div>
          <div className="mt-2.5 font-display text-xl font-extrabold tracking-tight text-[#15803D] sm:text-2xl">
            {latestVoteShareDisplay}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-[#5F6388]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
            <span className="truncate text-[11px]">{latestVotesSub}</span>
          </div>
        </div>

        {/* KPI 4: Attendance */}
        <div className="group relative overflow-hidden rounded-[20px] border border-[#D9D5FF] bg-white/95 p-4 shadow-glass transition-all duration-300 hover:border-[#8B6CFF] hover:bg-[#F3F0FF]/50">
          <div className="flex items-center justify-between text-xs text-[#5F6388]">
            <span className="font-bold uppercase tracking-wider text-[11px]">Attendance</span>
            <Users className="h-4 w-4 text-[#4C2FE5]" />
          </div>
          <div className="mt-2.5 font-display text-xl font-extrabold tracking-tight text-[#4C2FE5] sm:text-2xl">
            {candidate.attendanceRate > 0 ? `${candidate.attendanceRate}%` : "N/A"}
          </div>
          <div className="mt-2 text-[11px] text-[#5F6388]">
            {candidate.attendanceRate > 0 ? "Parliamentary record" : "Lok Sabha data pending"}
          </div>
        </div>

        {/* KPI 5: Criminal Cases */}
        <div className="col-span-2 sm:col-span-1 group relative overflow-hidden rounded-[20px] border border-[#D9D5FF] bg-white/95 p-4 shadow-glass transition-all duration-300 hover:border-[#8B6CFF] hover:bg-[#F3F0FF]/50">
          <div className="flex items-center justify-between text-xs text-[#5F6388]">
            <span className="font-bold uppercase tracking-wider text-[11px]">Criminal Cases</span>
            {candidate.criminalCases === 0 ? (
              <ShieldCheck className="h-4 w-4 text-[#22C55E]" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-[#EF4444]" />
            )}
          </div>
          <div
            className={cn(
              "mt-2.5 font-display text-xl font-extrabold tracking-tight sm:text-2xl",
              candidate.criminalCases === 0 ? "text-[#15803D]" : "text-[#EF4444]"
            )}
          >
            {candidate.criminalCases}
          </div>
          <div className="mt-2 text-[11px] font-medium">
            {candidate.criminalCases === 0 ? (
              <span className="text-[#15803D]">Clean Affidavit</span>
            ) : (
              <span className="text-[#EF4444]">{candidate.seriousCases} Serious Penal</span>
            )}
          </div>
        </div>
      </div>

      {/* 2. INTERACTIVE GRAPH CONTAINER */}
      <div className="relative overflow-hidden rounded-[24px] border border-[#D9D5FF] bg-white/95 p-5 shadow-glass backdrop-blur-xl sm:p-7">
        {/* Header Strip */}
        <div className="flex flex-col justify-between gap-4 border-b border-[#D9D5FF]/70 pb-5 lg:flex-row lg:items-center">
          <div>
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-[#4C2FE5]" />
              <h3 className="font-display text-base font-bold text-[#1A1745] sm:text-lg">
                Multi-Cycle Analytics
              </h3>
            </div>
            <p className="mt-1 text-xs text-[#5F6388]">{activeConfig.description}</p>
          </div>

          {/* Metric Tabs */}
          <div className="no-scrollbar flex max-w-full min-w-0 items-center gap-1 overflow-x-auto rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] p-1">
            {(Object.keys(METRIC_CONFIGS) as AnalyticsMetric[]).map((metricKey) => {
              const config = METRIC_CONFIGS[metricKey];
              const isSelected = activeMetric === metricKey;

              return (
                <button
                  key={metricKey}
                  type="button"
                  onClick={() => setActiveMetric(metricKey)}
                  className={cn(
                    "relative shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#4C2FE5]",
                    isSelected
                      ? "text-white shadow-sm"
                      : "text-[#5F6388] hover:bg-white/60 hover:text-[#1A1745]"
                  )}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="activeAnalyticsMetricPill"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] shadow-sm"
                    />
                  )}
                  <span className="relative z-10">{config.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Metric Highlight Summary Strip */}
        <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-2.5">
            <span className="font-display text-2xl font-extrabold tracking-tight text-[#1A1745] sm:text-3xl">
              {activeConfig.formatter(currentMetricValue)}
            </span>
            <span className="text-xs font-medium text-[#5F6388]">
              {latestPoint.year} Recorded
            </span>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold",
                isPositiveGrowth
                  ? "border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#15803D]"
                  : "border border-[#EF4444]/30 bg-[#EF4444]/10 text-[#DC2626]"
              )}
            >
              {isPositiveGrowth ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              {isPositiveGrowth ? `+${percentageDelta}%` : `${percentageDelta}%`}
            </span>
            <span className="text-[#5F6388]">{rangeLabel}</span>
          </div>
        </div>

        {/* 3. SINGLE INTERACTIVE RECHARTS GRAPH */}
        <div className="mt-6 h-[210px] w-full sm:h-[235px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chartData}
              margin={{
                top: 12,
                right: 12,
                left: activeMetric === "education" ? 14 : 6,
                bottom: 0,
              }}
            >
              <defs>
                <linearGradient id="gradAssets" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4C2FE5" stopOpacity={0.28} />
                  <stop offset="65%" stopColor="#6D4EFF" stopOpacity={0.07} />
                  <stop offset="100%" stopColor="#8B6CFF" stopOpacity={0.0} />
                </linearGradient>

                <linearGradient id="gradEducation" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6D4EFF" stopOpacity={0.28} />
                  <stop offset="65%" stopColor="#8B6CFF" stopOpacity={0.07} />
                  <stop offset="100%" stopColor="#8B6CFF" stopOpacity={0.0} />
                </linearGradient>

                <linearGradient id="gradVoteShare" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22C55E" stopOpacity={0.28} />
                  <stop offset="65%" stopColor="#22C55E" stopOpacity={0.06} />
                  <stop offset="100%" stopColor="#22C55E" stopOpacity={0.0} />
                </linearGradient>

                <linearGradient id="gradAttendance" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8B6CFF" stopOpacity={0.28} />
                  <stop offset="65%" stopColor="#8B6CFF" stopOpacity={0.07} />
                  <stop offset="100%" stopColor="#8B6CFF" stopOpacity={0.0} />
                </linearGradient>

                <linearGradient id="gradQuestions" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4C2FE5" stopOpacity={0.28} />
                  <stop offset="65%" stopColor="#4C2FE5" stopOpacity={0.07} />
                  <stop offset="100%" stopColor="#4C2FE5" stopOpacity={0.0} />
                </linearGradient>

                <linearGradient id="gradCommittee" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6D4EFF" stopOpacity={0.28} />
                  <stop offset="65%" stopColor="#6D4EFF" stopOpacity={0.07} />
                  <stop offset="100%" stopColor="#6D4EFF" stopOpacity={0.0} />
                </linearGradient>

                <linearGradient id="gradLiabilities" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#EF4444" stopOpacity={0.25} />
                  <stop offset="65%" stopColor="#EF4444" stopOpacity={0.06} />
                  <stop offset="100%" stopColor="#EF4444" stopOpacity={0.0} />
                </linearGradient>
              </defs>

              <CartesianGrid
                vertical={false}
                stroke="rgba(26, 23, 69, 0.07)"
                strokeDasharray="3 3"
              />

              <XAxis
                dataKey="year"
                stroke="#D9D5FF"
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
                tick={{ fill: "#5F6388", fontSize: isMobileViewport ? 11 : 12, fontWeight: 500 }}
                dy={8}
              />

              <YAxis
                stroke="#D9D5FF"
                tickLine={false}
                axisLine={false}
                domain={activeConfig.yDomain || [0, "auto"]}
                ticks={activeConfig.ticks}
                tick={{
                  fill: "#5F6388",
                  fontSize: activeMetric === "education" ? (isMobileViewport ? 9.5 : 10.5) : isMobileViewport ? 10 : 11,
                  fontWeight: 500,
                }}
                tickFormatter={activeConfig.formatter}
                width={
                  isMobileViewport
                    ? activeMetric === "education"
                      ? 96
                      : 54
                    : activeMetric === "education"
                    ? 135
                    : 68
                }
                dx={-4}
              />

              <Tooltip
                cursor={{
                  stroke: activeConfig.strokeColor,
                  strokeWidth: 1.5,
                  strokeDasharray: "4 4",
                }}
                content={({ active, payload, label }) => {
                  if (active && payload && payload.length) {
                    const point = payload[0].payload as {
                      year: string;
                      constituency: string;
                      result: string;
                      value: number;
                    };
                    return (
                      <div className="max-w-[calc(100vw-32px)] rounded-xl border border-[#D9D5FF] bg-white/95 p-3.5 shadow-glass-elevated backdrop-blur-xl">
                        <div className="flex items-center justify-between gap-4 text-xs">
                          <span className="font-bold text-[#1A1745]">{label} Cycle</span>
                          <span className="rounded bg-[#F3F0FF] px-1.5 py-0.5 text-[10px] font-bold text-[#4C2FE5]">
                            {point.result}
                          </span>
                        </div>
                        <div className="mt-1 text-[11px] text-[#5F6388]">
                          {point.constituency}
                        </div>
                        <div className="mt-1.5 flex items-baseline gap-2">
                          <span className="font-display text-lg font-extrabold text-[#4C2FE5]">
                            {activeConfig.formatter(point.value)}
                          </span>
                          <span className="text-xs text-[#5F6388]">{activeConfig.label}</span>
                        </div>
                        {activeMetric === "education" && (
                          <div className="mt-2 border-t border-[#D9D5FF]/60 pt-2 text-[11px] text-[#5F6388]">
                            Declared:{" "}
                            <span className="font-semibold text-[#1A1745]">
                              {candidate.education}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  }
                  return null;
                }}
              />

              <Area
                type="monotone"
                dataKey="value"
                stroke={activeConfig.strokeColor}
                strokeWidth={2.75}
                fill={`url(#${activeConfig.fillGradientId})`}
                dot={{
                  r: chartData.length === 1 ? 5.5 : 3.5,
                  fill: activeConfig.strokeColor,
                  stroke: "#FFFFFF",
                  strokeWidth: 1.5,
                }}
                activeDot={{
                  r: 6,
                  fill: activeConfig.strokeColor,
                  stroke: "#FFFFFF",
                  strokeWidth: 2,
                }}
                isAnimationActive={true}
                animationDuration={650}
                animationEasing="ease-in-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Footer Insights Strip */}
        <div className="mt-4 flex flex-wrap items-center justify-between border-t border-[#D9D5FF]/70 pt-3 text-[11px] text-[#5F6388]">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
            Derived directly from live PostgreSQL TCPD Election & Candidate records
          </span>
          <span className="font-medium text-[#4C2FE5]">Interactive Hover Enabled</span>
        </div>
      </div>
    </div>
  );
});
