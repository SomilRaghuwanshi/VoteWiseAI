import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Zap,
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { candidateService } from "@/services/candidate.service";
import { Candidate } from "@/types/candidate";
import { formatAssetCompact } from "@/lib/utils";

/**
 * Cinematic 3D AI Orb + Floating Glass Dashboard Mockup inspired by high-end
 * enterprise healthcare-tech and futuristic AI interfaces.
 */
export const HeroMockup: React.FC = () => {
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
      {/* 1. Volumetric ambient cyan-blue lighting halo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-8 rounded-full bg-gradient-to-tr from-blue-600/30 via-sky-400/20 to-blue-800/20 blur-3xl"
      />

      {/* 2. Floating Futuristic 3D AI Sphere / Core */}
      <motion.div
        initial={{ opacity: 0, scale: 0.85, y: -20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 mb-[-42px] flex justify-center"
      >
        <motion.div
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="group relative cursor-pointer"
          onClick={() => setActivated((prev) => !prev)}
        >
          {/* Outer glow ring */}
          <div className="absolute -inset-4 rounded-full bg-gradient-to-r from-blue-600/50 via-sky-400/40 to-blue-700/50 blur-xl opacity-75 group-hover:opacity-100 transition-opacity duration-500" />

          {/* 3D Glossy Metallic Sphere */}
          <div className="relative flex h-36 w-36 sm:h-44 sm:w-44 items-center justify-center rounded-full border border-blue-400/30 bg-gradient-to-br from-[#0B1728] via-[#050D19] to-[#02060D] p-3 shadow-[0_25px_60px_-10px_rgba(29,78,216,0.6),inset_0_0_35px_rgba(96,165,250,0.35)] transition-transform duration-500 group-hover:scale-105">
            {/* Curved specular highlight on top */}
            <div className="pointer-events-none absolute inset-2 rounded-full orb-reflection opacity-90" />

            {/* Inner electric blue core */}
            <div
              className={`relative flex h-24 w-24 sm:h-28 sm:w-28 items-center justify-center rounded-full border border-sky-400/40 bg-gradient-to-b from-blue-600/40 via-blue-900/60 to-[#07111F] shadow-[inset_0_0_25px_rgba(96,165,250,0.8)] transition-all duration-500 ${
                activated ? "shadow-[0_0_40px_rgba(96,165,250,0.8)]" : "opacity-70"
              }`}
            >
              {/* Central Glowing Switch Pill */}
              <div className="flex flex-col items-center justify-center">
                <div className="flex items-center gap-1.5 rounded-full border border-sky-300/60 bg-blue-600/30 px-3 py-1 shadow-glow transition-all duration-300 group-hover:bg-blue-500/40">
                  <div
                    className={`h-2.5 w-2.5 rounded-full transition-all duration-300 ${
                      activated
                        ? "bg-sky-300 shadow-[0_0_8px_#60A5FA]"
                        : "bg-slate-500"
                    }`}
                  />
                  <Zap className="h-3 w-3 text-sky-200" />
                </div>
                <span className="mt-1.5 text-[9px] sm:text-[10px] font-bold tracking-widest text-white uppercase drop-shadow">
                  {activated ? "ACTIVATE VOTEWISE" : "STANDBY"}
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>

      {/* 3. Main Floating Glass Dashboard Card */}
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.7, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
      >
        <motion.div
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 0.5 }}
        >
          <GlassCard
            padding="sm"
            hoverGlow={false}
            className="rounded-[28px] border-white/[0.1] bg-[#0B1728]/85 pt-12 p-4 shadow-[0_30px_90px_-20px_rgba(7,17,31,0.95)] sm:p-6 sm:pt-14 backdrop-blur-2xl"
          >
            {/* Top Bar */}
            <div className="mb-4 flex items-center justify-between border-b border-white/[0.07] pb-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-blue-500/80 shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
                <span className="h-2.5 w-2.5 rounded-full bg-sky-400/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-cyan-400/80" />
                <span className="ml-2 text-xs font-medium text-slate-300">
                  {primary ? `${primary.constituency} · Live Affidavit Diff` : "Live TCPD Affidavit Diff"}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/10 px-3 py-0.5 text-[11px] font-medium text-sky-200">
                <ShieldCheck className="h-3 w-3 text-sky-400" />
                Verified ECI Filing
              </span>
            </div>

            {/* Candidate Cards Row */}
            {candidates.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[primary, secondary].filter(Boolean).map((candidate, idx) => (
                  <div
                    key={candidate.id}
                    className="rounded-[22px] border border-white/[0.08] bg-white/[0.025] p-4 transition-all duration-300 hover:border-blue-400/40 hover:bg-white/[0.04]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-sky-400 text-xs font-bold text-white shadow-md">
                          {candidate.initials}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-white">
                            {candidate.name}
                          </p>
                          <p className="truncate text-[11px] text-slate-400">
                            {candidate.partyShort} · {candidate.education.split(",")[0]}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full border border-blue-400/30 bg-blue-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-sky-300">
                        {candidate.affidavitScore}/100
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-white/[0.06] pt-2.5 text-xs">
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-slate-500">
                          Net Assets
                        </span>
                        <span className="font-semibold text-slate-100">
                          {formatAssetCompact(candidate.netAssetsMillions)}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-slate-500">
                          Cases
                        </span>
                        <span
                          className={
                            idx === 0 && candidate.criminalCases === 0
                              ? "font-semibold text-emerald-400"
                              : "font-semibold text-amber-300"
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
                    className="h-28 animate-pulse rounded-[22px] border border-white/[0.06] bg-white/[0.02] p-4"
                  />
                ))}
              </div>
            )}

            {/* AI Summary Panel */}
            <div className="mt-3.5 rounded-[22px] border border-blue-400/25 bg-gradient-to-br from-blue-600/[0.12] via-blue-900/[0.08] to-transparent p-4">
              <div className="mb-1.5 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-200">
                  <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                  <span>AI Disclosure Intelligence</span>
                </div>
                <span className="text-[10px] text-slate-400">Form-26 · Official Data</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                {primary && secondary ? (
                  <>
                    <span className="font-medium text-white">{primary.name}</span> represents{" "}
                    <span className="text-sky-300">{primary.partyShort}</span> in {primary.state},
                    while <span className="font-medium text-white">{secondary.name}</span>{" "}
                    represents <span className="text-sky-300">{secondary.partyShort}</span> across
                    verified election cycle records.
                  </>
                ) : (
                  "Connecting to VoteWise AI live PostgreSQL election intelligence engine..."
                )}
              </p>
            </div>

            {/* Charts + Analytics Row */}
            <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="rounded-[22px] border border-white/[0.08] bg-white/[0.025] p-3.5 sm:col-span-7">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-300">
                    Declared Asset Trajectory
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-sky-300">
                    <TrendingUp className="h-3 w-3" /> 2014–2024
                  </span>
                </div>

                <div className="space-y-2.5">
                  {[primary, secondary].filter(Boolean).map((cand, idx) => (
                    <div key={cand.id} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-slate-300">
                          {cand.initials} Net Worth
                        </span>
                        <span className="text-slate-400">
                          {formatAssetCompact(cand.netAssetsMillions)}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: idx === 0 ? "48%" : "78%" }}
                          transition={{ duration: 1, delay: 0.4, ease: "easeOut" }}
                          className={`h-full rounded-full bg-gradient-to-r ${
                            idx === 0 ? "from-blue-600 to-sky-400" : "from-blue-600 to-cyan-400"
                          }`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col justify-between rounded-[22px] border border-white/[0.08] bg-white/[0.025] p-3.5 sm:col-span-5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-300">
                    Confidence
                  </span>
                  <Scale className="h-3.5 w-3.5 text-sky-400" />
                </div>
                <div className="my-2">
                  <div className="font-display text-2xl font-bold text-white">
                    98.6%
                  </div>
                  <p className="text-[11px] text-slate-400">
                    TCPD Data Parity
                  </p>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Live DB Synchronized</span>
                </div>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      </motion.div>

      {/* 4. Floor Reflection */}
      <div
        aria-hidden="true"
        className="pointer-events-none -mt-10 h-16 w-full floor-reflection opacity-60 blur-sm"
      />
    </div>
  );
};
