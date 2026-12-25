import {
  findRulingGovernment,
  getPartyThemeColor,
  RULING_PALETTE,
  RulingGovernmentEntry,
} from "@/config/rulingGovernments";
import { ExplorerStateMetric } from "@/services/analytics.service";

export type ExplorerVisualMode =
  | "rulingParty"
  | "voteShare"
  | "turnout"
  | "assets"
  | "criminalCases"
  | "education"
  | "womenRepresentation"
  | "electionYear";

export interface VisualModeOption {
  id: ExplorerVisualMode;
  label: string;
  labelHi: string;
  description: string;
}

export const EXPLORER_VISUAL_MODES: VisualModeOption[] = [
  {
    id: "rulingParty",
    label: "Current Ruling Party",
    labelHi: "वर्तमान सत्तारूढ़ दल",
    description: "Current State / UT governing party and coalition overview",
  },
  {
    id: "voteShare",
    label: "Vote Share",
    labelHi: "वोट शेयर",
    description: "Winning party vote share % across recorded contests",
  },
  {
    id: "turnout",
    label: "Turnout",
    labelHi: "मतदान भागीदारी",
    description: "Voter participation & average votes polled per constituency",
  },
  {
    id: "assets",
    label: "Candidate Assets",
    labelHi: "उम्मीदवार संपत्ति",
    description: "Mean declared candidate net assets from affidavit filings",
  },
  {
    id: "criminalCases",
    label: "Criminal Cases",
    labelHi: "आपराधिक मामले",
    description: "Declared pending criminal cases across candidates",
  },
  {
    id: "education",
    label: "Education",
    labelHi: "शिक्षा स्तर",
    description: "Most common educational qualification among candidates",
  },
  {
    id: "womenRepresentation",
    label: "Women Representation",
    labelHi: "महिला प्रतिनिधित्व",
    description: "Share of women candidates contesting across the state",
  },
  {
    id: "electionYear",
    label: "Election Year",
    labelHi: "चुनावी वर्ष परिणाम",
    description: "Historical winning party per state for the selected year",
  },
];

export function normalizeStateKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function findStateMetricForLocation(
  locationName: string,
  lookup: Map<string, ExplorerStateMetric>,
  rulingEntry?: RulingGovernmentEntry
): ExplorerStateMetric | undefined {
  const norm = normalizeStateKey(locationName);
  const direct = lookup.get(norm);
  if (direct) return direct;

  if (rulingEntry) {
    const byMain = lookup.get(normalizeStateKey(rulingEntry.stateName));
    if (byMain) return byMain;
    for (const alias of rulingEntry.aliases) {
      const hit = lookup.get(normalizeStateKey(alias));
      if (hit) return hit;
    }
  }
  return undefined;
}

export function getPartyColor(partyAbbr?: string | null, dbColor?: string | null): string {
  return getPartyThemeColor(partyAbbr, dbColor);
}

function interpolateHex(hexA: string, hexB: string, ratio: number): string {
  const clamped = Math.max(0, Math.min(1, ratio));
  const parse = (hex: string) => {
    const clean = hex.replace("#", "");
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  };
  const [r1, g1, b1] = parse(hexA);
  const [r2, g2, b2] = parse(hexB);
  const r = Math.round(r1 + (r2 - r1) * clamped);
  const g = Math.round(g1 + (g2 - g1) * clamped);
  const b = Math.round(b1 + (b2 - b1) * clamped);
  return `rgb(${r}, ${g}, ${b})`;
}

export function getEducationColor(education: string, isDark: boolean): string {
  const lower = (education || "").toLowerCase();
  if (!lower || lower === "not disclosed") {
    return isDark ? "#232548" : "#E5E2FA";
  }
  if (/doctor|phd|m\.phil/i.test(lower)) return "#4C2FE5";
  if (/post\s*grad|master|mba|m\.a|m\.sc|m\.com|ll\.m/i.test(lower)) return "#6D4EFF";
  if (/grad|b\.a|b\.sc|b\.tech|b\.com|ll\.b|mbbs/i.test(lower)) return RULING_PALETTE.inc;
  if (/12th|inter|higher/i.test(lower)) return RULING_PALETTE.tmc;
  if (/10th|matric/i.test(lower)) return RULING_PALETTE.bjpNda;
  return "#8B6CFF";
}

