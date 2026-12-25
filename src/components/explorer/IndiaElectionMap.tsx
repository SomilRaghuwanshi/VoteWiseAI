import React, { useMemo, useRef, useState } from "react";
import indiaMap from "@svg-maps/india";
import { motion } from "framer-motion";
import { ArrowUpRight, Info, MapPin } from "lucide-react";
import {
  findRulingGovernment,
  getPartyThemeColor,
  RULING_LEGEND,
  RULING_PALETTE,
  RulingGovernmentEntry,
} from "@/config/rulingGovernments";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/hooks/useTheme";
import { ExplorerStateMetric } from "@/services/analytics.service";
import {
  ExplorerVisualMode,
  findStateMetricForLocation,
  formatCompactVotes,
  getStateFillColor,
  normalizeStateKey,
} from "@/utils/indiaMapHelpers";
import { PartyBadgeLogo } from "./PartyBadgeLogo";

interface SvgMapLocation {
  id: string;
  name: string;
  path: string;
}

const typedIndiaMap = indiaMap as {
  label: string;
  viewBox: string;
  locations: SvgMapLocation[];
};

interface IndiaElectionMapProps {
  states: ExplorerStateMetric[];
  mode: ExplorerVisualMode;
  selectedYear: number | "all";
  onSelectState: (stateName: string) => void;
  isLoading?: boolean;
}

interface HoveredStateInfo {
  id: string;
  locationName: string;
  ruling?: RulingGovernmentEntry;
  metric?: ExplorerStateMetric;
  x: number;
  y: number;
}

