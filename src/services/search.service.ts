import { apiClient, ApiEnvelope } from "./api";
import { SearchSuggestionItem } from "@/types/candidate";

export interface SearchEntityCandidate {
  id: string;
  name: string;
  currentParty?: { abbreviation: string; name: string | null } | null;
  state?: { name: string } | null;
}

export interface SearchEntityParty {
  id: string;
  abbreviation: string;
  name: string | null;
}

export interface SearchEntityConstituency {
  id: string;
  name: string;
  level: string;
  state?: { name: string } | null;
}

export interface SearchEntityState {
  id: string;
  name: string;
  code: string | null;
}

export interface SearchApiResponse {
  query: string;
  candidates: SearchEntityCandidate[];
  parties: SearchEntityParty[];
  constituencies: SearchEntityConstituency[];
  states: SearchEntityState[];
  suggestions: SearchSuggestionItem[];
}

export const searchService = {
  async search(q: string, limit = 10): Promise<SearchApiResponse> {
    if (!q.trim()) {
      return {
        query: "",
        candidates: [],
        parties: [],
        constituencies: [],
        states: [],
        suggestions: [],
      };
    }

    const response = await apiClient.get<ApiEnvelope<SearchApiResponse>>("/search", {
      params: { q: q.trim(), limit },
    });
    return response.data.data;
  },

  async getSuggestions(q: string, limit = 8): Promise<SearchSuggestionItem[]> {
    if (!q.trim()) return [];
    const response = await apiClient.get<ApiEnvelope<SearchSuggestionItem[]>>("/search/suggestions", {
      params: { q: q.trim(), limit },
    });
    return response.data.data || [];
  },
};
