import { apiClient, ApiEnvelope } from "./api";
import {
  Candidate,
  SearchCategoryType,
  SearchFilterOptions,
  SearchSuggestionItem,
} from "@/types/candidate";

export interface SearchQueryParams {
  query?: string;
  q?: string;
  category?: SearchCategoryType | string;
  state?: string;
  party?: string;
  constituency?: string;
  education?: string;
  profession?: string;
  page?: number;
  limit?: number;
}

export interface SearchEntityCandidate extends Candidate {
  type: "Candidate";
  currentParty?: { abbreviation: string; name: string | null } | null;
}

export interface SearchEntityParty {
  type: "Party";
  id: string;
  abbreviation: string;
  name: string | null;
  isNational?: boolean;
  colorHex?: string | null;
  candidatesCount?: number;
  contestsCount?: number;
}

export interface SearchEntityConstituency {
  type: "Constituency";
  id: string;
  name: string;
  level: string;
  seatNo?: number | null;
  state?: string | { name: string } | null;
  resultsCount?: number;
}

export interface SearchEntityState {
  type: "State";
  id: string;
  name: string;
  code: string | null;
  candidatesCount?: number;
  constituenciesCount?: number;
  electionsCount?: number;
}

export type UnifiedSearchResult =
  | SearchEntityCandidate
  | SearchEntityParty
  | SearchEntityConstituency
  | SearchEntityState;

export interface SearchApiResponse {
  query: string;
  category: SearchCategoryType;
  page: number;
  limit: number;
  total: number;
  totalCount: number;
  totalPages: number;
  availablePages: number;
  counts?: {
    candidates: number;
    parties: number;
    constituencies: number;
    states?: number;
  };
  results: UnifiedSearchResult[];
  candidates: SearchEntityCandidate[];
  parties: SearchEntityParty[];
  constituencies: SearchEntityConstituency[];
  states: SearchEntityState[];
  suggestions: SearchSuggestionItem[];
}

const SEARCH_CACHE_TTL_MS = 2 * 60 * 1000;
const MAX_SEARCH_CACHE_ENTRIES = 100;

let cachedFilterOptions: { data: SearchFilterOptions; expiresAt: number } | null = null;
let inflightFilterOptions: Promise<SearchFilterOptions> | null = null;
const searchResultCache = new Map<string, { data: SearchApiResponse; expiresAt: number }>();
const suggestionCache = new Map<string, { data: SearchSuggestionItem[]; expiresAt: number }>();

function setBoundedSearchCache<T>(
  cache: Map<string, { data: T; expiresAt: number }>,
  key: string,
  data: T
): void {
  if (cache.size >= MAX_SEARCH_CACHE_ENTRIES && !cache.has(key)) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, { data, expiresAt: Date.now() + SEARCH_CACHE_TTL_MS });
}

function buildSearchParams(params: SearchQueryParams): Record<string, string | number> {
  const clean: Record<string, string | number> = {};
  const queryText = (params.query ?? params.q ?? "").trim();
  if (queryText) clean.query = queryText;
  if (params.category && params.category.trim()) clean.category = params.category.trim();
  if (params.state && params.state.trim()) clean.state = params.state.trim();
  if (params.party && params.party.trim()) clean.party = params.party.trim();
  if (params.constituency && params.constituency.trim()) {
    clean.constituency = params.constituency.trim();
  }
  if (params.education && params.education.trim()) clean.education = params.education.trim();
  if (params.profession && params.profession.trim()) clean.profession = params.profession.trim();
  if (params.page && params.page >= 1) clean.page = params.page;
  if (params.limit && params.limit >= 1) clean.limit = params.limit;
  return clean;
}

export const searchService = {
  async search(
    paramsOrQuery: SearchQueryParams | string,
    legacyLimit = 12,
    signal?: AbortSignal
  ): Promise<SearchApiResponse> {
    const params: SearchQueryParams =
      typeof paramsOrQuery === "string"
        ? { query: paramsOrQuery, limit: legacyLimit, page: 1 }
        : paramsOrQuery;

    const cleanParams = buildSearchParams(params);
    const cacheKey = JSON.stringify(cleanParams);
    const cached = searchResultCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }

    const response = await apiClient.get<ApiEnvelope<SearchApiResponse>>("/search", {
      params: cleanParams,
      signal,
    });
    const data = response.data.data;

    const normalized: SearchApiResponse = {
      query: data.query ?? "",
      category: (data.category as SearchCategoryType) || "All",
      page: data.page ?? 1,
      limit: data.limit ?? (params.limit || 12),
      total: data.totalCount ?? data.total ?? 0,
      totalCount: data.totalCount ?? data.total ?? 0,
      totalPages: data.availablePages ?? data.totalPages ?? 0,
      availablePages: data.availablePages ?? data.totalPages ?? 0,
      counts: data.counts,
      results: data.results || [],
      candidates: data.candidates || [],
      parties: data.parties || [],
      constituencies: data.constituencies || [],
      states: data.states || [],
      suggestions: data.suggestions || [],
    };
    setBoundedSearchCache(searchResultCache, cacheKey, normalized);
    return normalized;
  },

  async getFilterOptions(): Promise<SearchFilterOptions> {
    if (cachedFilterOptions && Date.now() < cachedFilterOptions.expiresAt) {
      return cachedFilterOptions.data;
    }
    if (inflightFilterOptions) {
      return inflightFilterOptions;
    }

    inflightFilterOptions = apiClient
      .get<ApiEnvelope<SearchFilterOptions>>("/search/filters")
      .then((response) => {
        const data = response.data.data;
        const normalized: SearchFilterOptions = {
          categories: data?.categories || ["All", "Candidate", "Party", "Constituency", "State"],
          states: data?.states || [],
          educations: data?.educations || [],
          professions: data?.professions || [],
        };
        cachedFilterOptions = { data: normalized, expiresAt: Date.now() + 5 * 60 * 1000 };
        return normalized;
      })
      .finally(() => {
        inflightFilterOptions = null;
      });

    return inflightFilterOptions;
  },

  async getSuggestions(
    q: string,
    limit = 8,
    signal?: AbortSignal
  ): Promise<SearchSuggestionItem[]> {
    if (!q.trim()) return [];
    const trimmed = q.trim();
    const cacheKey = `${trimmed.toLowerCase()}:${limit}`;
    const cached = suggestionCache.get(cacheKey);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.data;
    }
    const response = await apiClient.get<ApiEnvelope<SearchSuggestionItem[]>>(
      "/search/suggestions",
      {
        params: { query: trimmed, limit },
        signal,
      }
    );
    const data = response.data.data || [];
    setBoundedSearchCache(suggestionCache, cacheKey, data);
    return data;
  },
};
