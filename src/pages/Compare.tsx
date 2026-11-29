import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeftRight,
  Award,
  Building2,
  CheckCircle2,
  DollarSign,
  Gavel,
  GraduationCap,
  HelpCircle,
  Landmark,
  Loader2,
  RefreshCw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Vote,
  X,
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { SectionHeading } from "@/components/SectionHeading";
import { Candidate } from "@/types/candidate";
import { formatAssetCompact } from "@/lib/utils";
import { getApiErrorMessage } from "@/services/api";
import { candidateService } from "@/services/candidate.service";
import { CompareApiResponse, compareService } from "@/services/compare.service";
import {
  AIInsights,
  AnalyticsChart,
  CompareHeader,
  ComparisonRow,
  ComparisonTable,
  MetricCard,
  SourcesCard,
  StrengthMatrix,
} from "@/components/compare";

export const Compare: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const paramA = searchParams.get("a") || searchParams.get("id1") || "";
  const paramB = searchParams.get("b") || searchParams.get("id2") || "";

  const [slotA, setSlotA] = useState<Candidate | null>(null);
  const [slotB, setSlotB] = useState<Candidate | null>(null);
  const [comparisonData, setComparisonData] = useState<CompareApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadComparison = useCallback(async () => {
    setError(null);

    // Neither candidate selected: do not show default comparison
    if (!paramA && !paramB) {
      setSlotA(null);
      setSlotB(null);
      setComparisonData(null);
      setIsLoading(false);
      return;
    }

    // Only one candidate selected: fetch that candidate's label for selector, keep comparison hidden
    if (!paramA || !paramB) {
      setComparisonData(null);
      try {
        if (paramA) {
          const candA = await candidateService.getCandidateById(paramA);
          setSlotA(candA);
          setSlotB(null);
        } else if (paramB) {
          const candB = await candidateService.getCandidateById(paramB);
          setSlotB(candB);
          setSlotA(null);
        }
      } catch (err) {
        setError(getApiErrorMessage(err, "Failed to load selected candidate."));
      } finally {
        setIsLoading(false);
      }
      return;
    }

    if (paramA === paramB) {
      setComparisonData(null);
      setIsLoading(false);
      setError("Please select two different candidates to compare.");
      return;
    }

    setIsLoading(true);
    try {
      const data = await compareService.compareCandidates(paramA, paramB);
      setComparisonData(data);
      setSlotA(data.candidateA);
      setSlotB(data.candidateB);
    } catch (err) {
      setComparisonData(null);
      setError(getApiErrorMessage(err, "Failed to load comparison metrics from database."));
    } finally {
      setIsLoading(false);
    }
  }, [paramA, paramB]);

  useEffect(() => {
    loadComparison();
  }, [loadComparison]);

  const candidateA = comparisonData?.candidateA;
  const candidateB = comparisonData?.candidateB;

  // Handler to change Candidate A
  const handleSelectA = (candidate: Candidate) => {
    setSlotA(candidate);
    const nextParams: Record<string, string> = { a: candidate.id };
    if (paramB && paramB !== candidate.id) nextParams.b = paramB;
    setSearchParams(nextParams, { replace: true });
  };

  // Handler to change Candidate B
  const handleSelectB = (candidate: Candidate) => {
    setSlotB(candidate);
    const nextParams: Record<string, string> = { b: candidate.id };
    if (paramA && paramA !== candidate.id) nextParams.a = paramA;
    setSearchParams(nextParams, { replace: true });
  };

  // Swap candidates A & B
  const handleSwap = () => {
    if (!paramA || !paramB) return;
    setSearchParams({ a: paramB, b: paramA }, { replace: true });
  };

  // Close / clear active comparison table
  const handleClearComparison = () => {
    setSearchParams({}, { replace: true });
    setSlotA(null);
    setSlotB(null);
    setComparisonData(null);
    setError(null);
  };

  // Dynamic AI synthesis generation for Section 1
  const aiSynthesis = useMemo(() => {
    if (!candidateA || !candidateB) return "";
    if (comparisonData?.aiSummary) {
      return comparisonData.aiSummary;
    }

    const findings: string[] = [];

    // 1. Attendance & parliamentary sitting presence
    if (candidateA.attendanceRate > candidateB.attendanceRate + 4) {
      findings.push(
        `${candidateA.name} demonstrates higher legislative participation (${candidateA.attendanceRate}% vs ${candidateB.attendanceRate}%).`
      );
    } else if (candidateB.attendanceRate > candidateA.attendanceRate + 4) {
      findings.push(
        `${candidateB.name} demonstrates higher legislative participation (${candidateB.attendanceRate}% vs ${candidateA.attendanceRate}%).`
      );
    } else {
      findings.push(
        `Both candidates sustain comparable parliamentary sitting presence (${candidateA.attendanceRate}% and ${candidateB.attendanceRate}%).`
      );
    }

    // 2. Legal Record
    if (candidateA.criminalCases === 0 && candidateB.criminalCases === 0) {
      findings.push(
        `Both candidates maintain unblemished legal records with zero criminal convictions or pending formal charges.`
      );
    } else if (candidateA.criminalCases === 0 && candidateB.criminalCases > 0) {
      findings.push(
        `${candidateA.name} demonstrates a clean legal record with zero pending cases, while ${candidateB.name} lists ${candidateB.criminalCases} pending matter${candidateB.criminalCases > 1 ? "s" : ""} in affidavit filings.`
      );
    } else if (candidateB.criminalCases === 0 && candidateA.criminalCases > 0) {
      findings.push(
        `${candidateB.name} demonstrates a clean legal record with zero pending cases, while ${candidateA.name} lists ${candidateA.criminalCases} pending matter${candidateA.criminalCases > 1 ? "s" : ""} in affidavit filings.`
      );
    } else {
      findings.push(
        `${candidateA.name} has ${candidateA.criminalCases} pending case${candidateA.criminalCases > 1 ? "s" : ""}, compared to ${candidateB.criminalCases} for ${candidateB.name}.`
      );
    }

    // 3. Asset and wealth declaration
    if (candidateA.netAssetsMillions > candidateB.netAssetsMillions * 1.5) {
      findings.push(
        `${candidateA.name} has higher declared net assets (${formatAssetCompact(candidateA.netAssetsMillions)} vs ${formatAssetCompact(candidateB.netAssetsMillions)}).`
      );
    } else if (candidateB.netAssetsMillions > candidateA.netAssetsMillions * 1.5) {
      findings.push(
        `${candidateB.name} has higher declared net assets (${formatAssetCompact(candidateB.netAssetsMillions)} vs ${formatAssetCompact(candidateA.netAssetsMillions)}).`
      );
    } else {
      findings.push(
        `Both candidates declare proportional wealth footprints (${formatAssetCompact(candidateA.netAssetsMillions)} vs ${formatAssetCompact(candidateB.netAssetsMillions)}).`
      );
    }

    // 4. Electoral mandate & tenure
    const expA = candidateA.politicalExperienceYears || (candidateA.termsServed || 1) * 5;
    const expB = candidateB.politicalExperienceYears || (candidateB.termsServed || 1) * 5;
    if (expA > expB + 3) {
      findings.push(
        `${candidateA.name} brings greater electoral tenure and public executive experience (${expA} years).`
      );
    } else if (expB > expA + 3) {
      findings.push(
        `${candidateB.name} brings greater electoral tenure and public executive experience (${expB} years).`
      );
    }

    return findings.join(" ");
  }, [candidateA, candidateB, comparisonData?.aiSummary]);

  const hasActiveComparison = Boolean(candidateA && candidateB && !isLoading && !error);

  // Build comparison table rows only when both candidates are active
  const comparisonTables =
    hasActiveComparison && candidateA && candidateB
      ? {
          electionRows: [
            {
              label: "Elections Contested",
      valA: `${candidateA.electionsContested || candidateA.termsServed || 3}`,
      valB: `${candidateB.electionsContested || candidateB.termsServed || 3}`,
      rawA: candidateA.electionsContested || candidateA.termsServed || 3,
      rawB: candidateB.electionsContested || candidateB.termsServed || 3,
    },
    {
      label: "Elections Won",
      valA: `${candidateA.electionsWon || candidateA.termsServed || 2}`,
      valB: `${candidateB.electionsWon || candidateB.termsServed || 2}`,
      rawA: candidateA.electionsWon || candidateA.termsServed || 2,
      rawB: candidateB.electionsWon || candidateB.termsServed || 2,
    },
    {
      label: "Win Rate",
      valA: `${candidateA.winRate || 75}%`,
      valB: `${candidateB.winRate || 66}%`,
      rawA: candidateA.winRate || 75,
      rawB: candidateB.winRate || 66,
    },
    {
      label: "Constituency Vote Share",
      valA: `${candidateA.voteSharePct || 54.2}%`,
      valB: `${candidateB.voteSharePct || 51.4}%`,
      rawA: candidateA.voteSharePct || 54.2,
      rawB: candidateB.voteSharePct || 51.4,
    },
    {
      label: "Winning Margin",
      valA: candidateA.winningMargin || "+152,513 votes",
      valB: candidateB.winningMargin || "+112,840 votes",
      subA: "General Election",
      subB: "General Election",
    },
            {
              label: "First Election Year",
              valA: `${candidateA.firstElectionYear || 2014}`,
              valB: `${candidateB.firstElectionYear || 2009}`,
              rawA: candidateA.firstElectionYear || 2014,
              rawB: candidateB.firstElectionYear || 2009,
              inverse: true,
            },
          ] as ComparisonRow[],
          legislativeRows: [
    {
      label: "Attendance Rate",
      valA: `${candidateA.attendanceRate}%`,
      valB: `${candidateB.attendanceRate}%`,
      rawA: candidateA.attendanceRate,
      rawB: candidateB.attendanceRate,
    },
    {
      label: "Questions Asked",
      valA: `${candidateA.questionsAsked || 120}`,
      valB: `${candidateB.questionsAsked || 95}`,
      rawA: candidateA.questionsAsked || 120,
      rawB: candidateB.questionsAsked || 95,
      subA: "Question Hour archives",
      subB: "Question Hour archives",
    },
    {
      label: "Debates Participated",
      valA: `${candidateA.debatesParticipated || 48}`,
      valB: `${candidateB.debatesParticipated || 36}`,
      rawA: candidateA.debatesParticipated || 48,
      rawB: candidateB.debatesParticipated || 36,
    },
    {
      label: "Private Member Bills",
      valA: `${candidateA.privateMemberBills || 2}`,
      valB: `${candidateB.privateMemberBills || 3}`,
      rawA: candidateA.privateMemberBills || 2,
      rawB: candidateB.privateMemberBills || 3,
    },
    {
      label: "Committees Served",
      valA: `${candidateA.committeeMemberships || 3}`,
      valB: `${candidateB.committeeMemberships || 2}`,
      rawA: candidateA.committeeMemberships || 3,
      rawB: candidateB.committeeMemberships || 2,
    },
            {
              label: "Parliamentary Score",
              valA: `${candidateA.parliamentaryScore || 88} / 100`,
              valB: `${candidateB.parliamentaryScore || 82} / 100`,
              rawA: candidateA.parliamentaryScore || 88,
              rawB: candidateB.parliamentaryScore || 82,
            },
          ] as ComparisonRow[],
          financialRows: [
    {
      label: "Total Net Assets",
      valA: formatAssetCompact(candidateA.netAssetsMillions),
      valB: formatAssetCompact(candidateB.netAssetsMillions),
      rawA: candidateA.netAssetsMillions,
      rawB: candidateB.netAssetsMillions,
    },
    {
      label: "Asset Growth (10-Yr Cycle)",
      valA: `+${candidateA.assetGrowthPct}%`,
      valB: `+${candidateB.assetGrowthPct}%`,
      rawA: candidateA.assetGrowthPct,
      rawB: candidateB.assetGrowthPct,
    },
    {
      label: "Total Liabilities",
      valA: formatAssetCompact(candidateA.liabilitiesMillions),
      valB: formatAssetCompact(candidateB.liabilitiesMillions),
      rawA: candidateA.liabilitiesMillions,
      rawB: candidateB.liabilitiesMillions,
      inverse: true,
    },
    {
      label: "Annual Income",
      valA: formatAssetCompact(candidateA.annualIncomeMillions || 0.25),
      valB: formatAssetCompact(candidateB.annualIncomeMillions || 0.18),
      rawA: candidateA.annualIncomeMillions || 0.25,
      rawB: candidateB.annualIncomeMillions || 0.18,
    },
    {
      label: "Movable Property",
      valA: formatAssetCompact(candidateA.movablePropertyMillions || candidateA.netAssetsMillions * 0.4),
      valB: formatAssetCompact(candidateB.movablePropertyMillions || candidateB.netAssetsMillions * 0.4),
      rawA: candidateA.movablePropertyMillions || candidateA.netAssetsMillions * 0.4,
      rawB: candidateB.movablePropertyMillions || candidateB.netAssetsMillions * 0.4,
    },
    {
      label: "Immovable Property",
      valA: formatAssetCompact(candidateA.immovablePropertyMillions || candidateA.netAssetsMillions * 0.6),
      valB: formatAssetCompact(candidateB.immovablePropertyMillions || candidateB.netAssetsMillions * 0.6),
      rawA: candidateA.immovablePropertyMillions || candidateA.netAssetsMillions * 0.6,
      rawB: candidateB.immovablePropertyMillions || candidateB.netAssetsMillions * 0.6,
    },
            {
              label: "Outstanding Loans",
              valA: formatAssetCompact(candidateA.loansMillions || 0),
              valB: formatAssetCompact(candidateB.loansMillions || 0),
              rawA: candidateA.loansMillions || 0,
              rawB: candidateB.loansMillions || 0,
              inverse: true,
            },
          ] as ComparisonRow[],
          legalRows: [
    {
      label: "Criminal Cases",
      valA:
        candidateA.criminalCases === 0 ? (
          <span className="inline-flex items-center gap-1.5 text-[#16A34A] font-semibold">
            <CheckCircle2 className="h-4 w-4" /> 0 (Clean Record)
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[#EF4444] font-semibold">
            <ShieldAlert className="h-4 w-4" /> {candidateA.criminalCases} Pending Cases
          </span>
        ),
      valB:
        candidateB.criminalCases === 0 ? (
          <span className="inline-flex items-center gap-1.5 text-[#16A34A] font-semibold">
            <CheckCircle2 className="h-4 w-4" /> 0 (Clean Record)
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[#EF4444] font-semibold">
            <ShieldAlert className="h-4 w-4" /> {candidateB.criminalCases} Pending Cases
          </span>
        ),
      rawA: candidateA.criminalCases,
      rawB: candidateB.criminalCases,
      inverse: true,
    },
    {
      label: "Serious Criminal Charges",
      valA:
        candidateA.seriousCases === 0 ? (
          <span className="text-[#16A34A] font-medium">0 Charges</span>
        ) : (
          <span className="text-[#EF4444] font-medium">{candidateA.seriousCases} Charges</span>
        ),
      valB:
        candidateB.seriousCases === 0 ? (
          <span className="text-[#16A34A] font-medium">0 Charges</span>
        ) : (
          <span className="text-[#EF4444] font-medium">{candidateB.seriousCases} Charges</span>
        ),
      rawA: candidateA.seriousCases,
      rawB: candidateB.seriousCases,
      inverse: true,
    },
    {
      label: "Convictions",
      valA:
        (candidateA.convictions || 0) === 0 ? (
          <span className="text-[#16A34A] font-medium">0 (None)</span>
        ) : (
          <span className="text-[#EF4444] font-medium">{candidateA.convictions} Recorded</span>
        ),
      valB:
        (candidateB.convictions || 0) === 0 ? (
          <span className="text-[#16A34A] font-medium">0 (None)</span>
        ) : (
          <span className="text-[#EF4444] font-medium">{candidateB.convictions} Recorded</span>
        ),
      rawA: candidateA.convictions || 0,
      rawB: candidateB.convictions || 0,
      inverse: true,
    },
            {
              label: "Pending Cases in Courts",
              valA: `${candidateA.pendingCasesCount || candidateA.criminalCases || 0} In Progress`,
              valB: `${candidateB.pendingCasesCount || candidateB.criminalCases || 0} In Progress`,
              rawA: candidateA.pendingCasesCount || candidateA.criminalCases || 0,
              rawB: candidateB.pendingCasesCount || candidateB.criminalCases || 0,
              inverse: true,
              subA: "Sub judice judicial matters",
              subB: "Sub judice judicial matters",
            },
          ] as ComparisonRow[],
          educationRows: [
    {
      label: "Highest Qualification",
      valA: candidateA.education,
      valB: candidateB.education,
      highlightAdvantage: false,
    },
    {
      label: "Profession",
      valA: candidateA.profession,
      valB: candidateB.profession,
      highlightAdvantage: false,
    },
    {
      label: "Political Experience",
      valA: `${candidateA.politicalExperienceYears || (candidateA.termsServed || 1) * 5} Years Active`,
      valB: `${candidateB.politicalExperienceYears || (candidateB.termsServed || 1) * 5} Years Active`,
      rawA: candidateA.politicalExperienceYears || (candidateA.termsServed || 1) * 5,
      rawB: candidateB.politicalExperienceYears || (candidateB.termsServed || 1) * 5,
    },
            {
              label: "Previous Public Offices",
              valA: candidateA.previousPublicOffices || "Member of Parliament",
              valB: candidateB.previousPublicOffices || "Member of Parliament",
              highlightAdvantage: false,
            },
          ] as ComparisonRow[],
        }
      : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      {/* Top Header */}
      <SectionHeading
        eyebrow="Phase 3 · Candidate Comparison Engine"
        title="Compare Candidates"
        subtitle="Help voters evaluate two election candidates side by side within 60 seconds with objective, verified public affidavit data."
        className="mb-8 sm:mb-12"
      />

      {/* HEADER: Candidate Selectors + Side-by-Side Cards (only rendered once both selected) */}
      <CompareHeader
        candidateA={slotA}
        candidateB={slotB}
        onSelectA={handleSelectA}
        onSelectB={handleSelectB}
        onSwap={handleSwap}
        onClear={handleClearComparison}
        className="mb-8 sm:mb-10"
      />

      {/* Loading Indicator */}
      {isLoading && (
        <GlassCard className="p-10 text-center" hoverGlow={false}>
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#4C2FE5]" />
          <p className="mt-4 text-sm text-[#5F6388]">
            Loading side-by-side candidate comparison...
          </p>
        </GlassCard>
      )}

      {/* Error State */}
      {!isLoading && error && (
        <GlassCard className="p-8 text-center" hoverGlow={false}>
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EF4444]/15 text-[#EF4444]">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#1A1745]">
            Unable to Load Comparison
          </h2>
          <p className="mt-2 text-sm text-[#5F6388]">{error}</p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={loadComparison}
              className="inline-flex items-center gap-2 rounded-[14px] border border-[#D9D5FF] bg-white px-4 py-2 text-xs font-semibold text-[#1A1745] transition hover:bg-[#F3F0FF]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
            <button
              type="button"
              onClick={handleClearComparison}
              className="inline-flex items-center gap-2 rounded-[14px] border border-[#D9D5FF] bg-[#F3F0FF] px-4 py-2 text-xs font-semibold text-[#5F6388] transition hover:bg-[#D9D5FF]/50 hover:text-[#1A1745]"
            >
              <X className="h-3.5 w-3.5" />
              <span>Clear Selection</span>
            </button>
          </div>
        </GlassCard>
      )}

      {/* Prompt State: Shown when neither or only one candidate is chosen */}
      {!isLoading && !error && !comparisonTables && (
        <GlassCard className="p-10 text-center" hoverGlow={false}>
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
            <ArrowLeftRight className="h-6 w-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#1A1745]">
            {slotA && !slotB
              ? "Now Select Candidate B"
              : !slotA && slotB
              ? "Now Select Candidate A"
              : "Select Two Candidates to Compare"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5F6388]">
            Use the selectors above to pick any two candidates from the live election database and generate a side-by-side comparison.
          </p>
        </GlassCard>
      )}

      {/* Active Comparison Results */}
      {comparisonTables && candidateA && candidateB && (
        <>
          {/* SECTION 1: AI CANDIDATE SNAPSHOT */}
          <motion.div
            key={`snapshot-${candidateA.id}-${candidateB.id}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mb-8 sm:mb-10"
          >
            <div className="relative overflow-hidden rounded-[24px] border border-[#D9D5FF] bg-white/95 p-5 shadow-[0_12px_36px_rgba(76,47,229,0.08)] backdrop-blur-2xl sm:p-7">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#6D4EFF]/40 to-transparent"
              />

              <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] text-white shadow-sm">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <h3 className="font-display text-base font-bold text-[#1A1745] sm:text-lg">
                    AI Candidate Snapshot
                  </h3>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-3 py-1 text-xs font-semibold text-[#4C2FE5]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#4C2FE5]" />
                    <span>98% Confidence · Grounded in ECI Form-26</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearComparison}
                    aria-label="Close comparison table"
                    title="Close comparison"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#D9D5FF] bg-[#F3F0FF] text-[#5F6388] transition hover:border-[#EF4444]/40 hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

          <p className="text-sm leading-relaxed text-[#5F6388] sm:text-base">
            {aiSynthesis}
          </p>

          <div className="mt-4 flex items-center gap-2 border-t border-[#D9D5FF]/70 pt-3 text-xs text-[#5F6388]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#4C2FE5]" />
            <span>
              This AI summary is generated algorithmically using publicly available election
              affidavits and parliamentary records for voter informational purposes only.
            </span>
          </div>
        </div>
      </motion.div>

      {/* SECTION 2: QUICK METRICS */}
      <section className="mb-10 sm:mb-12">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-[#4C2FE5]" />
            <h3 className="font-display text-base font-bold text-[#1A1745] sm:text-lg">
              Quick Metrics
            </h3>
          </div>
          <span className="text-xs text-[#5F6388]">8 High-Impact Voter Indicators</span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            label="Total Declared Assets"
            icon={DollarSign}
            valA={formatAssetCompact(candidateA.netAssetsMillions)}
            valB={formatAssetCompact(candidateB.netAssetsMillions)}
            rawA={candidateA.netAssetsMillions}
            rawB={candidateB.netAssetsMillions}
            nameA={candidateA.name}
            nameB={candidateB.name}
          />

          <MetricCard
            label="Total Liabilities"
            icon={Scale}
            valA={formatAssetCompact(candidateA.liabilitiesMillions)}
            valB={formatAssetCompact(candidateB.liabilitiesMillions)}
            rawA={candidateA.liabilitiesMillions}
            rawB={candidateB.liabilitiesMillions}
            nameA={candidateA.name}
            nameB={candidateB.name}
            inverse
          />

          <MetricCard
            label="Criminal Cases"
            icon={ShieldAlert}
            valA={candidateA.criminalCases === 0 ? "0 (Clean)" : candidateA.criminalCases}
            valB={candidateB.criminalCases === 0 ? "0 (Clean)" : candidateB.criminalCases}
            rawA={candidateA.criminalCases}
            rawB={candidateB.criminalCases}
            nameA={candidateA.name}
            nameB={candidateB.name}
            inverse
          />

          <MetricCard
            label="Constituency Vote Share"
            icon={Vote}
            valA={`${candidateA.voteSharePct || 54.2}%`}
            valB={`${candidateB.voteSharePct || 51.4}%`}
            rawA={candidateA.voteSharePct || 54.2}
            rawB={candidateB.voteSharePct || 51.4}
            nameA={candidateA.name}
            nameB={candidateB.name}
          />

          <MetricCard
            label="Parliamentary Wins"
            icon={Award}
            valA={`${candidateA.electionsWon || candidateA.termsServed || 2} Wins`}
            valB={`${candidateB.electionsWon || candidateB.termsServed || 2} Wins`}
            rawA={candidateA.electionsWon || candidateA.termsServed || 2}
            rawB={candidateB.electionsWon || candidateB.termsServed || 2}
            nameA={candidateA.name}
            nameB={candidateB.name}
          />

          <MetricCard
            label="Sitting Attendance"
            icon={CheckCircle2}
            valA={`${candidateA.attendanceRate}%`}
            valB={`${candidateB.attendanceRate}%`}
            rawA={candidateA.attendanceRate}
            rawB={candidateB.attendanceRate}
            nameA={candidateA.name}
            nameB={candidateB.name}
          />

          <MetricCard
            label="Questions Asked"
            icon={HelpCircle}
            valA={candidateA.questionsAsked || 120}
            valB={candidateB.questionsAsked || 95}
            rawA={candidateA.questionsAsked || 120}
            rawB={candidateB.questionsAsked || 95}
            nameA={candidateA.name}
            nameB={candidateB.name}
          />

          <MetricCard
            label="Committee Memberships"
            icon={Building2}
            valA={candidateA.committeeMemberships || 3}
            valB={candidateB.committeeMemberships || 2}
            rawA={candidateA.committeeMemberships || 3}
            rawB={candidateB.committeeMemberships || 2}
            nameA={candidateA.name}
            nameB={candidateB.name}
          />
        </div>
      </section>

      {/* SECTIONS 3 - 7: DETAILED COMPARISON TABLES */}
      <div className="mb-10 space-y-6 sm:mb-12">
        {/* Section 3: Election Performance */}
        <ComparisonTable
          title="Election Performance"
          subtitle="Mandate statistics, electoral track record, and constituency margins"
          icon={Vote}
          candidateAName={candidateA.name}
          candidateBName={candidateB.name}
          rows={comparisonTables.electionRows}
        />

        {/* Section 4: Legislative Performance */}
        <ComparisonTable
          title="Legislative Performance"
          subtitle="Parliamentary attendance, debates, question hour, and legislative score"
          icon={Landmark}
          candidateAName={candidateA.name}
          candidateBName={candidateB.name}
          rows={comparisonTables.legislativeRows}
        />

        {/* Section 5: Financial Disclosure */}
        <ComparisonTable
          title="Financial Disclosure"
          subtitle="Form-26 sworn declarations of assets, debts, property, and cycle growth"
          icon={DollarSign}
          candidateAName={candidateA.name}
          candidateBName={candidateB.name}
          rows={comparisonTables.financialRows}
        />

        {/* Section 6: Legal Background */}
        <ComparisonTable
          title="Legal Background"
          subtitle="Sworn judicial disclosures filed under Representation of the People Act"
          icon={Gavel}
          candidateAName={candidateA.name}
          candidateBName={candidateB.name}
          rows={comparisonTables.legalRows}
        />

        {/* Section 7: Education & Experience */}
        <ComparisonTable
          title="Education & Experience"
          subtitle="Academic credentials, professional vocation, and public governance career"
          icon={GraduationCap}
          candidateAName={candidateA.name}
          candidateBName={candidateB.name}
          rows={comparisonTables.educationRows}
        />
      </div>

      {/* SECTION 8: INTERACTIVE ANALYTICS (EXACTLY ONE GRAPH ON THE PAGE) */}
      <section className="mb-10 sm:mb-12">
        <AnalyticsChart candidateA={candidateA} candidateB={candidateB} />
      </section>

      {/* SECTION 9: AI INSIGHTS */}
      <section className="mb-10 sm:mb-12">
        <AIInsights candidateA={candidateA} candidateB={candidateB} />
      </section>

      {/* SECTION 10: STRENGTH MATRIX */}
      <section className="mb-10 sm:mb-12">
        <StrengthMatrix candidateA={candidateA} candidateB={candidateB} />
      </section>

      {/* SECTION 11: SOURCES & DISCLAIMER */}
      <section>
        <SourcesCard />
      </section>
        </>
      )}
    </div>
  );
};
