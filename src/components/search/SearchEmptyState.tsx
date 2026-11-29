import React from "react";
import { RotateCcw, SearchX } from "lucide-react";
import { SearchFilterType } from "@/types/candidate";
import { cn } from "@/lib/utils";

interface SearchEmptyStateProps {
  query: string;
  activeFilter: SearchFilterType;
  onResetFilter?: () => void;
  onClearQuery?: () => void;
  className?: string;
}

export const SearchEmptyState: React.FC<SearchEmptyStateProps> = ({
  query,
  activeFilter,
  onResetFilter,
  onClearQuery,
  className,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center rounded-2xl border border-[#D9D5FF] bg-[#FAFAFF] px-6 py-10 text-center sm:py-14",
        className
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
        <SearchX className="h-6 w-6" />
      </div>

      <h4 className="mt-4 font-display text-base font-bold text-[#1A1745] sm:text-lg">
        No matching candidate found.
      </h4>

      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#5F6388] sm:text-sm">
        {query ? (
          <>
            No records matched <span className="font-semibold text-[#1A1745]">"{query}"</span>
            {activeFilter !== "All" && (
              <> in the <span className="font-semibold text-[#4C2FE5]">{activeFilter}</span> filter</>
            )}. Try checking spelling or searching across another party, constituency, or state.
          </>
        ) : (
          "Try adjusting your search criteria or resetting filters to explore all candidate affidavits."
        )}
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {activeFilter !== "All" && onResetFilter && (
          <button
            type="button"
            onClick={onResetFilter}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-3.5 py-1.5 text-xs font-semibold text-[#4C2FE5] transition hover:bg-[#E8E2FF]"
          >
            <RotateCcw className="h-3 w-3" />
            Reset to "All" filter
          </button>
        )}

        {query && onClearQuery && (
          <button
            type="button"
            onClick={onClearQuery}
            className="rounded-xl border border-[#D9D5FF] bg-white px-3 py-1.5 text-xs font-semibold text-[#5F6388] transition hover:bg-[#F3F0FF] hover:text-[#1A1745]"
          >
            Clear search query
          </button>
        )}
      </div>
    </div>
  );
};
