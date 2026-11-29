import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Loader2, Search, X } from "lucide-react";
import { candidateService } from "@/services/candidate.service";
import { Candidate } from "@/types/candidate";
import { cn } from "@/lib/utils";

interface CandidateSelectorProps {
  label: string;
  selectedCandidate: Candidate;
  onSelect: (candidate: Candidate) => void;
  disabledCandidateId?: string;
  className?: string;
}

export const CandidateSelector: React.FC<CandidateSelectorProps> = ({
  label,
  selectedCandidate,
  onSelect,
  disabledCandidateId,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let isCurrent = true;
    setIsLoading(true);
    setError(null);

    const timer = setTimeout(() => {
      candidateService
        .getCandidates({
          search: query.trim() || undefined,
          limit: 25,
        })
        .then((res) => {
          if (isCurrent) {
            setCandidates(res.candidates);
          }
        })
        .catch(() => {
          if (isCurrent) {
            setError("Unable to load candidates from server.");
            setCandidates([]);
          }
        })
        .finally(() => {
          if (isCurrent) setIsLoading(false);
        });
    }, 180);

    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [isOpen, query]);

  return (
    <div className={cn("relative", className)}>
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
        {label}
      </span>

      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className="group flex w-full items-center justify-between gap-3 rounded-[22px] border border-white/[0.08] bg-[#0B1728]/90 px-4 py-3 text-left backdrop-blur-xl transition-all duration-200 hover:border-blue-400/40 hover:bg-[#0E1E34] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-white shadow-sm ring-1 ring-white/15",
              selectedCandidate.accentGradient
            )}
          >
            {selectedCandidate.initials}
          </div>
          <div className="min-w-0">
            <div className="truncate font-display text-sm font-semibold text-white group-hover:text-sky-200">
              {selectedCandidate.name}
            </div>
            <div className="truncate text-xs text-slate-400">
              {selectedCandidate.partyShort} · {selectedCandidate.constituency}
            </div>
          </div>
        </div>

        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-slate-400 transition-colors group-hover:text-white">
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-transform duration-200",
              isOpen && "rotate-180"
            )}
          />
        </div>
      </button>

      {/* Dropdown Modal / List */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop for click-outside */}
            <div
              className="fixed inset-0 z-40"
              onClick={() => {
                setIsOpen(false);
                setQuery("");
              }}
            />

            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.98 }}
              transition={{ duration: 0.18 }}
              className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[380px] overflow-hidden rounded-2xl border border-white/15 bg-[#070B18]/95 p-3 shadow-2xl backdrop-blur-2xl ring-1 ring-white/10"
            >
              {/* Search input inside selector */}
              <div className="relative mb-2.5">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search candidate, party, state..."
                  className="w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-9 pr-8 text-xs text-white placeholder:text-slate-400 focus:border-indigo-400/50 focus:bg-white/[0.06] focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Candidate Items List */}
              <div
                role="listbox"
                className="no-scrollbar max-h-[290px] space-y-1 overflow-y-auto"
              >
                {isLoading && (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-slate-400">
                    <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                    <span>Searching database...</span>
                  </div>
                )}

                {!isLoading && error && (
                  <div className="py-6 text-center text-xs text-rose-400">
                    {error}
                  </div>
                )}

                {!isLoading &&
                  !error &&
                  candidates.map((c) => {
                    const isCurrent = c.id === selectedCandidate.id;
                    const isDisabled = c.id === disabledCandidateId;

                    return (
                      <button
                        key={c.id}
                        type="button"
                        disabled={isDisabled}
                        onClick={() => {
                          onSelect(c);
                          setIsOpen(false);
                          setQuery("");
                        }}
                        className={cn(
                          "group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs transition-all duration-150",
                          isCurrent
                            ? "bg-indigo-500/20 text-white"
                            : isDisabled
                            ? "opacity-35 cursor-not-allowed"
                            : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                        )}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div
                            className={cn(
                              "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-[10px] font-bold text-white",
                              c.accentGradient
                            )}
                          >
                            {c.initials}
                          </div>
                          <div className="min-w-0">
                            <div className="truncate font-medium text-slate-200 group-hover:text-white">
                              {c.name}
                            </div>
                            <div className="truncate text-[10px] text-slate-400">
                              {c.partyShort} · {c.constituency}, {c.state}
                            </div>
                          </div>
                        </div>

                        {isCurrent && (
                          <Check className="h-4 w-4 shrink-0 text-indigo-400" />
                        )}
                      </button>
                    );
                  })}

                {!isLoading && !error && candidates.length === 0 && (
                  <div className="py-6 text-center text-xs text-slate-400">
                    {query
                      ? `No candidates matched "${query}".`
                      : "No candidates available."}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};
