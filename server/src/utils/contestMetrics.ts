import { prisma } from "../config/prisma.js";
import { appCache } from "./cache.js";

const CONTEST_CACHE_TTL_MS = 5 * 60 * 1000;

export interface RawElectionResultRow {
  electionId: string;
  constituencyId: string;
  votes: number;
  voteSharePct: number | null;
  position: number | null;
  resultStatus: string | null;
  election?: { year: number; type?: string | null } | null;
  constituency?: { name: string; level?: string | null } | null;
  party?: { abbreviation: string; name?: string | null } | null;
}

export interface ComputedElectionEntry {
  year: string;
  numericYear: number;
  constituency: string;
  party: string;
  votes: number;
  voteSharePct: number;
  marginPct: number;
  position: number;
  result: "Won" | "Runner-up";
  voteShare: string;
}

/**
 * Determines accurately from TCPD / ECI database fields whether an ElectionResult represents a win.
 * Accounts for ranked wins (position = 1, highest_votes) as well as unopposed / corrected wins.
 */
export function isWinningElectionResult(
  position?: number | null,
  resultStatus?: string | null
): boolean {
  if (position === 1) return true;
  if (
    resultStatus === "highest_votes" ||
    resultStatus === "unopposed" ||
    resultStatus === "verified_source_correction"
  ) {
    return true;
  }
  return false;
}

export function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .map((w: string) => w[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "C"
  );
}

/**
 * Computes an objective 0..100 record completeness score strictly from populated PostgreSQL fields.
 */
export function computeRecordCompletenessScore(c: {
  stateId?: string | null;
  currentPartyId?: string | null;
  education?: string | null;
  totalAssets?: unknown;
  liabilities?: unknown;
  attendancePct?: number | null;
  questionsAsked?: number | null;
  debatesCount?: number | null;
  electionResultsCount: number;
}): number {
  let score = 0;
  if (c.stateId) score += 15;
  if (c.currentPartyId) score += 15;
  if (c.electionResultsCount > 0) score += 20;
  if (c.education && c.education.trim()) score += 15;
  if (c.totalAssets !== null && c.totalAssets !== undefined) score += 15;
  if (c.liabilities !== null && c.liabilities !== undefined) score += 10;
  if (c.attendancePct !== null && c.attendancePct !== undefined) score += 5;
  if ((c.questionsAsked ?? 0) > 0 || (c.debatesCount ?? 0) > 0) score += 5;
  return Math.min(100, score);
}

/**
 * Queries peer ElectionResults only when full candidate-field results exist (multiple ranked candidates)
 * so vote share % and margins are computed strictly from real database figures without fabricating 100% shares
 * on winners-only records.
 */
