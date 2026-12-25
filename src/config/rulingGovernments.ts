import rulingData from "@/data/indiaRulingGovernments.json";

export type AllianceCategory =
  | "NDA"
  | "INDIA"
  | "Other"
  | "Neutral"
  | "Central Administration";

export interface RulingGovernmentEntry {
  stateName: string;
  stateCode: string;
  svgId: string;
  aliases: string[];
  rulingParty: string;
  partyShort: string;
  alliance: string;
  allianceCategory: AllianceCategory;
  chiefMinister: string;
  partyColor: string;
  partyLogo: string;
  totalAssemblySeats: number;
  lokSabhaSeats: number;
  latestTurnoutPct: number;
  latestTurnoutElection: string;
  lastElectionYear: number | null;
  hasLegislature: boolean;
}

export interface RulingLegendItem {
  id: string;
  label: string;
  labelHi: string;
  color: string;
}

export const RULING_GOVERNMENTS_META = rulingData.meta;
export const TOTAL_LOK_SABHA_SEATS = rulingData.meta.totalLokSabhaSeats;
export const RULING_PALETTE = rulingData.palette;
export const ALLIANCE_COLORS = rulingData.allianceColors as Record<AllianceCategory, string>;
export const SEQUENTIAL_SCALES = rulingData.sequentialScales as {
  lokSabhaSeats: [string, string, string];
  turnout: [string, string, string];
};
export const RULING_LEGEND: RulingLegendItem[] = rulingData.legend;
export const ALLIANCE_LEGEND: RulingLegendItem[] = rulingData.allianceLegend;
export const RULING_GOVERNMENTS: RulingGovernmentEntry[] =
  rulingData.states as RulingGovernmentEntry[];

function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const bySvgId = new Map<string, RulingGovernmentEntry>();
const byNameOrAlias = new Map<string, RulingGovernmentEntry>();

for (const entry of RULING_GOVERNMENTS) {
  bySvgId.set(entry.svgId.toLowerCase(), entry);
  byNameOrAlias.set(normalizeKey(entry.stateName), entry);
  for (const alias of entry.aliases) {
    byNameOrAlias.set(normalizeKey(alias), entry);
  }
}

// Map Daman and Diu SVG location ("dd") cleanly to merged Dadra & Nagar Haveli and Daman & Diu
const dnhEntry = bySvgId.get("dn");
if (dnhEntry) {
  bySvgId.set("dd", dnhEntry);
}

export function findRulingGovernment(
  nameOrId?: string | null,
  svgId?: string
): RulingGovernmentEntry | undefined {
  if (svgId) {
    const byId = bySvgId.get(svgId.toLowerCase());
    if (byId) return byId;
  }
  if (nameOrId) {
    const byAlias = byNameOrAlias.get(normalizeKey(nameOrId));
    if (byAlias) return byAlias;
  }
  return undefined;
}

export function getAllianceColor(category?: string | null): string {
  if (!category) return ALLIANCE_COLORS.Neutral;
  if (category in ALLIANCE_COLORS) {
    return ALLIANCE_COLORS[category as AllianceCategory];
  }
  const upper = category.toUpperCase();
  if (upper === "NDA") return ALLIANCE_COLORS.NDA;
  if (upper === "INDIA" || upper === "UDF") return ALLIANCE_COLORS.INDIA;
  if (upper.includes("CENTRAL")) return ALLIANCE_COLORS["Central Administration"];
  return ALLIANCE_COLORS.Other;
}

export function getPartyThemeColor(
  partyAbbr?: string | null,
  dbColor?: string | null
): string {
  if (dbColor && /^#[0-9a-f]{3,8}$/i.test(dbColor.trim())) {
    return dbColor.trim();
  }
  if (!partyAbbr) return RULING_PALETTE.defaultFallback;

  const upper = partyAbbr.trim().toUpperCase();
  if (upper === "BJP") return RULING_PALETTE.bjpNda;
  if (upper === "INC") return RULING_PALETTE.inc;
  if (upper === "AAP") return RULING_PALETTE.aap;
  if (upper === "AITC" || upper === "TMC") return RULING_PALETTE.tmc;
  if (upper === "DMK" || upper === "TVK" || upper === "AIADMK") {
    return RULING_PALETTE.tamilRegional;
  }
  if (upper === "CPM" || upper === "CPI" || upper === "LDF" || upper === "CPI(M)") {
    return RULING_PALETTE.leftFront;
  }
  if (upper === "TDP") return RULING_PALETTE.ndaAllyTdp;
  if (upper === "NPP") return RULING_PALETTE.ndaAllyNpp;
  if (upper === "NPF") return RULING_PALETTE.ndaAllyNpf;
  if (upper === "SKM") return RULING_PALETTE.ndaAllySkm;
  if (upper === "AINRC") return RULING_PALETTE.ndaAllyAinrc;
  if (upper === "SP") return RULING_PALETTE.regionalSp;
  if (upper === "JMM") return RULING_PALETTE.regionalJmm;
  if (upper === "ZPM") return RULING_PALETTE.regionalZpm;
  if (upper === "JKNC") return RULING_PALETTE.regionalJknc;
  if (upper === "UT") return RULING_PALETTE.noLegislature;

  const fromConfig = RULING_GOVERNMENTS.find(
    (s) => s.partyShort.toUpperCase() === upper
  );
  if (fromConfig) return fromConfig.partyColor;

  return RULING_PALETTE.defaultFallback;
}
