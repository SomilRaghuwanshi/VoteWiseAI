import { apiClient, ApiEnvelope } from "./api";
import { Candidate } from "@/types/candidate";

export interface CompareApiResponse {
  candidateA: Candidate;
  candidateB: Candidate;
  voteComparison: {
    candidateA: { totalVotes: number; averageVotes: number; latestVoteSharePct: number };
    candidateB: { totalVotes: number; averageVotes: number; latestVoteSharePct: number };
    difference: { voteShareDiff: number; totalVotesDiff: number };
  };
  partyComparison: {
    candidateA: { party: string; partyShort: string };
    candidateB: { party: string; partyShort: string };
    isSameParty: boolean;
  };
  winLossComparison: {
    candidateA: { contested: number; won: number; lost: number; winRate: number };
    candidateB: { contested: number; won: number; lost: number; winRate: number };
  };
  aiSummary: string;
}

function normalizeCandidateForCompare(raw: Partial<Candidate>): Candidate {
  const name = raw.name || "Candidate";
  const initials =
    raw.initials ||
    name
      .split(" ")
      .map((w) => w[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() ||
    "C";

  return {
    id: raw.id || "",
    name,
    initials,
    party: raw.party || "Independent",
    partyShort: raw.partyShort || "IND",
    constituency: raw.constituency || "Constituency",
    state: raw.state || "India",
    age: raw.age ?? 49,
    education: raw.education || "Not Disclosed",
    profession: raw.profession || "Public Representative",
    netAssetsMillions: raw.netAssetsMillions ?? 0,
    liabilitiesMillions: raw.liabilitiesMillions ?? 0,
    criminalCases: raw.criminalCases ?? 0,
    seriousCases: raw.seriousCases ?? 0,
    attendanceRate: raw.attendanceRate ?? 0,
    affidavitScore: raw.affidavitScore ?? 85,
    assetGrowthPct: raw.assetGrowthPct ?? 0,
    termsServed: raw.termsServed ?? 1,
    accentGradient: raw.accentGradient || "from-[#4C2FE5] to-[#6D4EFF]",
    aiSummary: raw.aiSummary || "",
    keyHighlights: raw.keyHighlights || [],
    assetHistory: raw.assetHistory || [],
    electionHistory: raw.electionHistory || [],
    currentPosition: raw.currentPosition,
    electionsContested: raw.electionsContested,
    electionsWon: raw.electionsWon,
    winRate: raw.winRate,
    voteSharePct: raw.voteSharePct,
    winningMargin: raw.winningMargin,
    firstElectionYear: raw.firstElectionYear,
    debatesParticipated: raw.debatesParticipated,
    privateMemberBills: raw.privateMemberBills,
    questionsAsked: raw.questionsAsked,
    committeeMemberships: raw.committeeMemberships,
    parliamentaryScore: raw.parliamentaryScore,
    annualIncomeMillions: raw.annualIncomeMillions,
    movablePropertyMillions: raw.movablePropertyMillions,
    immovablePropertyMillions: raw.immovablePropertyMillions,
    loansMillions: raw.loansMillions,
    convictions: raw.convictions,
    pendingCasesCount: raw.pendingCasesCount,
    politicalExperienceYears: raw.politicalExperienceYears,
    previousPublicOffices: raw.previousPublicOffices,
  };
}

export const compareService = {
  async compareCandidates(id1: string, id2: string): Promise<CompareApiResponse> {
    const response = await apiClient.get<ApiEnvelope<CompareApiResponse>>("/compare", {
      params: { id1, id2 },
    });
    const data = response.data.data;
    return {
      ...data,
      candidateA: normalizeCandidateForCompare(data.candidateA),
      candidateB: normalizeCandidateForCompare(data.candidateB),
    };
  },
};
