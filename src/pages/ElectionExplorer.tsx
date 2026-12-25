import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowUpRight,
  Award,
  BarChart3,
  Building2,
  Calendar,
  Compass,
  Gavel,
  GraduationCap,
  IndianRupee,
  Landmark,
  Percent,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import {
  findRulingGovernment,
  RULING_GOVERNMENTS,
  RULING_PALETTE,
} from "@/config/rulingGovernments";
import { useLanguage } from "@/context/LanguageContext";
import { getApiErrorMessage } from "@/services/api";
import { analyticsService, ExplorerStateMetric } from "@/services/analytics.service";
import { GlassCard } from "@/components/GlassCard";
import { Badge } from "@/components/ui/badge";
import { IndiaElectionMap } from "@/components/explorer/IndiaElectionMap";
import { PartyBadgeLogo } from "@/components/explorer/PartyBadgeLogo";
import {
  EXPLORER_VISUAL_MODES,
  ExplorerVisualMode,
  formatCompactVotes,
  normalizeStateKey,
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
  rulingParty: Landmark,
  voteShare: Percent,
  turnout: Users,
  assets: IndianRupee,
  criminalCases: Gavel,
  education: GraduationCap,
  womenRepresentation: Sparkles,
  electionYear: Award,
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
  const initialMode = (searchParams.get("mode") as ExplorerVisualMode) || "rulingParty";

  const [selectedYear, setSelectedYear] = useState<number | "all">(initialYear);
  const [electionType, setElectionType] = useState<string>(initialType);
  const [visualMode, setVisualMode] = useState<ExplorerVisualMode>(
    EXPLORER_VISUAL_MODES.some((m) => m.id === initialMode) ? initialMode : "rulingParty"
  );
  const [stateFilter, setStateFilter] = useState("");
  const [states, setStates] = useState<ExplorerStateMetric[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const next = new URLSearchParams();
    if (visualMode !== "rulingParty") next.set("mode", visualMode);
    if (selectedYear !== 2019) next.set("year", String(selectedYear));
    if (electionType) next.set("type", electionType);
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
        if (active) setStates(rows);
      })
      .catch((err) => {
        if (active) {
          setError(getApiErrorMessage(err, "Unable to fetch India election analytics."));
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedYear, electionType]);

  const dbByStateKey = useMemo(() => {
    const map = new Map<string, ExplorerStateMetric>();
    for (const s of states) {
      map.set(normalizeStateKey(s.name), s);
    }
    return map;
  }, [states]);

  const coalitionBreakdown = useMemo(() => {
    let ndaCount = 0;
    let incIndiaCount = 0;
    let regionalOthersCount = 0;
    let centralCount = 0;

    for (const st of RULING_GOVERNMENTS) {
      if (!st.hasLegislature) {
        centralCount += 1;
      } else if (st.alliance === "NDA") {
        ndaCount += 1;
      } else if (st.alliance === "INDIA" || st.alliance === "UDF" || st.partyShort === "INC") {
        incIndiaCount += 1;
      } else {
        regionalOthersCount += 1;
      }
    }
    return { ndaCount, incIndiaCount, regionalOthersCount, centralCount };
  }, []);

  const filteredDirectory = useMemo(() => {
    const q = stateFilter.trim().toLowerCase();
    return RULING_GOVERNMENTS.filter((st) => {
      if (!q) return true;
      return (
        st.stateName.toLowerCase().includes(q) ||
        st.rulingParty.toLowerCase().includes(q) ||
        st.partyShort.toLowerCase().includes(q) ||
        st.alliance.toLowerCase().includes(q) ||
        st.chiefMinister.toLowerCase().includes(q)
      );
    });
  }, [stateFilter]);

  const handleOpenStateDashboard = (stateName: string) => {
    const ruling = findRulingGovernment(stateName);
    const targetName = ruling?.aliases[0] || ruling?.stateName || stateName;
    const qs = new URLSearchParams();
    if (selectedYear !== "all") qs.set("year", String(selectedYear));
    if (electionType) qs.set("type", electionType);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    navigate(`/explorer/state/${encodeURIComponent(targetName)}${suffix}`);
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
            <span>
              {isHindi
                ? "भारत की राजनीतिक एवं चुनावी मानचित्रावली"
                : "National Political & Electoral Explorer"}
            </span>
          </Badge>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#1A1745] sm:text-4xl lg:text-[42px] dark:text-[#F4F3FF]">
            {isHindi ? "भारत चुनाव " : "India Election "}
            <span className="text-gradient-accent">
              {isHindi ? "मानचित्र एवं विश्लेषण" : "Explorer"}
            </span>
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#5F6388] sm:text-base dark:text-[#B4B9DF]">
            {isHindi
              ? "प्रत्येक राज्य और केंद्र शासित प्रदेश की वर्तमान सत्तारूढ़ सरकार, गठबंधन, विधानसभा सीटें और ऐतिहासिक चुनावी आँकड़े देखें।"
              : "Immediate political overview of every Indian State and Union Territory by current ruling government, plus interactive database layers for vote share, turnout, and candidate disclosures."}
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
                  onClick={() => {
                    setSelectedYear(yr.value);
                    if (visualMode === "rulingParty") {
                      setVisualMode("electionYear");
                    }
                  }}
                  className={
                    active && visualMode !== "rulingParty"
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
              { id: "GE", label: isHindi ? "लोकसभा" : "Lok Sabha" },
              { id: "AE", label: isHindi ? "विधानसभा" : "Assembly" },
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

      {/* Multi-Layer Mode Switcher */}
      <div className="mb-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
        {EXPLORER_VISUAL_MODES.map((m) => {
          const Icon = MODE_ICON_MAP[m.id];
          const active = visualMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setVisualMode(m.id)}
              title={m.description}
              className={
                active
                  ? "flex items-center gap-2 rounded-2xl border border-[#4C2FE5] bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-3 py-2.5 text-left text-xs font-bold text-white shadow-[0_10px_25px_-8px_rgba(76,47,229,0.45)] transition-all"
                  : "flex items-center gap-2 rounded-2xl border border-[#D9D5FF] bg-white/90 px-3 py-2.5 text-left text-xs font-semibold text-[#5F6388] transition-all hover:border-[#8B6CFF] hover:bg-[#F3F0FF]/70 hover:text-[#1A1745] dark:border-[#2C2F5A] dark:bg-[#11132B]/90 dark:text-[#B4B9DF] dark:hover:bg-[#191C3E]"
              }
            >
              <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? "text-white" : "text-[#4C2FE5]"}`} />
              <span className="truncate">{isHindi ? m.labelHi : m.label}</span>
            </button>
          );
        })}
      </div>

      {/* Error Notice */}
      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-4 text-xs text-[#DC2626] dark:text-[#FCA5A5]">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Split View: India SVG Map + Current Governments Directory */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <IndiaElectionMap
            states={states}
            mode={visualMode}
            selectedYear={selectedYear}
            onSelectState={handleOpenStateDashboard}
            isLoading={isLoading}
          />
        </div>

        <div className="space-y-5 lg:col-span-5">
          {/* Coalition / Ruling Government Summary KPIs */}
          <div className="grid grid-cols-2 gap-3">
            {[
              {
                label: isHindi ? "NDA / भाजपा शासित" : "NDA / BJP Governed",
                value: coalitionBreakdown.ndaCount,
                color: RULING_PALETTE.bjpNda,
                icon: Landmark,
              },
              {
                label: isHindi ? "कांग्रेस / INDIA शासित" : "INC / INDIA Governed",
                value: coalitionBreakdown.incIndiaCount,
                color: RULING_PALETTE.inc,
                icon: Award,
              },
              {
                label: isHindi ? "क्षेत्रीय / AAP शासित" : "AAP / Regional Parties",
                value: coalitionBreakdown.regionalOthersCount,
                color: RULING_PALETTE.aap,
                icon: BarChart3,
              },
              {
                label: isHindi ? "केंद्र शासित (बिना विधायिका)" : "UT Admin (No Legislature)",
                value: coalitionBreakdown.centralCount,
                color: RULING_PALETTE.noLegislature,
                icon: Building2,
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <GlassCard key={kpi.label} padding="sm" hoverGlow={false} className="sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[10px] font-bold uppercase tracking-wider text-[#5F6388] dark:text-[#9CA3AF]">
                      {kpi.label}
                    </span>
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-white"
                      style={{ backgroundColor: kpi.color }}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                  </div>
                  <div className="mt-1.5 font-display text-2xl font-extrabold text-[#1A1745] dark:text-[#F4F3FF]">
                    {kpi.value}
                  </div>
                </GlassCard>
              );
            })}
          </div>

          {/* Searchable States & UTs Directory */}
          <GlassCard padding="sm" hoverGlow={false} className="sm:p-5">
            <div className="mb-3">
              <h2 className="font-display text-base font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                {isHindi ? "राज्य और केंद्र शासित प्रदेश सरकारें" : "States & UTs Governing Directory"}
              </h2>
              <p className="text-[11px] text-[#5F6388] dark:text-[#B4B9DF]">
                {isHindi
                  ? "सत्तारूढ़ दल, मुख्यमंत्री और डैशबोर्ड देखने के लिए क्लिक करें"
                  : "All 36 States & UTs — click any row for full State Dashboard"}
              </p>
            </div>

            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5F6388]" />
              <input
                type="text"
                value={stateFilter}
                onChange={(e) => setStateFilter(e.target.value)}
                placeholder={
                  isHindi
                    ? "राज्य, दल, मुख्यमंत्री या गठबंधन खोजें..."
                    : "Search state, party, CM, or alliance..."
                }
                className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] py-2 pl-9 pr-3 text-xs text-[#1A1745] focus:border-[#4C2FE5] focus:outline-none dark:border-[#2C2F5A] dark:bg-[#171936] dark:text-[#F4F3FF]"
              />
            </div>

            <div className="max-h-[450px] space-y-2 overflow-y-auto pr-1">
              {filteredDirectory.map((st) => {
                const dbMatch =
                  dbByStateKey.get(normalizeStateKey(st.stateName)) ||
                  st.aliases
                    .map((a) => dbByStateKey.get(normalizeStateKey(a)))
                    .find(Boolean);

                return (
                  <button
                    key={st.stateCode}
                    type="button"
                    onClick={() => handleOpenStateDashboard(st.stateName)}
                    className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-[#D9D5FF]/80 bg-[#FAFAFF] px-3.5 py-2.5 text-left transition-all hover:border-[#4C2FE5]/60 hover:bg-[#F3F0FF]/70 dark:border-[#2C2F5A] dark:bg-[#171936] dark:hover:border-[#8B6CFF] dark:hover:bg-[#1D2047]"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-display text-xs font-bold text-[#1A1745] group-hover:text-[#4C2FE5] dark:text-[#F4F3FF]">
                          {st.stateName}
                        </span>
                        <PartyBadgeLogo
                          partyShort={st.partyShort}
                          partyLogo={st.partyLogo}
                          partyColor={st.partyColor}
                        />
                        <span className="rounded-md bg-[#F3F0FF] px-1.5 py-0.5 text-[10px] font-semibold text-[#4C2FE5] dark:bg-[#232654] dark:text-[#C7C2FF]">
                          {st.alliance}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-[11px] text-[#5F6388] dark:text-[#B4B9DF]">
                        {st.chiefMinister} ·{" "}
                        {st.hasLegislature
                          ? `${st.totalAssemblySeats} seats`
                          : "No Legislature"}{" "}
                        {st.lastElectionYear ? `· ${st.lastElectionYear}` : ""}
                        {dbMatch && dbMatch.totalVotes > 0
                          ? ` · DB: ${formatCompactVotes(dbMatch.averageVotes)} avg/seat`
                          : ""}
                      </p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-[#5F6388] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4C2FE5]" />
                  </button>
                );
              })}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};
