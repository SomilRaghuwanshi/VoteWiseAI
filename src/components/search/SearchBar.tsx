import React, { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Briefcase,
  ChevronDown,
  GraduationCap,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import {
  Candidate,
  SearchFilterOptions,
  SearchFilterType,
  SearchSuggestionItem,
} from "@/types/candidate";
import { useSearch } from "@/hooks/useSearch";
import { cn } from "@/lib/utils";
import { FilterChips } from "./FilterChips";
import { RecentSearches } from "./RecentSearches";
import { SearchEmptyState } from "./SearchEmptyState";
import { SearchResultCard } from "./SearchResultCard";
import { SearchSuggestion } from "./SearchSuggestion";
import { TrendingCandidates } from "./TrendingCandidates";

export interface SearchBarProps {
  className?: string;
  showFilters?: boolean;
  showSuggestions?: boolean;
  showResultsInline?: boolean;
  onSelectCandidate?: (candidateId: string) => void;
  placeholder?: string;
  // Optional controlled props for full Search/Directory page synchronization
  queryValue?: string;
  onQueryChange?: (query: string) => void;
  activeFilterValue?: SearchFilterType;
  onFilterChange?: (filter: SearchFilterType) => void;
  stateValue?: string;
  onStateChange?: (state: string) => void;
  educationValue?: string;
  onEducationChange?: (education: string) => void;
  professionValue?: string;
  onProfessionChange?: (profession: string) => void;
  filterOptionsOverride?: SearchFilterOptions;
  onResetAllFilters?: () => void;
}

/**
 * Reusable AI-powered Candidate Search Bar with glassmorphic aesthetics,
 * live autocomplete suggestions, category filter chips, dynamic DB dropdown filters,
 * recent search persistence, trending candidates, and full keyboard accessibility.
 */
export const SearchBar: React.FC<SearchBarProps> = ({
  className,
  showFilters = true,
  showSuggestions = true,
  showResultsInline = false,
  onSelectCandidate,
  placeholder = "Search candidates, parties, constituencies...",
  queryValue,
  onQueryChange,
  activeFilterValue,
  onFilterChange,
  stateValue,
  onStateChange,
  educationValue,
  onEducationChange,
  professionValue,
  onProfessionChange,
  filterOptionsOverride,
  onResetAllFilters,
}) => {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const isControlled =
    queryValue !== undefined ||
    onQueryChange !== undefined ||
    showSuggestions === false;

  const handleCandidateSelection = (candidate: Candidate) => {
    addRecentSearch({
      query: candidate.name,
      candidateId: candidate.id,
      candidateName: candidate.name,
      party: candidate.partyShort,
      constituency: candidate.constituency,
    });
    setIsFocused(false);

    if (onSelectCandidate) {
      onSelectCandidate(candidate.id);
    } else {
      navigate(`/candidates/${candidate.id}`);
    }
  };

  const handleSuggestionSelection = (item: SearchSuggestionItem) => {
    setIsFocused(false);

    if (item.type === "Candidate" && item.candidateId) {
      handleCandidateSelection({
        id: item.candidateId,
        name: item.text,
        partyShort: item.subtext?.split(" • ")[0] || "",
        constituency: item.subtext?.split(" • ")[1] || "",
      } as Candidate);
      return;
    }

    const params = new URLSearchParams();
    params.set("category", "Candidate");
    if (educationFilter) params.set("education", educationFilter);
    if (professionFilter) params.set("profession", professionFilter);

    if (item.type === "Party") {
      params.set("party", item.filterValue || item.text);
      if (stateFilter) params.set("state", stateFilter);
    } else if (item.type === "Constituency") {
      params.set("constituency", item.filterValue || item.text);
      if (item.stateName) params.set("state", item.stateName);
      else if (stateFilter) params.set("state", stateFilter);
    } else if (item.type === "State") {
      params.set("state", item.filterValue || item.text);
    } else {
      params.set("query", item.text);
      if (stateFilter) params.set("state", stateFilter);
    }

    addRecentSearch({ query: item.text });
    navigate(`/candidates?${params.toString()}`);
  };

  const {
    query: internalQuery,
    setQuery: setInternalQuery,
    clearQuery: clearInternalQuery,
    activeFilter: internalActiveFilter,
    setActiveFilter: setInternalActiveFilter,
    stateFilter: internalStateFilter,
    setStateFilter: setInternalStateFilter,
    educationFilter: internalEducationFilter,
    setEducationFilter: setInternalEducationFilter,
    professionFilter: internalProfessionFilter,
    setProfessionFilter: setInternalProfessionFilter,
    filterOptions: hookFilterOptions,
    resetAllFilters: resetHookFilters,
    retrySearch,
    isFocused,
    setIsFocused,
    selectedIndex,
    suggestions,
    isSearching,
    searchError,
    filteredCandidates,
    recentSearches,
    addRecentSearch,
    removeRecentSearch,
    clearRecentSearches,
    handleKeyDown,
  } = useSearch({
    disabled: isControlled || !showSuggestions,
    onSelectCandidate: handleCandidateSelection,
    onSelectSuggestionItem: handleSuggestionSelection,
  });

  const query = queryValue !== undefined ? queryValue : internalQuery;
  const activeFilter =
    activeFilterValue !== undefined ? activeFilterValue : internalActiveFilter;
  const stateFilter = stateValue !== undefined ? stateValue : internalStateFilter;
  const educationFilter =
    educationValue !== undefined ? educationValue : internalEducationFilter;
  const professionFilter =
    professionValue !== undefined ? professionValue : internalProfessionFilter;
  const filterOptions = filterOptionsOverride || hookFilterOptions;

  const handleQueryUpdate = (nextQuery: string) => {
    if (onQueryChange) {
      onQueryChange(nextQuery);
    } else {
      setInternalQuery(nextQuery);
    }
  };

  const handleClearQuery = () => {
    if (onQueryChange) {
      onQueryChange("");
    } else {
      clearInternalQuery();
    }
  };

  const handleCategoryUpdate = (filter: SearchFilterType) => {
    if (onFilterChange) {
      onFilterChange(filter);
    } else {
      setInternalActiveFilter(filter);
    }
  };

  const handleStateUpdate = (nextState: string) => {
    if (onStateChange) {
      onStateChange(nextState);
    } else {
      setInternalStateFilter(nextState);
    }
  };

  const handleEducationUpdate = (nextEducation: string) => {
    if (onEducationChange) {
      onEducationChange(nextEducation);
    } else {
      setInternalEducationFilter(nextEducation);
    }
  };

  const handleProfessionUpdate = (nextProfession: string) => {
    if (onProfessionChange) {
      onProfessionChange(nextProfession);
    } else {
      setInternalProfessionFilter(nextProfession);
    }
  };

  const handleResetFilters = () => {
    if (onResetAllFilters) {
      onResetAllFilters();
    } else {
      resetHookFilters();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isControlled) {
      // Directory view already searches live via query/filter params
      setIsFocused(false);
      return;
    }

    const params = new URLSearchParams();
    if (query.trim()) params.set("query", query.trim());
    if (activeFilter && activeFilter !== "All") params.set("category", activeFilter);
    if (stateFilter) params.set("state", stateFilter);
    if (educationFilter) params.set("education", educationFilter);
    if (professionFilter) params.set("profession", professionFilter);

    if (query.trim()) {
      addRecentSearch({ query: query.trim() });
    }
    setIsFocused(false);
    const qs = params.toString();
    navigate(qs ? `/candidates?${qs}` : "/candidates");
  };

  const hasFilterDropdowns =
    Boolean(stateFilter) || Boolean(educationFilter) || Boolean(professionFilter);
  const hasAnyFilter = hasFilterDropdowns || activeFilter !== "All";
  const activeFilterCount =
    [stateFilter, educationFilter, professionFilter].filter(Boolean).length +
    (activeFilter !== "All" ? 1 : 0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const showDropdown = showSuggestions && isFocused;
  const isActivelySearching = query.trim().length > 0 || hasAnyFilter;
  const hasNoMatches =
    isActivelySearching &&
    !isSearching &&
    !searchError &&
    suggestions.length === 0 &&
    filteredCandidates.length === 0;

  return (
    <div
      ref={containerRef}
      className={cn("relative mx-auto w-full max-w-3xl", className)}
      onBlur={(e) => {
        if (!containerRef.current?.contains(e.relatedTarget as Node)) {
          setIsFocused(false);
        }
      }}
    >
      {/* 1. Soft Lavender Glow behind search bar */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -inset-1 rounded-[30px] bg-gradient-to-r from-[#4C2FE5]/20 via-[#6D4EFF]/20 to-[#8B6CFF]/20 blur-xl transition-all duration-500",
          isFocused ? "opacity-100 scale-[1.01]" : "opacity-35 scale-100"
        )}
      />

      {/* 2. Main Search Bar Input Container */}
      <div className="relative">
        <form onSubmit={handleSubmit} role="search">
          <div
            className={cn(
              "relative flex items-center gap-2 rounded-[24px] border bg-white/95 px-3.5 py-3 backdrop-blur-xl transition-all duration-300 sm:gap-3 sm:px-6 sm:py-4",
              isFocused
                ? "border-[#4C2FE5] ring-4 ring-[#4C2FE5]/15 shadow-[0_14px_40px_-10px_rgba(76,47,229,0.2)]"
                : "border-[#D9D5FF] hover:border-[#8B6CFF] shadow-[0_10px_32px_-10px_rgba(76,47,229,0.1)]"
            )}
          >
            {/* Search Icon / Indicator */}
            <div
              className={cn(
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors duration-300 sm:h-10 sm:w-10",
                isFocused
                  ? "bg-[#4C2FE5] text-white shadow-sm"
                  : "bg-[#F3F0FF] text-[#4C2FE5]"
              )}
            >
              <Search className="h-4 w-4 sm:h-5 sm:w-5" />
            </div>

            {/* Accessible Search Input */}
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded={showDropdown}
              aria-autocomplete="list"
              aria-label="Search candidates by name, party, or constituency"
              value={query}
              onChange={(e) => handleQueryUpdate(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              className="min-w-0 w-full bg-transparent text-sm font-medium text-[#1A1745] placeholder:text-[#5F6388]/70 focus:outline-none sm:text-base"
            />

            {/* Clear button */}
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  handleClearQuery();
                  inputRef.current?.focus();
                }}
                aria-label="Clear search input"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D9D5FF] bg-[#F3F0FF] text-[#5F6388] transition hover:bg-[#E8E2FF] hover:text-[#1A1745]"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            {/* Mobile Collapsible Filters Toggle */}
            {showFilters && (
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                aria-expanded={mobileFiltersOpen}
                aria-controls="search-mobile-filters"
                aria-label={mobileFiltersOpen ? "Hide search filters" : "Show search filters"}
                className={cn(
                  "relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition md:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C2FE5]/40",
                  mobileFiltersOpen || hasAnyFilter
                    ? "border-[#4C2FE5] bg-[#F3F0FF] text-[#4C2FE5]"
                    : "border-[#D9D5FF] bg-white/90 text-[#5F6388] hover:border-[#8B6CFF] hover:text-[#1A1745]"
                )}
              >
                <SlidersHorizontal className="h-4 w-4" />
                {activeFilterCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#4C2FE5] px-1 text-[10px] font-bold text-white">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            )}

            {/* Submit / Search CTA */}
            <button
              type="submit"
              aria-label="Search"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[14px] bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] hover:bg-[linear-gradient(135deg,#4026CC,#5D40F0)] px-3.5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_22px_-6px_rgba(76,47,229,0.45)] transition sm:px-5 sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C2FE5] hover:scale-[1.02] active:scale-[0.98]"
            >
              <Sparkles className="h-3.5 w-3.5 text-white/90" />
              <span className="hidden sm:inline">Search</span>
            </button>
          </div>
        </form>

        {/* 3. Category Filter Chips + Dynamic State / Education / Profession Dropdowns */}
        {showFilters && (
          <div
            id="search-mobile-filters"
            className={cn(
              "mt-3 space-y-2.5 px-1",
              mobileFiltersOpen ? "block" : "hidden md:block"
            )}
          >
            <FilterChips
              activeFilter={activeFilter}
              onFilterChange={(filter) => {
                handleCategoryUpdate(filter);
                if (showSuggestions) {
                  setIsFocused(true);
                  inputRef.current?.focus();
                }
              }}
            />

            <div className="flex flex-wrap items-center gap-2">
              {/* Dynamic State Dropdown */}
              <div className="relative w-full md:w-auto">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#4C2FE5]" />
                <select
                  aria-label="Filter by state"
                  value={stateFilter}
                  onChange={(e) => {
                    handleStateUpdate(e.target.value);
                    if (showSuggestions) setIsFocused(true);
                  }}
                  className={cn(
                    "w-full md:w-auto appearance-none rounded-full border py-2 md:py-1.5 pl-8 pr-8 text-xs font-medium transition focus:border-[#4C2FE5] focus:outline-none focus:ring-2 focus:ring-[#4C2FE5]/20",
                    stateFilter
                      ? "border-[#4C2FE5] bg-[#F3F0FF] font-semibold text-[#4C2FE5]"
                      : "border-[#D9D5FF] bg-white/85 text-[#5F6388] hover:border-[#8B6CFF] hover:text-[#1A1745]"
                  )}
                >
                  <option value="">All States</option>
                  {filterOptions.states.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5F6388]" />
              </div>

              {/* Dynamic Education Dropdown */}
              <div className="relative w-full md:w-auto">
                <GraduationCap className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6D4EFF]" />
                <select
                  aria-label="Filter by education"
                  value={educationFilter}
                  onChange={(e) => {
                    handleEducationUpdate(e.target.value);
                    if (showSuggestions) setIsFocused(true);
                  }}
                  className={cn(
                    "w-full md:w-auto appearance-none rounded-full border py-2 md:py-1.5 pl-8 pr-8 text-xs font-medium transition focus:border-[#4C2FE5] focus:outline-none focus:ring-2 focus:ring-[#4C2FE5]/20",
                    educationFilter
                      ? "border-[#4C2FE5] bg-[#F3F0FF] font-semibold text-[#4C2FE5]"
                      : "border-[#D9D5FF] bg-white/85 text-[#5F6388] hover:border-[#8B6CFF] hover:text-[#1A1745]"
                  )}
                >
                  <option value="">All Education</option>
                  {filterOptions.educations.map((edu) => (
                    <option key={edu} value={edu}>
                      {edu}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5F6388]" />
              </div>

              {/* Dynamic Profession Dropdown */}
              <div className="relative w-full md:w-auto">
                <Briefcase className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8B6CFF]" />
                <select
                  aria-label="Filter by profession"
                  value={professionFilter}
                  onChange={(e) => {
                    handleProfessionUpdate(e.target.value);
                    if (showSuggestions) setIsFocused(true);
                  }}
                  className={cn(
                    "w-full md:w-auto appearance-none rounded-full border py-2 md:py-1.5 pl-8 pr-8 text-xs font-medium transition focus:border-[#4C2FE5] focus:outline-none focus:ring-2 focus:ring-[#4C2FE5]/20",
                    professionFilter
                      ? "border-[#4C2FE5] bg-[#F3F0FF] font-semibold text-[#4C2FE5]"
                      : "border-[#D9D5FF] bg-white/85 text-[#5F6388] hover:border-[#8B6CFF] hover:text-[#1A1745]"
                  )}
                >
                  <option value="">All Professions</option>
                  {filterOptions.professions.map((prof) => (
                    <option key={prof} value={prof}>
                      {prof}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5F6388]" />
              </div>

              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex w-full md:w-auto items-center justify-center gap-1 rounded-full border border-[#D9D5FF] bg-white/90 px-3 py-2 md:py-1.5 text-xs font-semibold text-[#4C2FE5] transition hover:bg-[#F3F0FF]"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Clear filters</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* 4. Live Autocomplete, Suggestions, Recent Searches & Empty State Dropdown */}
        <AnimatePresence>
          {showDropdown && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.99 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="absolute left-0 right-0 top-full z-40 mt-3 max-h-[460px] overflow-y-auto rounded-[24px] border border-[#D9D5FF] bg-white/95 p-3 shadow-[0_24px_60px_-14px_rgba(76,47,229,0.18)] backdrop-blur-2xl"
            >
              {/* When searching: skeleton loading state */}
              {isActivelySearching && isSearching && (
                <div className="space-y-2.5 p-2">
                  {[0, 1, 2].map((idx) => (
                    <div
                      key={idx}
                      className="h-14 animate-pulse rounded-2xl border border-[#D9D5FF]/60 bg-[#F3F0FF]/60"
                    />
                  ))}
                </div>
              )}

              {/* When searching: error message with Retry */}
              {isActivelySearching && !isSearching && searchError && (
                <div className="rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-4 text-center">
                  <p className="text-xs font-medium text-[#DC2626]">{searchError}</p>
                  <button
                    type="button"
                    onClick={retrySearch}
                    className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#D9D5FF] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1A1745] transition hover:bg-[#F3F0FF]"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Retry</span>
                  </button>
                </div>
              )}

              {/* When searching: live suggestions */}
              {isActivelySearching &&
                !isSearching &&
                !searchError &&
                (suggestions.length > 0 || filteredCandidates.length > 0) && (
                  <div className="space-y-3">
                    {suggestions.length > 0 && (
                      <SearchSuggestion
                        suggestions={suggestions}
                        selectedIndex={selectedIndex}
                        query={query}
                        headingLabel={
                          stateFilter && (activeFilter === "All" || activeFilter === "Candidate")
                            ? `Candidates in ${stateFilter}`
                            : "Suggestions"
                        }
                        onSelectSuggestion={handleSuggestionSelection}
                      />
                    )}

                    {/* Matching Candidate Cards Preview */}
                    {filteredCandidates.length > 0 && (
                      <div className="border-t border-[#D9D5FF]/60 pt-3">
                        <div className="mb-2.5 flex items-center justify-between px-2 text-[11px] font-bold uppercase tracking-wider text-[#5F6388]">
                          <span>Top Matching Profiles ({filteredCandidates.length})</span>
                          <span className="text-[10px] font-medium lowercase text-[#5F6388]">
                            press Enter to inspect or submit
                          </span>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {filteredCandidates.slice(0, 4).map((candidate) => (
                            <SearchResultCard
                              key={candidate.id}
                              candidate={candidate}
                              query={query}
                              onClick={() => handleCandidateSelection(candidate)}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

              {/* When searching and no matches: Empty State */}
              {hasNoMatches && (
                <SearchEmptyState
                  query={query}
                  activeFilter={activeFilter}
                  onResetFilter={handleResetFilters}
                  onClearQuery={() => {
                    handleClearQuery();
                    inputRef.current?.focus();
                  }}
                />
              )}

              {/* When input is focused without query/dropdown filters: Recent Searches & Trending Candidates */}
              {!isActivelySearching && (
                <div className="space-y-4 p-1">
                  {recentSearches.length > 0 && (
                    <RecentSearches
                      recentSearches={recentSearches}
                      onSelectRecent={(item) => {
                        if (item.candidateId) {
                          handleCandidateSelection({
                            id: item.candidateId,
                            name: item.candidateName || item.query,
                            partyShort: item.party || "",
                            constituency: item.constituency || "",
                          } as Candidate);
                        } else {
                          handleQueryUpdate(item.query);
                          inputRef.current?.focus();
                        }
                      }}
                      onRemoveRecent={removeRecentSearch}
                      onClearAll={clearRecentSearches}
                    />
                  )}

                  <div
                    className={cn(
                      recentSearches.length > 0 && "border-t border-[#D9D5FF]/60 pt-3"
                    )}
                  >
                    <TrendingCandidates onSelectCandidate={handleCandidateSelection} />
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 5. Optional Inline Search Results */}
      {showResultsInline && filteredCandidates.length > 0 && (
        <div className="mt-8 space-y-4">
          <div className="flex items-center justify-between text-xs font-medium text-[#5F6388]">
            <span>
              Showing {filteredCandidates.length} candidate
              {filteredCandidates.length > 1 ? "s" : ""}
            </span>
            {activeFilter !== "All" && (
              <span className="rounded-md border border-[#D9D5FF] bg-[#F3F0FF] px-2 py-0.5 font-semibold text-[#4C2FE5]">
                Filter: {activeFilter}
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCandidates.map((cand) => (
              <SearchResultCard
                key={cand.id}
                candidate={cand}
                query={query}
                onClick={() => handleCandidateSelection(cand)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
