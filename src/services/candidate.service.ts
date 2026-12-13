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
    age: raw.age ?? 0,
    education: raw.education || "Not Disclosed",
    profession: raw.profession || "Public Representative",
    netAssetsMillions: raw.netAssetsMillions ?? 0,
    liabilitiesMillions: raw.liabilitiesMillions ?? 0,
    criminalCases: raw.criminalCases ?? 0,
    seriousCases: raw.seriousCases ?? 0,
    attendanceRate: raw.attendanceRate ?? 0,
    affidavitScore: raw.affidavitScore ?? 0,
    assetGrowthPct: raw.assetGrowthPct ?? 0,
    termsServed: raw.termsServed ?? 0,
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

const CANDIDATE_CACHE_TTL_MS = 2 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;

const listCache = new Map<string, { data: CandidateListResponse; expiresAt: number }>();
const inflightList = new Map<string, Promise<CandidateListResponse>>();
const detailCache = new Map<string, { data: Candidate; expiresAt: number }>();
const inflightDetail = new Map<string, Promise<Candidate>>();

function setBoundedCache<T>(
  cache: Map<string, { data: T; expiresAt: number }>,
  key: string,
  data: T
): void {
  if (cache.size >= MAX_CACHE_ENTRIES && !cache.has(key)) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, { data, expiresAt: Date.now() + CANDIDATE_CACHE_TTL_MS });
}

function buildCandidateListKey(params: CandidateQueryParams): string {
  return JSON.stringify({
    page: params.page ?? 1,
    limit: params.limit ?? 20,
    search: params.search?.trim().toLowerCase() ?? "",
    party: params.party?.trim().toLowerCase() ?? "",
    state: params.state?.trim().toLowerCase() ?? "",
    constituency: params.constituency?.trim().toLowerCase() ?? "",
    sortBy: params.sortBy ?? "",
    sortOrder: params.sortOrder ?? "",
  });
}

export const candidateService = {
  async getCandidates(
    params: CandidateQueryParams = {},
    signal?: AbortSignal
  ): Promise<CandidateListResponse> {
    const cacheKey = buildCandidateListKey(params);
    const cached = listCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }

    if (!signal) {
      const pending = inflightList.get(cacheKey);
      if (pending) return pending;
    }

    const request = apiClient
      .get<ApiEnvelope<CandidateListResponse>>("/candidates", {
        params,
        signal,
      })
      .then((response) => {
        const payload = response.data.data;
        const normalized: CandidateListResponse = {
          total: payload.total ?? 0,
          page: payload.page ?? 1,
          limit: payload.limit ?? 20,
          totalPages: payload.totalPages ?? 0,
          candidates: (payload.candidates || []).map(normalizeCandidateRecord),
        };
        setBoundedCache(listCache, cacheKey, normalized);
        return normalized;
      });

    if (!signal) {
      inflightList.set(cacheKey, request);
      request.finally(() => inflightList.delete(cacheKey));
    }

    return request;
  },

  async getCandidateById(id: string, signal?: AbortSignal): Promise<Candidate> {
    const cacheKey = id.trim().toLowerCase();
    const cached = detailCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }

    if (!signal) {
      const pending = inflightDetail.get(cacheKey);
      if (pending) return pending;
    }

    const request = apiClient
      .get<ApiEnvelope<Candidate>>(`/candidates/${encodeURIComponent(id)}`, { signal })
      .then((response) => {
        const normalized = normalizeCandidateRecord(response.data.data);
        setBoundedCache(detailCache, cacheKey, normalized);
        return normalized;
      });

    if (!signal) {
      inflightDetail.set(cacheKey, request);
      request.finally(() => inflightDetail.delete(cacheKey));
    }

    return request;
  },
};
