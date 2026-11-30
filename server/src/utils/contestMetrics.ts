import { prisma } from "../config/prisma.js";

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
 * Queries peer ElectionResults for each (electionId, constituencyId) contested by a candidate
 * so vote share %, rank, and winning/trailing margin are computed accurately from PostgreSQL data.
 */
export async function computeAccurateElectionHistory(
  rawResults: RawElectionResultRow[],
  fallbackConstituency: string,
  fallbackPartyShort: string
): Promise<ComputedElectionEntry[]> {
  if (!rawResults || rawResults.length === 0) {
    return [];
  }

  // Sort chronologically newest -> oldest
  const sorted = [...rawResults].sort(
    (a, b) => (b.election?.year ?? 0) - (a.election?.year ?? 0)
  );

  // Deduplicate unique (electionId, constituencyId) contest keys
  const contestPairsMap = new Map<string, { electionId: string; constituencyId: string }>();
  for (const er of sorted) {
    if (er.electionId && er.constituencyId) {
      contestPairsMap.set(`${er.electionId}_${er.constituencyId}`, {
        electionId: er.electionId,
        constituencyId: er.constituencyId,
      });
    }
  }

  const contestStats = new Map<
    string,
    { totalVotes: number; topVotes: number; secondVotes: number; sortedVotes: number[] }
  >();

  const contestPairs = Array.from(contestPairsMap.values());
  if (contestPairs.length > 0) {
    try {
      const peerRows = await prisma.electionResult.findMany({
        where: {
          OR: contestPairs.map((pair) => ({
            electionId: pair.electionId,
            constituencyId: pair.constituencyId,
          })),
        },
        select: {
          electionId: true,
          constituencyId: true,
          votes: true,
        },
      });

      const grouped = new Map<string, number[]>();
      for (const row of peerRows) {
        const key = `${row.electionId}_${row.constituencyId}`;
        const list = grouped.get(key) || [];
        list.push(row.votes || 0);
        grouped.set(key, list);
      }

      for (const [key, votesList] of grouped.entries()) {
        votesList.sort((a, b) => b - a);
        const totalVotes = votesList.reduce((sum, v) => sum + v, 0);
        contestStats.set(key, {
          totalVotes,
          topVotes: votesList[0] ?? 0,
          secondVotes: votesList[1] ?? 0,
          sortedVotes: votesList,
        });
      }
    } catch {
      // Fallback gracefully to row-level metrics if aggregate lookup fails
    }
  }

  return sorted.map((er) => {
    const key = `${er.electionId}_${er.constituencyId}`;
    const stats = contestStats.get(key);
    const votes = Math.round(er.votes || 0);
    const totalVotes = stats?.totalVotes ?? 0;

    let computedShare = 0;
    if (typeof er.voteSharePct === "number" && er.voteSharePct > 0) {
      computedShare = er.voteSharePct;
    } else if (totalVotes > 0 && votes > 0) {
      computedShare = (votes / totalVotes) * 100;
    }

    let rank = er.position ?? 0;
    if (!rank && stats && stats.sortedVotes.length > 0) {
      const idx = stats.sortedVotes.findIndex((v) => Math.round(v) <= votes);
      rank = idx >= 0 ? idx + 1 : stats.sortedVotes.length;
    }
    if (!rank) {
      rank = er.resultStatus === "highest_votes" ? 1 : 2;
    }

    const isWinner = rank === 1 || er.resultStatus === "highest_votes";

    let marginPct = 0;
    if (stats && totalVotes > 0) {
      const refOpponentVotes = isWinner ? stats.secondVotes : stats.topVotes;
      if (refOpponentVotes > 0) {
        marginPct = ((votes - refOpponentVotes) / totalVotes) * 100;
      }
    }

    const roundedShare = Number(computedShare.toFixed(1));
    const roundedMargin = Number(marginPct.toFixed(1));
    const yearNum = er.election?.year ?? 2024;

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
      voteShare:
        roundedShare > 0
          ? `${roundedShare.toFixed(1)}%`
          : `${votes.toLocaleString()} votes`,
    };
  });
}
