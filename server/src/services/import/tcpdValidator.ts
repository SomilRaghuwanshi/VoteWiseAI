/**
 * Raw row format from TCPD election results CSV export
 */
export interface RawTcpdRow {
  state?: string;
  year?: string;
  level?: string;
  seat_no?: string;
  constituency?: string;
  candidate?: string;
  party?: string;
  votes?: string;
  result_status?: string;
  result_issue?: string;
  result_note?: string;
  geometry_status?: string;
  boundary_id?: string;
  boundary_edition?: string;
  join_status?: string;
  source_file?: string;
  source_row?: string;
  month?: string;
  Assembly_No?: string;
  Poll_No?: string;
  delim_id?: string;
  undivided_ap?: string;
}

/**
 * Clean, validated and typed TCPD record
 */
export interface ValidatedTcpdRecord {
  state: string;
  year: number;
  level: string;
  seatNo: number | null;
  constituency: string;
  candidate: string;
  normalizedCandidate: string;
  party: string;
  votes: number;
  resultStatus: string | null;
  position: number | null;
  resultIssue: string | null;
  resultNote: string | null;
  geometryStatus: string | null;
  boundaryId: string | null;
  boundaryEdition: string | null;
  joinStatus: string | null;
  sourceFile: string | null;
  sourceRow: number | null;
  month: number | null;
  assemblyNo: number | null;
  pollNo: number;
  delimId: number | null;
  undividedAp: boolean;
}

export interface ValidationResult {
  isValid: boolean;
  record?: ValidatedTcpdRecord;
  reason?: string;
}

/**
 * Normalizes text: trims, collapses multiple spaces, strips unusual non-printable characters
 */
export function sanitizeText(val?: string | null): string {
  if (!val) return "";
  return val.trim().replace(/\s+/g, " ");
}

/**
 * Normalizes entity names (e.g. State names: "Andhra_Pradesh" -> "Andhra Pradesh")
 */
export function normalizeStateName(stateStr?: string | null): string {
  const clean = sanitizeText(stateStr);
  return clean.replace(/_/g, " ");
}

/**
 * Creates canonical search/dedup key for candidate names
 */
export function canonicalizeCandidateName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Validates and converts a raw CSV row into a strongly typed ValidatedTcpdRecord
 */
export function validateTcpdRow(row: RawTcpdRow, rowIndex: number): ValidationResult {
  const state = normalizeStateName(row.state);
  const constituency = sanitizeText(row.constituency);
  const candidate = sanitizeText(row.candidate);
  const party = sanitizeText(row.party);
  const rawYear = row.year ? parseInt(row.year.trim(), 10) : NaN;

  // Strict required fields
  if (!state) {
    return { isValid: false, reason: `Row ${rowIndex}: Missing state` };
  }
  if (isNaN(rawYear) || rawYear < 1947 || rawYear > 2100) {
    return { isValid: false, reason: `Row ${rowIndex}: Invalid year (${row.year})` };
  }
  if (!constituency) {
    return { isValid: false, reason: `Row ${rowIndex}: Missing constituency` };
  }
  if (!candidate) {
    return { isValid: false, reason: `Row ${rowIndex}: Missing candidate name` };
  }
  if (!party) {
    return { isValid: false, reason: `Row ${rowIndex}: Missing party abbreviation` };
  }

  // Parse votes
  let votes = 0;
  if (row.votes) {
    const parsedVotes = parseFloat(row.votes.trim());
    if (!isNaN(parsedVotes) && parsedVotes >= 0) {
      votes = parsedVotes;
    }
  }

  // Parse numeric optionals
  const seatNo = row.seat_no ? parseInt(row.seat_no.trim(), 10) : null;
  const month = row.month ? Math.floor(parseFloat(row.month.trim())) : null;
  const assemblyNo = row.Assembly_No ? parseInt(row.Assembly_No.trim(), 10) : null;
  const pollNo = row.Poll_No ? parseInt(row.Poll_No.trim(), 10) : 0;
  const delimId = row.delim_id ? parseInt(row.delim_id.trim(), 10) : null;
  const sourceRow = row.source_row ? parseInt(row.source_row.trim(), 10) : null;

  // Parse boolean
  const undividedAp =
    String(row.undivided_ap).toLowerCase() === "true" ||
    String(row.undivided_ap).toLowerCase() === "1";

  // Result rank/position helper
  let position: number | null = null;
  const resultStatus = sanitizeText(row.result_status) || null;
  if (resultStatus === "highest_votes") {
    position = 1;
  }

  return {
    isValid: true,
    record: {
      state,
      year: rawYear,
      level: sanitizeText(row.level) || "AC",
      seatNo: isNaN(seatNo as number) ? null : seatNo,
      constituency,
      candidate,
      normalizedCandidate: canonicalizeCandidateName(candidate),
      party: party.toUpperCase(),
      votes,
      resultStatus,
      position,
      resultIssue: sanitizeText(row.result_issue) || null,
      resultNote: sanitizeText(row.result_note) || null,
      geometryStatus: sanitizeText(row.geometry_status) || null,
      boundaryId: sanitizeText(row.boundary_id) || null,
      boundaryEdition: sanitizeText(row.boundary_edition) || null,
      joinStatus: sanitizeText(row.join_status) || null,
      sourceFile: sanitizeText(row.source_file) || null,
      sourceRow: isNaN(sourceRow as number) ? null : sourceRow,
      month: isNaN(month as number) ? null : month,
      assemblyNo: isNaN(assemblyNo as number) ? null : assemblyNo,
      pollNo: isNaN(pollNo) ? 0 : pollNo,
      delimId: isNaN(delimId as number) ? null : delimId,
      undividedAp,
    },
  };
}
