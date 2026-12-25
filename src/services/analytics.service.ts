import { apiClient, ApiEnvelope } from "./api";

export interface AnalyticsFilterParams {
  state?: string;
  party?: string;
  year?: number;
  fromYear?: number;
  toYear?: number;
  type?: "AE" | "GE" | string;
  constituency?: string;
  level?: "AC" | "PC" | string;
  search?: string;
  limit?: number;
  page?: number;
}

export interface AnalyticsOverview {
  totalCandidates: number;
  totalElections: number;
  totalParties: number;
  totalConstituencies: number;
  totalStates: number;
  totalResults?: number;
  totalWins?: number;
  unopposedWins?: number;
  totalVotes?: number;
  averageVotes?: number;
  maxVotes?: number;
  geResultsCount?: number;
  aeResultsCount?: number;
  minYear?: number | null;
  maxYear?: number | null;
}

export interface StateAnalyticsItem {
  id: string;
  name: string;
  code: string | null;
  constituenciesCount: number;
  candidatesCount: number;
  electionsCount: number;
  partiesCount?: number;
  resultsCount?: number;
  winsCount?: number;
  totalVotes?: number;
  averageVotes?: number;
  voteSharePct?: number;
  seatSharePct?: number;
}

export interface PartyAnalyticsItem {
  id: string;
  abbreviation: string;
  name: string | null;
  isNational: boolean;
  colorHex: string | null;
  totalContests: number;
  winsCount?: number;
  totalCandidates: number;
  statesCount?: number;
  constituenciesCount?: number;
  totalVotes?: number;
  averageVotes?: number;
  voteSharePct?: number;
  seatSharePct?: number;
  winRatePct?: number;
}

export interface ElectionAnalyticsItem {
  id: string;
  year: number;
  month?: number | null;
  type: string;
  state: string;
  assemblyNo: number;
  pollNo?: number;
  resultsCount: number;
  winsCount?: number;
  candidatesCount?: number;
  partiesCount?: number;
  constituenciesCount?: number;
  totalVotes?: number;
  averageVotes?: number;
}

export interface ElectionTrendItem {
  year: number;
  electionsCount: number;
  geElectionsCount: number;
  aeElectionsCount: number;
  resultsCount: number;
  winsCount: number;
  candidatesCount: number;
  partiesCount: number;
  constituenciesCount: number;
  statesCount: number;
  totalVotes: number;
  averageVotes: number;
  geResultsCount: number;
  aeResultsCount: number;
  geVotes: number;
  aeVotes: number;
}

export interface ExplorerStateMetric {
  id: string;
  name: string;
  code: string | null;
  totalSeats: number;
  resultsCount: number;
  winsCount: number;
  candidatesCount: number;
  partiesCount: number;
  electionsCount: number;
  totalVotes: number;
  averageVotes: number;
  winningParty: string | null;
  winningPartyName: string | null;
  winningPartyColor: string | null;
  winningPartySeats: number;
  winningPartyVoteSharePct: number;
  voteSharePct: number;
  turnoutPct?: number | null;
  avgAssetsMillions: number;
  disclosedAssetsCount: number;
  totalCriminalCases: number;
  candidatesWithCases: number;
  topEducation: string;
  disclosedEducationCount: number;
  womenCandidatesCount?: number;
  womenSharePct?: number;
}

export interface ConstituencyAnalyticsItem {
  id: string;
  name: string;
  state: string;
  level: string;
  type: string | null;
  resultsCount: number;
  winsCount: number;
  candidatesCount: number;
  partiesCount: number;
  electionsCount: number;
  totalVotes: number;
  averageVotes: number;
  maxVotes: number;
}

export interface CandidateStatsPayload {
  summary: {
    totalCandidates: number;
    multiTermCandidates: number;
    singleTermCandidates: number;
    totalContests: number;
    totalWins: number;
    maxContests: number;
    averageContestsPerCandidate: number;
    averageVotesPerCandidate: number;
  };
  topCandidates: {
    id: string;
    name: string;
    state: string;
    partyShort: string;
    contestsCount: number;
    winsCount: number;
    totalVotes: number;
    averageVotes: number;
    firstYear: number | null;
    latestYear: number | null;
  }[];
}

