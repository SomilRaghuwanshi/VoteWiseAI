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
        "relative overflow-hidden rounded-[24px] border border-[#D9D5FF] bg-white/95 p-5 shadow-[0_8px_30px_rgba(76,47,229,0.06)] backdrop-blur-2xl sm:p-7",
        className
      )}
    >
      {/* Top subtle highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#6D4EFF]/35 to-transparent"
      />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9D5FF]/70 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
            <ShieldCheck className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#1A1745] sm:text-lg">
              Data Sources & Legal Verification
            </h3>
            <p className="text-xs text-[#5F6388]">
              Verified public datasets powering side-by-side candidate comparison
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-[#22C55E]/30 bg-[#22C55E]/10 px-3 py-1 text-xs font-semibold text-[#16A34A]">
          <Calendar className="h-3.5 w-3.5" />
          <span>Last Verified: November 2024</span>
        </div>
      </div>

      {/* Sources Grid */}
      <div className="mt-5 grid gap-3.5 md:grid-cols-3">
        {sources.map((src, i) => (
          <div
            key={i}
            className="flex flex-col justify-between rounded-2xl border border-[#D9D5FF]/80 bg-[#FAFAFF] p-4 transition-colors hover:border-[#8B6CFF] hover:bg-[#F3F0FF]/60"
          >
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#4C2FE5]">
                  <Database className="h-3 w-3" />
                  {src.tag}
                </span>
                <ExternalLink className="h-3 w-3 text-[#5F6388]" />
              </div>
              <h4 className="text-sm font-semibold text-[#1A1745]">{src.name}</h4>
              <p className="mt-0.5 text-xs font-medium text-[#1A1745]/80">
                {src.document}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#5F6388]">
                {src.desc}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Non-partisan Disclaimer */}
      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF]/75 p-4 text-xs text-[#5F6388] sm:items-center">
        <Info className="h-4 w-4 shrink-0 text-[#4C2FE5]" />
        <p className="leading-relaxed">
          <strong className="text-[#1A1745]">Non-Partisan Disclaimer: </strong>
          VoteWise AI is an independent, non-partisan candidate intelligence platform.
          Information displayed is synthesized strictly from publicly submitted statutory
          affidavits and verified parliamentary records. VoteWise AI does not endorse,
          rank, or recommend political parties or candidates.
        </p>
      </div>
    </div>
  );
};
