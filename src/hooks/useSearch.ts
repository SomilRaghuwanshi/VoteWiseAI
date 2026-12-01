import { useCallback, useEffect, useState } from "react";
import { getApiErrorMessage } from "@/services/api";
import { searchService } from "@/services/search.service";
import {
  Candidate,
  RecentSearchItem,
  SearchFilterOptions,
  SearchFilterType,
  SearchSuggestionItem,
} from "@/types/candidate";

const RECENT_SEARCHES_KEY = "votewise_recent_searches";
const MAX_RECENT_SEARCHES = 5;

interface UseSearchOptions {
  initialFilter?: SearchFilterType;
  initialQuery?: string;
  initialState?: string;
  initialEducation?: string;
  initialProfession?: string;
  disabled?: boolean;
  onSelectCandidate?: (candidate: Candidate) => void;
  onSelectSuggestionItem?: (item: SearchSuggestionItem) => void;
  onSelectQuery?: (query: string) => void;
}

export function useSearch({
  initialFilter = "All",
  initialQuery = "",
  initialState = "",
  initialEducation = "",
  initialProfession = "",
  disabled = false,
  onSelectCandidate,
  onSelectSuggestionItem,
  onSelectQuery,
}: UseSearchOptions = {}) {
  const [query, setQuery] = useState(initialQuery);
  const [activeFilter, setActiveFilter] = useState<SearchFilterType>(initialFilter);
  const [stateFilter, setStateFilter] = useState(initialState);
  const [educationFilter, setEducationFilter] = useState(initialEducation);
  const [professionFilter, setProfessionFilter] = useState(initialProfession);

  const [filterOptions, setFilterOptions] = useState<SearchFilterOptions>({
    categories: ["All", "Candidate", "Party", "Constituency", "State"],
    states: [],
    educations: [],
    professions: [],
  });
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);

  const [isFocused, setIsFocused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [suggestions, setSuggestions] = useState<SearchSuggestionItem[]>([]);
  const [filteredCandidates, setFilteredCandidates] = useState<Candidate[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [retryCounter, setRetryCounter] = useState(0);

  const [recentSearches, setRecentSearches] = useState<RecentSearchItem[]>(() => {
    try {
      const stored = localStorage.getItem(RECENT_SEARCHES_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.slice(0, MAX_RECENT_SEARCHES);
        }
      }
    } catch {
      // LocalStorage unavailable
    }
    return [];
  });

  // Load distinct filter dropdown options dynamically from backend
  useEffect(() => {
    let isCurrent = true;
    setIsLoadingOptions(true);

    searchService
      .getFilterOptions()
      .then((opts) => {
        if (isCurrent) setFilterOptions(opts);
      })
      .catch(() => {
        // Non-fatal fallback keeps empty dynamic lists
      })
      .finally(() => {
        if (isCurrent) setIsLoadingOptions(false);
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const hasAnyActiveInput =
    query.trim().length > 0 ||
    stateFilter.trim().length > 0 ||
    educationFilter.trim().length > 0 ||
    professionFilter.trim().length > 0 ||
    activeFilter !== "All";

  // Live backend search & filtering with 300ms debounce on text input
  useEffect(() => {
    if (disabled) return;

    const q = query.trim();
    if (!q && !stateFilter && !educationFilter && !professionFilter && activeFilter === "All") {
      setSuggestions([]);
      setFilteredCandidates([]);
      setTotalCount(0);
      setIsSearching(false);
      setSearchError(null);
      return;
    }

    let isCurrent = true;
    setIsSearching(true);
    setSearchError(null);

    const delayMs = q ? 300 : 0;

    // When a State / Education / Profession filter is applied (and user hasn't explicitly picked Party/Constituency/State),
    // restrict suggestions strictly to matching Candidates of that state/filter.
    const hasScopedCandidateFilter = Boolean(stateFilter || educationFilter || professionFilter);
    const effectiveCategory =
      hasScopedCandidateFilter && activeFilter === "All" ? "Candidate" : activeFilter;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const [searchRes, autoSuggestions] = await Promise.all([
          searchService.search(
            {
              query: q,
              category: effectiveCategory,
              state: stateFilter,
              education: educationFilter,
              profession: professionFilter,
              page: 1,
              limit: 12,
            },
            12,
            controller.signal
          ),
          // When no state filter & category is All, fetch balanced suggestions across all 4 entities
          !hasScopedCandidateFilter && effectiveCategory === "All" && q
            ? searchService.getSuggestions(q, 10, controller.signal)
            : Promise.resolve(null),
        ]);

        if (!isCurrent || controller.signal.aborted) return;

        const rawSuggestions = autoSuggestions ?? (searchRes.suggestions || []);
        const filteredSuggestions =
          hasScopedCandidateFilter && effectiveCategory === "Candidate"
            ? rawSuggestions.filter((item) => item.type === "Candidate")
            : rawSuggestions;

        setSuggestions(filteredSuggestions);
        setFilteredCandidates(searchRes.candidates || []);
        setTotalCount(searchRes.totalCount ?? 0);
      } catch (err) {
        if (!isCurrent || controller.signal.aborted) return;
        setSearchError(
          getApiErrorMessage(err, "Search failed. Please verify the backend is running.")
        );
        setSuggestions([]);
        setFilteredCandidates([]);
        setTotalCount(0);
      } finally {
        if (isCurrent && !controller.signal.aborted) setIsSearching(false);
      }
    }, delayMs);

    return () => {
      isCurrent = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [
    disabled,
    query,
    activeFilter,
    stateFilter,
    educationFilter,
    professionFilter,
    retryCounter,
  ]);

  const retrySearch = useCallback(() => {
    setRetryCounter((c) => c + 1);
  }, []);

  const resetAllFilters = useCallback(() => {
    setActiveFilter("All");
    setStateFilter("");
    setEducationFilter("");
    setProfessionFilter("");
  }, []);

  const addRecentSearch = useCallback(
    (item: Omit<RecentSearchItem, "id" | "timestamp">) => {
      const newItem: RecentSearchItem = {
        ...item,
        id: item.candidateId || `query-${item.query.toLowerCase().trim()}`,
        timestamp: Date.now(),
      };

      setRecentSearches((prev) => {
        const filtered = prev.filter(
          (r) =>
            r.id !== newItem.id &&
            r.query.toLowerCase().trim() !== newItem.query.toLowerCase().trim()
        );
        const updated = [newItem, ...filtered].slice(0, MAX_RECENT_SEARCHES);
        try {
          localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
        } catch {
          // Ignore write errors
        }
        return updated;
      });
    },
    []
  );

  const removeRecentSearch = useCallback((id: string) => {
    setRecentSearches((prev) => {
      const updated = prev.filter((r) => r.id !== id);
      try {
        localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(updated));
      } catch {
        // Ignore
      }
      return updated;
    });
  }, []);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
    try {
      localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const clearQuery = useCallback(() => {
    setQuery("");
    setSelectedIndex(-1);
    setSuggestions([]);
    setFilteredCandidates([]);
    setTotalCount(0);
    setSearchError(null);
  }, []);

  useEffect(() => {
    setSelectedIndex(-1);
  }, [query, activeFilter, stateFilter, educationFilter, professionFilter]);

  const navigableCount = suggestions.length;

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFocused(false);
        setSelectedIndex(-1);
        (e.target as HTMLElement)?.blur();
        return;
      }

      if (navigableCount === 0) return;

      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev < navigableCount - 1 ? prev + 1 : 0));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : navigableCount - 1));
      } else if (e.key === "Enter") {
        if (selectedIndex >= 0 && selectedIndex < navigableCount) {
          e.preventDefault();
          const selected = suggestions[selectedIndex];
          if (selected) {
            if (selected.candidateId) {
              const matched = filteredCandidates.find((c) => c.id === selected.candidateId);
              const candidateObj =
                matched ||
                ({
                  id: selected.candidateId,
                  name: selected.text,
                  partyShort: selected.subtext?.split(" • ")[0] || "",
                  constituency: selected.subtext?.split(" • ")[1] || "",
                } as Candidate);

              addRecentSearch({
                query: candidateObj.name,
                candidateId: candidateObj.id,
                candidateName: candidateObj.name,
                party: candidateObj.partyShort,
                constituency: candidateObj.constituency,
              });
              onSelectCandidate?.(candidateObj);
            } else if (onSelectSuggestionItem) {
              addRecentSearch({ query: selected.text });
              onSelectSuggestionItem(selected);
            } else {
              setQuery(selected.text);
              addRecentSearch({ query: selected.text });
              onSelectQuery?.(selected.text);
            }
            setIsFocused(false);
          }
        }
      }
    },
    [
      navigableCount,
      selectedIndex,
      suggestions,
      filteredCandidates,
      addRecentSearch,
      onSelectCandidate,
      onSelectSuggestionItem,
      onSelectQuery,
    ]
  );

  return {
    query,
    setQuery,
    clearQuery,
    activeFilter,
    setActiveFilter,
    stateFilter,
    setStateFilter,
    educationFilter,
    setEducationFilter,
    professionFilter,
    setProfessionFilter,
    filterOptions,
    isLoadingOptions,
    hasAnyActiveInput,
    resetAllFilters,
    retrySearch,
    isFocused,
    setIsFocused,
    selectedIndex,
    setSelectedIndex,
    suggestions,
    isSearching,
    searchError,
    filteredCandidates,
    totalCount,
    recentSearches,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
    handleKeyDown,
  };
}
