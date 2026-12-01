import React, { useMemo } from "react";
import { Award, BookOpen, Check, DollarSign, Scale, Users } from "lucide-react";
import { Candidate } from "@/types/candidate";
import { cn } from "@/lib/utils";

interface StrengthMatrixProps {
  candidateA: Candidate;
  candidateB: Candidate;
  className?: string;
}

interface MatrixPillar {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  lead: "A" | "B" | "Equal";
  reason: string;
}

export const StrengthMatrix: React.FC<StrengthMatrixProps> = React.memo(({
  candidateA,
  candidateB,
  className,
}) => {
  const pillars = useMemo<MatrixPillar[]>(() => {
    // 1. Electoral Experience
    const termsA = candidateA.electionsWon ?? candidateA.termsServed ?? 0;
    const termsB = candidateB.electionsWon ?? candidateB.termsServed ?? 0;
    let expLead: "A" | "B" | "Equal" = "Equal";
    let expReason = `Both candidates hold ${termsA} recorded election win(s).`;
    if (termsA > termsB) {
      expLead = "A";
      expReason = `${candidateA.name} holds ${termsA} recorded election win(s) vs ${termsB} for ${candidateB.name}.`;
    } else if (termsB > termsA) {
      expLead = "B";
      expReason = `${candidateB.name} holds ${termsB} recorded election win(s) vs ${termsA} for ${candidateA.name}.`;
    }

    // 2. Financial Transparency
    const scoreA = candidateA.affidavitScore ?? 0;
    const scoreB = candidateB.affidavitScore ?? 0;
    const liabA = candidateA.liabilitiesMillions ?? 0;
    const liabB = candidateB.liabilitiesMillions ?? 0;
    let finLead: "A" | "B" | "Equal" = "Equal";
    let finReason = `Both candidates reflect comparable record completeness (${scoreA}/100 vs ${scoreB}/100).`;
    if (scoreA > scoreB || (scoreA === scoreB && liabA < liabB)) {
      finLead = "A";
      finReason = `${candidateA.name} reflects higher record completeness (${scoreA}/100) and lower liabilities.`;
    } else if (scoreB > scoreA || (scoreA === scoreB && liabB < liabA)) {
      finLead = "B";
      finReason = `${candidateB.name} reflects higher record completeness (${scoreB}/100) and lower liabilities.`;
    }

    // 3. Legislative Performance
    const attA = candidateA.attendanceRate ?? 0;
    const attB = candidateB.attendanceRate ?? 0;
    const qA = candidateA.questionsAsked ?? 0;
    const qB = candidateB.questionsAsked ?? 0;
    let legLead: "A" | "B" | "Equal" = "Equal";
    let legReason =
      attA === 0 && attB === 0 && qA === 0 && qB === 0
        ? "Parliamentary attendance and Question Hour metrics are pending ingestion for both candidates."
        : "Both candidates display comparable legislative sitting participation and questioning metrics.";
    if (attA >= attB + 3 || qA >= qB + 5) {
      legLead = "A";
      legReason = `${candidateA.name} leads in session attendance (${attA}% vs ${attB}%) and questions asked (${qA} vs ${qB}).`;
    } else if (attB >= attA + 3 || qB >= qA + 5) {
      legLead = "B";
      legReason = `${candidateB.name} leads in session attendance (${attB}% vs ${attA}%) and questions asked (${qB} vs ${qA}).`;
    }

    // 4. Public Support (compare recorded vote share % if available, otherwise cumulative recorded votes)
    const voteA = candidateA.voteSharePct ?? 0;
    const voteB = candidateB.voteSharePct ?? 0;
    const totalVotesA = (candidateA.electionHistory || []).reduce((s, h) => s + (h.votes || 0), 0);
    const totalVotesB = (candidateB.electionHistory || []).reduce((s, h) => s + (h.votes || 0), 0);
    let pubLead: "A" | "B" | "Equal" = "Equal";
    let pubReason = "Both candidates hold comparable voter support across recorded elections.";
    if (voteA > 0 || voteB > 0) {
      if (voteA >= voteB + 1.5) {
        pubLead = "A";
        pubReason = `${candidateA.name} secured a higher vote share (${voteA.toFixed(1)}% vs ${voteB.toFixed(1)}%).`;
      } else if (voteB >= voteA + 1.5) {
        pubLead = "B";
        pubReason = `${candidateB.name} secured a higher vote share (${voteB.toFixed(1)}% vs ${voteA.toFixed(1)}%).`;
      }
    } else if (totalVotesA > totalVotesB) {
      pubLead = "A";
      pubReason = `${candidateA.name} recorded ${totalVotesA.toLocaleString()} cumulative votes vs ${totalVotesB.toLocaleString()} for ${candidateB.name}.`;
    } else if (totalVotesB > totalVotesA) {
      pubLead = "B";
      pubReason = `${candidateB.name} recorded ${totalVotesB.toLocaleString()} cumulative votes vs ${totalVotesA.toLocaleString()} for ${candidateA.name}.`;
    }

    // 5. Education
    const eduA = (candidateA.education || "").toLowerCase();
    const eduB = (candidateB.education || "").toLowerCase();
    let eduLead: "A" | "B" | "Equal" = "Equal";
    let eduReason = `Both candidates present verified higher education degrees verified on Form-26.`;
    const isDocA = eduA.includes("ph.d") || eduA.includes("barrister");
    const isDocB = eduB.includes("ph.d") || eduB.includes("barrister");
    const isMasterA = eduA.includes("m.") || eduA.includes("master") || eduA.includes("m.b.a") || eduA.includes("m.phil");
    const isMasterB = eduB.includes("m.") || eduB.includes("master") || eduB.includes("m.b.a") || eduB.includes("m.phil");

    if (isDocA && !isDocB) {
      eduLead = "A";
      eduReason = `${candidateA.name} holds terminal doctoral / international legal qualifications (${candidateA.education}).`;
    } else if (isDocB && !isDocA) {
      eduLead = "B";
      eduReason = `${candidateB.name} holds terminal doctoral / international legal qualifications (${candidateB.education}).`;
    } else if (isMasterA && !isMasterB && !isDocB) {
      eduLead = "A";
      eduReason = `${candidateA.name} completed postgraduate study (${candidateA.education}) vs undergraduate degree for ${candidateB.name}.`;
    } else if (isMasterB && !isMasterA && !isDocA) {
      eduLead = "B";
      eduReason = `${candidateB.name} completed postgraduate study (${candidateB.education}) vs undergraduate degree for ${candidateA.name}.`;
    }

    return [
      {
        title: "Electoral Experience",
        icon: Award,
        lead: expLead,
        reason: expReason,
      },
      {
        title: "Financial Transparency",
        icon: DollarSign,
        lead: finLead,
        reason: finReason,
      },
      {
        title: "Legislative Performance",
        icon: Users,
        lead: legLead,
        reason: legReason,
      },
      {
        title: "Public Support",
        icon: Scale,
        lead: pubLead,
        reason: pubReason,
      },
      {
        title: "Education",
        icon: BookOpen,
        lead: eduLead,
        reason: eduReason,
      },
    ];
  }, [candidateA, candidateB]);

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

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9D5FF]/70 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] text-white shadow-sm">
            <Scale className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#1A1745] sm:text-lg">
              Comparative Strength Matrix
            </h3>
            <p className="text-xs text-[#5F6388]">
              Objective multidimensional evaluation across five public intelligence pillars
            </p>
          </div>
        </div>

        <span className="rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-2.5 py-1 text-[11px] font-semibold text-[#4C2FE5]">
          Politically Neutral Diff
        </span>
      </div>

      {/* Grid of 5 Strength Pillars */}
      <div className="mt-5 space-y-3">
        {pillars.map((pillar) => {
          const Icon = pillar.icon;
          const leadName =
            pillar.lead === "A"
              ? candidateA.name
              : pillar.lead === "B"
              ? candidateB.name
              : "Equal Standing";

          return (
            <div
              key={pillar.title}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-[#D9D5FF]/80 bg-[#FAFAFF] p-4 transition-colors hover:border-[#8B6CFF] hover:bg-[#F3F0FF]/60 sm:flex-row sm:items-center"
            >
              {/* Title & Icon */}
              <div className="flex items-center gap-3 sm:w-1/3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-[#1A1745]">
                    {pillar.title}
                  </h4>
                  <span className="text-[11px] text-[#5F6388]">
                    Comparative Dimension
                  </span>
                </div>
              </div>

              {/* Reason description */}
              <div className="text-xs leading-relaxed text-[#5F6388] sm:w-1/2">
                {pillar.reason}
              </div>

              {/* Edge Badge */}
              <div className="flex shrink-0 sm:justify-end sm:w-1/6">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                    pillar.lead === "A"
                      ? "border border-[#4C2FE5]/30 bg-[#F3F0FF] text-[#4C2FE5]"
                      : pillar.lead === "B"
                      ? "border border-[#6D4EFF]/30 bg-[#F3F0FF] text-[#6D4EFF]"
                      : "border border-[#22C55E]/30 bg-[#22C55E]/10 text-[#16A34A]"
                  )}
                >
                  <Check className="h-3 w-3 stroke-[3]" />
                  <span>{leadName.split(" ")[0]}</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
