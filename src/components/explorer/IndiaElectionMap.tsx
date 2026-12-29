import React, { useCallback, useMemo, useRef, useState } from "react";
import indiaMap from "@svg-maps/india";
import { ArrowUpRight, MapPin } from "lucide-react";
import {
  ALLIANCE_LEGEND,
  findRulingGovernment,
  getAllianceColor,
  RULING_GOVERNMENTS,
  RULING_LEGEND,
  RulingGovernmentEntry,
  SEQUENTIAL_SCALES,
  TOTAL_LOK_SABHA_SEATS,
} from "@/config/rulingGovernments";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/hooks/useTheme";
import { ExplorerVisualMode, getExplorerStateColor } from "@/utils/indiaMapHelpers";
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

const LOCATION_ENTRY_CACHE = new Map<string, RulingGovernmentEntry | undefined>();
for (const loc of typedIndiaMap.locations) {
  LOCATION_ENTRY_CACHE.set(loc.id, findRulingGovernment(loc.name, loc.id));
}

interface IndiaElectionMapProps {
  mode: ExplorerVisualMode;
  onSelectState: (stateName: string) => void;
}

interface HoveredStateInfo {
  id: string;
  locationName: string;
  entry?: RulingGovernmentEntry;
}

interface SvgPathsLayerProps {
  mode: ExplorerVisualMode;
  bounds: {
    minTurnout: number;
    maxTurnout: number;
    minSeats: number;
    maxSeats: number;
  };
  isDark: boolean;
  hoveredId: string | null;
  onEnter: (info: HoveredStateInfo) => void;
  onLeave: () => void;
  onActivate: (loc: SvgMapLocation, entry?: RulingGovernmentEntry) => void;
  onFocusMobile: (info: HoveredStateInfo) => void;
}

const IndiaSvgPathsLayer: React.FC<SvgPathsLayerProps> = React.memo(
  ({
    mode,
    bounds,
    isDark,
    hoveredId,
    onEnter,
    onLeave,
    onActivate,
    onFocusMobile,
  }) => {
    const strokeDefault = isDark ? "#090814" : "#FFFFFF";
    const strokeHover = isDark ? "#FFFFFF" : "#1A1745";

    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox={typedIndiaMap.viewBox}
        role="img"
        aria-label="Interactive Election Explorer Map of India"
        className="h-auto max-h-[420px] w-full select-none touch-manipulation sm:max-h-[600px]"
      >
        {typedIndiaMap.locations.map((loc) => {
          const entry = LOCATION_ENTRY_CACHE.get(loc.id);
          const fill = getExplorerStateColor(entry, mode, bounds);
          const isHovered = hoveredId === loc.id;

          return (
            <path
              key={loc.id}
              d={loc.path}
              name={loc.name}
              fill={fill}
              fillOpacity={isHovered ? 0.88 : 1}
              stroke={isHovered ? strokeHover : strokeDefault}
              strokeWidth={isHovered ? 1.8 : 0.85}
              vectorEffect="non-scaling-stroke"
              className="cursor-pointer outline-none"
              style={{
                transition: "fill 0.35s ease, stroke 0.15s ease, fill-opacity 0.15s ease",
              }}
              tabIndex={0}
              role="button"
              aria-label={`${entry?.stateName || loc.name}: ${
                mode === "lokSabhaSeats"
                  ? `${entry?.lokSabhaSeats ?? 0} Lok Sabha seats`
                  : mode === "turnout"
                    ? `${entry?.latestTurnoutPct ?? 0}% turnout`
                    : mode === "alliance"
                      ? entry?.allianceCategory || "Alliance"
                      : entry?.rulingParty || "Ruling Party"
              }`}
              onMouseEnter={() =>
                onEnter({
                  id: loc.id,
                  locationName: loc.name,
                  entry,
                })
              }
              onMouseLeave={onLeave}
              onFocus={() =>
                onFocusMobile({
                  id: loc.id,
                  locationName: loc.name,
                  entry,
                })
              }
              onClick={() => onActivate(loc, entry)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onActivate(loc, entry);
                }
              }}
            />
          );
        })}
      </svg>
    );
  }
);

