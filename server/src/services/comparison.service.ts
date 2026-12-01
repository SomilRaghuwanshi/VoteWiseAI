import { comparisonRepository } from "../repositories/comparison.repository.js";
import { AppError } from "../utils/appError.js";
import {
  computeAccurateElectionHistory,
  computeRecordCompletenessScore,
  getInitials,
} from "../utils/contestMetrics.js";

type CandidateDetailRecord = NonNullable<Awaited<ReturnType<typeof comparisonRepository.getCandidateData>>>;

async function formatComparisonCandidate(
  c: CandidateDetailRecord | null,
  defaultName: string = "Candidate"
) {
  if (!c) {
    return {
      id: "unknown",
      name: defaultName,
      initials: "C",
      party: "Independent",
      partyShort: "IND",
      constituency: "Constituency",
      state: "India",
      age: 0,
      education: "Not Disclosed",
      profession: "Public Representative",
      netAssetsMillions: 0,
      liabilitiesMillions: 0,
      criminalCases: 0,
      seriousCases: 0,
      attendanceRate: 0,
      affidavitScore: 0,
      assetGrowthPct: 0,
      termsServed: 0,
      currentPosition: "Representative",
      electionsContested: 0,
      electionsWon: 0,
      winRate: 0,
      voteSharePct: 0,
      totalVotes: 0,
      avgVotes: 0,
      maxVoteShare: 0,
      firstElectionYear: undefined as number | undefined,
      winningMargin: undefined as string | undefined,
      questionsAsked: 0,
      debatesParticipated: 0,
      committeeMemberships: 0,
      electionHistory: [],
    };
  }

  const initials = getInitials(c.name);
  const results = [...(c.electionResults || [])].sort(
    (a, b) => (b.election?.year ?? 0) - (a.election?.year ?? 0)
  );
  const latestResult = results[0];
  const party = c.currentParty?.name || latestResult?.party?.name || "Independent";
  const partyShort = c.currentParty?.abbreviation || latestResult?.party?.abbreviation || "IND";
  const constituency = latestResult?.constituency?.name || "Constituency";
  const state = c.state?.name || latestResult?.constituency?.state?.name || "India";

  const electionHistory = await computeAccurateElectionHistory(
    results,
    constituency,
    partyShort
  );

  const electionsWon = electionHistory.filter((er) => er.result === "Won").length;
  const totalVotes = electionHistory.reduce((acc, er) => acc + (er.votes || 0), 0);
  const avgVotes = electionHistory.length > 0 ? Math.round(totalVotes / electionHistory.length) : 0;
  const maxVoteShare = electionHistory.reduce(
    (max, er) => Math.max(max, er.voteSharePct || 0),
    0
  );
  const years = electionHistory
    .map((er) => er.numericYear)
    .filter((yr) => typeof yr === "number" && yr > 0);
  const firstElectionYear = years.length > 0 ? Math.min(...years) : undefined;

  const latestMarginPct = electionHistory[0]?.marginPct;
  const winningMargin =
    typeof latestMarginPct === "number" && latestMarginPct !== 0
      ? `${latestMarginPct > 0 ? "+" : ""}${latestMarginPct.toFixed(1)}%`
      : undefined;

  const netAssetsMillions = c.totalAssets ? Number(c.totalAssets) / 1_000_000 : 0;
  const liabilitiesMillions = c.liabilities ? Number(c.liabilities) / 1_000_000 : 0;

  const affidavitScore = computeRecordCompletenessScore({
    stateId: c.stateId,
    currentPartyId: c.currentPartyId,
    education: c.education,
    totalAssets: c.totalAssets,
    liabilities: c.liabilities,
    attendancePct: c.attendancePct,
    questionsAsked: c.questionsAsked,
    debatesCount: c.debatesCount,
    electionResultsCount: electionHistory.length,
  });

  return {
    id: c.id,
    name: c.name,
    initials,
    party,
    partyShort,
    constituency,
    state,
    age: 0,
    education: c.education || "Not Disclosed",
    profession: "Public Representative",
    netAssetsMillions,
    liabilitiesMillions,
    criminalCases: c.criminalCases || 0,
    seriousCases: 0,
    attendanceRate: c.attendancePct ?? 0,
    affidavitScore,
    assetGrowthPct: 0,
    termsServed: electionsWon,
    currentPosition: `${partyShort} Representative`,
    electionsContested: electionHistory.length,
    electionsWon,
    winRate:
      electionHistory.length > 0
        ? Math.round((electionsWon / electionHistory.length) * 100)
        : 0,
    voteSharePct: electionHistory[0]?.voteSharePct ?? 0,
    totalVotes,
    avgVotes,
    maxVoteShare,
    firstElectionYear,
    winningMargin,
    questionsAsked: c.questionsAsked ?? 0,
    debatesParticipated: c.debatesCount ?? 0,
    committeeMemberships: 0,
    electionHistory,
  };
}

