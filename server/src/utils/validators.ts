/**
 * Raw string row structure from the TCPD CSV dataset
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
  [key: string]: string | undefined;
}

/**
 * Validated, typed, and normalized TCPD entity data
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
  assemblyNo: number;
  pollNo: number;
  delimId: number | null;
  undividedAp: boolean;
}

export interface ValidationOutcome {
  isValid: boolean;
  data?: ValidatedTcpdRecord;
  error?: string;
}

/**
 * Strips non-printable characters and collapses whitespace
 */
export function cleanString(val?: string | null): string {
  if (!val) return "";
  return val.trim().replace(/\s+/g, " ");
}

/**
 * Normalizes state name representation (e.g. "Andhra_Pradesh" -> "Andhra Pradesh")
 */
export function normalizeState(state?: string | null): string {
  const clean = cleanString(state);
  return clean.replace(/_/g, " ");
}

/**
 * Creates canonical search and deduplication token for candidate names
 */
export function normalizeCandidate(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Validates a single row from the TCPD dataset.
 * Skips empty rows, validates mandatory fields, and normalizes data types.
 */
export function validateTcpdRecord(row: RawTcpdRow, rowIndex: number): ValidationOutcome {
  // Check for completely blank row
  const hasValues = Object.values(row).some((val) => typeof val === "string" && val.trim().length > 0);
  if (!hasValues) {
    return { isValid: false, error: `Row ${rowIndex}: Empty line encountered` };
  }

  const state = normalizeState(row.state);
  const constituency = cleanString(row.constituency);
  const candidate = cleanString(row.candidate);
  const party = cleanString(row.party);
  const rawYear = row.year ? parseInt(row.year.trim(), 10) : NaN;

  // Validate required fields
  if (!state) {
    return { isValid: false, error: `Row ${rowIndex}: Missing required field 'state'` };
  }
  if (isNaN(rawYear) || rawYear < 1947 || rawYear > 2100) {
    return { isValid: false, error: `Row ${rowIndex}: Invalid or out-of-range 'year' (${row.year})` };
  }
  if (!constituency) {
    return { isValid: false, error: `Row ${rowIndex}: Missing required field 'constituency'` };
  }
  if (!candidate) {
    return { isValid: false, error: `Row ${rowIndex}: Missing required field 'candidate'` };
  }
  if (!party) {
    return { isValid: false, error: `Row ${rowIndex}: Missing required field 'party'` };
  }

  // Parse votes safely
  let votes = 0;
  if (row.votes) {
    const parsedVotes = parseFloat(row.votes.trim());
    if (!isNaN(parsedVotes) && parsedVotes >= 0) {
      votes = parsedVotes;
    }
  }

  // Parse numerical optionals
  const seatNo = row.seat_no ? parseInt(row.seat_no.trim(), 10) : null;
  const month = row.month ? Math.floor(parseFloat(row.month.trim())) : null;
  const assemblyNo = row.Assembly_No ? parseInt(row.Assembly_No.trim(), 10) : 0;
  const pollNo = row.Poll_No ? parseInt(row.Poll_No.trim(), 10) : 0;
  const delimId = row.delim_id ? parseInt(row.delim_id.trim(), 10) : null;
  const sourceRow = row.source_row ? parseInt(row.source_row.trim(), 10) : null;

  // Parse boolean
  const undividedAp =
    String(row.undivided_ap).toLowerCase() === "true" ||
    String(row.undivided_ap).toLowerCase() === "1";

  // Derive rank/position
  let position: number | null = null;
  const resultStatus = cleanString(row.result_status) || null;
  if (resultStatus === "highest_votes") {
    position = 1;
  }

  return {
    isValid: true,
    data: {
      state,
      year: rawYear,
      level: cleanString(row.level) || "AC",
      seatNo: isNaN(seatNo as number) ? null : seatNo,
      constituency,
      candidate,
      normalizedCandidate: normalizeCandidate(candidate),
      party: party.toUpperCase(),
      votes,
      resultStatus,
      position,
      resultIssue: cleanString(row.result_issue) || null,
      resultNote: cleanString(row.result_note) || null,
      geometryStatus: cleanString(row.geometry_status) || null,
      boundaryId: cleanString(row.boundary_id) || null,
      boundaryEdition: cleanString(row.boundary_edition) || null,
      joinStatus: cleanString(row.join_status) || null,
      sourceFile: cleanString(row.source_file) || null,
      sourceRow: isNaN(sourceRow as number) ? null : sourceRow,
      month: isNaN(month as number) ? null : month,
      assemblyNo: isNaN(assemblyNo) ? 0 : assemblyNo,
      pollNo: isNaN(pollNo) ? 0 : pollNo,
      delimId: isNaN(delimId as number) ? null : delimId,
      undividedAp,
    },
  };
}