export const IndiaElectionMap: React.FC<IndiaElectionMapProps> = ({
  mode,
  onSelectState,
}) => {
  const { isDark } = useTheme();
  const { isHindi } = useLanguage();
  const containerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const lastPointerTypeRef = useRef<string>("mouse");
  const [hovered, setHovered] = useState<HoveredStateInfo | null>(null);
  const [mobilePreview, setMobilePreview] = useState<HoveredStateInfo | null>(null);

  const bounds = useMemo(() => {
    let minTurnout = 100;
    let maxTurnout = 0;
    let minSeats = 100;
    let maxSeats = 1;
    for (const s of RULING_GOVERNMENTS) {
      if (s.latestTurnoutPct < minTurnout) minTurnout = s.latestTurnoutPct;
      if (s.latestTurnoutPct > maxTurnout) maxTurnout = s.latestTurnoutPct;
      if (s.lokSabhaSeats < minSeats) minSeats = s.lokSabhaSeats;
      if (s.lokSabhaSeats > maxSeats) maxSeats = s.lokSabhaSeats;
    }
    return { minTurnout, maxTurnout, minSeats, maxSeats };
  }, []);

  const handleContainerMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect();
    const tip = tooltipRef.current;
    if (!rect || !tip) return;
    const tipWidth = tip.offsetWidth || 274;
    const tipHeight = tip.offsetHeight || 200;
    const x = Math.min(Math.max(12, e.clientX - rect.left + 16), Math.max(12, rect.width - tipWidth - 12));
    const y = Math.min(Math.max(12, e.clientY - rect.top - 28), Math.max(12, rect.height - tipHeight - 12));
    tip.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }, []);

  const handleEnter = useCallback((info: HoveredStateInfo) => {
    setHovered(info);
  }, []);

  const handleLeave = useCallback(() => {
    setHovered(null);
  }, []);

  const handleStateActivate = useCallback(
    (location: SvgMapLocation, entry?: RulingGovernmentEntry) => {
      const isTouchOnSmallScreen =
        lastPointerTypeRef.current === "touch" &&
        typeof window !== "undefined" &&
        window.innerWidth < 640;

      if (isTouchOnSmallScreen && mobilePreview?.id !== location.id) {
        setMobilePreview({
          id: location.id,
          locationName: location.name,
          entry,
        });
        return;
      }

      const targetName = entry?.aliases[0] || entry?.stateName || location.name;
      onSelectState(targetName);
    },
    [mobilePreview?.id, onSelectState]
  );

  const renderLegendContent = () => {
    if (mode === "rulingParty") {
      return (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6388] dark:text-[#9CA3AF]">
            {isHindi ? "सत्तारूढ़ दल:" : "Ruling Party:"}
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {RULING_LEGEND.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1A1745] dark:text-[#F4F3FF]"
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-[4px]"
                  style={{ backgroundColor: item.color }}
                />
                <span>{isHindi ? item.labelHi : item.label}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (mode === "alliance") {
      return (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6388] dark:text-[#9CA3AF]">
            {isHindi ? "गठबंधन:" : "Alliance:"}
          </span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {ALLIANCE_LEGEND.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1A1745] dark:text-[#F4F3FF]"
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-[4px]"
                  style={{ backgroundColor: item.color }}
                />
                <span>{isHindi ? item.labelHi : item.label}</span>
              </div>
            ))}
          </div>
        </div>
      );
    }

    if (mode === "lokSabhaSeats") {
      return (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6388] dark:text-[#9CA3AF]">
            {isHindi ? "लोकसभा सीटें (543):" : "Lok Sabha Seats (543):"}
          </span>
          <div className="flex items-center gap-2.5 text-[11px] font-semibold text-[#5F6388] dark:text-[#B4B9DF]">
            <span>1–2</span>
            <div
              className="h-2.5 w-36 rounded-full"
              style={{
                background: `linear-gradient(90deg, ${SEQUENTIAL_SCALES.lokSabhaSeats[0]}, ${SEQUENTIAL_SCALES.lokSabhaSeats[1]}, ${SEQUENTIAL_SCALES.lokSabhaSeats[2]})`,
              }}
            />
            <span>40–80</span>
          </div>
        </div>
      );
    }

    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[10px] font-bold uppercase tracking-wider text-[#5F6388] dark:text-[#9CA3AF]">
          {isHindi ? "मतदान प्रतिशत (%):" : "Voter Turnout (%):"}
        </span>
        <div className="flex items-center gap-2.5 text-[11px] font-semibold text-[#5F6388] dark:text-[#B4B9DF]">
          <span>{bounds.minTurnout.toFixed(1)}%</span>
          <div
            className="h-2.5 w-36 rounded-full"
            style={{
              background: `linear-gradient(90deg, ${SEQUENTIAL_SCALES.turnout[0]}, ${SEQUENTIAL_SCALES.turnout[1]}, ${SEQUENTIAL_SCALES.turnout[2]})`,
            }}
          />
          <span>{bounds.maxTurnout.toFixed(1)}%</span>
        </div>
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleContainerMouseMove}
      className="relative overflow-hidden rounded-[24px] border border-[#D9D5FF] bg-white/90 p-4 shadow-glass backdrop-blur-xl sm:p-6 dark:border-[#2C2F5A] dark:bg-[#11132B]/90"
    >
      {/* Header Row */}
      <div className="relative z-10 mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#5F6388] dark:text-[#B4B9DF]">
          <MapPin className="h-3.5 w-3.5 text-[#4C2FE5]" />
          <span>
            {mode === "rulingParty"
              ? isHindi
                ? "वर्तमान सत्तारूढ़ सरकार मानचित्र"
                : "Current State & UT Governments"
              : mode === "turnout"
                ? isHindi
                  ? "नवीनतम मतदान प्रतिशत (%)"
                  : "Latest Election Voter Turnout (%)"
                : mode === "lokSabhaSeats"
                  ? isHindi
                    ? "लोकसभा निर्वाचन क्षेत्र (543 सीटें)"
                    : "Lok Sabha Constituencies (543 Seats)"
                  : isHindi
                    ? "राजनीतिक गठबंधन मानचित्र"
                    : "Political Alliance Overview"}
          </span>
        </div>
        <span className="text-[11px] font-medium text-[#5F6388] dark:text-[#B4B9DF]">
          {isHindi
            ? "विवरण के लिए होवर करें · डैशबोर्ड के लिए क्लिक करें"
            : "Hover for details · Click any state for dashboard"}
        </span>
      </div>

      {/* Responsive SVG Map (unobstructed across all states & UTs) */}
      <div
        onPointerDown={(e) => {
          lastPointerTypeRef.current = e.pointerType || "mouse";
        }}
        className="relative z-10 mx-auto flex max-w-[560px] items-center justify-center py-2"
      >
        <IndiaSvgPathsLayer
          mode={mode}
          bounds={bounds}
          isDark={isDark}
          hoveredId={hovered?.id ?? mobilePreview?.id ?? null}
          onEnter={handleEnter}
          onLeave={handleLeave}
          onActivate={handleStateActivate}
          onFocusMobile={setMobilePreview}
        />
      </div>

      {/* Desktop Floating Hover Tooltip */}
      <div
        ref={tooltipRef}
        role="tooltip"
        style={{
          left: 0,
          top: 0,
          display: hovered ? "block" : "none",
        }}
        className="pointer-events-none absolute z-30 hidden w-[274px] max-w-[calc(100%-24px)] rounded-2xl border border-[#D9D5FF] bg-white/95 p-3.5 shadow-[0_18px_40px_-10px_rgba(26,23,69,0.3)] backdrop-blur-xl sm:block dark:border-[#393D73] dark:bg-[#141633]/95"
      >
        {hovered?.entry && (
          <>
            <div className="flex items-start justify-between gap-2 border-b border-[#D9D5FF]/70 pb-2 dark:border-[#2C2F5A]">
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                  {hovered.entry.stateName}
                </p>
                <p className="text-[10px] font-medium text-[#5F6388] dark:text-[#B4B9DF]">
                  {hovered.entry.stateCode} · Click for State Dashboard
                </p>
              </div>
              <PartyBadgeLogo
                partyShort={hovered.entry.partyShort}
                partyLogo={hovered.entry.partyLogo}
                partyColor={hovered.entry.partyColor}
              />
            </div>

            {mode === "lokSabhaSeats" ? (
              <div className="mt-2.5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#5F6388] dark:text-[#9CA3AF]">
                    Lok Sabha Constituencies
                  </span>
                  <span className="font-display text-base font-extrabold text-[#1E3A8A] dark:text-[#93C5FD]">
                    {hovered.entry.lokSabhaSeats} Seats
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#5F6388] dark:text-[#9CA3AF]">
                    Share of 543 National Seats
                  </span>
                  <span className="font-bold text-[#4C2FE5] dark:text-[#A5B4FC]">
                    {((hovered.entry.lokSabhaSeats / TOTAL_LOK_SABHA_SEATS) * 100).toFixed(2)}%
                  </span>
                </div>
              </div>
            ) : mode === "turnout" ? (
              <div className="mt-2.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#5F6388] dark:text-[#9CA3AF]">
                    Latest Voter Turnout
                  </span>
                  <span className="font-display text-base font-extrabold text-[#059669] dark:text-[#34D399]">
                    {hovered.entry.latestTurnoutPct.toFixed(2)}%
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#5F6388] dark:text-[#9CA3AF]">
                    Election Cycle
                  </span>
                  <span className="font-semibold text-[#1A1745] dark:text-[#F4F3FF]">
                    {hovered.entry.latestTurnoutElection}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#5F6388] dark:text-[#9CA3AF]">
                    Ruling Party
                  </span>
                  <span className="truncate text-right font-semibold text-[#1A1745] dark:text-[#F4F3FF]">
                    {hovered.entry.rulingParty}
                  </span>
                </div>
              </div>
            ) : mode === "alliance" ? (
              <div className="mt-2.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                    Political Alliance
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: getAllianceColor(hovered.entry.allianceCategory),
                      }}
                    />
                    {hovered.entry.allianceCategory}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                    Current Ruling Party
                  </span>
                  <span className="truncate text-right font-semibold text-[#1A1745] dark:text-[#F4F3FF]">
                    {hovered.entry.rulingParty}
                  </span>
                </div>
                {hovered.entry.hasLegislature && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                      Chief Minister
                    </span>
                    <span className="truncate text-right font-semibold text-[#1A1745] dark:text-[#F4F3FF]">
                      {hovered.entry.chiefMinister}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-2.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                    Chief Minister
                  </span>
                  <span className="truncate text-right font-semibold text-[#1A1745] dark:text-[#F4F3FF]">
                    {hovered.entry.chiefMinister}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                    Ruling Party
                  </span>
                  <span className="truncate text-right font-semibold text-[#1A1745] dark:text-[#F4F3FF]">
                    {hovered.entry.rulingParty}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                    Alliance
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#4C2FE5] dark:text-[#A5B4FC]">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: getAllianceColor(hovered.entry.allianceCategory),
                      }}
                    />
                    {hovered.entry.allianceCategory}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 border-t border-[#D9D5FF]/60 pt-2 dark:border-[#2C2F5A]">
                  <div>
                    <span className="block text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                      Assembly Seats
                    </span>
                    <span className="font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                      {hovered.entry.hasLegislature
                        ? hovered.entry.totalAssemblySeats
                        : "No Legislature"}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] text-[#5F6388] dark:text-[#9CA3AF]">
                      Last Election
                    </span>
                    <span className="font-bold text-[#1A1745] dark:text-[#F4F3FF]">
                      {hovered.entry.lastElectionYear ?? "N/A"}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Mobile Tap/Focus Quick Preview Bar */}
      {mobilePreview?.entry && (
        <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF]/80 p-3 text-xs sm:hidden dark:border-[#2C2F5A] dark:bg-[#191B3A]">
          <div className="min-w-0">
            <p className="truncate font-bold text-[#1A1745] dark:text-[#F4F3FF]">
              {mobilePreview.entry.stateName}
            </p>
            <p className="truncate text-[11px] text-[#5F6388] dark:text-[#B4B9DF]">
              {mode === "lokSabhaSeats"
                ? `${mobilePreview.entry.lokSabhaSeats} Lok Sabha Seats (${(
                    (mobilePreview.entry.lokSabhaSeats / TOTAL_LOK_SABHA_SEATS) *
                    100
                  ).toFixed(1)}%)`
                : mode === "turnout"
                  ? `${mobilePreview.entry.latestTurnoutPct.toFixed(2)}% (${mobilePreview.entry.latestTurnoutElection})`
                  : `${mobilePreview.entry.partyShort} · ${mobilePreview.entry.allianceCategory}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              handleStateActivate(
                { id: mobilePreview.id, name: mobilePreview.locationName, path: "" },
                mobilePreview.entry
              )
            }
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#4C2FE5] px-3 py-1.5 text-[11px] font-semibold text-white"
          >
            <span>Open</span>
            <ArrowUpRight className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Non-overlapping Legend Strip below Map */}
      <div className="relative z-10 mt-4 border-t border-[#D9D5FF]/70 pt-3.5 dark:border-[#2C2F5A]">
        {renderLegendContent()}
      </div>
    </div>
  );
};
