import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Briefcase, GraduationCap, MapPin } from "lucide-react";
import { Candidate } from "@/types/candidate";
import { cn } from "@/lib/utils";

interface SearchResultCardProps {
  candidate: Candidate;
  onClick?: () => void;
  className?: string;
  query?: string;
}

function highlightMatch(text: string, query?: string) {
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
      <span className="rounded bg-[#F3F0FF] px-1 font-semibold text-[#4C2FE5]">
        {match}
      </span>
      {after}
    </>
  );
}

export const SearchResultCard: React.FC<SearchResultCardProps> = ({
  candidate,
  onClick,
  className,
  query,
}) => {
  return (
    <Link
      to={`/candidates/${candidate.id}`}
      onClick={onClick}
      className={cn(
        "group relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-[#D9D5FF] bg-white p-5 shadow-[0_8px_24px_-8px_rgba(76,47,229,0.08)] transition-all duration-300 hover:border-[#8B6CFF] hover:bg-[#FAFAFF] hover:shadow-[0_14px_34px_-10px_rgba(76,47,229,0.16)]",
        className
      )}
    >
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              aria-label={`Photo of ${candidate.name}`}
              className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] font-display text-sm font-bold text-white shadow-sm transition-transform duration-300 group-hover:scale-105"
            >
              <span>{candidate.initials}</span>
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#22C55E]" />
            </div>

            <div className="min-w-0">
              <h3 className="truncate font-display text-base font-bold text-[#1A1745] transition-colors group-hover:text-[#4C2FE5] sm:text-lg">
                {highlightMatch(candidate.name, query)}
              </h3>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="rounded-md border border-[#D9D5FF] bg-[#F3F0FF] px-1.5 py-0.5 font-semibold text-[#4C2FE5]">
                  {candidate.partyShort}
                </span>
                <span className="truncate text-[#5F6388]">
                  {candidate.party}
                </span>
              </div>
            </div>
          </div>

          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5] transition-all duration-300 group-hover:bg-[#4C2FE5] group-hover:text-white">
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </div>
        </div>

        {/* Metadata Details */}
        <div className="mt-4 space-y-2 border-t border-[#D9D5FF]/60 pt-3 text-xs text-[#5F6388]">
          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#4C2FE5]" />
            <span className="truncate font-medium text-[#1A1745]">
              {highlightMatch(candidate.constituency, query)},{" "}
              <span className="text-[#5F6388]">{highlightMatch(candidate.state, query)}</span>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <GraduationCap className="h-3.5 w-3.5 shrink-0 text-[#6D4EFF]" />
            <span className="truncate" title={candidate.education}>
              {highlightMatch(candidate.education, query)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#8B6CFF]" />
            <span className="truncate" title={candidate.profession}>
              {highlightMatch(candidate.profession, query)}
            </span>
          </div>
        </div>
      </div>

      {/* Footer tags */}
      <div className="mt-4 flex items-center justify-between border-t border-[#D9D5FF]/60 pt-2.5 text-[11px] text-[#5F6388]">
        <span className="flex items-center gap-1.5 font-medium">
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              candidate.criminalCases === 0 ? "bg-[#22C55E]" : "bg-[#EF4444]"
            )}
          />
          {candidate.criminalCases === 0
            ? "Clean Affidavit Record"
            : `${candidate.criminalCases} Pending Case${candidate.criminalCases > 1 ? "s" : ""}`}
        </span>
        <span className="font-semibold text-[#4C2FE5]">
          View Dossier →
        </span>
      </div>
    </Link>
  );
};
