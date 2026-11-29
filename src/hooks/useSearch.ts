import { useCallback, useEffect, useState } from "react";
import { getApiErrorMessage } from "@/services/api";
import { candidateService, CandidateQueryParams } from "@/services/candidate.service";
import { searchService } from "@/services/search.service";
import {
  Candidate,
  RecentSearchItem,
  SearchFilterType,
  SearchSuggestionItem,
} from "@/types/candidate";

const RECENT_SEARCHES_KEY = "votewise_recent_searches";
const MAX_RECENT_SEARCHES = 5;

interface UseSearchOptions {
  initialFilter?: SearchFilterType;
  onSelectCandidate?: (candidate: Candidate) => void;
  onSelectQuery?: (query: string) => void;
}

export function useSearch({
  initialFilter = "All",
  onSelectCandidate,
  onSelectQuery,
}: UseSearchOptions = {}) {
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<SearchFilterType>(initialFilter);
  const [isFocused, setIsFocused] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(-1);
  const [suggestions, setSuggestions] = useState<SearchSuggestionItem[]>([]);
  const [filteredCandidates, setFilteredCandidates] = useState<Candidate[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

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

  // Live backend search & autocomplete fetching with debouncing
  useEffect(() => {
    const q = query.trim();
    if (!q) {
      setSuggestions([]);
      setFilteredCandidates([]);
      setIsSearching(false);
      setSearchError(null);
      return;
    }

    let isCurrent = true;
    setIsSearching(true);
    setSearchError(null);

    const timer = setTimeout(async () => {
      try {
        const candidateParams: CandidateQueryParams = { limit: 12 };
        switch (activeFilter) {
          case "Party":
            candidateParams.party = q;
            break;
          case "Constituency":
            candidateParams.constituency = q;
            break;
          case "State":
            candidateParams.state = q;
            break;
          default:
            candidateParams.search = q;
            break;
        }

        const [searchRes, candidatesRes] = await Promise.all([
          searchService.search(q, 8),
          candidateService.getCandidates(candidateParams),
        ]);

        if (!isCurrent) return;

        // Filter suggestions by active chip if not "All"
        const rawSuggestions = searchRes.suggestions || [];
        const filteredSugg =
          activeFilter === "All"
            ? rawSuggestions
            : rawSuggestions.filter((s) => s.type === activeFilter);

        setSuggestions(filteredSugg.length > 0 ? filteredSugg : rawSuggestions);
        setFilteredCandidates(candidatesRes.candidates || []);
      } catch (err) {
        if (!isCurrent) return;
        setSearchError(getApiErrorMessage(err, "Search failed. Please verify the backend is running."));
        setSuggestions([]);
        setFilteredCandidates([]);
      } finally {
        if (isCurrent) setIsSearching(false);
      }
    }, 200);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [query, activeFilter]);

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
    setSearchError(null);
  }, []);

  // Reset selected keyboard index when query or filter changes
  useEffect(() => {
    setSelectedIndex(-1);
  }, [query, activeFilter]);

  const navigableCount = query.trim().length > 0 ? suggestions.length : 0;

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
      onSelectQuery,
    ]
  );

  return {
    query,
    setQuery,
    clearQuery,
    activeFilter,
    setActiveFilter,
    isFocused,
    setIsFocused,
    selectedIndex,
    setSelectedIndex,
    suggestions,
    isSearching,
    searchError,
    filteredCandidates,
    recentSearches,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
    handleKeyDown,
  };
}
