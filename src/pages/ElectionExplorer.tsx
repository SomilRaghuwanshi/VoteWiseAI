import React, { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Award,
  BarChart3,
  Building2,
  Compass,
  Landmark,
  Layers,
  MapPin,
  Percent,
  Search,
  Shield,
} from "lucide-react";
import {
  getAllianceColor,
  RULING_GOVERNMENTS,
  RULING_PALETTE,
  TOTAL_LOK_SABHA_SEATS,
} from "@/config/rulingGovernments";
import { useLanguage } from "@/context/LanguageContext";
import { GlassCard } from "@/components/GlassCard";
import { Badge } from "@/components/ui/badge";
import { IndiaElectionMap } from "@/components/explorer/IndiaElectionMap";
import { PartyBadgeLogo } from "@/components/explorer/PartyBadgeLogo";
import { EXPLORER_VISUAL_MODES, ExplorerVisualMode } from "@/utils/indiaMapHelpers";

const MODE_ICON_MAP: Record<ExplorerVisualMode, React.FC<{ className?: string }>> = {
  rulingParty: Landmark,
  turnout: Percent,
  lokSabhaSeats: Layers,
  alliance: Shield,
};

export const ElectionExplorer: React.FC = () => {
  const { isHindi } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialMode = (searchParams.get("mode") as ExplorerVisualMode) || "rulingParty";
  const [visualMode, setVisualMode] = useState<ExplorerVisualMode>(
    EXPLORER_VISUAL_MODES.some((m) => m.id === initialMode) ? initialMode : "rulingParty"
  );
  const [stateFilter, setStateFilter] = useState("");

  const handleModeChange = (mode: ExplorerVisualMode) => {
    setVisualMode(mode);
    const next = new URLSearchParams();
    if (mode !== "rulingParty") next.set("mode", mode);
    setSearchParams(next, { replace: true });
  };

  const summaryCards = useMemo(() => {
    if (visualMode === "turnout") {
      const sorted = [...RULING_GOVERNMENTS].sort(
        (a, b) => b.latestTurnoutPct - a.latestTurnoutPct
      );
      const avg =
        RULING_GOVERNMENTS.reduce((sum, s) => sum + s.latestTurnoutPct, 0) /
        RULING_GOVERNMENTS.length;
      const highest = sorted[0];
      const lowest = sorted[sorted.length - 1];
      return [
        {
          label: isHindi ? "उच्चतम मतदान" : "Highest Turnout",
          value: `${highest.latestTurnoutPct.toFixed(2)}%`,
          sub: `${highest.stateName} (${highest.latestTurnoutElection})`,
          color: "#065F46",
          icon: Percent,
        },
        {
          label: isHindi ? "औसत राज्य/UT मतदान" : "Average Turnout",
          value: `${avg.toFixed(2)}%`,
          sub: "Across 36 States & UTs",
          color: "#10B981",
          icon: BarChart3,
        },
        {
          label: isHindi ? "न्यूनतम मतदान" : "Lowest Turnout",
          value: `${lowest.latestTurnoutPct.toFixed(2)}%`,
          sub: `${lowest.stateName} (${lowest.latestTurnoutElection})`,
          color: "#6B7280",
          icon: MapPin,
        },
        {
          label: isHindi ? "कुल क्षेत्र" : "States & UTs",
          value: String(RULING_GOVERNMENTS.length),
          sub: "Assembly & UT Lok Sabha figures",
          color: RULING_PALETTE.inc,
          icon: Landmark,
        },
      ];
    }

    if (visualMode === "lokSabhaSeats") {
      const sorted = [...RULING_GOVERNMENTS].sort(
        (a, b) => b.lokSabhaSeats - a.lokSabhaSeats
      );
      const top = sorted[0];
      const top3Sum = sorted.slice(0, 3).reduce((sum, s) => sum + s.lokSabhaSeats, 0);
      return [
        {
          label: isHindi ? "कुल लोकसभा सीटें" : "Total Lok Sabha Seats",
          value: String(TOTAL_LOK_SABHA_SEATS),
          sub: "Across all 36 States & UTs",
          color: "#1E3A8A",
          icon: Layers,
        },
        {
          label: isHindi ? "सर्वाधिक सीटों वाला राज्य" : "Largest State",
          value: `${top.lokSabhaSeats}`,
          sub: `${top.stateName} (${((top.lokSabhaSeats / TOTAL_LOK_SABHA_SEATS) * 100).toFixed(1)}%)`,
          color: "#2563EB",
          icon: Award,
        },
        {
          label: isHindi ? "शीर्ष 3 राज्य (UP+MH+WB)" : "Top 3 States Combined",
          value: `${top3Sum}`,
          sub: `${((top3Sum / TOTAL_LOK_SABHA_SEATS) * 100).toFixed(1)}% of Lok Sabha`,
          color: "#3B82F6",
          icon: BarChart3,
        },
        {
          label: isHindi ? "एकल-सीट राज्य/UT" : "Single-Seat Regions",
          value: String(RULING_GOVERNMENTS.filter((s) => s.lokSabhaSeats === 1).length),
          sub: "1 constituency each",
          color: "#60A5FA",
          icon: MapPin,
        },
      ];
    }

    // Ruling Party & Political Alliance share coalition summary counts
    let ndaCount = 0;
    let indiaCount = 0;
    let otherCount = 0;
    let centralCount = 0;

    for (const st of RULING_GOVERNMENTS) {
      if (st.allianceCategory === "NDA") ndaCount += 1;
      else if (st.allianceCategory === "INDIA") indiaCount += 1;
      else if (st.allianceCategory === "Central Administration") centralCount += 1;
      else otherCount += 1;
    }

    return [
      {
        label: isHindi ? "NDA शासित" : "NDA Governed",
        value: String(ndaCount),
        sub: "BJP & NDA allies",
        color: getAllianceColor("NDA"),
        icon: Landmark,
      },
      {
        label: isHindi ? "INDIA शासित" : "INDIA Bloc",
        value: String(indiaCount),
        sub: "INC, SP, JMM, AAP, JKNC",
        color: getAllianceColor("INDIA"),
        icon: Award,
      },
      {
        label: isHindi ? "अन्य क्षेत्रीय दल" : "Other Regional",
        value: String(otherCount),
        sub: "TVK, ZPM",
        color: getAllianceColor("Other"),
        icon: Shield,
      },
      {
        label: isHindi ? "केंद्र शासित (UT)" : "Central Admin (UT)",
        value: String(centralCount),
        sub: "No Legislature",
        color: getAllianceColor("Central Administration"),
        icon: Building2,
      },
    ];
  }, [isHindi, visualMode]);

  const filteredDirectory = useMemo(() => {
    const q = stateFilter.trim().toLowerCase();
    const list = RULING_GOVERNMENTS.filter((st) => {
      if (!q) return true;
      return (
        st.stateName.toLowerCase().includes(q) ||
        st.rulingParty.toLowerCase().includes(q) ||
        st.partyShort.toLowerCase().includes(q) ||
        st.allianceCategory.toLowerCase().includes(q) ||
        st.chiefMinister.toLowerCase().includes(q)
      );
    });

    if (visualMode === "turnout") {
      return [...list].sort((a, b) => b.latestTurnoutPct - a.latestTurnoutPct);
    }
    if (visualMode === "lokSabhaSeats") {
      return [...list].sort((a, b) => b.lokSabhaSeats - a.lokSabhaSeats);
    }
    return list;
  }, [stateFilter, visualMode]);

  const handleOpenStateDashboard = (stateName: string) => {
    navigate(`/explorer/state/${encodeURIComponent(stateName)}`);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Hero Header */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="mb-7 max-w-3xl"
      >
        <Badge variant="blue" className="mb-3 gap-2 px-3.5 py-1 text-xs uppercase tracking-wider">
          <Compass className="h-3.5 w-3.5 text-[#4C2FE5]" />
          <span>
            {isHindi
              ? "इंटरैक्टिव भारत चुनाव मानचित्र"
              : "Interactive India Political & Electoral Map"}
          </span>
        </Badge>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#1A1745] sm:text-4xl lg:text-[42px] dark:text-[#F4F3FF]">
          {isHindi ? "भारत चुनाव " : "India Election "}
          <span className="text-gradient-accent">
            {isHindi ? "एक्सप्लोरर" : "Explorer"}
          </span>
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-[#5F6388] sm:text-base dark:text-[#B4B9DF]">
          {isHindi
            ? "वर्तमान सत्तारूढ़ दल, नवीनतम मतदान प्रतिशत, लोकसभा सीटें (543) और राजनीतिक गठबंधन एक क्लिक में देखें।"
            : "Explore India's political landscape across every State and Union Territory by current ruling party, latest voter turnout, 543 Lok Sabha constituencies, and coalition alliances."}
        </p>
      </motion.div>

      {/* Clean 4-Layer Visualization Switcher */}
      <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {EXPLORER_VISUAL_MODES.map((m) => {
          const Icon = MODE_ICON_MAP[m.id];
          const active = visualMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => handleModeChange(m.id)}
              className={
                active
                  ? "flex items-center gap-3 rounded-2xl border border-[#4C2FE5] bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-4 py-3 text-left text-xs font-bold text-white shadow-[0_10px_25px_-8px_rgba(76,47,229,0.45)] transition-all"
                  : "flex items-center gap-3 rounded-2xl border border-[#D9D5FF] bg-white/90 px-4 py-3 text-left text-xs font-semibold text-[#5F6388] transition-all hover:border-[#8B6CFF] hover:bg-[#F3F0FF]/70 hover:text-[#1A1745] dark:border-[#2C2F5A] dark:bg-[#11132B]/90 dark:text-[#B4B9DF] dark:hover:bg-[#191C3E]"
              }
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? "text-white" : "text-[#4C2FE5]"}`} />
              <div className="min-w-0">
                <div className="truncate text-xs font-bold">
                  {isHindi ? m.labelHi : m.label}
                </div>
                <div
                  className={`truncate text-[10px] font-normal ${
                    active ? "text-white/80" : "text-[#5F6388] dark:text-[#9CA3AF]"
                  }`}
                >
                  {m.description}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Main Split View: Instant Interactive Map + Layer Breakdown Directory */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <IndiaElectionMap
            mode={visualMode}
            onSelectState={handleOpenStateDashboard}
          />
        </div>

        <div className="space-y-5 lg:col-span-5">
          {/* Dynamic KPI Grid */}
          <div className="grid grid-cols-2 gap-3">
            {summaryCards.map((kpi) => {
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
                  <p className="mt-0.5 truncate text-[10px] text-[#5F6388] dark:text-[#B4B9DF]">
                    {kpi.sub}
                  </p>
                </GlassCard>
              );
            })}
          </div>

          {/* Searchable States & UTs Directory */}
          <GlassCard padding="sm" hoverGlow={false} className="sm:p-5">
            <div className="mb-3">
              <h2 className="font-display text-base font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                {visualMode === "turnout"
                  ? isHindi
                    ? "मतदान प्रतिशत सूची (36 राज्य/UT)"
                    : "Voter Turnout Leaderboard"
                  : visualMode === "lokSabhaSeats"
                    ? isHindi
                      ? "लोकसभा सीट वितरण (543)"
                      : "Lok Sabha Seats by State / UT"
                    : visualMode === "alliance"
                      ? isHindi
                        ? "गठबंधन के अनुसार राज्य"
                        : "States by Political Alliance"
                      : isHindi
                        ? "राज्य और केंद्र शासित सरकारें"
                        : "States & UTs Governing Directory"}
              </h2>
              <p className="text-[11px] text-[#5F6388] dark:text-[#B4B9DF]">
                {isHindi
                  ? "विस्तृत राज्य डैशबोर्ड खोलने के लिए किसी भी पंक्ति पर क्लिक करें"
                  : "Click any State or UT to open its complete analytics dashboard"}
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
              {filteredDirectory.map((st) => (
                <button
                  key={st.stateCode}
                  type="button"
                  onClick={() => handleOpenStateDashboard(st.aliases[0] || st.stateName)}
                  className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-[#D9D5FF]/80 bg-[#FAFAFF] px-3.5 py-2.5 text-left transition-all hover:border-[#4C2FE5]/60 hover:bg-[#F3F0FF]/70 dark:border-[#2C2F5A] dark:bg-[#171936] dark:hover:border-[#8B6CFF] dark:hover:bg-[#1D2047]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate font-display text-xs font-bold text-[#1A1745] group-hover:text-[#4C2FE5] dark:text-[#F4F3FF]">
                        {st.stateName}
                      </span>
                      {visualMode === "alliance" ? (
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: getAllianceColor(st.allianceCategory) }}
                        >
                          {st.allianceCategory}
                        </span>
                      ) : (
                        <PartyBadgeLogo
                          partyShort={st.partyShort}
                          partyLogo={st.partyLogo}
                          partyColor={st.partyColor}
                        />
                      )}
                    </div>
                    <p className="mt-1 truncate text-[11px] text-[#5F6388] dark:text-[#B4B9DF]">
                      {visualMode === "turnout"
                        ? `${st.latestTurnoutPct.toFixed(2)}% turnout · ${st.latestTurnoutElection}`
                        : visualMode === "lokSabhaSeats"
                          ? `${st.lokSabhaSeats} Lok Sabha seat${st.lokSabhaSeats === 1 ? "" : "s"} · ${(
                              (st.lokSabhaSeats / TOTAL_LOK_SABHA_SEATS) *
                              100
                            ).toFixed(2)}% of India`
                          : visualMode === "alliance"
                            ? `${st.rulingParty} · ${st.chiefMinister}`
                            : `${st.chiefMinister} · ${
                                st.hasLegislature
                                  ? `${st.totalAssemblySeats} Assembly seats`
                                  : "Central Admin"
                              }`}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {visualMode === "turnout" && (
                      <span className="font-display text-xs font-extrabold text-[#059669] dark:text-[#34D399]">
                        {st.latestTurnoutPct.toFixed(2)}%
                      </span>
                    )}
                    {visualMode === "lokSabhaSeats" && (
                      <span className="font-display text-xs font-extrabold text-[#2563EB] dark:text-[#93C5FD]">
                        {st.lokSabhaSeats}
                      </span>
                    )}
                    <ArrowUpRight className="h-4 w-4 text-[#5F6388] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4C2FE5]" />
                  </div>
                </button>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
};