export function getStateFillColor(
  metric: ExplorerStateMetric | undefined,
  rulingEntry: RulingGovernmentEntry | undefined,
  mode: ExplorerVisualMode,
  maxValues: {
    maxVoteShare: number;
    maxAvgVotes: number;
    maxAssets: number;
    maxCases: number;
    maxWomenPct: number;
  },
  isDark: boolean
): string {
  // Default layer: immediately color every State & UT by currently ruling government
  if (mode === "rulingParty") {
    if (rulingEntry) return rulingEntry.partyColor;
    const byName = metric ? findRulingGovernment(metric.name) : undefined;
    return byName ? byName.partyColor : RULING_PALETTE.noLegislature;
  }

  const emptyColor = isDark ? "#1B1D3B" : "#ECE9FE";
  if (!metric || (metric.resultsCount === 0 && metric.totalSeats === 0)) {
    return emptyColor;
  }

  switch (mode) {
    case "electionYear":
      return getPartyThemeColor(metric.winningParty, metric.winningPartyColor);
    case "voteShare": {
      const share = metric.winningPartyVoteSharePct || metric.voteSharePct || 0;
      if (share <= 0) return emptyColor;
      const ratio = share / Math.max(1, maxValues.maxVoteShare);
      return interpolateHex(isDark ? "#2A245D" : "#DBEAFE", RULING_PALETTE.inc, ratio);
    }
    case "turnout": {
      const val =
        typeof metric.turnoutPct === "number" && metric.turnoutPct > 0
          ? metric.turnoutPct
          : metric.averageVotes;
      const denom =
        typeof metric.turnoutPct === "number" && metric.turnoutPct > 0
          ? 100
          : Math.max(1, maxValues.maxAvgVotes);
      if (val <= 0) return emptyColor;
      return interpolateHex(isDark ? "#143A38" : "#DCFCE7", RULING_PALETTE.tmc, val / denom);
    }
    case "assets": {
      if (metric.disclosedAssetsCount === 0 || metric.avgAssetsMillions <= 0) {
        return emptyColor;
      }
      const ratio = metric.avgAssetsMillions / Math.max(0.01, maxValues.maxAssets);
      return interpolateHex(isDark ? "#3B2F1E" : "#FFEDD5", RULING_PALETTE.bjpNda, ratio);
    }
    case "criminalCases": {
      if (metric.totalCriminalCases <= 0) {
        return isDark ? "#17352E" : "#DCFCE7";
      }
      const ratio = metric.totalCriminalCases / Math.max(1, maxValues.maxCases);
      return interpolateHex("#FCA5A5", RULING_PALETTE.tamilRegional, ratio);
    }
    case "education":
      return getEducationColor(metric.topEducation, isDark);
    case "womenRepresentation": {
      const pct = metric.womenSharePct || 0;
      if (pct <= 0) return emptyColor;
      return interpolateHex(
        isDark ? "#3B1B3A" : "#FCE7F3",
        "#DB2777",
        pct / Math.max(5, maxValues.maxWomenPct)
      );
    }
    default:
      return emptyColor;
  }
}

export function formatCompactVotes(votes: number): string {
  if (!votes || votes <= 0) return "0";
  if (votes >= 10_000_000) return `${(votes / 10_000_000).toFixed(2)} Cr`;
  if (votes >= 100_000) return `${(votes / 100_000).toFixed(2)} L`;
  if (votes >= 1_000) return `${(votes / 1_000).toFixed(1)}K`;
  return votes.toLocaleString();
}
