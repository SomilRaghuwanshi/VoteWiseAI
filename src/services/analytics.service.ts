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

const CLIENT_CACHE_TTL_MS = 2 * 60 * 1000;
const responseCache = new Map<string, { data: unknown; expiresAt: number }>();
const inflightRequests = new Map<string, Promise<unknown>>();

function cachedFetch<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const cached = responseCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    return Promise.resolve(cached.data as T);
  }
  const existing = inflightRequests.get(key) as Promise<T> | undefined;
  if (existing) {
    return existing;
  }

  const req = fetcher()
    .then((data) => {
      responseCache.set(key, { data, expiresAt: Date.now() + CLIENT_CACHE_TTL_MS });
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