export class ComparisonService {
  async compareCandidates(id1?: string, id2?: string) {
    if (!id1 || !id2) {
      throw AppError.badRequest("Both 'id1' and 'id2' query parameters are required for comparison");
    }

    if (id1 === id2) {
      throw AppError.badRequest("Cannot compare a candidate with themselves");
    }

    const [rawA, rawB] = await Promise.all([
      comparisonRepository.getCandidateData(id1),
      comparisonRepository.getCandidateData(id2),
    ]);

    const [candidateA, candidateB] = await Promise.all([
      formatComparisonCandidate(rawA, id1),
      formatComparisonCandidate(rawB, id2),
    ]);

    const voteComparison = {
      candidateA: {
        totalVotes: candidateA.totalVotes,
        averageVotes: candidateA.avgVotes,
        latestVoteSharePct: candidateA.voteSharePct,
      },
      candidateB: {
        totalVotes: candidateB.totalVotes,
        averageVotes: candidateB.avgVotes,
        latestVoteSharePct: candidateB.voteSharePct,
      },
      difference: {
        voteShareDiff: parseFloat((candidateA.voteSharePct - candidateB.voteSharePct).toFixed(1)),
        totalVotesDiff: candidateA.totalVotes - candidateB.totalVotes,
      },
    };

    const partyComparison = {
      candidateA: {
        party: candidateA.party,
        partyShort: candidateA.partyShort,
      },
      candidateB: {
        party: candidateB.party,
        partyShort: candidateB.partyShort,
      },
      isSameParty: candidateA.partyShort === candidateB.partyShort,
    };

    const winLossComparison = {
      candidateA: {
        contested: candidateA.electionsContested,
        won: candidateA.electionsWon,
        lost: candidateA.electionsContested - candidateA.electionsWon,
        winRate: candidateA.winRate,
      },
      candidateB: {
        contested: candidateB.electionsContested,
        won: candidateB.electionsWon,
        lost: candidateB.electionsContested - candidateB.electionsWon,
        winRate: candidateB.winRate,
      },
    };

    const aiSummary = `${candidateA.name} (${candidateA.partyShort}, ${candidateA.totalVotes.toLocaleString()} recorded votes across ${candidateA.electionsContested} contest(s)) and ${candidateB.name} (${candidateB.partyShort}, ${candidateB.totalVotes.toLocaleString()} recorded votes across ${candidateB.electionsContested} contest(s)) represent ${candidateA.state} and ${candidateB.state}. ${candidateA.name} holds ${candidateA.electionsWon} recorded win(s) (${candidateA.winRate}% win rate), while ${candidateB.name} holds ${candidateB.electionsWon} recorded win(s) (${candidateB.winRate}% win rate).`;

    return {
      candidateA,
      candidateB,
      voteComparison,
      partyComparison,
      winLossComparison,
      aiSummary,
    };
  }
}

export const comparisonService = new ComparisonService();