export interface StateDashboardPayload {
  overview: AnalyticsOverview;
  stateMetrics: ExplorerStateMetric | null;
  parties: PartyAnalyticsItem[];
  trends: ElectionTrendItem[];
  constituencies: ConstituencyAnalyticsItem[];
  elections: ElectionAnalyticsItem[];
  candidates: CandidateStatsPayload;
}

const CLIENT_CACHE_TTL_MS = 10 * 60 * 1000;
const STORAGE_CACHE_PREFIX = "votewise_analytics_v1:";
const responseCache = new Map<string, { data: unknown; expiresAt: number }>();
const inflightRequests = new Map<string, Promise<unknown>>();
let explorerEndpointUnavailable = false;

function readLocalSnapshot<T>(key: string): { data: T; isFresh: boolean } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { data: T; expiresAt: number };
    return {
      data: parsed.data,
      isFresh: Date.now() < parsed.expiresAt,
    };
  } catch {
    return null;
  }
}

function writeLocalSnapshot(key: string, data: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${STORAGE_CACHE_PREFIX}${key}`,
      JSON.stringify({ data, expiresAt: Date.now() + CLIENT_CACHE_TTL_MS })
    );
  } catch {
    // Ignore storage quota errors
  }
}

function cachedFetch<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const cached = responseCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return Promise.resolve(cached.data as T);
  }

  const snapshot = readLocalSnapshot<T>(key);
  if (snapshot?.isFresh) {
    responseCache.set(key, {
      data: snapshot.data,
      expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
    });
    return Promise.resolve(snapshot.data);
  }

  const existing = inflightRequests.get(key) as Promise<T> | undefined;
  if (existing) {
    return existing;
  }

  const req = fetcher()
    .then((data) => {
      responseCache.set(key, { data, expiresAt: Date.now() + CLIENT_CACHE_TTL_MS });
      writeLocalSnapshot(key, data);
      return data;
    })
    .finally(() => {
      inflightRequests.delete(key);
    });

  inflightRequests.set(key, req);
  return req;
}

function buildFilterKey(prefix: string, params?: AnalyticsFilterParams): string {
  return `${prefix}:${JSON.stringify(params || {})}`;
}

export const analyticsService = {
  async getOverview(params?: AnalyticsFilterParams): Promise<AnalyticsOverview> {
    return cachedFetch(buildFilterKey("overview", params), async () => {
      const response = await apiClient.get<ApiEnvelope<AnalyticsOverview>>("/analytics/overview", {
        params,
      });
      return response.data.data;
    });
  },

  async getStates(params?: AnalyticsFilterParams): Promise<StateAnalyticsItem[]> {
    return cachedFetch(buildFilterKey("states", params), async () => {
      const response = await apiClient.get<ApiEnvelope<StateAnalyticsItem[]>>("/analytics/states", {
        params,
      });
      return response.data.data || [];
    });
  },

  async getParties(params?: AnalyticsFilterParams): Promise<PartyAnalyticsItem[]> {
    return cachedFetch(buildFilterKey("parties", params), async () => {
      const response = await apiClient.get<ApiEnvelope<PartyAnalyticsItem[]>>(
        "/analytics/parties",
        { params }
      );
      return response.data.data || [];
    });
  },

  async getElections(params?: AnalyticsFilterParams): Promise<ElectionAnalyticsItem[]> {
    return cachedFetch(buildFilterKey("elections", params), async () => {
      const response = await apiClient.get<ApiEnvelope<ElectionAnalyticsItem[]>>(
        "/analytics/elections",
        { params }
      );
      return response.data.data || [];
    });
  },

  async getTrends(params?: AnalyticsFilterParams): Promise<ElectionTrendItem[]> {
    return cachedFetch(buildFilterKey("trends", params), async () => {
      const response = await apiClient.get<ApiEnvelope<ElectionTrendItem[]>>("/analytics/trends", {
        params,
      });
      return response.data.data || [];
    });
  },

  async getConstituencies(params?: AnalyticsFilterParams): Promise<ConstituencyAnalyticsItem[]> {
    return cachedFetch(buildFilterKey("constituencies", params), async () => {
      const response = await apiClient.get<ApiEnvelope<ConstituencyAnalyticsItem[]>>(
        "/analytics/constituencies",
        { params }
      );
      return response.data.data || [];
    });
  },

  async getCandidates(params?: AnalyticsFilterParams): Promise<CandidateStatsPayload> {
    return cachedFetch(buildFilterKey("candidates", params), async () => {
      const response = await apiClient.get<ApiEnvelope<CandidateStatsPayload>>(
        "/analytics/candidates",
        { params }
      );
      return response.data.data;
    });
  },

  async getExplorerStates(params?: AnalyticsFilterParams): Promise<ExplorerStateMetric[]> {
    return cachedFetch(buildFilterKey("explorer", params), async () => {
      if (!explorerEndpointUnavailable) {
        try {
          const response = await apiClient.get<ApiEnvelope<ExplorerStateMetric[]>>(
            "/analytics/explorer",
            { params }
          );
          return response.data.data || [];
        } catch {
          // Remember 404/unavailable so fallback never wastes a second round-trip
          explorerEndpointUnavailable = true;
        }
      }

      const states = await analyticsService.getStates(params);
      return states.map((s) => ({
        id: s.id,
        name: s.name,
        code: s.code,
        totalSeats: s.constituenciesCount,
        resultsCount: s.resultsCount ?? 0,
        winsCount: s.winsCount ?? 0,
        candidatesCount: s.candidatesCount,
        partiesCount: s.partiesCount ?? 0,
        electionsCount: s.electionsCount,
        totalVotes: s.totalVotes ?? 0,
        averageVotes: s.averageVotes ?? 0,
        winningParty: null,
        winningPartyName: null,
        winningPartyColor: null,
        winningPartySeats: 0,
        winningPartyVoteSharePct: s.voteSharePct ?? 0,
        voteSharePct: s.voteSharePct ?? 0,
        avgAssetsMillions: 0,
        disclosedAssetsCount: 0,
        totalCriminalCases: 0,
        candidatesWithCases: 0,
        topEducation: "Not Disclosed",
        disclosedEducationCount: 0,
      }));
    });
  },

  async getStateDetail(
    stateName: string,
    params?: Omit<AnalyticsFilterParams, "state">
  ): Promise<StateDashboardPayload> {
    const fullParams = { ...params, state: stateName };
    return cachedFetch(buildFilterKey("state-detail", fullParams), async () => {
      try {
        const response = await apiClient.get<ApiEnvelope<StateDashboardPayload>>(
          "/analytics/state-detail",
          { params: fullParams }
        );
        return response.data.data;
      } catch {
        const [overview, explorerRows, parties, trends, constituencies, elections, candidates] =
          await Promise.all([
            analyticsService.getOverview(fullParams),
            analyticsService.getExplorerStates(fullParams),
            analyticsService.getParties({ ...fullParams, limit: 20 }),
            analyticsService.getTrends({ state: stateName, type: params?.type }),
            analyticsService.getConstituencies({ ...fullParams, limit: 40 }),
            analyticsService.getElections({ state: stateName, year: params?.year, type: params?.type, limit: 25 }),
            analyticsService.getCandidates({ ...fullParams, limit: 15 }),
          ]);
        return {
          overview,
          stateMetrics: explorerRows[0] || null,
          parties,
          trends,
          constituencies,
          elections,
          candidates,
        };
      }
    });
  },

  async getDashboard(params?: AnalyticsFilterParams) {
    return cachedFetch(buildFilterKey("dashboard", params), async () => {
      const response = await apiClient.get<
        ApiEnvelope<{
          overview: AnalyticsOverview;
          trends: ElectionTrendItem[];
          states: StateAnalyticsItem[];
          parties: PartyAnalyticsItem[];
          candidates: unknown;
        }>
      >("/analytics/dashboard", { params });
      return response.data.data;
    });
  },
};
