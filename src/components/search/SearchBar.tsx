import React, { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Search, Sparkles, X } from "lucide-react";
import { Candidate, SearchSuggestionItem } from "@/types/candidate";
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
  showResultsInline?: boolean;
  onSelectCandidate?: (candidateId: string) => void;
  placeholder?: string;
}

/**
 * Reusable, premium AI-powered Candidate Search Bar with glassmorphic aesthetics,
 * live autocomplete suggestions, filter chips, recent search persistence,
 * trending candidates, and full keyboard accessibility (Arrows, Enter, Escape).
 */
export const SearchBar: React.FC<SearchBarProps> = ({
  className,
  showFilters = true,
  showResultsInline = false,
  onSelectCandidate,
  placeholder = "Search candidates, parties, constituencies...",
}) => {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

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
      navigate(`/candidate/${candidate.id}`);
    }
  };

  const handleSuggestionSelection = (item: SearchSuggestionItem) => {
    if (item.candidateId) {
      handleCandidateSelection({
        id: item.candidateId,
        name: item.text,
        partyShort: item.subtext?.split(" · ")[0] || "",
        constituency: item.subtext?.split(" · ")[1] || "",
      } as Candidate);
    } else {
      setQuery(item.text);
      addRecentSearch({ query: item.text });
      setIsFocused(true);
      inputRef.current?.focus();
    }
  };

  const {
    query,
    setQuery,
    clearQuery,
    activeFilter,
    setActiveFilter,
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
    onSelectCandidate: handleCandidateSelection,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (filteredCandidates.length > 0) {
      handleCandidateSelection(filteredCandidates[0]);
    }
  };

  const showDropdown = isFocused;
  const isTyping = query.trim().length > 0;
  const hasNoMatches =
    isTyping &&
    !isSearching &&
    !searchError &&
    suggestions.length === 0 &&
    filteredCandidates.length === 0;

  return (
    <div
      ref={containerRef}
      className={cn("relative mx-auto w-full max-w-3xl", className)}
      onBlur={(e) => {
        // If clicking outside container, close dropdown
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
              "relative flex items-center gap-3 rounded-[24px] border bg-white/95 px-4 py-3.5 backdrop-blur-xl transition-all duration-300 sm:px-6 sm:py-4",
              isFocused
                ? "border-[#4C2FE5] ring-4 ring-[#4C2FE5]/15 shadow-[0_14px_40px_-10px_rgba(76,47,229,0.2)]"
                : "border-[#D9D5FF] hover:border-[#8B6CFF] shadow-[0_10px_32px_-10px_rgba(76,47,229,0.1)]"
            )}
          >
            {/* Search Icon / Indicator */}
            <div
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors duration-300",
                isFocused
                  ? "bg-[#4C2FE5] text-white shadow-sm"
                  : "bg-[#F3F0FF] text-[#4C2FE5]"
              )}
            >
              <Search className="h-5 w-5" />
            </div>

            {/* Accessible Search Input */}
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded={showDropdown}
              aria-autocomplete="list"
              aria-label="Search candidates by name, party, constituency, state, education, or profession"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setIsFocused(true)}
              onKeyDown={handleKeyDown}
              placeholder={placeholder}
              className="w-full bg-transparent text-sm text-[#1A1745] placeholder:text-[#5F6388]/70 focus:outline-none sm:text-base font-medium"
            />

            {/* Clear button */}
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearQuery();
                  inputRef.current?.focus();
                }}
                aria-label="Clear search input"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#D9D5FF] bg-[#F3F0FF] text-[#5F6388] transition hover:bg-[#E8E2FF] hover:text-[#1A1745]"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            {/* Submit / Ask AI CTA */}
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-[14px] bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] hover:bg-[linear-gradient(135deg,#4026CC,#5D40F0)] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_22px_-6px_rgba(76,47,229,0.45)] transition sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C2FE5] hover:scale-[1.02] active:scale-[0.98]"
            >
              <Sparkles className="h-3.5 w-3.5 text-white/90" />
              <span className="hidden sm:inline">Search</span>
            </button>
          </div>
        </form>

        {/* 3. Filter Chips */}
        {showFilters && (
          <div className="mt-3 px-1">
            <FilterChips
              activeFilter={activeFilter}
              onFilterChange={(filter) => {
                setActiveFilter(filter);
                setIsFocused(true);
                inputRef.current?.focus();
              }}
            />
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
              {/* When typing: loading indicator */}
              {isTyping && isSearching && (
                <div className="flex items-center justify-center gap-2 py-6 text-xs font-medium text-[#5F6388]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#4C2FE5]" />
                  <span>Searching database...</span>
                </div>
              )}

              {/* When typing: error message */}
              {isTyping && !isSearching && searchError && (
                <div className="rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-4 text-center text-xs font-medium text-[#DC2626]">
                  {searchError}
                </div>
              )}

              {/* When typing: live suggestions */}
              {isTyping && !isSearching && !searchError && (suggestions.length > 0 || filteredCandidates.length > 0) && (
                <div className="space-y-3">
                  {suggestions.length > 0 && (
                    <SearchSuggestion
                      suggestions={suggestions}
                      selectedIndex={selectedIndex}
                      query={query}
                      onSelectSuggestion={handleSuggestionSelection}
                    />
                  )}

                  {/* Matching Candidate Cards Preview */}
                  {filteredCandidates.length > 0 && (
                    <div className="border-t border-[#D9D5FF]/60 pt-3">
                      <div className="mb-2.5 flex items-center justify-between px-2 text-[11px] font-bold uppercase tracking-wider text-[#5F6388]">
                        <span>Top Matching Profiles ({filteredCandidates.length})</span>
                        <span className="text-[10px] lowercase font-medium text-[#5F6388]">
                          press Enter to open top result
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

              {/* When typing and no matches: Empty State */}
              {hasNoMatches && (
                <SearchEmptyState
                  query={query}
                  activeFilter={activeFilter}
                  onResetFilter={() => setActiveFilter("All")}
                  onClearQuery={() => {
                    clearQuery();
                    inputRef.current?.focus();
                  }}
                />
              )}

              {/* When input is focused but not typing: Recent Searches & Trending Candidates */}
              {!isTyping && (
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
                          setQuery(item.query);
                          inputRef.current?.focus();
                        }
                      }}
                      onRemoveRecent={removeRecentSearch}
                      onClearAll={clearRecentSearches}
                    />
                  )}

                  <div className={cn(recentSearches.length > 0 && "border-t border-[#D9D5FF]/60 pt-3")}>
                    <TrendingCandidates
                      onSelectCandidate={handleCandidateSelection}
                    />
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* 5. Optional Inline Search Results (if showResultsInline is true) */}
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
