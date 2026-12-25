import React, { useMemo, useRef, useState } from "react";
import indiaMap from "@svg-maps/india";
import { ArrowUpRight, Info, MapPin } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { ExplorerStateMetric } from "@/services/analytics.service";
import {
  ExplorerVisualMode,
  findStateMetricForLocation,
  formatCompactVotes,
  getPartyColor,
  getStateFillColor,
  normalizeStateKey,
} from "@/utils/indiaMapHelpers";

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
    for (const s of states) {
      const share = s.winningPartyVoteSharePct || s.voteSharePct || 0;
      if (share > maxVoteShare) maxVoteShare = share;
      if (s.averageVotes > maxAvgVotes) maxAvgVotes = s.averageVotes;
      if (s.avgAssetsMillions > maxAssets) maxAssets = s.avgAssetsMillions;
      if (s.totalCriminalCases > maxCases) maxCases = s.totalCriminalCases;
    }
    return { maxVoteShare, maxAvgVotes, maxAssets, maxCases };
  }, [states]);

  const partyLegend = useMemo(() => {
    if (mode !== "winningParty") return [];
    const counts = new Map<string, { abbr: string; color: string; seats: number }>();
    for (const s of states) {
      if (!s.winningParty) continue;
      const existing = counts.get(s.winningParty);
      if (existing) {
        existing.seats += s.winningPartySeats || 1;
      } else {
        counts.set(s.winningParty, {
          abbr: s.winningParty,
          color: getPartyColor(s.winningParty, s.winningPartyColor),
          seats: s.winningPartySeats || 1,
        });
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => b.seats - a.seats)
      .slice(0, 8);
  }, [mode, states]);

  const handleMouseMove = (
    e: React.MouseEvent<SVGPathElement>,
    location: { id: string; name: string },
    metric?: ExplorerStateMetric
  ) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setHovered({
      id: location.id,
      locationName: location.name,
      metric,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleStateActivate = (
    location: { id: string; name: string },
    metric?: ExplorerStateMetric
  ) => {
    const targetName = metric?.name || location.name;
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
            Interactive India Electoral Map ·{" "}
            {selectedYear === "all" ? "All Election Cycles" : `${selectedYear} Cycle`}
          </span>
        </div>
        <span className="text-[11px] font-medium text-[#5F6388] dark:text-[#B4B9DF]">
          Hover for metrics · Click any state for dashboard
        </span>
      </div>

      {/* Responsive SVG Map */}
      <div className="relative z-10 mx-auto flex max-w-[540px] items-center justify-center py-2">
        {isLoading && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-2xl bg-white/40 backdrop-blur-[1px] dark:bg-[#0D0F24]/40">
            <div className="rounded-full border border-[#D9D5FF] bg-white px-4 py-1.5 text-xs font-semibold text-[#4C2FE5] shadow-md dark:border-[#2C2F5A] dark:bg-[#171936]">
              Updating map dataset...
            </div>
          </div>
        )}

        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox={typedIndiaMap.viewBox}
          role="img"
          aria-label="Interactive Election Explorer Map of India"
          className="h-auto max-h-[600px] w-full select-none drop-shadow-[0_14px_30px_rgba(76,47,229,0.12)]"
        >
          {typedIndiaMap.locations.map((loc) => {
            const metric = findStateMetricForLocation(loc.name, stateLookup);
            const fill = getStateFillColor(metric, mode, maxValues, isDark);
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
                className="cursor-pointer outline-none transition-all duration-300 ease-out hover:brightness-110"
                style={{
                  transformOrigin: "center",
                  filter: isHovered
                    ? "drop-shadow(0px 4px 10px rgba(76,47,229,0.45))"
                    : undefined,
                }}
                tabIndex={0}
                role="button"
                aria-label={`${metric?.name || loc.name}: ${
                  metric?.totalSeats ?? 0
                } seats`}
                onMouseEnter={(e) => handleMouseMove(e, loc, metric)}
                onMouseMove={(e) => handleMouseMove(e, loc, metric)}
                onMouseLeave={() => setHovered(null)}
                onFocus={() =>
                  setMobilePreview({
                    id: loc.id,
                    locationName: loc.name,
                    metric,
                    x: 0,
                    y: 0,
                  })
                }
                onClick={() => handleStateActivate(loc, metric)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleStateActivate(loc, metric);
                  }
                }}
              />
            );
          })}
        </svg>
      </div>

      {/* Desktop Floating Hover Tooltip */}
      {hovered && (
        <div
          role="tooltip"
          style={{
            left: Math.min(
              Math.max(12, hovered.x + 16),
              (containerRef.current?.clientWidth || 500) - 245
            ),
            top: Math.max(12, hovered.y - 24),
          }}
          className="pointer-events-none absolute z-30 hidden w-60 rounded-2xl border border-[#D9D5FF] bg-white/95 p-3.5 shadow-[0_18px_40px_-10px_rgba(26,23,69,0.28)] backdrop-blur-xl sm:block dark:border-[#393D73] dark:bg-[#141633]/95"
        >
          <div className="flex items-start justify-between gap-2 border-b border-[#D9D5FF]/70 pb-2 dark:border-[#2C2F5A]">
            <div>
              <p className="font-display text-sm font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                {hovered.metric?.name || hovered.locationName}
              </p>
              <p className="text-[10px] font-medium text-[#5F6388] dark:text-[#B4B9DF]">
                Click to open State Dashboard
              </p>
            </div>
            {hovered.metric?.winningParty && (
              <span
                className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                style={{
                  backgroundColor: getPartyColor(
                    hovered.metric.winningParty,
                    hovered.metric.winningPartyColor
                  ),
                }}
              >
                {hovered.metric.winningParty}
              </span>
            )}
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
            <div>
              <span className="block text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                Total Seats
              </span>
              <span className="font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                {hovered.metric?.totalSeats ?? 0}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                Winning Party
              </span>
              <span className="font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                {hovered.metric?.winningParty || "N/A"}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                Vote Share
              </span>
              <span className="font-bold text-[#4C2FE5] dark:text-[#A5B4FC]">
                {hovered.metric && (hovered.metric.winningPartyVoteSharePct || hovered.metric.voteSharePct) > 0
                  ? `${(
                      hovered.metric.winningPartyVoteSharePct ||
                      hovered.metric.voteSharePct
                    ).toFixed(1)}%`
                  : "N/A"}
              </span>
            </div>
            <div>
              <span className="block text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                {hovered.metric?.turnoutPct ? "Turnout" : "Avg Votes / Seat"}
              </span>
              <span className="font-bold text-[#15803D] dark:text-[#4ADE80]">
                {hovered.metric?.turnoutPct
                  ? `${hovered.metric.turnoutPct.toFixed(1)}%`
                  : hovered.metric?.averageVotes
                    ? formatCompactVotes(hovered.metric.averageVotes)
                    : "N/A"}
              </span>
            </div>
          </div>

          {mode === "assets" && hovered.metric && (
            <div className="mt-2 border-t border-[#D9D5FF]/60 pt-1.5 text-[11px] text-[#5F6388] dark:border-[#2C2F5A] dark:text-[#B4B9DF]">
              Avg Assets:{" "}
              <strong className="text-[#1A1745] dark:text-[#F4F3FF]">
                {hovered.metric.disclosedAssetsCount > 0
                  ? `₹${hovered.metric.avgAssetsMillions.toFixed(2)}M`
                  : "Not Disclosed in DB"}
              </strong>
            </div>
          )}

          {mode === "criminalCases" && hovered.metric && (
            <div className="mt-2 border-t border-[#D9D5FF]/60 pt-1.5 text-[11px] text-[#5F6388] dark:border-[#2C2F5A] dark:text-[#B4B9DF]">
              Declared Cases:{" "}
              <strong className="text-[#1A1745] dark:text-[#F4F3FF]">
                {hovered.metric.totalCriminalCases} ({hovered.metric.candidatesWithCases} candidates)
              </strong>
            </div>
          )}

          {mode === "education" && hovered.metric && (
            <div className="mt-2 border-t border-[#D9D5FF]/60 pt-1.5 text-[11px] text-[#5F6388] dark:border-[#2C2F5A] dark:text-[#B4B9DF]">
              Top Education:{" "}
              <strong className="text-[#1A1745] dark:text-[#F4F3FF]">
                {hovered.metric.topEducation}
              </strong>
            </div>
          )}
        </div>
      )}

      {/* Mobile Tap/Focus Quick Preview Bar */}
      {mobilePreview && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF]/80 p-3 text-xs sm:hidden dark:border-[#2C2F5A] dark:bg-[#191B3A]">
          <div className="min-w-0">
            <p className="truncate font-bold text-[#1A1745] dark:text-[#F4F3FF]">
              {mobilePreview.metric?.name || mobilePreview.locationName}
            </p>
            <p className="text-[11px] text-[#5F6388] dark:text-[#B4B9DF]">
              {mobilePreview.metric?.totalSeats ?? 0} Seats ·{" "}
              {mobilePreview.metric?.winningParty || "N/A"} ·{" "}
              {(mobilePreview.metric?.winningPartyVoteSharePct || 0).toFixed(1)}%
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              handleStateActivate(
                { id: mobilePreview.id, name: mobilePreview.locationName },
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

      {/* Dynamic Legend */}
      <div className="relative z-10 mt-4 border-t border-[#D9D5FF]/70 pt-3 dark:border-[#2C2F5A]">
        {mode === "winningParty" ? (
          <div className="flex flex-wrap items-center gap-2">
            {partyLegend.map((item) => (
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
              { label: "Graduate", color: "#0EA5E9" },
              { label: "12th / 10th", color: "#10B981" },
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
                      ? "linear-gradient(90deg, #E0D9FF, #4C2FE5)"
                      : mode === "turnout"
                        ? "linear-gradient(90deg, #CCFBF1, #059669)"
                        : mode === "assets"
                          ? "linear-gradient(90deg, #FEF3C7, #D97706)"
                          : "linear-gradient(90deg, #D1FAE5, #DC2626)",
                }}
              />
              <span>High</span>
            </div>
            <span className="inline-flex items-center gap-1 text-[10px]">
              <Info className="h-3 w-3 text-[#4C2FE5]" />
              {mode === "turnout"
                ? "Scaled by average votes polled per seat from DB"
                : mode === "assets"
                  ? "Grey regions indicate affidavit asset disclosures not in TCPD dataset"
                  : mode === "criminalCases"
                    ? "Green indicates 0 disclosed pending cases"
                    : "Intensity scales by winning party vote share"}
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
