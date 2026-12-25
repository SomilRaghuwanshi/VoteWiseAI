import { ExplorerStateMetric } from "@/services/analytics.service";

export type ExplorerVisualMode =
  | "winningParty"
  | "voteShare"
  | "turnout"
  | "assets"
  | "criminalCases"
  | "education";

export interface VisualModeOption {
  id: ExplorerVisualMode;
  label: string;
  labelHi: string;
  description: string;
}

export const EXPLORER_VISUAL_MODES: VisualModeOption[] = [
  {
    id: "winningParty",
    label: "Winning Party",
    labelHi: "विजेता दल",
    description: "Dominant political party by seats won per state",
  },
  {
    id: "voteShare",
    label: "Vote Share",
    labelHi: "वोट शेयर",
    description: "Winning party vote share % across recorded contests",
  },
  {
    id: "turnout",
    label: "Voter Turnout",
    labelHi: "मतदाता भागीदारी",
    description: "Average voter participation & votes polled per seat",
  },
  {
    id: "assets",
    label: "Avg Candidate Assets",
    labelHi: "औसत संपत्ति",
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
    label: "Education Level",
    labelHi: "शिक्षा स्तर",
    description: "Most common educational qualification among candidates",
  },
];

export const PARTY_COLOR_MAP: Record<string, string> = {
  BJP: "#F97316",
  INC: "#0EA5E9",
  AITC: "#10B981",
  TMC: "#10B981",
  AAP: "#06B6D4",
  DMK: "#EF4444",
  AIADMK: "#16A34A",
  SP: "#DC2626",
  BSP: "#3B82F6",
  BJD: "#22C55E",
  YSRCP: "#2563EB",
  YSR: "#2563EB",
  TDP: "#EAB308",
  TRS: "#EC4899",
  BRS: "#EC4899",
  JDU: "#15803D",
  "JD(U)": "#15803D",
  RJD: "#059669",
  SHS: "#EA580C",
  SS: "#EA580C",
  NCP: "#6366F1",
  CPM: "#B91C1C",
  CPI: "#E11D48",
  JMM: "#14B8A6",
  JKNC: "#9333EA",
  SAD: "#D97706",
  NPP: "#F59E0B",
  MNF: "#0284C7",
  SDF: "#4F46E5",
  SKM: "#8B5CF6",
  IND: "#64748B",
};

const SVG_TO_DB_ALIASES: Record<string, string[]> = {
  "andaman and nicobar islands": ["Andaman & Nicobar Islands", "Andaman and Nicobar Islands"],
  "dadra and nagar haveli": [
    "Dadra & Nagar Haveli",
    "Dadra & Nagar Haveli And Daman & Diu",
    "Dadra and Nagar Haveli",
  ],
  "daman and diu": [
    "Daman & Diu",
    "Dadra & Nagar Haveli And Daman & Diu",
    "Daman and Diu",
  ],
  "jammu and kashmir": ["Jammu & Kashmir", "Jammu and Kashmir"],
  "delhi": ["Delhi", "NCT of Delhi"],
  "nct of delhi": ["Delhi", "NCT of Delhi"],
  "odisha": ["Odisha", "Orissa"],
  "uttarakhand": ["Uttarakhand", "Uttaranchal"],
  "puducherry": ["Puducherry", "Pondicherry"],
};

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
  lookup: Map<string, ExplorerStateMetric>
): ExplorerStateMetric | undefined {
  const norm = normalizeStateKey(locationName);
  const direct = lookup.get(norm);
  if (direct) return direct;

  const aliases = SVG_TO_DB_ALIASES[norm] || [];
  for (const alias of aliases) {
    const hit = lookup.get(normalizeStateKey(alias));
    if (hit) return hit;
  }
  return undefined;
}

export function getPartyColor(partyAbbr?: string | null, dbColor?: string | null): string {
  if (dbColor && /^#[0-9a-f]{3,8}$/i.test(dbColor.trim())) {
    return dbColor.trim();
  }
  if (!partyAbbr) return "#94A3B8";
  const key = partyAbbr.trim().toUpperCase();
  if (PARTY_COLOR_MAP[key]) return PARTY_COLOR_MAP[key];

  // Deterministic vibrant fallback palette for regional parties
  const palette = [
    "#6D4EFF",
    "#0EA5E9",
    "#10B981",
    "#F59E0B",
    "#EC4899",
    "#8B5CF6",
    "#14B8A6",
    "#F43F5E",
  ];
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return palette[hash % palette.length];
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
  if (/grad|b\.a|b\.sc|b\.tech|b\.com|ll\.b|mbbs/i.test(lower)) return "#0EA5E9";
  if (/12th|inter|higher/i.test(lower)) return "#10B981";
  if (/10th|matric/i.test(lower)) return "#F59E0B";
  return "#8B6CFF";
}

export function getStateFillColor(
  metric: ExplorerStateMetric | undefined,
  mode: ExplorerVisualMode,
  maxValues: {
    maxVoteShare: number;
    maxAvgVotes: number;
    maxAssets: number;
    maxCases: number;
  },
  isDark: boolean
): string {
  const emptyColor = isDark ? "#1B1D3B" : "#ECE9FE";
  if (!metric || (metric.resultsCount === 0 && metric.totalSeats === 0)) {
    return emptyColor;
  }

  switch (mode) {
    case "winningParty":
      return getPartyColor(metric.winningParty, metric.winningPartyColor);
    case "voteShare": {
      const share = metric.winningPartyVoteSharePct || metric.voteSharePct || 0;
      if (share <= 0) return emptyColor;
      const ratio = share / Math.max(1, maxValues.maxVoteShare);
      return interpolateHex(isDark ? "#2A245D" : "#E0D9FF", "#4C2FE5", ratio);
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
      return interpolateHex(isDark ? "#143A38" : "#CCFBF1", "#059669", val / denom);
    }
    case "assets": {
      if (metric.disclosedAssetsCount === 0 || metric.avgAssetsMillions <= 0) {
        return emptyColor;
      }
      const ratio = metric.avgAssetsMillions / Math.max(0.01, maxValues.maxAssets);
      return interpolateHex(isDark ? "#3B2F1E" : "#FEF3C7", "#D97706", ratio);
    }
    case "criminalCases": {
      if (metric.totalCriminalCases <= 0) {
        return isDark ? "#17352E" : "#D1FAE5";
      }
      const ratio = metric.totalCriminalCases / Math.max(1, maxValues.maxCases);
      return interpolateHex("#FCA5A5", "#DC2626", ratio);
    }
    case "education":
      return getEducationColor(metric.topEducation, isDark);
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
