import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  BarChart3,
  Calendar,
  Compass,
  Gavel,
  GraduationCap,
  IndianRupee,
  Layers,
  MapPin,
  Percent,
  Search,
  Users,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { getApiErrorMessage } from "@/services/api";
import { analyticsService, ExplorerStateMetric } from "@/services/analytics.service";
import { GlassCard } from "@/components/GlassCard";
import { Badge } from "@/components/ui/badge";
import { IndiaElectionMap } from "@/components/explorer/IndiaElectionMap";
import {
  EXPLORER_VISUAL_MODES,
  ExplorerVisualMode,
  formatCompactVotes,
  getPartyColor,
} from "@/utils/indiaMapHelpers";

const YEAR_OPTIONS: Array<{ value: number | "all"; label: string }> = [
  { value: 2004, label: "2004" },
  { value: 2009, label: "2009" },
  { value: 2014, label: "2014" },
  { value: 2019, label: "2019" },
  { value: 2024, label: "2024" },
  { value: "all", label: "All Years" },
];

const MODE_ICON_MAP: Record<ExplorerVisualMode, React.FC<{ className?: string }>> = {
  winningParty: Award,
  voteShare: Percent,
  turnout: Users,
  assets: IndianRupee,
  criminalCases: Gavel,
  education: GraduationCap,
};

