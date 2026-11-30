import { apiClient, ApiEnvelope } from "./api";
import { Candidate } from "@/types/candidate";

export interface CandidateQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  party?: string;
  state?: string;
  constituency?: string;
  sortBy?: "name" | "votes" | "year" | "createdAt";
  sortOrder?: "asc" | "desc";
}

export interface CandidateListResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  candidates: Candidate[];
}

function normalizeCandidateRecord(raw: Partial<Candidate>): Candidate {
  const name = raw.name || "Unknown Candidate";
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
    age: raw.age ?? 48,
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
    aiSummary: raw.aiSummary || `${name} represents ${raw.constituency || "their constituency"} in ${raw.state || "India"}.`,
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

export const candidateService = {
  async getCandidates(params: CandidateQueryParams = {}): Promise<CandidateListResponse> {
    const response = await apiClient.get<ApiEnvelope<CandidateListResponse>>("/candidates", {
      params,
    });
    const payload = response.data.data;
    return {
      total: payload.total ?? 0,
      page: payload.page ?? 1,
      limit: payload.limit ?? 20,
      totalPages: payload.totalPages ?? 0,
      candidates: (payload.candidates || []).map(normalizeCandidateRecord),
    };
  },

  async getCandidateById(id: string): Promise<Candidate> {
    const response = await apiClient.get<ApiEnvelope<Candidate>>(`/candidates/${encodeURIComponent(id)}`);
    return normalizeCandidateRecord(response.data.data);
  },
};
