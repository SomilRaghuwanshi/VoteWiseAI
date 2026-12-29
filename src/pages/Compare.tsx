import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeftRight,
  Award,
  Bookmark,
  Building2,
  CheckCircle2,
  DollarSign,
  Download,
  FolderPlus,
  Gavel,
  GraduationCap,
  HelpCircle,
  Landmark,
  RefreshCw,
  Save,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Vote,
  X,
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { SectionHeading } from "@/components/SectionHeading";
import { SaveToWorkspaceModal } from "@/components/workspace/SaveToWorkspaceModal";
import { useAuth } from "@/context/AuthContext";
import { Candidate } from "@/types/candidate";
import { formatAssetCompact } from "@/lib/utils";
import { getApiErrorMessage } from "@/services/api";
import { candidateService } from "@/services/candidate.service";
import { CompareApiResponse, compareService } from "@/services/compare.service";
import {
  openPrintableReport,
  triggerFileDownload,
  workspaceService,
} from "@/services/workspace.service";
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
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();

  const paramA = searchParams.get("a") || searchParams.get("id1") || "";
  const paramB = searchParams.get("b") || searchParams.get("id2") || "";

  const [slotA, setSlotA] = useState<Candidate | null>(null);
  const [slotB, setSlotB] = useState<Candidate | null>(null);
  const [comparisonData, setComparisonData] = useState<CompareApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [savingComparison, setSavingComparison] = useState(false);
  const lastTrackedCompareRef = useRef<string>("");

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

      const pairKey = `${data.candidateA.id}__${data.candidateB.id}`;
      if (isAuthenticated && lastTrackedCompareRef.current !== pairKey) {
        lastTrackedCompareRef.current = pairKey;
        void workspaceService
          .recordRecentView({
            entityType: "COMPARISON",
            entityId: pairKey,
            title: `${data.candidateA.name} vs ${data.candidateB.name}`,
            subtitle: `${data.candidateA.partyShort} vs ${data.candidateB.partyShort}`,
          })
          .catch(() => {});
      }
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

  const handleSaveComparison = async () => {
    if (!candidateA || !candidateB) return;
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location } });
      return;
    }
    setSavingComparison(true);
    try {
      await workspaceService.createSavedComparison({
        candidateAId: candidateA.id,
        candidateBId: candidateB.id,
        candidateAName: candidateA.name,
        candidateBName: candidateB.name,
        title: `${candidateA.name} vs ${candidateB.name}`,
        description: `${candidateA.partyShort} (${candidateA.state}) compared with ${candidateB.partyShort} (${candidateB.state})`,
      });
      setActionNotice("Comparison saved to your workspace history.");
    } finally {
      setSavingComparison(false);
    }
  };

  const handleBookmarkComparison = async () => {
    if (!candidateA || !candidateB) return;
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location } });
      return;
    }
    await workspaceService.upsertBookmark({
      entityType: "COMPARISON",
      entityId: `${candidateA.id}__${candidateB.id}`,
      title: `${candidateA.name} vs ${candidateB.name}`,
      subtitle: `${candidateA.partyShort} vs ${candidateB.partyShort}`,
      category: "Comparison",
    });
    setActionNotice("Comparison bookmarked.");
  };

  const handleExportComparisonPdf = async () => {
    if (!candidateA || !candidateB) return;
    openPrintableReport(`${candidateA.name} vs ${candidateB.name} — Comparison`, [
      {
        heading: "Side-by-Side Overview",
        rows: [
          ["Candidate A", `${candidateA.name} (${candidateA.partyShort}, ${candidateA.state})`],
          ["Candidate B", `${candidateB.name} (${candidateB.partyShort}, ${candidateB.state})`],
          ["Net Assets", `${formatAssetCompact(candidateA.netAssetsMillions)} vs ${formatAssetCompact(candidateB.netAssetsMillions)}`],
          ["Criminal Cases", `${candidateA.criminalCases} vs ${candidateB.criminalCases}`],
          ["Attendance", `${candidateA.attendanceRate}% vs ${candidateB.attendanceRate}%`],
          ["Affidavit Score", `${candidateA.affidavitScore}/100 vs ${candidateB.affidavitScore}/100`],
        ],
      },
    ]);
    if (isAuthenticated) {
      await workspaceService
        .recordDownload({
          exportType: "COMPARISON_EXPORT",
          title: `${candidateA.name} vs ${candidateB.name}`,
          fileName: `${candidateA.name}-vs-${candidateB.name}.pdf`.toLowerCase().replace(/\s+/g, "-"),
          format: "pdf",
          entityId: `${candidateA.id}__${candidateB.id}`,
        })
        .catch(() => {});
      setActionNotice("Comparison report logged to Download History.");
    }
  };

  const handleExportComparisonCsv = async () => {
    if (!candidateA || !candidateB) return;
    const rows = [
      ["Metric", candidateA.name, candidateB.name].join(","),
      ["Party", candidateA.partyShort, candidateB.partyShort].join(","),
      ["State", candidateA.state, candidateB.state].join(","),
      ["NetAssetsM", candidateA.netAssetsMillions, candidateB.netAssetsMillions].join(","),
      ["CriminalCases", candidateA.criminalCases, candidateB.criminalCases].join(","),
      ["AffidavitScore", candidateA.affidavitScore, candidateB.affidavitScore].join(","),
    ].join("\n");
    const fileName = `${candidateA.name}-vs-${candidateB.name}.csv`.toLowerCase().replace(/\s+/g, "-");
    triggerFileDownload(rows, fileName, "text/csv;charset=utf-8");
    if (isAuthenticated) {
      await workspaceService
        .recordDownload({
          exportType: "CSV_EXPORT",
          title: `${candidateA.name} vs ${candidateB.name} CSV`,
          fileName,
          format: "csv",
          entityId: `${candidateA.id}__${candidateB.id}`,
        })
        .catch(() => {});
      setActionNotice("CSV exported to Download History.");
    }
  };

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

  // Build comparison table rows strictly from real database values, memoized to avoid re-renders
  const comparisonTables = useMemo(() => {
    if (!hasActiveComparison || !candidateA || !candidateB) return null;

    const contestedA = candidateA.electionsContested ?? candidateA.electionHistory?.length ?? 0;
    const contestedB = candidateB.electionsContested ?? candidateB.electionHistory?.length ?? 0;
    const wonA = candidateA.electionsWon ?? candidateA.termsServed ?? 0;
    const wonB = candidateB.electionsWon ?? candidateB.termsServed ?? 0;
    const winRateA = candidateA.winRate ?? 0;
    const winRateB = candidateB.winRate ?? 0;
    const voteShareA = candidateA.voteSharePct ?? 0;
    const voteShareB = candidateB.voteSharePct ?? 0;
    const qA = candidateA.questionsAsked ?? 0;
    const qB = candidateB.questionsAsked ?? 0;
    const debatesA = candidateA.debatesParticipated ?? 0;
    const debatesB = candidateB.debatesParticipated ?? 0;
    const billsA = candidateA.privateMemberBills ?? 0;
    const billsB = candidateB.privateMemberBills ?? 0;
    const commA = candidateA.committeeMemberships ?? 0;
    const commB = candidateB.committeeMemberships ?? 0;

    return {
      electionRows: [
        {
          label: "Elections Contested",
          valA: `${contestedA}`,
          valB: `${contestedB}`,
          rawA: contestedA,
          rawB: contestedB,
        },
        {
          label: "Elections Won",
          valA: `${wonA}`,
          valB: `${wonB}`,
          rawA: wonA,
          rawB: wonB,
        },
        {
          label: "Win Rate",
          valA: `${winRateA}%`,
          valB: `${winRateB}%`,
          rawA: winRateA,
          rawB: winRateB,
        },
        {
          label: "Constituency Vote Share",
          valA: voteShareA > 0 ? `${voteShareA}%` : "N/A",
          valB: voteShareB > 0 ? `${voteShareB}%` : "N/A",
          rawA: voteShareA,
          rawB: voteShareB,
        },
        {
          label: "Winning Margin",
          valA: candidateA.winningMargin || "Not Disclosed",
          valB: candidateB.winningMargin || "Not Disclosed",
          subA: candidateA.winningMargin ? "Recorded contest" : undefined,
          subB: candidateB.winningMargin ? "Recorded contest" : undefined,
        },
        {
          label: "First Election Year",
          valA: candidateA.firstElectionYear ? `${candidateA.firstElectionYear}` : "N/A",
          valB: candidateB.firstElectionYear ? `${candidateB.firstElectionYear}` : "N/A",
          rawA: candidateA.firstElectionYear,
          rawB: candidateB.firstElectionYear,
          inverse: true,
        },
      ] as ComparisonRow[],
      legislativeRows: [
        {
          label: "Attendance Rate",
          valA: candidateA.attendanceRate > 0 ? `${candidateA.attendanceRate}%` : "N/A",
          valB: candidateB.attendanceRate > 0 ? `${candidateB.attendanceRate}%` : "N/A",
          rawA: candidateA.attendanceRate,
          rawB: candidateB.attendanceRate,
        },
        {
          label: "Questions Asked",
          valA: `${qA}`,
          valB: `${qB}`,
          rawA: qA,
          rawB: qB,
          subA: "Question Hour archives",
          subB: "Question Hour archives",
        },
        {
          label: "Debates Participated",
          valA: `${debatesA}`,
          valB: `${debatesB}`,
          rawA: debatesA,
          rawB: debatesB,
        },
        {
          label: "Private Member Bills",
          valA: `${billsA}`,
          valB: `${billsB}`,
          rawA: billsA,
          rawB: billsB,
        },
        {
          label: "Committees Served",
          valA: `${commA}`,
          valB: `${commB}`,
          rawA: commA,
          rawB: commB,
        },
        {
          label: "Record Completeness Score",
          valA: `${candidateA.affidavitScore ?? 0} / 100`,
          valB: `${candidateB.affidavitScore ?? 0} / 100`,
          rawA: candidateA.affidavitScore ?? 0,
          rawB: candidateB.affidavitScore ?? 0,
        },
      ] as ComparisonRow[],
      financialRows: [
        {
          label: "Total Net Assets",
          valA: candidateA.netAssetsMillions > 0 ? formatAssetCompact(candidateA.netAssetsMillions) : "Not Disclosed",
          valB: candidateB.netAssetsMillions > 0 ? formatAssetCompact(candidateB.netAssetsMillions) : "Not Disclosed",
          rawA: candidateA.netAssetsMillions,
          rawB: candidateB.netAssetsMillions,
        },
        {
          label: "Asset Growth",
          valA: candidateA.netAssetsMillions > 0 ? `${candidateA.assetGrowthPct >= 0 ? "+" : ""}${candidateA.assetGrowthPct}%` : "N/A",
          valB: candidateB.netAssetsMillions > 0 ? `${candidateB.assetGrowthPct >= 0 ? "+" : ""}${candidateB.assetGrowthPct}%` : "N/A",
          rawA: candidateA.assetGrowthPct,
          rawB: candidateB.assetGrowthPct,
        },
        {
          label: "Total Liabilities",
          valA: candidateA.liabilitiesMillions > 0 ? formatAssetCompact(candidateA.liabilitiesMillions) : "Not Disclosed",
          valB: candidateB.liabilitiesMillions > 0 ? formatAssetCompact(candidateB.liabilitiesMillions) : "Not Disclosed",
          rawA: candidateA.liabilitiesMillions,
          rawB: candidateB.liabilitiesMillions,
          inverse: true,
        },
        {
          label: "Annual Income",
          valA: candidateA.annualIncomeMillions ? formatAssetCompact(candidateA.annualIncomeMillions) : "Not Disclosed",
          valB: candidateB.annualIncomeMillions ? formatAssetCompact(candidateB.annualIncomeMillions) : "Not Disclosed",
          rawA: candidateA.annualIncomeMillions ?? 0,
          rawB: candidateB.annualIncomeMillions ?? 0,
        },
        {
          label: "Movable Property",
          valA: candidateA.movablePropertyMillions ? formatAssetCompact(candidateA.movablePropertyMillions) : "Not Disclosed",
          valB: candidateB.movablePropertyMillions ? formatAssetCompact(candidateB.movablePropertyMillions) : "Not Disclosed",
          rawA: candidateA.movablePropertyMillions ?? 0,
          rawB: candidateB.movablePropertyMillions ?? 0,
        },
        {
          label: "Immovable Property",
          valA: candidateA.immovablePropertyMillions ? formatAssetCompact(candidateA.immovablePropertyMillions) : "Not Disclosed",
          valB: candidateB.immovablePropertyMillions ? formatAssetCompact(candidateB.immovablePropertyMillions) : "Not Disclosed",
          rawA: candidateA.immovablePropertyMillions ?? 0,
          rawB: candidateB.immovablePropertyMillions ?? 0,
        },
        {
          label: "Outstanding Loans",
          valA: candidateA.loansMillions ? formatAssetCompact(candidateA.loansMillions) : "Not Disclosed",
          valB: candidateB.loansMillions ? formatAssetCompact(candidateB.loansMillions) : "Not Disclosed",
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
          valA: `${candidateA.pendingCasesCount ?? candidateA.criminalCases ?? 0} In Progress`,
          valB: `${candidateB.pendingCasesCount ?? candidateB.criminalCases ?? 0} In Progress`,
          rawA: candidateA.pendingCasesCount ?? candidateA.criminalCases ?? 0,
          rawB: candidateB.pendingCasesCount ?? candidateB.criminalCases ?? 0,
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
          label: "Elections Won (Terms)",
          valA: `${wonA} Win${wonA === 1 ? "" : "s"}`,
          valB: `${wonB} Win${wonB === 1 ? "" : "s"}`,
          rawA: wonA,
          rawB: wonB,
        },
        {
          label: "Previous Public Offices",
          valA: candidateA.previousPublicOffices || candidateA.currentPosition || "Public Representative",
          valB: candidateB.previousPublicOffices || candidateB.currentPosition || "Public Representative",
          highlightAdvantage: false,
        },
      ] as ComparisonRow[],
    };
  }, [hasActiveComparison, candidateA, candidateB]);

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
        <div className="space-y-6">
          <div className="h-36 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80 p-6" />
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-32 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80 p-5"
              />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80 p-6" />
        </div>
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
          {/* Workspace & Export Action Strip */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D9D5FF] bg-white/90 px-4 py-3 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={savingComparison}
                onClick={() => void handleSaveComparison()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-3.5 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                <span>{savingComparison ? "Saving..." : "Save Comparison"}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleBookmarkComparison()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs font-semibold text-[#1A1745] hover:border-[#8B6CFF]"
              >
                <Bookmark className="h-3.5 w-3.5 text-[#4C2FE5]" />
                <span>Bookmark</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (!isAuthenticated) {
                    navigate("/login", { state: { from: location } });
                    return;
                  }
                  setSaveModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs font-semibold text-[#1A1745] hover:border-[#8B6CFF]"
              >
                <FolderPlus className="h-3.5 w-3.5 text-[#4C2FE5]" />
                <span>Save to Workspace</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleExportComparisonPdf()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9D5FF] bg-white px-3 py-2 text-xs font-semibold text-[#5F6388] hover:border-[#8B6CFF] hover:text-[#1A1745]"
              >
                <Download className="h-3.5 w-3.5 text-[#4C2FE5]" />
                <span>PDF</span>
              </button>
              <button
                type="button"
                onClick={() => void handleExportComparisonCsv()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9D5FF] bg-white px-3 py-2 text-xs font-semibold text-[#5F6388] hover:border-[#8B6CFF] hover:text-[#1A1745]"
              >
                <Download className="h-3.5 w-3.5 text-[#6D4EFF]" />
                <span>CSV</span>
              </button>
            </div>
          </div>

          {actionNotice && (
            <div className="mb-5 rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] px-4 py-2 text-xs font-semibold text-[#4C2FE5]">
              {actionNotice}
            </div>
          )}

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
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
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
            valA={candidateA.voteSharePct && candidateA.voteSharePct > 0 ? `${candidateA.voteSharePct}%` : "N/A"}
            valB={candidateB.voteSharePct && candidateB.voteSharePct > 0 ? `${candidateB.voteSharePct}%` : "N/A"}
            rawA={candidateA.voteSharePct ?? 0}
            rawB={candidateB.voteSharePct ?? 0}
            nameA={candidateA.name}
            nameB={candidateB.name}
          />

          <MetricCard
            label="Parliamentary Wins"
            icon={Award}
            valA={`${candidateA.electionsWon ?? candidateA.termsServed ?? 0} Wins`}
            valB={`${candidateB.electionsWon ?? candidateB.termsServed ?? 0} Wins`}
            rawA={candidateA.electionsWon ?? candidateA.termsServed ?? 0}
            rawB={candidateB.electionsWon ?? candidateB.termsServed ?? 0}
            nameA={candidateA.name}
            nameB={candidateB.name}
          />

          <MetricCard
            label="Sitting Attendance"
            icon={CheckCircle2}
            valA={candidateA.attendanceRate > 0 ? `${candidateA.attendanceRate}%` : "N/A"}
            valB={candidateB.attendanceRate > 0 ? `${candidateB.attendanceRate}%` : "N/A"}
            rawA={candidateA.attendanceRate}
            rawB={candidateB.attendanceRate}
            nameA={candidateA.name}
            nameB={candidateB.name}
          />

          <MetricCard
            label="Questions Asked"
            icon={HelpCircle}
            valA={candidateA.questionsAsked ?? 0}
            valB={candidateB.questionsAsked ?? 0}
            rawA={candidateA.questionsAsked ?? 0}
            rawB={candidateB.questionsAsked ?? 0}
            nameA={candidateA.name}
            nameB={candidateB.name}
          />

          <MetricCard
            label="Committee Memberships"
            icon={Building2}
            valA={candidateA.committeeMemberships ?? 0}
            valB={candidateB.committeeMemberships ?? 0}
            rawA={candidateA.committeeMemberships ?? 0}
            rawB={candidateB.committeeMemberships ?? 0}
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
        <AnalyticsChart
          key={`${candidateA.id}-${candidateB.id}`}
          candidateA={candidateA}
          candidateB={candidateB}
        />

        <SaveToWorkspaceModal
          isOpen={saveModalOpen}
          onClose={() => setSaveModalOpen(false)}
          itemType="COMPARISON"
          entityId={`${candidateA.id}__${candidateB.id}`}
          title={`${candidateA.name} vs ${candidateB.name}`}
          subtitle={`${candidateA.partyShort} (${candidateA.state}) vs ${candidateB.partyShort} (${candidateB.state})`}
          payload={{
            candidateAId: candidateA.id,
            candidateBId: candidateB.id,
          }}
          onSaved={(msg) => setActionNotice(msg)}
        />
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