export const ElectionExplorer: React.FC = () => {
  const { isHindi } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialYearRaw = searchParams.get("year");
  const initialYear: number | "all" =
    initialYearRaw === "all"
      ? "all"
      : initialYearRaw && !Number.isNaN(parseInt(initialYearRaw, 10))
        ? parseInt(initialYearRaw, 10)
        : 2019;

  const initialType = searchParams.get("type") || "";
  const initialMode = (searchParams.get("mode") as ExplorerVisualMode) || "winningParty";

  const [selectedYear, setSelectedYear] = useState<number | "all">(initialYear);
  const [electionType, setElectionType] = useState<string>(initialType);
  const [visualMode, setVisualMode] = useState<ExplorerVisualMode>(
    EXPLORER_VISUAL_MODES.some((m) => m.id === initialMode) ? initialMode : "winningParty"
  );
  const [stateFilter, setStateFilter] = useState("");
  const [states, setStates] = useState<ExplorerStateMetric[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const next = new URLSearchParams();
    next.set("year", String(selectedYear));
    if (electionType) next.set("type", electionType);
    if (visualMode !== "winningParty") next.set("mode", visualMode);
    setSearchParams(next, { replace: true });
  }, [selectedYear, electionType, visualMode, setSearchParams]);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setError(null);

    analyticsService
      .getExplorerStates({
        ...(selectedYear !== "all" ? { year: selectedYear } : {}),
        ...(electionType ? { type: electionType } : {}),
      })
      .then((rows) => {
        if (!active) return;
        setStates(rows);
      })
      .catch((err) => {
        if (!active) return;
        setError(getApiErrorMessage(err, "Unable to fetch India election explorer analytics."));
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedYear, electionType]);

  const activeStates = useMemo(
    () => states.filter((s) => s.resultsCount > 0 || s.totalSeats > 0),
    [states]
  );

  const filteredLeaderboard = useMemo(() => {
    const q = stateFilter.trim().toLowerCase();
    const sorted = [...activeStates].sort((a, b) => b.totalSeats - a.totalSeats);
    if (!q) return sorted;
    return sorted.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.winningParty || "").toLowerCase().includes(q)
    );
  }, [activeStates, stateFilter]);

  const summary = useMemo(() => {
    const totalSeats = activeStates.reduce((acc, s) => acc + s.totalSeats, 0);
    const totalVotes = activeStates.reduce((acc, s) => acc + s.totalVotes, 0);
    const totalCandidates = activeStates.reduce((acc, s) => acc + s.candidatesCount, 0);
    const partySeatCount = new Map<string, number>();
    for (const s of activeStates) {
      if (s.winningParty) {
        partySeatCount.set(
          s.winningParty,
          (partySeatCount.get(s.winningParty) || 0) + (s.winningPartySeats || 1)
        );
      }
    }
    let leadingParty = "N/A";
    let topSeats = -1;
    partySeatCount.forEach((count, abbr) => {
      if (count > topSeats) {
        topSeats = count;
        leadingParty = abbr;
      }
    });

    return {
      statesActive: activeStates.length,
      totalSeats,
      totalVotes,
      totalCandidates,
      leadingParty,
    };
  }, [activeStates]);

  const handleOpenStateDashboard = (stateName: string) => {
    const qs = new URLSearchParams();
    if (selectedYear !== "all") qs.set("year", String(selectedYear));
    if (electionType) qs.set("type", electionType);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    navigate(`/explorer/state/${encodeURIComponent(stateName)}${suffix}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Hero Header */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="mb-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-end"
      >
        <div className="max-w-2xl">
          <Badge variant="blue" className="mb-3 gap-2 px-3.5 py-1 text-xs uppercase tracking-wider">
            <Compass className="h-3.5 w-3.5 text-[#4C2FE5]" />
            <span>{isHindi ? "इंटरैक्टिव भारत चुनाव मानचित्र" : "Interactive Electoral Cartography"}</span>
          </Badge>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#1A1745] sm:text-4xl lg:text-[42px] dark:text-[#F4F3FF]">
            {isHindi ? "इलेक्शन " : "India Election "}
            <span className="text-gradient-accent">
              {isHindi ? "एक्सप्लोरर" : "Explorer"}
            </span>
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#5F6388] sm:text-base dark:text-[#B4B9DF]">
            {isHindi
              ? "हर राज्य और केंद्र शासित प्रदेश के चुनावी नतीजे, विजेता दल, वोट शेयर और उम्मीदवार आँकड़े देखें। विस्तृत राज्य डैशबोर्ड खोलने के लिए किसी भी राज्य पर क्लिक करें।"
              : "Explore state-by-state electoral performance, winning parties, vote shares, and candidate disclosures across Indian election cycles. Click any state to open its dedicated dashboard."}
          </p>
        </div>

        {/* Year + Election Type Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-[#D9D5FF] bg-white/90 p-1.5 shadow-sm backdrop-blur-xl dark:border-[#2C2F5A] dark:bg-[#11132B]/90">
            <Calendar className="ml-2 mr-1 h-3.5 w-3.5 text-[#4C2FE5]" />
            {YEAR_OPTIONS.map((yr) => {
              const active = selectedYear === yr.value;
              return (
                <button
                  key={String(yr.value)}
                  type="button"
                  onClick={() => setSelectedYear(yr.value)}
                  className={
                    active
                      ? "rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-3 py-1.5 text-xs font-bold text-white shadow-sm transition"
                      : "rounded-xl px-3 py-1.5 text-xs font-semibold text-[#5F6388] transition hover:bg-[#F3F0FF] hover:text-[#1A1745] dark:text-[#B4B9DF] dark:hover:bg-[#1B1E42]"
                  }
                >
                  {yr.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 rounded-2xl border border-[#D9D5FF] bg-white/90 p-1.5 shadow-sm backdrop-blur-xl dark:border-[#2C2F5A] dark:bg-[#11132B]/90">
            {[
              { id: "", label: isHindi ? "सभी" : "All" },
              { id: "GE", label: isHindi ? "लोकसभा (GE)" : "Lok Sabha" },
              { id: "AE", label: isHindi ? "विधानसभा (AE)" : "Assembly" },
            ].map((tOpt) => (
              <button
                key={tOpt.id || "all"}
                type="button"
                onClick={() => setElectionType(tOpt.id)}
                className={
                  electionType === tOpt.id
                    ? "rounded-xl bg-[#F3F0FF] px-3 py-1.5 text-xs font-bold text-[#4C2FE5] dark:bg-[#232654] dark:text-[#C7C2FF]"
                    : "rounded-xl px-3 py-1.5 text-xs font-semibold text-[#5F6388] hover:text-[#1A1745] dark:text-[#B4B9DF]"
                }
              >
                {tOpt.label}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* Visualization Mode Switcher */}
      <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {EXPLORER_VISUAL_MODES.map((m) => {
          const Icon = MODE_ICON_MAP[m.id];
          const active = visualMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setVisualMode(m.id)}
              className={
                active
                  ? "flex items-center gap-2.5 rounded-2xl border border-[#4C2FE5] bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-3.5 py-2.5 text-left text-xs font-bold text-white shadow-[0_10px_25px_-8px_rgba(76,47,229,0.45)] transition-all"
                  : "flex items-center gap-2.5 rounded-2xl border border-[#D9D5FF] bg-white/90 px-3.5 py-2.5 text-left text-xs font-semibold text-[#5F6388] transition-all hover:border-[#8B6CFF] hover:bg-[#F3F0FF]/70 hover:text-[#1A1745] dark:border-[#2C2F5A] dark:bg-[#11132B]/90 dark:text-[#B4B9DF] dark:hover:bg-[#191C3E]"
              }
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? "text-white" : "text-[#4C2FE5]"}`} />
              <span className="truncate">{isHindi ? m.labelHi : m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Error or Empty Year Notice */}
      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-4 text-xs text-[#DC2626] dark:text-[#FCA5A5]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!isLoading && !error && activeStates.length === 0 && (
        <div className="mb-6 flex flex-col justify-between gap-3 rounded-2xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-xs text-[#92400E] sm:flex-row sm:items-center dark:text-[#FCD34D]">
          <span>
            No election records were found in the database for <strong>{selectedYear}</strong>
            {electionType ? ` (${electionType})` : ""}. Select <strong>2019</strong>,{" "}
            <strong>2014</strong>, or <strong>All Years</strong> to explore verified TCPD state data.
          </span>
          <button
            type="button"
            onClick={() => setSelectedYear(2019)}
            className="shrink-0 rounded-xl bg-[#4C2FE5] px-3.5 py-1.5 font-semibold text-white"
          >
            Load 2019 Cycle
          </button>
        </div>
      )}

      {/* Main Split View: India SVG Map + Live State Intelligence Directory */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Interactive Map Column */}
        <div className="lg:col-span-7">
          <IndiaElectionMap
            states={states}
            mode={visualMode}
            selectedYear={selectedYear}
            onSelectState={handleOpenStateDashboard}
            isLoading={isLoading}
          />
        </div>

        {/* Summary KPIs + State Leaderboard */}
        <div className="space-y-5 lg:col-span-5">
          {/* KPI Grid */}
          <div className="grid grid-cols-2 gap-3">
            {[
              {
                label: isHindi ? "सक्रिय राज्य/केंद्र शासित प्रदेश" : "Active States / UTs",
                value: String(summary.statesActive),
                icon: MapPin,
              },
              {
                label: isHindi ? "कुल सीटें / क्षेत्र" : "Seats Tracked",
                value: summary.totalSeats.toLocaleString(),
                icon: Layers,
              },
              {
                label: isHindi ? "अग्रणी दल" : "Leading Party",
                value: summary.leadingParty,
                icon: Award,
              },
              {
                label: isHindi ? "दर्ज कुल मत" : "Votes Polled",
                value: formatCompactVotes(summary.totalVotes),
                icon: BarChart3,
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <GlassCard key={kpi.label} padding="sm" hoverGlow={false} className="sm:p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6388] dark:text-[#9CA3AF]">
                      {kpi.label}
                    </span>
                    <Icon className="h-3.5 w-3.5 text-[#4C2FE5]" />
                  </div>
                  <div className="mt-1.5 font-display text-2xl font-extrabold text-[#1A1745] dark:text-[#F4F3FF]">
                    {isLoading ? "—" : kpi.value}
                  </div>
                </GlassCard>
              );
            })}
          </div>

          {/* Clickable State Directory */}
          <GlassCard padding="sm" hoverGlow={false} className="sm:p-5">
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                  {isHindi ? "राज्यवार चुनाव स्थिति" : "States & UTs Overview"}
                </h2>
                <p className="text-[11px] text-[#5F6388] dark:text-[#B4B9DF]">
                  {isHindi
                    ? "राज्य डैशबोर्ड देखने के लिए किसी भी पंक्ति पर क्लिक करें"
                    : "Select any state to open its full electoral dashboard"}
                </p>
              </div>
            </div>

            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5F6388]" />
              <input
                type="text"
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                placeholder={isHindi ? "राज्य या दल खोजें..." : "Search state or winning party..."}
                className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] py-2 pl-9 pr-3 text-xs text-[#1A1745] focus:border-[#4C2FE5] focus:outline-none dark:border-[#2C2F5A] dark:bg-[#171936] dark:text-[#F4F3FF]"
              />
            </div>

            <div className="max-h-[430px] space-y-2 overflow-y-auto pr-1">
              {isLoading ? (
                [0, 1, 2, 3, 4, 5].map((idx) => (
                  <div
                    key={idx}
                    className="h-14 animate-pulse rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF]/50 dark:border-[#2C2F5A] dark:bg-[#171936]"
                  />
                ))
              ) : filteredLeaderboard.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#5F6388]">
                  No states match your current filter.
                </p>
              ) : (
                filteredLeaderboard.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => handleOpenStateDashboard(st.name)}
                    className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-[#D9D5FF]/80 bg-[#FAFAFF] px-3.5 py-2.5 text-left transition-all hover:border-[#4C2FE5]/60 hover:bg-[#F3F0FF]/70 dark:border-[#2C2F5A] dark:bg-[#171936] dark:hover:border-[#8B6CFF] dark:hover:bg-[#1D2047]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-display text-xs font-bold text-[#1A1745] group-hover:text-[#4C2FE5] dark:text-[#F4F3FF]">
                          {st.name}
                        </span>
                        {st.winningParty && (
                          <span
                            className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                            style={{
                              backgroundColor: getPartyColor(
                                st.winningParty,
                                st.winningPartyColor
                              ),
                            }}
                          >
                            {st.winningParty}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#5F6388] dark:text-[#B4B9DF]">
                        {st.totalSeats} seats ·{" "}
                        {(st.winningPartyVoteSharePct || st.voteSharePct).toFixed(1)}% share ·{" "}
                        {formatCompactVotes(st.averageVotes)} avg/seat
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[#5F6388] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4C2FE5]" />
                  </button>
                ))
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};
