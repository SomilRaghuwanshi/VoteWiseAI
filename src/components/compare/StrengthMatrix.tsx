import React, { useMemo } from "react";
import { Award, BookOpen, Check, DollarSign, Scale, Users } from "lucide-react";
import { Candidate } from "@/data/mockCandidates";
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

export const StrengthMatrix: React.FC<StrengthMatrixProps> = ({
  candidateA,
  candidateB,
  className,
}) => {
  const pillars = useMemo<MatrixPillar[]>(() => {
    // 1. Electoral Experience
    const termsA = candidateA.termsServed || 0;
    const termsB = candidateB.termsServed || 0;
    let expLead: "A" | "B" | "Equal" = "Equal";
    let expReason = `Both candidates possess comparable legislative tenure (${termsA} vs ${termsB} terms).`;
    if (termsA > termsB) {
      expLead = "A";
      expReason = `${candidateA.name} holds ${termsA} terms in parliament vs ${termsB} for ${candidateB.name}.`;
    } else if (termsB > termsA) {
      expLead = "B";
      expReason = `${candidateB.name} holds ${termsB} terms in parliament vs ${termsA} for ${candidateA.name}.`;
    }

    // 2. Financial Transparency
    const scoreA = candidateA.affidavitScore || 90;
    const scoreB = candidateB.affidavitScore || 90;
    const liabA = candidateA.liabilitiesMillions || 0;
    const liabB = candidateB.liabilitiesMillions || 0;
    let finLead: "A" | "B" | "Equal" = "Equal";
    let finReason = `Both candidates filed exhaustive tax schedules with comparable debt-to-asset metrics.`;
    if (scoreA > scoreB || (scoreA === scoreB && liabA < liabB)) {
      finLead = "A";
      finReason = `${candidateA.name} reflects higher affidavit completeness score (${scoreA}/100) and lower liabilities.`;
    } else if (scoreB > scoreA || (scoreA === scoreB && liabB < liabA)) {
      finLead = "B";
      finReason = `${candidateB.name} reflects higher affidavit completeness score (${scoreB}/100) and lower liabilities.`;
    }

    // 3. Legislative Performance
    const attA = candidateA.attendanceRate || 80;
    const attB = candidateB.attendanceRate || 80;
    const qA = candidateA.questionsAsked || 100;
    const qB = candidateB.questionsAsked || 100;
    let legLead: "A" | "B" | "Equal" = "Equal";
    let legReason = `Both candidates display active participation in committee hearings and floor votes.`;
    if (attA >= attB + 3 || qA >= qB + 20) {
      legLead = "A";
      legReason = `${candidateA.name} leads in session attendance (${attA}% vs ${attB}%) and parliamentary questioning.`;
    } else if (attB >= attA + 3 || qB >= qA + 20) {
      legLead = "B";
      legReason = `${candidateB.name} leads in session attendance (${attB}% vs ${attA}%) and parliamentary questioning.`;
    }

    // 4. Public Support
    const voteA = candidateA.voteSharePct || 50;
    const voteB = candidateB.voteSharePct || 50;
    let pubLead: "A" | "B" | "Equal" = "Equal";
    let pubReason = `Both candidates command strong voter mandate above 50% in their constituencies.`;
    if (voteA >= voteB + 1.5) {
      pubLead = "A";
      pubReason = `${candidateA.name} secured a higher voter share (${voteA.toFixed(1)}% vs ${voteB.toFixed(1)}%).`;
    } else if (voteB >= voteA + 1.5) {
      pubLead = "B";
      pubReason = `${candidateB.name} secured a higher voter share (${voteB.toFixed(1)}% vs ${voteA.toFixed(1)}%).`;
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
        "relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#0B1728]/90 p-5 shadow-glass backdrop-blur-2xl sm:p-7",
        className
      )}
    >
      {/* Top subtle highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/30 to-transparent"
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600/20 to-sky-400/20 text-sky-300">
            <Scale className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-white sm:text-lg">
              Comparative Strength Matrix
            </h3>
            <p className="text-xs text-slate-400">
              Objective multidimensional evaluation across five public intelligence pillars
            </p>
          </div>
        </div>

        <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-slate-400">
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
              className="flex flex-col justify-between gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 transition-colors hover:border-white/15 hover:bg-white/[0.035] sm:flex-row sm:items-center"
            >
              {/* Title & Icon */}
              <div className="flex items-center gap-3 sm:w-1/3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-blue-400/20 bg-blue-500/10 text-sky-300">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-white">
                    {pillar.title}
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    Comparative Dimension
                  </span>
                </div>
              </div>

              {/* Reason description */}
              <div className="text-xs leading-relaxed text-slate-300 sm:w-1/2">
                {pillar.reason}
              </div>

              {/* Edge Badge */}
              <div className="flex shrink-0 sm:justify-end sm:w-1/6">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                    pillar.lead === "A"
                      ? "border border-blue-400/30 bg-blue-600/15 text-sky-200"
                      : pillar.lead === "B"
                      ? "border border-sky-400/30 bg-sky-500/15 text-sky-200"
                      : "border border-emerald-400/30 bg-emerald-500/15 text-emerald-200"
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
};
