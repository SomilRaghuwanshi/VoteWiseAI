import { apiClient, ApiEnvelope } from "./api";

export interface AnalyticsOverview {
  totalCandidates: number;
  totalElections: number;
  totalParties: number;
  totalConstituencies: number;
  totalStates: number;
}

export interface StateAnalyticsItem {
  id: string;
  name: string;
  code: string | null;
  constituenciesCount: number;
  candidatesCount: number;
  electionsCount: number;
}

export interface PartyAnalyticsItem {
  id: string;
  abbreviation: string;
  name: string | null;
  isNational: boolean;
  colorHex: string | null;
  totalContests: number;
  totalCandidates: number;
}

export interface ElectionAnalyticsItem {
  id: string;
  year: number;
  type: string;
  state: string;
  assemblyNo: number;
  resultsCount: number;
}

export const analyticsService = {
  async getOverview(): Promise<AnalyticsOverview> {
    const response = await apiClient.get<ApiEnvelope<AnalyticsOverview>>("/analytics/overview");
    return response.data.data;
  },

  async getStates(): Promise<StateAnalyticsItem[]> {
    const response = await apiClient.get<ApiEnvelope<StateAnalyticsItem[]>>("/analytics/states");
    return response.data.data || [];
  },

  async getParties(): Promise<PartyAnalyticsItem[]> {
    const response = await apiClient.get<ApiEnvelope<PartyAnalyticsItem[]>>("/analytics/parties");
    return response.data.data || [];
  },

  async getElections(): Promise<ElectionAnalyticsItem[]> {
    const response = await apiClient.get<ApiEnvelope<ElectionAnalyticsItem[]>>("/analytics/elections");
    return response.data.data || [];
  },
};
