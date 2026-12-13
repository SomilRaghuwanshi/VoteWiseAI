import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, ChevronDown, Loader2, Search, UserPlus, X } from "lucide-react";
import { candidateService } from "@/services/candidate.service";
import { Candidate } from "@/types/candidate";
import { cn } from "@/lib/utils";

interface CandidateSelectorProps {
  label: string;
  selectedCandidate?: Candidate | null;
  placeholder?: string;
  onSelect: (candidate: Candidate) => void;
  disabledCandidateId?: string;
  className?: string;
}

export const CandidateSelector: React.FC<CandidateSelectorProps> = ({
  label,
  selectedCandidate,
  placeholder = "Choose a candidate...",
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
    const controller = new AbortController();
    const trimmed = query.trim();
    const delayMs = trimmed ? 250 : 0;

    setIsLoading(true);
    setError(null);

    const timer = setTimeout(() => {
      candidateService
        .getCandidates(
          {
            search: trimmed || undefined,
            limit: 25,
          },
          controller.signal
        )
        .then((res) => {
          if (isCurrent && !controller.signal.aborted) {
            setCandidates(res.candidates);
          }
        })
        .catch(() => {
          if (isCurrent && !controller.signal.aborted) {
            setError("Unable to load candidates from server.");
            setCandidates([]);
          }
        })
        .finally(() => {
          if (isCurrent && !controller.signal.aborted) setIsLoading(false);
        });
    }, delayMs);

    return () => {
      isCurrent = false;
      controller.abort();
      clearTimeout(timer);
    };
  }, [isOpen, query]);

  return (
    <div className={cn("relative", className)}>
      <span className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-[#5F6388]">
        {label}
      </span>

      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        className="group flex w-full items-center justify-between gap-3 rounded-[20px] border border-[#D9D5FF] bg-white px-4 py-3 text-left shadow-sm transition-all duration-200 hover:border-[#8B6CFF] hover:bg-[#FAFAFF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C2FE5]"
      >
        <div className="flex min-w-0 items-center gap-3">
          {selectedCandidate ? (
            <>
              <div
                className={cn(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-xs font-bold text-white shadow-sm",
                  selectedCandidate.accentGradient
                )}
              >
                {selectedCandidate.initials}
              </div>
              <div className="min-w-0">
                <div className="truncate font-display text-sm font-semibold text-[#1A1745] group-hover:text-[#4C2FE5]">
                  {selectedCandidate.name}
                </div>
                <div className="truncate text-xs text-[#5F6388]">
                  {selectedCandidate.partyShort} · {selectedCandidate.constituency}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-dashed border-[#8B6CFF]/60 bg-[#F3F0FF] text-[#4C2FE5]">
                <UserPlus className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="truncate font-display text-sm font-medium text-[#1A1745] group-hover:text-[#4C2FE5]">
                  {placeholder}
                </div>
                <div className="truncate text-xs text-[#5F6388]">
                  Click to search & select candidate
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#D9D5FF] bg-[#F3F0FF] text-[#5F6388] transition-colors group-hover:text-[#4C2FE5]">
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
              className="absolute left-0 right-0 top-full z-50 mt-2 max-h-[380px] overflow-hidden rounded-[22px] border border-[#D9D5FF] bg-white/95 p-3 shadow-[0_20px_50px_rgba(76,47,229,0.16)] backdrop-blur-2xl"
            >
              {/* Search input inside selector */}
              <div className="relative mb-2.5">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F6388]" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search candidate, party, state..."
                  className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] py-2 pl-9 pr-8 text-xs text-[#1A1745] placeholder:text-[#5F6388]/70 focus:border-[#4C2FE5] focus:bg-white focus:outline-none"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5F6388] hover:text-[#1A1745]"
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
                  <div className="flex items-center justify-center gap-2 py-6 text-xs text-[#5F6388]">
                    <Loader2 className="h-4 w-4 animate-spin text-[#4C2FE5]" />
                    <span>Searching database...</span>
                  </div>
                )}

                {!isLoading && error && (
                  <div className="py-6 text-center text-xs text-[#EF4444]">
                    {error}
                  </div>
                )}

                {!isLoading &&
                  !error &&
                  candidates.map((c) => {
                    const isCurrent = selectedCandidate?.id === c.id;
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
                            ? "bg-[#F3F0FF] text-[#4C2FE5] font-semibold"
                            : isDisabled
                            ? "opacity-40 cursor-not-allowed"
                            : "text-[#1A1745] hover:bg-[#F3F0FF]/70"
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
                            <div className="truncate font-medium text-[#1A1745] group-hover:text-[#4C2FE5]">
                              {c.name}
                            </div>
                            <div className="truncate text-[10px] text-[#5F6388]">
                              {c.partyShort} · {c.constituency}, {c.state}
                            </div>
                          </div>
                        </div>

                        {isCurrent && (
                          <Check className="h-4 w-4 shrink-0 text-[#4C2FE5]" />
                        )}
                      </button>
                    );
                  })}

                {!isLoading && !error && candidates.length === 0 && (
                  <div className="py-6 text-center text-xs text-[#5F6388]">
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
