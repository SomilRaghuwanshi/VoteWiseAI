import React, { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Award,
  BarChart3,
  Calendar,
  Flag,
  Layers,
  MapPin,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLanguage } from "@/context/LanguageContext";
import { getApiErrorMessage } from "@/services/api";
import { analyticsService, StateDashboardPayload } from "@/services/analytics.service";
import { GlassCard } from "@/components/GlassCard";
import { Badge } from "@/components/ui/badge";
import { formatCompactVotes, getPartyColor } from "@/utils/indiaMapHelpers";

const YEAR_OPTIONS: Array<{ value: number | "all"; label: string }> = [
  { value: 2004, label: "2004" },
  { value: 2009, label: "2009" },
  { value: 2014, label: "2014" },
  { value: 2019, label: "2019" },
  { value: 2024, label: "2024" },
  { value: "all", label: "All Years" },
];

export const StateDashboard: React.FC = () => {
  const { stateName = "" } = useParams<{ stateName: string }>();
  const decodedState = decodeURIComponent(stateName);
  const { isHindi } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialYearRaw = searchParams.get("year");
  const initialYear: number | "all" =
    initialYearRaw === "all"
      ? "all"
      : initialYearRaw && !Number.isNaN(parseInt(initialYearRaw, 10))
        ? parseInt(initialYearRaw, 10)
        : 2019;

  const [selectedYear, setSelectedYear] = useState<number | "all">(initialYear);
  const [electionType, setElectionType] = useState<string>(searchParams.get("type") || "");
  const [data, setData] = useState<StateDashboardPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const next = new URLSearchParams();
    next.set("year", String(selectedYear));
    if (electionType) next.set("type", electionType);
    setSearchParams(next, { replace: true });
  }, [selectedYear, electionType, setSearchParams]);

  useEffect(() => {
    if (!decodedState) return;
    let active = true;
    setIsLoading(true);
    setError(null);

    analyticsService
      .getStateDetail(decodedState, {
        ...(selectedYear !== "all" ? { year: selectedYear } : {}),
        ...(electionType ? { type: electionType } : {}),
      })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) {
          setError(getApiErrorMessage(err, `Unable to fetch analytics for ${decodedState}.`));
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [decodedState, selectedYear, electionType]);

  const metrics = data?.stateMetrics;
  const overview = data?.overview;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Top Breadcrumb & Controls */}
      <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
        <div>
          <Link
            to={`/explorer?year=${selectedYear}${electionType ? `&type=${electionType}` : ""}`}
            className="mb-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4C2FE5] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isHindi ? "भारत मानचित्र पर वापस जाएँ" : "Back to India Election Explorer"}</span>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#1A1745] sm:text-4xl dark:text-[#F4F3FF]">
              {decodedState}
            </h1>
            {metrics?.winningParty && (
              <Badge
                variant="blue"
                className="text-xs font-bold text-white"
                style={{
                  backgroundColor: getPartyColor(
                    metrics.winningParty,
                    metrics.winningPartyColor
                  ),
                  borderColor: "transparent",
                }}
              >
                {isHindi ? "विजेता: " : "Leader: "}
                {metrics.winningParty}
              </Badge>
            )}
          </div>
          <p className="mt-1.5 text-sm text-[#5F6388] dark:text-[#B4B9DF]">
            {isHindi
              ? `${decodedState} के दल प्रदर्शन, ऐतिहासिक रुझान, निर्वाचन क्षेत्र और प्रमुख उम्मीदवार`
              : `Comprehensive electoral breakdown, party standings, historical trends, and constituency data for ${decodedState}.`}
          </p>
        </div>

        {/* Year & Type Switcher */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-[#D9D5FF] bg-white/90 p-1.5 shadow-sm dark:border-[#2C2F5A] dark:bg-[#11132B]/90">
            <Calendar className="ml-2 mr-1 h-3.5 w-3.5 text-[#4C2FE5]" />
            {YEAR_OPTIONS.map((yr) => (
              <button
                key={String(yr.value)}
                type="button"
                onClick={() => setSelectedYear(yr.value)}
                className={
                  selectedYear === yr.value
                    ? "rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-3 py-1.5 text-xs font-bold text-white shadow-sm"
                    : "rounded-xl px-3 py-1.5 text-xs font-semibold text-[#5F6388] hover:bg-[#F3F0FF] dark:text-[#B4B9DF]"
                }
              >
                {yr.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-2xl border border-[#D9D5FF] bg-white/90 p-1.5 shadow-sm dark:border-[#2C2F5A] dark:bg-[#11132B]/90">
            {[
              { id: "", label: "All" },
              { id: "GE", label: "GE" },
              { id: "AE", label: "AE" },
            ].map((tOpt) => (
              <button
                key={tOpt.id || "all"}
                type="button"
                onClick={() => setElectionType(tOpt.id)}
                className={
                  electionType === tOpt.id
                    ? "rounded-xl bg-[#F3F0FF] px-3 py-1.5 text-xs font-bold text-[#4C2FE5] dark:bg-[#232654] dark:text-[#C7C2FF]"
                    : "rounded-xl px-3 py-1.5 text-xs font-semibold text-[#5F6388] dark:text-[#B4B9DF]"
                }
              >
                {tOpt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <GlassCard padding="md" hoverGlow={false} className="mb-6 border-[#EF4444]/35">
          <div className="flex items-start gap-2.5 text-xs text-[#DC2626]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        </GlassCard>
      )}

      {isLoading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80 dark:border-[#2C2F5A] dark:bg-[#11132B]"
              />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80 dark:border-[#2C2F5A] dark:bg-[#11132B]" />
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="space-y-7"
        >
          {/* Headline State KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: isHindi ? "कुल सीटें" : "Total Seats",
                value: String(overview?.totalConstituencies ?? metrics?.totalSeats ?? 0),
                sub: `${overview?.totalElections ?? metrics?.electionsCount ?? 0} election cycles`,
                icon: Layers,
              },
              {
                label: isHindi ? "प्रमुख विजेता दल" : "Winning Party",
                value: metrics?.winningParty || data?.parties[0]?.abbreviation || "N/A",
                sub: `${metrics?.winningPartySeats ?? data?.parties[0]?.winsCount ?? 0} seats won`,
                icon: Award,
              },
              {
                label: isHindi ? "प्रमुख वोट शेयर" : "Top Vote Share",
                value: `${(
                  metrics?.winningPartyVoteSharePct ??
                  data?.parties[0]?.voteSharePct ??
                  0
                ).toFixed(1)}%`,
                sub: `${formatCompactVotes(overview?.totalVotes ?? 0)} total votes`,
                icon: BarChart3,
              },
              {
                label: isHindi ? "उम्मीदवार एवं दल" : "Candidates & Parties",
                value: `${(overview?.totalCandidates ?? 0).toLocaleString()}`,
                sub: `${overview?.totalParties ?? 0} political parties`,
                icon: Users,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <GlassCard key={card.label} padding="sm" hoverGlow={false} className="sm:p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#5F6388] dark:text-[#9CA3AF]">
                      {card.label}
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-2 font-display text-3xl font-extrabold text-[#1A1745] dark:text-[#F4F3FF]">
                    {card.value}
                  </div>
                  <p className="mt-1 text-xs text-[#5F6388] dark:text-[#B4B9DF]">{card.sub}</p>
                </GlassCard>
              );
            })}
          </div>

          {/* Charts Grid: Party Breakdown + Multi-Year Trend */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Party Seat Share Chart */}
            <GlassCard padding="md" hoverGlow={false} className="lg:col-span-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Flag className="h-4 w-4 text-[#4C2FE5]" />
                  <h2 className="font-display text-lg font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                    {isHindi ? "दलवार जीत विश्लेषण" : "Party Performance (Seats Won)"}
                  </h2>
                </div>
                <span className="text-xs font-medium text-[#5F6388]">
                  Top {Math.min(8, data?.parties.length || 0)} Parties
                </span>
              </div>

              {data && data.parties.length > 0 ? (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={data.parties.slice(0, 8)}
                      margin={{ top: 10, right: 12, left: -12, bottom: 10 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="abbreviation" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip
                        formatter={(val: unknown) => [String(val ?? 0), "Seats Won"]}
                      />
                      <Bar dataKey="winsCount" radius={[8, 8, 0, 0]}>
                        {data.parties.slice(0, 8).map((party) => (
                          <Cell
                            key={party.id}
                            fill={getPartyColor(party.abbreviation, party.colorHex)}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="py-12 text-center text-xs text-[#5F6388]">
                  No party records available for this selection.
                </p>
              )}
            </GlassCard>

            {/* Historical Voter Turnout / Votes Across Cycles */}
            <GlassCard padding="md" hoverGlow={false} className="lg:col-span-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-[#4C2FE5]" />
                  <h2 className="font-display text-lg font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                    {isHindi ? "ऐतिहासिक मतदान रुझान" : "Historical Votes Polled Trend"}
                  </h2>
                </div>
                <span className="text-xs font-medium text-[#5F6388]">
                  All Recorded Cycles
                </span>
              </div>

              {data && data.trends.length > 0 ? (
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={data.trends}
                      margin={{ top: 10, right: 12, left: 4, bottom: 10 }}
                    >
                      <defs>
                        <linearGradient id="stateVotesFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#4C2FE5" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#4C2FE5" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                      <XAxis dataKey="year" tick={{ fontSize: 11 }} />
                      <YAxis
                        tick={{ fontSize: 11 }}
                        tickFormatter={(val) => formatCompactVotes(Number(val))}
                      />
                      <Tooltip
                        formatter={(val: unknown) => [
                          Number(val ?? 0).toLocaleString(),
                          "Total Votes",
                        ]}
                      />
                      <Area
                        type="monotone"
                        dataKey="totalVotes"
                        stroke="#4C2FE5"
                        strokeWidth={2.5}
                        fill="url(#stateVotesFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <p className="py-12 text-center text-xs text-[#5F6388]">
                  No historical trend points available.
                </p>
              )}
            </GlassCard>
          </div>

          {/* Constituencies & Top Candidates */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Constituencies */}
            <GlassCard padding="md" hoverGlow={false} className="lg:col-span-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#4C2FE5]" />
                  <h2 className="font-display text-lg font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                    {isHindi ? "प्रमुख निर्वाचन क्षेत्र" : "Constituencies Breakdown"}
                  </h2>
                </div>
                <Link
                  to={`/candidates?state=${encodeURIComponent(decodedState)}`}
                  className="text-xs font-semibold text-[#4C2FE5] hover:underline"
                >
                  Explore all
                </Link>
              </div>

              <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
                {(data?.constituencies || []).slice(0, 20).map((c) => (
                  <Link
                    key={c.id}
                    to={`/candidates?state=${encodeURIComponent(decodedState)}&constituency=${encodeURIComponent(c.name)}`}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#D9D5FF]/70 bg-[#FAFAFF] px-3.5 py-2.5 text-xs transition hover:border-[#4C2FE5]/50 hover:bg-[#F3F0FF]/60 dark:border-[#2C2F5A] dark:bg-[#171936]"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                        {c.name}
                      </p>
                      <p className="text-[11px] text-[#5F6388] dark:text-[#B4B9DF]">
                        {c.level} {c.type ? `· ${c.type}` : ""} · {c.candidatesCount} candidates
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-[#4C2FE5] dark:text-[#A5B4FC]">
                        {formatCompactVotes(c.totalVotes)} votes
                      </p>
                      <p className="text-[10px] text-[#5F6388]">{c.winsCount} wins</p>
                    </div>
                  </Link>
                ))}
              </div>
            </GlassCard>

            {/* Top Candidates */}
            <GlassCard padding="md" hoverGlow={false} className="lg:col-span-6">
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-[#4C2FE5]" />
                  <h2 className="font-display text-lg font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                    {isHindi ? "प्रमुख उम्मीदवार" : "Top Candidates in State"}
                  </h2>
                </div>
                <Link
                  to={`/candidates?state=${encodeURIComponent(decodedState)}`}
                  className="text-xs font-semibold text-[#4C2FE5] hover:underline"
                >
                  View directory
                </Link>
              </div>

              <div className="max-h-96 space-y-2.5 overflow-y-auto pr-1">
                {(data?.candidates?.topCandidates || []).map((cand) => (
                  <Link
                    key={cand.id}
                    to={`/candidates/${cand.id}`}
                    className="group flex items-center justify-between gap-3 rounded-2xl border border-[#D9D5FF]/70 bg-[#FAFAFF] px-3.5 py-2.5 text-xs transition hover:border-[#4C2FE5]/50 hover:bg-[#F3F0FF]/60 dark:border-[#2C2F5A] dark:bg-[#171936]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-bold text-[#1A1745] group-hover:text-[#4C2FE5] dark:text-[#F4F3FF]">
                          {cand.name}
                        </span>
                        <span
                          className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: getPartyColor(cand.partyShort) }}
                        >
                          {cand.partyShort}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#5F6388] dark:text-[#B4B9DF]">
                        {cand.winsCount} wins / {cand.contestsCount} contests ·{" "}
                        {formatCompactVotes(cand.totalVotes)} total votes
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[#5F6388] group-hover:text-[#4C2FE5]" />
                  </Link>
                ))}
              </div>
            </GlassCard>
          </div>
        </motion.div>
      )}
    </div>
  );
};
