import React from "react";
import { ArrowLeftRight, X } from "lucide-react";
import { Candidate } from "@/types/candidate";
import { CandidateCard } from "./CandidateCard";
import { CandidateSelector } from "./CandidateSelector";

interface CompareHeaderProps {
  candidateA?: Candidate | null;
  candidateB?: Candidate | null;
  onSelectA: (candidate: Candidate) => void;
  onSelectB: (candidate: Candidate) => void;
  onSwap: () => void;
  onClear?: () => void;
  className?: string;
}

export const CompareHeader: React.FC<CompareHeaderProps> = ({
  candidateA,
  candidateB,
  onSelectA,
  onSelectB,
  onSwap,
  onClear,
  className,
}) => {
  const canCompare = Boolean(candidateA && candidateB);

  return (
    <div className={className}>
      {/* 1. Candidate Selectors Bar */}
      <div className="relative z-30 mb-6 rounded-[24px] border border-[#D9D5FF] bg-white/90 p-4 sm:p-5 backdrop-blur-2xl shadow-[0_8px_30px_rgba(76,47,229,0.06)]">
        {onClear && (candidateA || candidateB) && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#D9D5FF]/70 pb-3">
            <span className="text-xs font-medium text-[#5F6388]">
              {canCompare
                ? "Comparing selected candidates"
                : "Select one more candidate to generate comparison"}
            </span>
            <button
              type="button"
              onClick={onClear}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-3 py-1 text-xs font-medium text-[#5F6388] transition hover:border-[#EF4444]/40 hover:bg-[#EF4444]/10 hover:text-[#EF4444] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EF4444]"
              aria-label="Close comparison table"
            >
              <X className="h-3.5 w-3.5" />
              <span>Close Comparison</span>
            </button>
          </div>
        )}

        <div className="grid items-end gap-3 sm:grid-cols-11 sm:gap-4">
          <div className="sm:col-span-5">
            <CandidateSelector
              label="Select Candidate A"
              selectedCandidate={candidateA}
              placeholder="Choose Candidate A..."
              onSelect={onSelectA}
              disabledCandidateId={candidateB?.id}
            />
          </div>

          {/* Swap Button in center */}
          <div className="flex justify-center sm:col-span-1 pb-0.5">
            <button
              type="button"
              disabled={!canCompare}
              onClick={onSwap}
              aria-label="Swap Candidate A and Candidate B"
              title="Swap candidates"
              className="group flex h-11 w-11 items-center justify-center rounded-full border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5] shadow-sm backdrop-blur-xl transition-all duration-300 hover:scale-105 hover:border-[#4C2FE5]/50 hover:bg-[#4C2FE5] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C2FE5] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100"
            >
              <ArrowLeftRight className="h-4 w-4 transition-transform duration-300 group-hover:rotate-180" />
            </button>
          </div>

          <div className="sm:col-span-5">
            <CandidateSelector
              label="Select Candidate B"
              selectedCandidate={candidateB}
              placeholder="Choose Candidate B..."
              onSelect={onSelectB}
              disabledCandidateId={candidateA?.id}
            />
          </div>
        </div>
      </div>

      {/* 2. Candidate A vs Candidate B Side-by-Side Cards */}
      {candidateA && candidateB && (
        <div className="relative z-10 grid items-stretch gap-4 sm:gap-6 lg:grid-cols-2">
          <CandidateCard candidate={candidateA} slotLabel="Candidate A" />

          {/* Central VS Badge */}
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 hidden -translate-x-1/2 -translate-y-1/2 items-center justify-center lg:flex">
            <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#D9D5FF] bg-white font-display text-xs font-bold text-[#4C2FE5] shadow-[0_8px_24px_rgba(76,47,229,0.18)]">
              VS
            </div>
          </div>

          <CandidateCard candidate={candidateB} slotLabel="Candidate B" />
        </div>
      )}
    </div>
  );
};
