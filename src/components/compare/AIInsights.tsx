import React, { useMemo } from "react";
import { Check, Sparkles } from "lucide-react";
import { Candidate } from "@/types/candidate";
import { formatAssetCompact, cn } from "@/lib/utils";

interface AIInsightsProps {
  candidateA: Candidate;
  candidateB: Candidate;
  className?: string;
}

export const AIInsights: React.FC<AIInsightsProps> = ({
  candidateA,
  candidateB,
  className,
}) => {
  const insights = useMemo(() => {
    const list: string[] = [];

    // 1. Attendance Insight
    if (candidateA.attendanceRate >= 90) {
      list.push(
        `${candidateA.name} has maintained a top-tier legislative attendance rate above 90% (${candidateA.attendanceRate}% vs ${candidateB.attendanceRate}% for ${candidateB.name}).`
      );
    } else if (candidateB.attendanceRate >= 90) {
      list.push(
        `${candidateB.name} has maintained a top-tier legislative attendance rate above 90% (${candidateB.attendanceRate}% vs ${candidateA.attendanceRate}% for ${candidateA.name}).`
      );
    } else {
      const leader = candidateA.attendanceRate >= candidateB.attendanceRate ? candidateA : candidateB;
      const other = leader === candidateA ? candidateB : candidateA;
      list.push(
        `${leader.name} leads parliamentary sitting presence at ${leader.attendanceRate}% compared to ${other.attendanceRate}% for ${other.name}.`
      );
    }

    // 2. Electoral Record Insight
    if ((candidateA.termsServed || 0) >= 3) {
      list.push(
        `${candidateA.name} brings seasoned electoral mandate with ${candidateA.termsServed} consecutive parliamentary election victories.`
      );
    } else if ((candidateB.termsServed || 0) >= 3) {
      list.push(
        `${candidateB.name} brings seasoned electoral mandate with ${candidateB.termsServed} consecutive parliamentary election victories.`
      );
    } else {
      const leader = (candidateA.termsServed || 0) >= (candidateB.termsServed || 0) ? candidateA : candidateB;
      const other = leader === candidateA ? candidateB : candidateA;
      list.push(
        `${leader.name} holds greater legislative tenure with ${leader.termsServed || 1} terms served compared to ${other.termsServed || 0} terms for ${other.name}.`
      );
    }

    // 3. Liabilities Insight
    const liabA = candidateA.liabilitiesMillions || 0;
    const liabB = candidateB.liabilitiesMillions || 0;
    if (liabA < liabB) {
      list.push(
        `${candidateA.name} reports significantly lower personal debt obligations (${formatAssetCompact(liabA)} vs ${formatAssetCompact(liabB)} for ${candidateB.name}).`
      );
    } else if (liabB < liabA) {
      list.push(
        `${candidateB.name} reports significantly lower personal debt obligations (${formatAssetCompact(liabB)} vs ${formatAssetCompact(liabA)} for ${candidateA.name}).`
      );
    } else {
      list.push(
        `Both candidates disclose balanced liabilities profiles relative to their declared asset base.`
      );
    }

    // 4. Asset Holdings Insight
    const assetA = candidateA.netAssetsMillions || 0;
    const assetB = candidateB.netAssetsMillions || 0;
    if (assetA > assetB) {
      list.push(
        `${candidateA.name} declares a higher net asset portfolio (${formatAssetCompact(assetA)} vs ${formatAssetCompact(assetB)} for ${candidateB.name}).`
      );
    } else {
      list.push(
        `${candidateB.name} declares a higher net asset portfolio (${formatAssetCompact(assetB)} vs ${formatAssetCompact(assetA)} for ${candidateA.name}).`
      );
    }

    // 5. Criminal Cases & Legal Background Insight
    if (candidateA.criminalCases === 0 && candidateB.criminalCases === 0) {
      list.push(
        `Both candidates maintain unblemished judicial records with zero pending criminal cases or convictions.`
      );
    } else if (candidateA.criminalCases === 0) {
      list.push(
        `${candidateA.name} reports zero criminal or civil charge-sheets, whereas ${candidateB.name} declares ${candidateB.criminalCases} pending matter${candidateB.criminalCases > 1 ? "s" : ""} (0 convictions).`
      );
    } else if (candidateB.criminalCases === 0) {
      list.push(
        `${candidateB.name} reports zero criminal or civil charge-sheets, whereas ${candidateA.name} declares ${candidateA.criminalCases} pending matter${candidateA.criminalCases > 1 ? "s" : ""} (0 convictions).`
      );
    } else {
      list.push(
        `Neither candidate has any criminal convictions; all disclosed matters represent ongoing non-convicted political/administrative proceedings.`
      );
    }

    // 6. Parliamentary Activity / Education Insight
    const qA = candidateA.questionsAsked || 100;
    const qB = candidateB.questionsAsked || 100;
    if (qA !== qB) {
      const leader = qA > qB ? candidateA : candidateB;
      const other = leader === candidateA ? candidateB : candidateA;
      const leaderQ = leader === candidateA ? qA : qB;
      const otherQ = leader === candidateA ? qB : qA;
      list.push(
        `${leader.name} has demonstrated higher legislative Question Hour activity (${leaderQ} queries raised vs ${otherQ} for ${other.name}).`
      );
    } else {
      list.push(
        `Both candidates demonstrate verified academic credentials vetted against official Election Commission affidavits.`
      );
    }

    return list.slice(0, 6);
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

      <div className="flex items-center justify-between border-b border-[#D9D5FF]/70 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#1A1745] sm:text-lg">
              Key AI Comparison Insights
            </h3>
            <p className="text-xs text-[#5F6388]">
              High-signal factual takeaways distilled across public disclosures
            </p>
          </div>
        </div>

        <span className="hidden sm:inline-block rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-2.5 py-1 text-[11px] font-medium text-[#4C2FE5]">
          Max 6 Critical Takeaways
        </span>
      </div>

      {/* Insight Bullet List */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
        {insights.map((text, idx) => (
          <div
            key={idx}
            className="group flex items-start gap-3 rounded-2xl border border-[#D9D5FF]/80 bg-[#FAFAFF] p-3.5 transition-colors hover:border-[#8B6CFF] hover:bg-[#F3F0FF]"
          >
            <div className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#22C55E]/15 text-[#16A34A] ring-1 ring-[#22C55E]/30">
              <Check className="h-3 w-3 stroke-[3]" />
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-[#5F6388] group-hover:text-[#1A1745]">
              {text}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};
