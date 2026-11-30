import React from "react";
import { ArrowUpRight, Briefcase, Building2, Globe, GraduationCap, MapPin, User } from "lucide-react";
import { SearchSuggestionItem } from "@/types/candidate";
import { cn } from "@/lib/utils";

interface SearchSuggestionProps {
  suggestions: SearchSuggestionItem[];
  selectedIndex: number;
  query: string;
  onSelectSuggestion: (item: SearchSuggestionItem) => void;
  headingLabel?: string;
  className?: string;
}

const typeIcons = {
  Candidate: User,
  Party: Building2,
  Constituency: MapPin,
  State: Globe,
  Education: GraduationCap,
  Profession: Briefcase,
};

function highlightMatch(text: string, query: string) {
  if (!query || !query.trim()) return text;
  const trimmed = query.trim();
  const index = text.toLowerCase().indexOf(trimmed.toLowerCase());
  if (index === -1) return text;

  const before = text.slice(0, index);
  const match = text.slice(index, index + trimmed.length);
  const after = text.slice(index + trimmed.length);

  return (
    <>
      {before}
      <span className="font-bold text-[#4C2FE5] underline decoration-[#8B6CFF]/60 decoration-2 underline-offset-2">
        {match}
      </span>
      {after}
    </>
  );
}

export const SearchSuggestion: React.FC<SearchSuggestionProps> = ({
  suggestions,
  selectedIndex,
  query,
  onSelectSuggestion,
  headingLabel = "Suggestions",
  className,
}) => {
  if (suggestions.length === 0) return null;

  return (
    <div
      role="listbox"
      aria-label="Search suggestions"
      className={cn("divide-y divide-[#D9D5FF]/50", className)}
    >
      <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5F6388]">
        {headingLabel}
      </div>
      <div className="space-y-0.5 pt-1">
        {suggestions.map((item, idx) => {
          const isSelected = selectedIndex === idx;
          const Icon = typeIcons[item.type] || User;

          return (
            <button
              key={item.id}
              role="option"
              aria-selected={isSelected}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onSelectSuggestion(item);
              }}
              className={cn(
                "group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-all duration-150",
                isSelected
                  ? "bg-[#F3F0FF] text-[#1A1745] border border-[#D9D5FF]"
                  : "text-[#5F6388] hover:bg-[#F3F0FF]/70 hover:text-[#1A1745]"
              )}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className={cn(
                    "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-colors",
                    isSelected
                      ? "border-[#8B6CFF] bg-[#4C2FE5] text-white"
                      : "border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                </div>

                <div className="min-w-0">
                  <div className="truncate font-semibold text-[#1A1745]">
                    {highlightMatch(item.text, query)}
                  </div>
                  {item.subtext && (
                    <div className="truncate text-xs text-[#5F6388]">
                      {item.subtext}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2 pl-2">
                <span className="rounded-md border border-[#D9D5FF] bg-[#F3F0FF] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#4C2FE5]">
                  {item.type}
                </span>
                <ArrowUpRight
                  className={cn(
                    "h-3.5 w-3.5 transition-transform duration-200",
                    isSelected
                      ? "translate-x-0.5 -translate-y-0.5 text-[#4C2FE5]"
                      : "text-[#5F6388] group-hover:text-[#4C2FE5]"
                  )}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
