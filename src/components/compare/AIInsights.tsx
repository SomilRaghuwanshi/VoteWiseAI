import React, { useMemo } from "react";
import { Check, Sparkles } from "lucide-react";
import { Candidate } from "@/types/candidate";
import { formatAssetCompact, cn } from "@/lib/utils";

interface AIInsightsProps {
  candidateA: Candidate;
  candidateB: Candidate;
  className?: string;
}

export const AIInsights: React.FC<AIInsightsProps> = React.memo(({
  candidateA,
  candidateB,
  className,
}) => {
  const insights = useMemo(() => {
    const list: string[] = [];

    // 1. Attendance Insight
    if (candidateA.attendanceRate === 0 && candidateB.attendanceRate === 0) {
      list.push(
        "Legislative sitting attendance data is pending synchronization for both candidates."
      );
    } else if (candidateA.attendanceRate >= 90) {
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
    const winsA = candidateA.electionsWon ?? candidateA.termsServed ?? 0;
    const winsB = candidateB.electionsWon ?? candidateB.termsServed ?? 0;
    if (winsA >= 3 && winsA >= winsB) {
      list.push(
        `${candidateA.name} brings an extensive electoral record with ${winsA} recorded election victories.`
      );
    } else if (winsB >= 3 && winsB > winsA) {
      list.push(
        `${candidateB.name} brings an extensive electoral record with ${winsB} recorded election victories.`
      );
    } else {
      const leader = winsA >= winsB ? candidateA : candidateB;
      const other = leader === candidateA ? candidateB : candidateA;
      const leaderWins = leader === candidateA ? winsA : winsB;
      const otherWins = leader === candidateA ? winsB : winsA;
      list.push(
        `${leader.name} holds ${leaderWins} recorded election win(s) compared to ${otherWins} for ${other.name}.`
      );
    }

    // 3. Liabilities Insight
    const liabA = candidateA.liabilitiesMillions || 0;
    const liabB = candidateB.liabilitiesMillions || 0;
    if (liabA === 0 && liabB === 0) {
      list.push(
        "No financial liabilities are recorded for either candidate in current database disclosures."
      );
    } else if (liabA < liabB) {
      list.push(
        `${candidateA.name} reports lower personal debt obligations (${formatAssetCompact(liabA)} vs ${formatAssetCompact(liabB)} for ${candidateB.name}).`
      );
    } else if (liabB < liabA) {
      list.push(
        `${candidateB.name} reports lower personal debt obligations (${formatAssetCompact(liabB)} vs ${formatAssetCompact(liabA)} for ${candidateA.name}).`
      );
    } else {
      list.push(
        `Both candidates disclose comparable liabilities profiles (${formatAssetCompact(liabA)}).`
      );
    }

    // 4. Asset Holdings Insight
    const assetA = candidateA.netAssetsMillions || 0;
    const assetB = candidateB.netAssetsMillions || 0;
    if (assetA === 0 && assetB === 0) {
      list.push(
        "Declared asset valuations are awaiting Form-26 affidavit synchronization for both profiles."
      );
    } else if (assetA > assetB) {
      list.push(
        `${candidateA.name} declares a higher net asset portfolio (${formatAssetCompact(assetA)} vs ${formatAssetCompact(assetB)} for ${candidateB.name}).`
      );
    } else if (assetB > assetA) {
      list.push(
        `${candidateB.name} declares a higher net asset portfolio (${formatAssetCompact(assetB)} vs ${formatAssetCompact(assetA)} for ${candidateA.name}).`
      );
    } else {
      list.push(
        `Both candidates declare identical net asset totals (${formatAssetCompact(assetA)}).`
      );
    }

    // 5. Criminal Cases & Legal Background Insight
    if (candidateA.criminalCases === 0 && candidateB.criminalCases === 0) {
      list.push(
        `Both candidates currently show 0 pending criminal cases in database records.`
      );
    } else if (candidateA.criminalCases === 0) {
      list.push(
        `${candidateA.name} reports 0 criminal cases, whereas ${candidateB.name} lists ${candidateB.criminalCases} pending matter${candidateB.criminalCases > 1 ? "s" : ""}.`
      );
    } else if (candidateB.criminalCases === 0) {
      list.push(
        `${candidateB.name} reports 0 criminal cases, whereas ${candidateA.name} lists ${candidateA.criminalCases} pending matter${candidateA.criminalCases > 1 ? "s" : ""}.`
      );
    } else {
      list.push(
        `${candidateA.name} declares ${candidateA.criminalCases} pending matter(s), compared to ${candidateB.criminalCases} for ${candidateB.name}.`
      );
    }

    // 6. Parliamentary Activity / Cumulative Votes Insight
    const qA = candidateA.questionsAsked ?? 0;
    const qB = candidateB.questionsAsked ?? 0;
    if (qA !== qB) {
      const leader = qA > qB ? candidateA : candidateB;
      const other = leader === candidateA ? candidateB : candidateA;
      const leaderQ = leader === candidateA ? qA : qB;
      const otherQ = leader === candidateA ? qB : qA;
      list.push(
        `${leader.name} has demonstrated higher legislative Question Hour activity (${leaderQ} queries raised vs ${otherQ} for ${other.name}).`
      );
    } else {
      const votesA = (candidateA.electionHistory || []).reduce((s, h) => s + (h.votes || 0), 0);
      const votesB = (candidateB.electionHistory || []).reduce((s, h) => s + (h.votes || 0), 0);
      if (votesA > 0 || votesB > 0) {
        const leader = votesA >= votesB ? candidateA : candidateB;
        const other = leader === candidateA ? candidateB : candidateA;
        list.push(
          `${leader.name} recorded ${(leader === candidateA ? votesA : votesB).toLocaleString()} cumulative valid votes across verified contests vs ${(leader === candidateA ? votesB : votesA).toLocaleString()} for ${other.name}.`
        );
      } else {
        list.push(
          `Both candidates are tracked directly against verified PostgreSQL election disclosures.`
        );
      }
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
});