export async function computeAccurateElectionHistory(
  rawResults: RawElectionResultRow[],
  fallbackConstituency: string,
  fallbackPartyShort: string,
  options: { includeMargins?: boolean } = {}
): Promise<ComputedElectionEntry[]> {
  if (!rawResults || rawResults.length === 0) {
    return [];
  }

  const includeMargins = options.includeMargins ?? true;

  // Sort chronologically newest -> oldest
  const sorted = [...rawResults].sort(
    (a, b) => (b.election?.year ?? 0) - (a.election?.year ?? 0)
  );

  // Only inspect peer contests for rows that need vote share or (when comparing) margin stats
  const rowsNeedingStats = includeMargins
    ? sorted
    : sorted.filter((er) => !(typeof er.voteSharePct === "number" && er.voteSharePct > 0));

  const contestStats = new Map<
    string,
    { totalVotes: number; topVotes: number; secondVotes: number; sortedVotes: number[]; hasRunnersUp: boolean }
  >();

  if (rowsNeedingStats.length > 0) {
    const contestPairsMap = new Map<string, { electionId: string; constituencyId: string }>();
    for (const er of rowsNeedingStats) {
      if (er.electionId && er.constituencyId) {
        contestPairsMap.set(`${er.electionId}_${er.constituencyId}`, {
          electionId: er.electionId,
          constituencyId: er.constituencyId,
        });
      }
    }

    const uncachedPairs: Array<{ electionId: string; constituencyId: string }> = [];
    for (const pair of contestPairsMap.values()) {
      const key = `${pair.electionId}_${pair.constituencyId}`;
      const cached = appCache.get<{
        totalVotes: number;
        topVotes: number;
        secondVotes: number;
        sortedVotes: number[];
        hasRunnersUp: boolean;
      }>(`contestStats:${key}`);
      if (cached) {
        contestStats.set(key, cached);
      } else {
        uncachedPairs.push(pair);
      }
    }

    if (uncachedPairs.length > 0) {
      try {
        // Aggregate per contest inside PostgreSQL (returns 1 row per contest instead of all opponents)
        const electionIds = uncachedPairs.map((p) => p.electionId);
        const constituencyIds = uncachedPairs.map((p) => p.constituencyId);

        const aggregatedRows = await prisma.$queryRaw<
          Array<{
            electionId: string;
            constituencyId: string;
            totalVotes: number;
            hasRunnersUp: boolean;
            sortedVotes: number[];
          }>
        >`
          SELECT
            er."electionId" AS "electionId",
            er."constituencyId" AS "constituencyId",
            COALESCE(SUM(er.votes), 0)::double precision AS "totalVotes",
            (COUNT(*) > 1 AND BOOL_OR(er.position IS NOT NULL AND er.position > 1)) AS "hasRunnersUp",
            ARRAY_AGG(COALESCE(er.votes, 0) ORDER BY COALESCE(er.votes, 0) DESC)::double precision[] AS "sortedVotes"
          FROM "ElectionResult" er
          INNER JOIN UNNEST(${electionIds}::text[], ${constituencyIds}::text[]) AS p(election_id, constituency_id)
            ON er."electionId" = p.election_id AND er."constituencyId" = p.constituency_id
          GROUP BY er."electionId", er."constituencyId"
        `;

        for (const row of aggregatedRows) {
          const key = `${row.electionId}_${row.constituencyId}`;
          const votesList = Array.isArray(row.sortedVotes) ? row.sortedVotes : [];
          const statObj = {
            totalVotes: Number(row.totalVotes) || 0,
            topVotes: votesList[0] ?? 0,
            secondVotes: votesList[1] ?? 0,
            sortedVotes: votesList,
            hasRunnersUp: Boolean(row.hasRunnersUp),
          };
          contestStats.set(key, statObj);
          appCache.set(`contestStats:${key}`, statObj, CONTEST_CACHE_TTL_MS);
        }
      } catch {
        // Fallback gracefully to row-level metrics if aggregate lookup fails
      }
    }
  }

  return sorted.map((er) => {
    const key = `${er.electionId}_${er.constituencyId}`;
    const stats = contestStats.get(key);
    const votes = Math.round(er.votes || 0);
    const isWinner = isWinningElectionResult(er.position, er.resultStatus);

    // Never synthesize a fake 100% share from a winners-only contest row
    let computedShare = 0;
    if (typeof er.voteSharePct === "number" && er.voteSharePct > 0) {
      computedShare = er.voteSharePct;
    } else if (stats?.hasRunnersUp && stats.totalVotes > 0 && votes > 0) {
      computedShare = (votes / stats.totalVotes) * 100;
    }

    let rank = er.position ?? 0;
    if (!rank && stats?.hasRunnersUp && stats.sortedVotes.length > 0) {
      const idx = stats.sortedVotes.findIndex((v) => Math.round(v) <= votes);
      rank = idx >= 0 ? idx + 1 : stats.sortedVotes.length;
    }
    if (!rank) {
      rank = isWinner ? 1 : 2;
    }

    let marginPct = 0;
    if (stats?.hasRunnersUp && stats.totalVotes > 0) {
      const refOpponentVotes = isWinner ? stats.secondVotes : stats.topVotes;
      if (refOpponentVotes > 0) {
        marginPct = ((votes - refOpponentVotes) / stats.totalVotes) * 100;
      }
    }

    const roundedShare = Number(computedShare.toFixed(1));
    const roundedMargin = Number(marginPct.toFixed(1));
    const yearNum = er.election?.year ?? 2024;

    const voteShareLabel =
      roundedShare > 0
        ? `${roundedShare.toFixed(1)}%`
        : er.resultStatus === "unopposed"
        ? "Unopposed"
        : `${votes.toLocaleString()} votes`;

    return {
      year: String(yearNum),
      numericYear: yearNum,
      constituency: er.constituency?.name || fallbackConstituency,
      party: er.party?.abbreviation || fallbackPartyShort,
      votes,
      voteSharePct: roundedShare,
      marginPct: roundedMargin,
      position: rank,
      result: isWinner ? "Won" : "Runner-up",
      voteShare: voteShareLabel,
    };
  });
}
