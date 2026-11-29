import React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Award, Briefcase, MapPin, ShieldCheck } from "lucide-react";
import { Candidate } from "@/data/mockCandidates";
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
        "group relative flex flex-col justify-between overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#0B1728]/90 p-5 shadow-glass backdrop-blur-2xl transition-all duration-300 hover:border-blue-400/35 sm:p-6",
        className
      )}
    >
      {/* Top subtle highlight line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/30 to-transparent"
      />

      <div>
        {/* Top Tag & Slot Indicator */}
        <div className="mb-4 flex items-center justify-between">
          <span className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            {slotLabel}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
            <ShieldCheck className="h-3 w-3" />
            <span>Score {candidate.affidavitScore}/100</span>
          </span>
        </div>

        {/* Candidate Identity */}
        <div className="flex items-start gap-4">
          {/* Photo / Avatar Placeholder */}
          <div
            className={cn(
              "relative flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br font-display text-xl font-bold text-white shadow-glow ring-1 ring-white/15 transition-transform duration-300 group-hover:scale-105",
              candidate.accentGradient
            )}
          >
            <span>{candidate.initials}</span>
            <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#0B1728] bg-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-white" />
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="truncate font-display text-xl font-bold text-white transition-colors group-hover:text-sky-200 sm:text-2xl">
              {candidate.name}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="rounded-md border border-blue-400/30 bg-blue-500/15 px-2 py-0.5 font-semibold text-sky-300">
                {candidate.partyShort}
              </span>
              <span className="truncate text-slate-300 font-medium">
                {candidate.party}
              </span>
            </div>

            {/* Current Position */}
            {candidate.currentPosition && (
              <div className="mt-2 flex items-center gap-1.5 text-xs text-indigo-200/90 font-medium">
                <Briefcase className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                <span className="truncate">{candidate.currentPosition}</span>
              </div>
            )}
          </div>
        </div>

        {/* Location & Tenure metadata */}
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/[0.06] pt-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5 text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
            <span className="truncate">
              {candidate.constituency}, {candidate.state}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-400">
            <Award className="h-3.5 w-3.5 text-amber-400 shrink-0" />
            <span>{candidate.termsServed} Terms Served</span>
          </span>
        </div>
      </div>

      {/* Footer Profile Link */}
      <div className="mt-5 border-t border-white/[0.06] pt-3 flex items-center justify-between text-xs">
        <span className="text-[11px] text-slate-500">
          Affidavit Record #2024-{candidate.id.slice(0, 6)}
        </span>
        <Link
          to={`/candidate/${candidate.id}`}
          className="inline-flex items-center gap-1 font-semibold text-sky-300 transition hover:text-white"
        >
          <span>Inspect Full Dossier</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
};
