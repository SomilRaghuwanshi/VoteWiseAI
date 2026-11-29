import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Flame, Loader2 } from "lucide-react";
import { candidateService } from "@/services/candidate.service";
import { Candidate } from "@/types/candidate";
import { cn } from "@/lib/utils";

interface TrendingCandidatesProps {
  candidates?: Candidate[];
  onSelectCandidate?: (candidate: Candidate) => void;
  className?: string;
}

export const TrendingCandidates: React.FC<TrendingCandidatesProps> = ({
  candidates: propCandidates,
  onSelectCandidate,
  className,
}) => {
  const [candidates, setCandidates] = useState<Candidate[]>(propCandidates || []);
  const [isLoading, setIsLoading] = useState(!propCandidates);

  useEffect(() => {
    if (propCandidates) {
      setCandidates(propCandidates);
      setIsLoading(false);
      return;
    }

    let isCurrent = true;
    setIsLoading(true);
    candidateService
      .getCandidates({ page: 1, limit: 6 })
      .then((res) => {
        if (isCurrent) {
          setCandidates(res.candidates);
        }
      })
      .catch(() => {
        if (isCurrent) setCandidates([]);
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [propCandidates]);

  if (isLoading) {
    return (
      <div className={cn("flex items-center gap-2 px-3 py-4 text-xs text-[#5F6388]", className)}>
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4C2FE5]" />
        <span>Loading candidates...</span>
      </div>
    );
  }

  if (candidates.length === 0) return null;

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#5F6388]">
        <Flame className="h-3.5 w-3.5 text-[#4C2FE5]" />
        <span>Featured Candidates</span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {candidates.slice(0, 6).map((candidate, idx) => (
          <Link
            key={candidate.id}
            to={`/candidates/${candidate.id}`}
            onClick={() => onSelectCandidate?.(candidate)}
            className="group flex items-center justify-between rounded-2xl border border-[#D9D5FF] bg-[#FAFAFF] p-2.5 transition-all duration-200 hover:border-[#8B6CFF] hover:bg-[#F3F0FF] hover:shadow-sm"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#F3F0FF] text-[10px] font-bold text-[#4C2FE5] group-hover:bg-[#4C2FE5] group-hover:text-white">
                0{idx + 1}
              </span>

              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] text-[10px] font-bold text-white shadow-sm">
                {candidate.initials}
              </div>

              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-[#1A1745] group-hover:text-[#4C2FE5]">
                  {candidate.name}
                </div>
                <div className="truncate text-[10px] text-[#5F6388]">
                  {candidate.partyShort} · {candidate.constituency}
                </div>
              </div>
            </div>

            <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#5F6388] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4C2FE5]" />
          </Link>
        ))}
      </div>
    </div>
  );
};
