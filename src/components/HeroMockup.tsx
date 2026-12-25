import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  CheckCircle2,
  Globe,
  Network,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { AnalyticsOverview } from "@/services/analytics.service";
import { candidateService } from "@/services/candidate.service";
import { Candidate } from "@/types/candidate";
import { formatAssetCompact } from "@/lib/utils";

interface HeroMockupProps {
  overview?: AnalyticsOverview | null;
}

/**
 * Election-inspired AI Intelligence Hub featuring an interactive AI Globe & Network node,
 * floating India election statistics, live candidate cards, and mini analytics charts.
 */
export const HeroMockup: React.FC<HeroMockupProps> = React.memo(({ overview }) => {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [activated, setActivated] = useState(true);

  useEffect(() => {
    let isCurrent = true;
    candidateService
      .getCandidates({ page: 1, limit: 2 })
      .then((res) => {
        if (isCurrent && res.candidates.length > 0) {
          setCandidates(res.candidates);
        }
      })
      .catch(() => {
        // Silently degrade inside decorative hero preview if backend is offline
      });

    return () => {
      isCurrent = false;
    };
  }, []);

  const primary = candidates[0];
  const secondary = candidates[1];

  return (
    <div className="relative mx-auto w-full max-w-[620px]">
      {/* 1. Soft Lavender Radial Halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-full bg-gradient-to-tr from-[#6D4EFF]/25 via-[#8B6CFF]/20 to-[#E8E2FF]/40 blur-3xl dark:to-[#4C2FE5]/20"
      />

      {/* 2. Floating AI Globe & India Election Network Visualization Badge */}
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 mb-[-26px] flex items-center justify-center gap-3 px-2"
      >
        <motion.button
          type="button"
          onClick={() => setActivated((prev) => !prev)}
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
          className="group flex items-center gap-3 rounded-2xl border border-[#D9D5FF] bg-white/95 px-4 py-2.5 shadow-[0_14px_35px_-8px_rgba(76,47,229,0.22)] backdrop-blur-xl transition-all hover:border-[#8B6CFF]"
        >
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] text-white shadow-sm">
            <Globe className="h-5 w-5" />
            <span
              className={`absolute -right-1 -top-1 h-3 w-3 rounded-full border-2 border-white ${
                activated ? "bg-[#22C55E]" : "bg-[#5F6388]"
              }`}
            />
          </div>
          <div className="text-left">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4C2FE5]">
              <Network className="h-3 w-3" />
              <span>India Election AI Network</span>
            </div>
            <div className="text-xs font-medium text-[#5F6388]">
              {activated ? "Real-Time Affidavit Graph Active" : "Standby Mode"}
            </div>
          </div>
        </motion.button>

        {/* Floating Stat Pill */}
        <motion.div
          animate={{ y: [0, 5, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
          className="hidden sm:flex items-center gap-2 rounded-2xl border border-[#D9D5FF] bg-white/95 px-3.5 py-2.5 shadow-[0_12px_30px_-8px_rgba(76,47,229,0.16)] backdrop-blur-xl"
        >
          <BarChart3 className="h-4 w-4 text-[#6D4EFF]" />
          <div className="text-left">
            <div className="text-xs font-bold text-[#1A1745]">
              {overview?.totalConstituencies
                ? `${overview.totalConstituencies.toLocaleString()} Seats`
                : "Live Seats"}
            </div>
            <div className="text-[10px] text-[#5F6388]">TCPD & Form-26</div>
          </div>
        </motion.div>
      </motion.div>

      {/* 3. Main Floating Glass Dashboard Card */}
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
        >
          <GlassCard
            padding="sm"
            hoverGlow={false}
            className="rounded-[24px] border-[#D9D5FF] bg-white/95 pt-10 p-4 shadow-[0_24px_60px_-16px_rgba(76,47,229,0.16)] sm:p-6 sm:pt-11 backdrop-blur-2xl"
          >
            {/* Top Bar */}
            <div className="mb-4 flex items-center justify-between border-b border-[#D9D5FF]/70 pb-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#4C2FE5]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#6D4EFF]" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#8B6CFF]" />
                <span className="ml-2 text-xs font-semibold text-[#5F6388]">
                  {primary ? `${primary.constituency} · Live Affidavit Diff` : "Live TCPD Affidavit Diff"}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22C55E]/30 bg-[#22C55E]/10 px-3 py-0.5 text-[11px] font-semibold text-[#15803D]">
                <ShieldCheck className="h-3 w-3 text-[#22C55E]" />
                Verified ECI Filing
              </span>
            </div>

            {/* Candidate Cards Row */}
            {candidates.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[primary, secondary].filter(Boolean).map((candidate) => (
                  <div
                    key={candidate.id}
                    className="rounded-[20px] border border-[#D9D5FF] bg-[#FAFAFF] p-4 transition-all duration-300 hover:border-[#8B6CFF] hover:bg-[#F3F0FF]/70"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] text-xs font-bold text-white shadow-sm">
                          {candidate.initials}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[#1A1745]">
                            {candidate.name}
                          </p>
                          <p className="truncate text-[11px] text-[#5F6388]">
                            {candidate.partyShort} · {candidate.education.split(",")[0]}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-2.5 py-0.5 text-[10px] font-bold text-[#4C2FE5]">
                        {candidate.affidavitScore}/100
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#D9D5FF]/60 pt-2.5 text-xs">
                      <div>
                        <span className="block text-[10px] font-medium uppercase tracking-wider text-[#5F6388]">
                          Net Assets
                        </span>
                        <span className="font-bold text-[#1A1745]">
                          {formatAssetCompact(candidate.netAssetsMillions)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-medium uppercase tracking-wider text-[#5F6388]">
                          Cases
                        </span>
                        <span
                          className={
                            candidate.criminalCases === 0
                              ? "font-bold text-[#22C55E]"
                              : "font-bold text-[#EF4444]"
                          }
                        >
                          {candidate.criminalCases} Pending
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[0, 1].map((slot) => (
                  <div
                    key={slot}
                    className="h-28 animate-pulse rounded-[20px] border border-[#D9D5FF] bg-[#F3F0FF]/60 p-4"
                  />
                ))}
              </div>
            )}

            {/* AI Summary Panel */}
            <div className="mt-3.5 rounded-[20px] border border-[#D9D5FF] bg-[#F3F0FF]/80 p-4 dark:bg-[#191638]/90">
              <div className="mb-1.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#4C2FE5]">
                  <Sparkles className="h-3.5 w-3.5 text-[#6D4EFF]" />
                  <span>AI Disclosure Intelligence</span>
                </div>
                <span className="text-[10px] font-medium text-[#5F6388]">Form-26 · Official Data</span>
              </div>
              <p className="text-xs leading-relaxed text-[#1A1745]">
                {primary && secondary ? (
                  <>
                    <span className="font-bold">{primary.name}</span> represents{" "}
                    <span className="font-semibold text-[#4C2FE5]">{primary.partyShort}</span> in{" "}
                    {primary.state}, while <span className="font-bold">{secondary.name}</span>{" "}
                    represents <span className="font-semibold text-[#6D4EFF]">{secondary.partyShort}</span>{" "}
                    across verified election cycle records.
                  </>
                ) : (
                  "Connecting to VoteWise AI live PostgreSQL election intelligence engine..."
                )}
              </p>
            </div>

            {/* Charts + Analytics Row */}
            <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="rounded-[20px] border border-[#D9D5FF] bg-[#FAFAFF] p-3.5 sm:col-span-7">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#1A1745]">
                    {primary?.netAssetsMillions || secondary?.netAssetsMillions
                      ? "Declared Asset Comparison"
                      : "Electoral Terms Comparison"}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#4C2FE5]">
                    <TrendingUp className="h-3 w-3" /> Live DB
                  </span>
                </div>

                <div className="space-y-2.5">
                  {(() => {
                    const list = [primary, secondary].filter(Boolean) as Candidate[];
                    const useAssets = list.some((c) => (c.netAssetsMillions || 0) > 0);
                    const maxVal = Math.max(
                      1,
                      ...list.map((c) =>
                        useAssets ? c.netAssetsMillions || 0 : c.termsServed || 0
                      )
                    );
                    return list.map((cand, idx) => {
                      const val = useAssets ? cand.netAssetsMillions || 0 : cand.termsServed || 0;
                      const pct = val > 0 ? Math.max(12, Math.round((val / maxVal) * 100)) : 0;
                      return (
                        <div key={cand.id} className="space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-[#1A1745]">
                              {cand.initials} {useAssets ? "Net Worth" : "Wins"}
                            </span>
                            <span className="font-medium text-[#5F6388]">
                              {useAssets
                                ? formatAssetCompact(cand.netAssetsMillions)
                                : `${cand.termsServed || 0} win${(cand.termsServed || 0) === 1 ? "" : "s"}`}
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8E2FF]">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 1, delay: 0.4, ease: "easeOut" }}
                              className={`h-full rounded-full ${
                                idx === 0
                                  ? "bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)]"
                                  : "bg-[linear-gradient(135deg,#6D4EFF,#8B6CFF)]"
                              }`}
                            />
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-[20px] border border-[#D9D5FF] bg-[#FAFAFF] p-3.5 sm:col-span-5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#1A1745]">
                    Confidence
                  </span>
                  <BarChart3 className="h-3.5 w-3.5 text-[#4C2FE5]" />
                </div>
                <div className="my-2">
                  <div className="font-display text-2xl font-extrabold text-[#4C2FE5]">
                    {overview?.totalStates ? `${overview.totalStates} States` : "Live DB"}
                  </div>
                  <p className="text-[11px] text-[#5F6388]">
                    TCPD Data Parity
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#15803D]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#22C55E]" />
                  <span>Live DB Synchronized</span>
                </div>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </motion.div>
    </div>
  );
});
