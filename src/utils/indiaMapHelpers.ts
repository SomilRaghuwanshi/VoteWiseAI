import {
  findRulingGovernment,
  getAllianceColor,
  RULING_PALETTE,
  RulingGovernmentEntry,
  SEQUENTIAL_SCALES,
} from "@/config/rulingGovernments";

export type ExplorerVisualMode =
  | "rulingParty"
  | "turnout"
  | "lokSabhaSeats"
  | "alliance";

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
    description: "Current governing political party per State and Union Territory",
  },
  {
    id: "turnout",
    label: "Voter Turnout",
    labelHi: "मतदान प्रतिशत",
    description: "Latest Assembly election turnout (states) & Lok Sabha turnout (UTs)",
  },
  {
    id: "lokSabhaSeats",
    label: "Lok Sabha Constituencies",
    labelHi: "लोकसभा क्षेत्र (543)",
    description: "Parliamentary constituency count and share of 543 national seats",
  },
  {
    id: "alliance",
    label: "Political Alliance",
    labelHi: "राजनीतिक गठबंधन",
    description: "Current State & UT government grouping by coalition alliance",
  },
];

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function interpolateHex(hexA: string, hexB: string, ratio: number): string {
  const clamped = Math.max(0, Math.min(1, ratio));
  const [r1, g1, b1] = parseHexRgb(hexA);
  const [r2, g2, b2] = parseHexRgb(hexB);
  const r = Math.round(r1 + (r2 - r1) * clamped);
  const g = Math.round(g1 + (g2 - g1) * clamped);
  const b = Math.round(b1 + (b2 - b1) * clamped);
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Reusable multi-stop sequential color scale for any numeric regional metric
 * (Lok Sabha seats, voter turnout, assets, literacy, GDP, etc.).
 */
export function computeSequentialScaleColor(
  value: number,
  min: number,
  max: number,
  stops: [string, string, string],
  exponent = 1
): string {
  if (!Number.isFinite(value) || max <= min) return stops[0];
  const linear = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const scaled = Math.pow(linear, exponent);
  if (scaled <= 0.5) {
    return interpolateHex(stops[0], stops[1], scaled * 2);
  }
  return interpolateHex(stops[1], stops[2], (scaled - 0.5) * 2);
}

export function getExplorerStateColor(
  entry: RulingGovernmentEntry | undefined,
  mode: ExplorerVisualMode,
  bounds: {
    minTurnout: number;
    maxTurnout: number;
    minSeats: number;
    maxSeats: number;
  }
): string {
  const resolved = entry || findRulingGovernment("neutral");
  if (!resolved) return RULING_PALETTE.noLegislature;

  switch (mode) {
    case "rulingParty":
      return resolved.partyColor;
    case "alliance":
      return getAllianceColor(resolved.allianceCategory);
    case "lokSabhaSeats":
      // Sub-linear exponent 0.6 gives clear separation between 1-2 seats, 10-30 seats, and 40-80 seats
      return computeSequentialScaleColor(
        resolved.lokSabhaSeats,
        bounds.minSeats,
        bounds.maxSeats,
        SEQUENTIAL_SCALES.lokSabhaSeats,
        0.6
      );
    case "turnout":
      return computeSequentialScaleColor(
        resolved.latestTurnoutPct,
        bounds.minTurnout,
        bounds.maxTurnout,
        SEQUENTIAL_SCALES.turnout,
        1
      );
    default:
      return resolved.partyColor;
  }
}

export function formatCompactVotes(votes: number): string {
  if (!votes || votes <= 0) return "0";
  if (votes >= 10_000_000) return `${(votes / 10_000_000).toFixed(2)} Cr`;
  if (votes >= 100_000) return `${(votes / 100_000).toFixed(2)} L`;
  if (votes >= 1_000) return `${(votes / 1_000).toFixed(1)}K`;
  return votes.toLocaleString();
}
