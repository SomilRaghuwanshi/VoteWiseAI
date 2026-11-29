import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Award, Briefcase, MapPin, ShieldCheck } from "lucide-react";
import { Candidate } from "@/types/candidate";
import { cn } from "@/lib/utils";

interface CandidateCardProps {
  candidate: Candidate;
  slotLabel: "Candidate A" | "Candidate B";
  className?: string;
}

export const CandidateCard: React.FC<CandidateCardProps> = ({
  candidate,
  slotLabel,
  className,
}) => {
  return (
    <div
      className={cn(
        "group relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-[#D9D5FF] bg-white/95 p-5 shadow-[0_8px_30px_rgba(76,47,229,0.06)] backdrop-blur-2xl transition-all duration-300 hover:border-[#8B6CFF] sm:p-6",
        className
      )}
    >
      {/* Top subtle highlight line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#6D4EFF]/35 to-transparent"
      />

      <div>
        {/* Top Tag & Slot Indicator */}
        <div className="mb-4 flex items-center justify-between">
          <span className="rounded-md border border-[#D9D5FF] bg-[#F3F0FF] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#4C2FE5]">
            {slotLabel}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#22C55E]/30 bg-[#22C55E]/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#16A34A]">
            <ShieldCheck className="h-3 w-3" />
            <span>Score {candidate.affidavitScore}/100</span>
          </span>
        </div>

        {/* Candidate Identity */}
        <div className="flex items-start gap-4">
          {/* Photo / Avatar Placeholder */}
          <div
            className={cn(
              "relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br font-display text-xl font-bold text-white shadow-[0_10px_24px_rgba(76,47,229,0.22)] transition-transform duration-300 group-hover:scale-105",
              candidate.accentGradient
            )}
          >
            <span>{candidate.initials}</span>
            <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-[#22C55E]">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-xl font-bold text-[#1A1745] transition-colors group-hover:text-[#4C2FE5] sm:text-2xl">
              {candidate.name}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="rounded-md border border-[#D9D5FF] bg-[#F3F0FF] px-2 py-0.5 font-semibold text-[#4C2FE5]">
                {candidate.partyShort}
              </span>
              <span className="truncate font-medium text-[#5F6388]">
                {candidate.party}
              </span>
            </div>

            {/* Current Position */}
            {candidate.currentPosition && (
              <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-[#1A1745]">
                <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#6D4EFF]" />
                <span className="truncate">{candidate.currentPosition}</span>
              </div>
            )}
          </div>
        </div>

        {/* Location & Tenure metadata */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#D9D5FF]/70 pt-3 text-xs text-[#5F6388]">
          <span className="inline-flex items-center gap-1.5 text-[#1A1745]">
            <MapPin className="h-3.5 w-3.5 text-[#4C2FE5] shrink-0" />
            <span className="truncate">
              {candidate.constituency}, {candidate.state}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#5F6388]">
            <Award className="h-3.5 w-3.5 text-[#6D4EFF] shrink-0" />
            <span>{candidate.termsServed} Terms Served</span>
          </span>
        </div>
      </div>

      {/* Footer Profile Link */}
      <div className="mt-5 flex items-center justify-between border-t border-[#D9D5FF]/70 pt-3 text-xs">
        <span className="text-[11px] text-[#5F6388]">
          Affidavit Record #2024-{candidate.id.slice(0, 6)}
        </span>
        <Link
          to={`/candidate/${candidate.id}`}
          className="inline-flex items-center gap-1 font-semibold text-[#4C2FE5] transition hover:text-[#3F27C9]"
        >
          <span>Inspect Full Dossier</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
};