export const IndiaElectionMap: React.FC<IndiaElectionMapProps> = ({
  states,
  mode,
  selectedYear,
  onSelectState,
  isLoading = false,
}) => {
  const { isDark } = useTheme();
  const { isHindi } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<HoveredStateInfo | null>(null);
  const [mobilePreview, setMobilePreview] = useState<HoveredStateInfo | null>(null);

  const stateLookup = useMemo(() => {
    const map = new Map<string, ExplorerStateMetric>();
    for (const s of states) {
      map.set(normalizeStateKey(s.name), s);
    }
    return map;
  }, [states]);

  const maxValues = useMemo(() => {
    let maxVoteShare = 40;
    let maxAvgVotes = 1;
    let maxAssets = 1;
    let maxCases = 1;
    let maxWomenPct = 15;
    for (const s of states) {
      const share = s.winningPartyVoteSharePct || s.voteSharePct || 0;
      if (share > maxVoteShare) maxVoteShare = share;
      if (s.averageVotes > maxAvgVotes) maxAvgVotes = s.averageVotes;
      if (s.avgAssetsMillions > maxAssets) maxAssets = s.avgAssetsMillions;
      if (s.totalCriminalCases > maxCases) maxCases = s.totalCriminalCases;
      if ((s.womenSharePct || 0) > maxWomenPct) maxWomenPct = s.womenSharePct || 0;
    }
    return { maxVoteShare, maxAvgVotes, maxAssets, maxCases, maxWomenPct };
  }, [states]);

  const yearPartyLegend = useMemo(() => {
    if (mode !== "electionYear") return [];
    const counts = new Map<string, { abbr: string; color: string; seats: number }>();
    for (const s of states) {
      if (!s.winningParty) continue;
      const existing = counts.get(s.winningParty);
      if (existing) {
        existing.seats += s.winningPartySeats || 1;
      } else {
        counts.set(s.winningParty, {
          abbr: s.winningParty,
          color: getPartyThemeColor(s.winningParty, s.winningPartyColor),
          seats: s.winningPartySeats || 1,
        });
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => b.seats - a.seats)
      .slice(0, 7);
  }, [mode, states]);

  const handleMouseMove = (
    e: React.MouseEvent<SVGPathElement>,
    location: SvgMapLocation,
    ruling?: RulingGovernmentEntry,
    metric?: ExplorerStateMetric
  ) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setHovered({
      id: location.id,
      locationName: location.name,
      ruling,
      metric,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleStateActivate = (
    location: SvgMapLocation,
    ruling?: RulingGovernmentEntry,
    metric?: ExplorerStateMetric
  ) => {
    // Prefer DB state name when available (e.g. "Delhi" vs "Delhi (NCT)"), else ruling/location name
    const targetName = metric?.name || ruling?.aliases[0] || ruling?.stateName || location.name;
    onSelectState(targetName);
  };

  return (
    <div
      ref={containerRef}
      className="relative overflow-hidden rounded-[24px] border border-[#D9D5FF] bg-white/90 p-4 shadow-glass backdrop-blur-xl sm:p-6 dark:border-[#2C2F5A] dark:bg-[#11132B]/90"
    >
      {/* Ambient Radial Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#6D4EFF]/10 blur-3xl"
      />

      {/* Header Row */}
      <div className="relative z-10 mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#5F6388] dark:text-[#B4B9DF]">
          <MapPin className="h-3.5 w-3.5 text-[#4C2FE5]" />
          <span>
            {mode === "rulingParty"
              ? isHindi
                ? "वर्तमान सत्तारूढ़ सरकार मानचित्र"
                : "Current State & UT Governments Map"
              : `${
                  selectedYear === "all" ? "All Election Cycles" : `${selectedYear} Cycle`
                } · DB Layer`}
          </span>
        </div>
        <span className="text-[11px] font-medium text-[#5F6388] dark:text-[#B4B9DF]">
          {isHindi
            ? "विवरण के लिए होवर करें · डैशबोर्ड के लिए क्लिक करें"
            : "Hover for details · Click any state for dashboard"}
        </span>
      </div>

      {/* Responsive SVG Map + Floating Legend Overlay */}
      <div className="relative z-10 mx-auto flex max-w-[560px] items-center justify-center py-2">
        {isLoading && mode !== "rulingParty" && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-white/40 backdrop-blur-[1px] dark:bg-[#0D0F24]/40">
            <div className="rounded-full border border-[#D9D5FF] bg-white px-4 py-1.5 text-xs font-semibold text-[#4C2FE5] shadow-md dark:border-[#2C2F5A] dark:bg-[#171936]">
              Updating database layer...
            </div>
          </div>
        )}

        <motion.svg
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          xmlns="http://www.w3.org/2000/svg"
          viewBox={typedIndiaMap.viewBox}
          role="img"
          aria-label="Interactive Election Explorer Map of India"
          className="h-auto max-h-[600px] w-full select-none drop-shadow-[0_14px_30px_rgba(76,47,229,0.14)]"
        >
          {typedIndiaMap.locations.map((loc) => {
            const ruling = findRulingGovernment(loc.name, loc.id);
            const metric = findStateMetricForLocation(loc.name, stateLookup, ruling);
            const fill = getStateFillColor(metric, ruling, mode, maxValues, isDark);
            const isHovered = hovered?.id === loc.id;

            return (
              <path
                key={loc.id}
                d={loc.path}
                name={loc.name}
                fill={fill}
                stroke={
                  isHovered
                    ? isDark
                      ? "#FFFFFF"
                      : "#1A1745"
                    : isDark
                      ? "#090814"
                      : "#FFFFFF"
                }
                strokeWidth={isHovered ? 1.8 : 0.85}
                className="cursor-pointer outline-none hover:brightness-115"
                style={{
                  transition: "fill 0.45s ease, filter 0.25s ease, stroke-width 0.2s ease",
                  filter: isHovered
                    ? "brightness(1.14) drop-shadow(0px 4px 12px rgba(26,23,69,0.35))"
                    : undefined,
                }}
                tabIndex={0}
                role="button"
                aria-label={`${ruling?.stateName || metric?.name || loc.name}: ${
                  ruling?.rulingParty || metric?.winningParty || "View Dashboard"
                }`}
                onMouseEnter={(e) => handleMouseMove(e, loc, ruling, metric)}
                onMouseMove={(e) => handleMouseMove(e, loc, ruling, metric)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() =>
                  setMobilePreview({
                    id: loc.id,
                    locationName: loc.name,
                    ruling,
                    metric,
                    x: 0,
                    y: 0,
                  })
                }
                onClick={() => handleStateActivate(loc, ruling, metric)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleStateActivate(loc, ruling, metric);
                  }
                }}
              />
            );
          })}
        </motion.svg>

        {/* Floating Desktop Glass Legend Card */}
        {mode === "rulingParty" && (
          <div className="pointer-events-auto absolute bottom-2 left-2 z-20 hidden max-w-[215px] rounded-2xl border border-[#D9D5FF]/90 bg-white/90 p-3 shadow-lg backdrop-blur-xl md:block dark:border-[#2C2F5A] dark:bg-[#11132B]/90">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#5F6388] dark:text-[#9CA3AF]">
              {isHindi ? "सत्तारूढ़ दल रंग" : "Ruling Party Legend"}
            </p>
            <div className="space-y-1.5">
              {RULING_LEGEND.map((item) => (
                <div key={item.id} className="flex items-center gap-2 text-[11px] font-semibold text-[#1A1745] dark:text-[#F4F3FF]">
                  <span
                    className="h-3 w-3 shrink-0 rounded-[4px] shadow-xs"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="truncate">{isHindi ? item.labelHi : item.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Desktop Floating Hover Tooltip */}
      {hovered && (
        <div
          role="tooltip"
          style={{
            left: Math.min(
              Math.max(12, hovered.x + 16),
              (containerRef.current?.clientWidth || 520) - 275
            ),
            top: Math.max(12, hovered.y - 28),
          }}
          className="pointer-events-none absolute z-30 hidden w-[268px] rounded-2xl border border-[#D9D5FF] bg-white/95 p-3.5 shadow-[0_18px_40px_-10px_rgba(26,23,69,0.3)] backdrop-blur-xl sm:block dark:border-[#393D73] dark:bg-[#141633]/95"
        >
          <div className="flex items-start justify-between gap-2 border-b border-[#D9D5FF]/70 pb-2 dark:border-[#2C2F5A]">
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                {hovered.ruling?.stateName || hovered.metric?.name || hovered.locationName}
              </p>
              <p className="text-[10px] font-medium text-[#5F6388] dark:text-[#B4B9DF]">
                {hovered.ruling?.stateCode ? `${hovered.ruling.stateCode} · ` : ""}
                Click for State Dashboard
              </p>
            </div>
            {hovered.ruling && (
              <PartyBadgeLogo
                partyShort={hovered.ruling.partyShort}
                partyLogo={hovered.ruling.partyLogo}
                partyColor={hovered.ruling.partyColor}
              />
            )}
          </div>

          <div className="mt-2.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                Chief Minister
              </span>
              <span className="truncate text-right font-semibold text-[#1A1745] dark:text-[#F4F3FF]">
                {hovered.ruling?.chiefMinister || "N/A"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                Ruling Party
              </span>
              <span className="truncate text-right font-semibold text-[#1A1745] dark:text-[#F4F3FF]">
                {hovered.ruling?.rulingParty || hovered.metric?.winningParty || "N/A"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                Alliance
              </span>
              <span className="font-semibold text-[#4C2FE5] dark:text-[#A5B4FC]">
                {hovered.ruling?.alliance || "N/A"}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-[#D9D5FF]/60 pt-2 dark:border-[#2C2F5A]">
              <div>
                <span className="block text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                  Assembly Seats
                </span>
                <span className="font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                  {hovered.ruling?.hasLegislature
                    ? hovered.ruling.totalAssemblySeats
                    : "No Legislature"}
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                  Last Election
                </span>
                <span className="font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                  {hovered.ruling?.lastElectionYear ?? "N/A"}
                </span>
              </div>
            </div>
          </div>

          {mode !== "rulingParty" && hovered.metric && (
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-[#D9D5FF]/60 pt-2 text-[11px] dark:border-[#2C2F5A]">
              <div>
                <span className="block text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                  DB Vote Share
                </span>
                <span className="font-bold text-[#4C2FE5] dark:text-[#A5B4FC]">
                  {(
                    hovered.metric.winningPartyVoteSharePct || hovered.metric.voteSharePct
                  ).toFixed(1)}
                  %
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                  {mode === "womenRepresentation"
                    ? "Women Share"
                    : mode === "criminalCases"
                      ? "Pending Cases"
                      : mode === "education"
                        ? "Top Education"
                        : mode === "assets"
                          ? "Avg Assets"
                          : "Avg Votes/Seat"}
                </span>
                <span className="font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                  {mode === "womenRepresentation"
                    ? `${(hovered.metric.womenSharePct ?? 0).toFixed(1)}%`
                    : mode === "criminalCases"
                      ? `${hovered.metric.totalCriminalCases}`
                      : mode === "education"
                        ? hovered.metric.topEducation
                        : mode === "assets"
                          ? hovered.metric.disclosedAssetsCount > 0
                            ? `₹${hovered.metric.avgAssetsMillions.toFixed(2)}M`
                            : "Not Disclosed"
                          : formatCompactVotes(hovered.metric.averageVotes)}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Mobile Tap/Focus Quick Preview Bar */}
      {mobilePreview && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF]/80 p-3 text-xs sm:hidden dark:border-[#2C2F5A] dark:bg-[#191B3A]">
          <div className="min-w-0">
            <p className="truncate font-bold text-[#1A1745] dark:text-[#F4F3FF]">
              {mobilePreview.ruling?.stateName ||
                mobilePreview.metric?.name ||
                mobilePreview.locationName}
            </p>
            <p className="truncate text-[11px] text-[#5F6388] dark:text-[#B4B9DF]">
              {mobilePreview.ruling?.partyShort || "N/A"} ({mobilePreview.ruling?.alliance || "—"}) ·{" "}
              {mobilePreview.ruling?.chiefMinister || ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              handleStateActivate(
                { id: mobilePreview.id, name: mobilePreview.locationName, path: "" },
                mobilePreview.ruling,
                mobilePreview.metric
              )
            }
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#4C2FE5] px-3 py-1.5 text-[11px] font-semibold text-white"
          >
            <span>Open</span>
            <ArrowUpRight className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Bottom Legend (Mobile for Ruling Party + Desktop/Mobile for Analytics Layers) */}
      <div
        className={`relative z-10 mt-4 border-t border-[#D9D5FF]/70 pt-3 dark:border-[#2C2F5A] ${
          mode === "rulingParty" ? "md:hidden" : ""
        }`}
      >
        {mode === "rulingParty" ? (
          <div className="flex flex-wrap items-center gap-2">
            {RULING_LEGEND.map((item) => (
              <span
                key={item.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D5FF]/80 bg-[#FAFAFF] px-2.5 py-1 text-[11px] font-semibold text-[#1A1745] dark:border-[#2C2F5A] dark:bg-[#171936] dark:text-[#F4F3FF]"
              >
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: item.color }}
                />
                {isHindi ? item.labelHi : item.label}
              </span>
            ))}
          </div>
        ) : mode === "electionYear" ? (
          <div className="flex flex-wrap items-center gap-2">
            {yearPartyLegend.map((item) => (
              <span
                key={item.abbr}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D5FF]/80 bg-[#FAFAFF] px-2.5 py-1 text-[11px] font-semibold text-[#1A1745] dark:border-[#2C2F5A] dark:bg-[#171936] dark:text-[#F4F3FF]"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.abbr}
              </span>
            ))}
          </div>
        ) : mode === "education" ? (
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {[
              { label: "Doctorate", color: "#4C2FE5" },
              { label: "Post Graduate", color: "#6D4EFF" },
              { label: "Graduate", color: RULING_PALETTE.inc },
              { label: "12th / 10th", color: RULING_PALETTE.tmc },
              { label: "Not Disclosed", color: isDark ? "#232548" : "#E5E2FA" },
            ].map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D5FF]/80 bg-[#FAFAFF] px-2.5 py-1 font-medium text-[#5F6388] dark:border-[#2C2F5A] dark:bg-[#171936] dark:text-[#B4B9DF]"
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                {item.label}
              </span>
            ))}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5F6388] dark:text-[#B4B9DF]">
            <div className="flex items-center gap-2">
              <span>Low</span>
              <span
                className="h-2.5 w-32 rounded-full"
                style={{
                  background:
                    mode === "voteShare"
                      ? `linear-gradient(90deg, #DBEAFE, ${RULING_PALETTE.inc})`
                      : mode === "turnout"
                        ? `linear-gradient(90deg, #DCFCE7, ${RULING_PALETTE.tmc})`
                        : mode === "assets"
                          ? `linear-gradient(90deg, #FFEDD5, ${RULING_PALETTE.bjpNda})`
                          : mode === "womenRepresentation"
                            ? "linear-gradient(90deg, #FCE7F3, #DB2777)"
                            : `linear-gradient(90deg, #DCFCE7, ${RULING_PALETTE.tamilRegional})`,
                }}
              />
              <span>High</span>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px]">
              <Info className="h-3 w-3 text-[#4C2FE5]" />
              {mode === "turnout"
                ? "Scaled by average votes polled per seat"
                : mode === "womenRepresentation"
                  ? "Percentage of women candidates in database"
                  : mode === "assets"
                    ? "Neutral states have asset disclosures omitted in TCPD"
                    : "Derived from PostgreSQL election & candidate records"}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
