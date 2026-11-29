import React from "react";
import { ShieldCheck, Database, Calendar, ExternalLink, Info } from "lucide-react";
import { cn } from "@/lib/utils";

interface SourcesCardProps {
  className?: string;
}

export const SourcesCard: React.FC<SourcesCardProps> = ({ className }) => {
  const sources = [
    {
      name: "Election Commission of India (ECI)",
      document: "Form 26 Affidavits & Sworn Declarations",
      desc: "Mandatory statutory asset, liability, education, and criminal background disclosures filed during nomination.",
      tag: "Official ECI Records",
    },
    {
      name: "Parliamentary Secretariat (Lok Sabha & Rajya Sabha)",
      document: "Question Hour & Debates Transcripts",
      desc: "Official legislative attendance registers, starred/unstarred questions asked, and committee participation records.",
      tag: "Parliamentary Archives",
    },
    {
      name: "Public Election Data & ADR (Association for Democratic Reforms)",
      document: "Electoral Affidavits & National Election Watch",
      desc: "Historical electoral margins, constituency vote shares, and multi-cycle asset comparison databases.",
      tag: "Public Archives",
    },
  ];

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#0B1728]/90 p-5 shadow-glass backdrop-blur-2xl sm:p-7",
        className
      )}
    >
      {/* Top subtle highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/30 to-transparent"
      />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-blue-400/30 bg-blue-500/10 text-sky-300">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-white sm:text-lg">
              Data Sources & Legal Verification
            </h3>
            <p className="text-xs text-slate-400">
              Verified public datasets powering side-by-side candidate comparison
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
          <Calendar className="h-3.5 w-3.5" />
          <span>Last Verified: November 2024</span>
        </div>
      </div>

      {/* Sources Grid */}
      <div className="mt-5 grid gap-3.5 md:grid-cols-3">
        {sources.map((src, i) => (
          <div
            key={i}
            className="flex flex-col justify-between rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 transition-colors hover:border-white/15 hover:bg-white/[0.03]"
          >
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-400/30 bg-blue-500/10 px-2.5 py-0.5 text-[11px] font-medium text-sky-300">
                  <Database className="h-3 w-3" />
                  {src.tag}
                </span>
                <ExternalLink className="h-3 w-3 text-slate-500" />
              </div>
              <h4 className="text-sm font-semibold text-white">{src.name}</h4>
              <p className="mt-0.5 text-xs font-medium text-slate-300">
                {src.document}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-slate-400">
                {src.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Non-partisan Disclaimer */}
      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-blue-500/25 bg-blue-500/5 p-4 text-xs text-slate-300 sm:items-center">
        <Info className="h-4 w-4 shrink-0 text-sky-400" />
        <p className="leading-relaxed">
          <strong className="text-white">Non-Partisan Disclaimer: </strong>
          VoteWise AI is an independent, non-partisan candidate intelligence platform.
          Information displayed is synthesized strictly from publicly submitted statutory
          affidavits and verified parliamentary records. VoteWise AI does not endorse,
          rank, or recommend political parties or candidates.
        </p>
      </div>
    </div>
  );
};
