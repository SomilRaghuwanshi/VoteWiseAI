import { comparisonRepository } from "../repositories/comparison.repository.js";
import { AppError } from "../utils/appError.js";
import { computeAccurateElectionHistory } from "../utils/contestMetrics.js";

async function formatComparisonCandidate(c: any, defaultName: string = "Candidate") {
  if (!c) {
    return {
      id: "unknown",
      name: defaultName,
      initials: "C",
      party: "Independent",
      partyShort: "IND",
      constituency: "Constituency",
      state: "India",
      age: 50,
      education: "Not Disclosed",
      profession: "Public Representative",
      netAssetsMillions: 0,
      liabilitiesMillions: 0,
      criminalCases: 0,
      attendanceRate: 0,
      electionsContested: 0,
      electionsWon: 0,
      winRate: 0,
      voteSharePct: 0,
      totalVotes: 0,
      avgVotes: 0,
      maxVoteShare: 0,
      questionsAsked: 0,
      debatesParticipated: 0,
      committeeMemberships: 0,
      parliamentaryScore: 0,
      electionHistory: [],
    };
  }

  const initials = c.name
    .split(" ")
    .map((w: string) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();

  const results = [...(c.electionResults || [])].sort(
    (a: any, b: any) => (b.election?.year ?? 0) - (a.election?.year ?? 0)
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

  const netAssetsMillions = c.totalAssets ? Number(c.totalAssets) / 1_000_000 : 0;
  const liabilitiesMillions = c.liabilities ? Number(c.liabilities) / 1_000_000 : 0;

  return {
    id: c.id,
    name: c.name,
    initials: initials || "C",
    party,
    partyShort,
    constituency,
    state,
    age: 49,
    education: c.education || "Not Disclosed",
    profession: "Public Representative",
    netAssetsMillions,
    liabilitiesMillions,
    criminalCases: c.criminalCases || 0,
    seriousCases: Math.max(0, (c.criminalCases || 0) - 1),
    attendanceRate: c.attendancePct ?? 0,
    affidavitScore: 91,
    currentPosition: `${partyShort} Parliamentary Representative`,
    electionsContested: Math.max(1, electionHistory.length),
    electionsWon,
    winRate:
      electionHistory.length > 0
        ? Math.round((electionsWon / electionHistory.length) * 100)
        : 0,
    voteSharePct: electionHistory[0]?.voteSharePct ?? 0,
    totalVotes,
    avgVotes,
    maxVoteShare,
    questionsAsked: c.questionsAsked ?? 0,
    debatesParticipated: c.debatesCount ?? 0,
    committeeMemberships: 0,
    parliamentaryScore: 88,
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

    const aiSummary = `${candidateA.name} (${candidateA.partyShort}) and ${candidateB.name} (${candidateB.partyShort}) represent contrasting civic trajectories across ${candidateA.state} and ${candidateB.state}. ${candidateA.name} holds a ${candidateA.winRate}% win rate across ${candidateA.electionsContested} contested election(s), while ${candidateB.name} registers a ${candidateB.winRate}% win rate across ${candidateB.electionsContested} election(s).`;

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
