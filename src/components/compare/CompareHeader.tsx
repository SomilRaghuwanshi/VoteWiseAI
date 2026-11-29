import React from "react";
import { ArrowLeftRight } from "lucide-react";
import { Candidate } from "@/data/mockCandidates";
import { CandidateCard } from "./CandidateCard";
import { CandidateSelector } from "./CandidateSelector";

interface CompareHeaderProps {
  candidateA: Candidate;
  candidateB: Candidate;
  onSelectA: (candidate: Candidate) => void;
  onSelectB: (candidate: Candidate) => void;
  onSwap: () => void;
  className?: string;
}

export const CompareHeader: React.FC<CompareHeaderProps> = ({
  candidateA,
  candidateB,
  onSelectA,
  onSelectB,
  onSwap,
  className,
}) => {
  return (
    <div className={className}>
      {/* 1. Candidate Selectors Bar */}
      <div className="mb-6 rounded-[28px] border border-white/[0.08] bg-[#0B1728]/85 p-4 sm:p-5 backdrop-blur-2xl shadow-glass">
        <div className="grid items-end gap-3 sm:grid-cols-11 sm:gap-4">
          <div className="sm:col-span-5">
            <CandidateSelector
              label="Select Candidate A"
              selectedCandidate={candidateA}
              onSelect={onSelectA}
              disabledCandidateId={candidateB.id}
            />
          </div>

          {/* Swap Button in center */}
          <div className="flex justify-center sm:col-span-1 pb-0.5">
            <button
              type="button"
              onClick={onSwap}
              aria-label="Swap Candidate A and Candidate B"
              title="Swap candidates"
              className="group flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-sky-300 shadow-sm backdrop-blur-xl transition-all duration-300 hover:scale-105 hover:border-blue-400/50 hover:bg-blue-600/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
            >
              <ArrowLeftRight className="h-4 w-4 transition-transform duration-300 group-hover:rotate-180" />
            </button>
          </div>

          <div className="sm:col-span-5">
            <CandidateSelector
              label="Select Candidate B"
              selectedCandidate={candidateB}
              onSelect={onSelectB}
              disabledCandidateId={candidateA.id}
            />
          </div>
        </div>
      </div>

      {/* 2. Candidate A vs Candidate B Side-by-Side Cards */}
      <div className="relative grid items-stretch gap-4 sm:gap-6 lg:grid-cols-2">
        <CandidateCard candidate={candidateA} slotLabel="Candidate A" />

        {/* Central VS Badge */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 hidden -translate-x-1/2 -translate-y-1/2 items-center justify-center lg:flex">
          <div className="flex h-11 w-11 items-center justify-center rounded-full border border-sky-400/40 bg-[#07111F] font-display text-xs font-bold text-sky-200 shadow-glow">
            VS
          </div>
        </div>

        <CandidateCard candidate={candidateB} slotLabel="Candidate B" />
      </div>
    </div>
  );
};
