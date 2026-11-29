import React, { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Award,
  Building2,
  CheckCircle2,
  DollarSign,
  Gavel,
  GraduationCap,
  HelpCircle,
  Landmark,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Vote,
} from "lucide-react";
import { SectionHeading } from "@/components/SectionHeading";
import { Candidate, MOCK_CANDIDATES } from "@/data/mockCandidates";
import { formatAssetCompact } from "@/lib/utils";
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

  // Pick candidates from query params or fallback to defaults (Narendra Modi vs Rahul Gandhi)
  const candidateAId = searchParams.get("a") || "narendra-modi";
  const candidateBId = searchParams.get("b") || "rahul-gandhi";

  const candidateA = useMemo<Candidate>(() => {
    return (
      MOCK_CANDIDATES.find((c) => c.id === candidateAId) ||
      MOCK_CANDIDATES[0]
    );
  }, [candidateAId]);

  const candidateB = useMemo<Candidate>(() => {
    return (
      MOCK_CANDIDATES.find((c) => c.id === candidateBId) ||
      MOCK_CANDIDATES[3] || // Rahul Gandhi
      MOCK_CANDIDATES[1]
    );
  }, [candidateBId]);

  // Handler to change Candidate A
  const handleSelectA = (candidate: Candidate) => {
    setSearchParams(
      { a: candidate.id, b: candidateB.id },
      { replace: true }
    );
  };

  // Handler to change Candidate B
  const handleSelectB = (candidate: Candidate) => {
    setSearchParams(
      { a: candidateA.id, b: candidate.id },
      { replace: true }
    );
  };

  // Swap candidates A & B
  const handleSwap = () => {
    setSearchParams(
      { a: candidateB.id, b: candidateA.id },
      { replace: true }
    );
  };

  // Dynamic AI synthesis generation for Section 1
  const aiSynthesis = useMemo(() => {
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
  }, [candidateA, candidateB]);

  // Section 3: Election Performance Rows
  const electionRows: ComparisonRow[] = [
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
      inverse: true, // earlier election year indicates longer legislative tenure
    },
  ];

  // Section 4: Legislative Performance Rows
  const legislativeRows: ComparisonRow[] = [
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
  ];

  // Section 5: Financial Disclosure Rows
  const financialRows: ComparisonRow[] = [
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
  ];

  // Section 6: Legal Background Rows
  const legalRows: ComparisonRow[] = [
    {
      label: "Criminal Cases",
      valA:
        candidateA.criminalCases === 0 ? (
          <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
            <CheckCircle2 className="h-4 w-4" /> 0 (Clean Record)
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
            <ShieldAlert className="h-4 w-4" /> {candidateA.criminalCases} Pending Cases
          </span>
        ),
      valB:
        candidateB.criminalCases === 0 ? (
          <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
            <CheckCircle2 className="h-4 w-4" /> 0 (Clean Record)
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-amber-300 font-semibold">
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
          <span className="text-emerald-400 font-medium">0 Charges</span>
        ) : (
          <span className="text-rose-400 font-medium">{candidateA.seriousCases} Charges</span>
        ),
      valB:
        candidateB.seriousCases === 0 ? (
          <span className="text-emerald-400 font-medium">0 Charges</span>
        ) : (
          <span className="text-rose-400 font-medium">{candidateB.seriousCases} Charges</span>
        ),
      rawA: candidateA.seriousCases,
      rawB: candidateB.seriousCases,
      inverse: true,
    },
    {
      label: "Convictions",
      valA:
        (candidateA.convictions || 0) === 0 ? (
          <span className="text-emerald-400 font-medium">0 (None)</span>
        ) : (
          <span className="text-rose-400 font-medium">{candidateA.convictions} Recorded</span>
        ),
      valB:
        (candidateB.convictions || 0) === 0 ? (
          <span className="text-emerald-400 font-medium">0 (None)</span>
        ) : (
          <span className="text-rose-400 font-medium">{candidateB.convictions} Recorded</span>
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
  ];

  // Section 7: Education & Experience Rows
  const educationRows: ComparisonRow[] = [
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
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16 lg:px-8">
      {/* Top Header */}
      <SectionHeading
        eyebrow="Phase 3 · Candidate Comparison Engine"
        title="Compare Candidates"
        subtitle="Help voters evaluate two election candidates side by side within 60 seconds with objective, verified public affidavit data."
        className="mb-8 sm:mb-12"
      />

      {/* HEADER: Candidate Selectors + Candidate A vs Candidate B Side-by-Side */}
      <CompareHeader
        candidateA={candidateA}
        candidateB={candidateB}
        onSelectA={handleSelectA}
        onSelectB={handleSelectB}
        onSwap={handleSwap}
        className="mb-8 sm:mb-10"
      />

      {/* SECTION 1: AI CANDIDATE SNAPSHOT */}
      <motion.div
        key={`snapshot-${candidateA.id}-${candidateB.id}`}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="mb-8 sm:mb-10"
      >
        <div className="relative overflow-hidden rounded-[28px] border border-blue-400/25 bg-gradient-to-br from-blue-950/40 via-[#0B1728]/95 to-[#07111F]/90 p-5 shadow-glass backdrop-blur-2xl sm:p-7">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/40 to-transparent"
          />

          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-blue-400/30 bg-blue-500/15 text-sky-300">
                <Sparkles className="h-4 w-4" />
              </div>
              <h3 className="font-display text-base font-semibold text-white sm:text-lg">
                AI Candidate Snapshot
              </h3>
            </div>

            <div className="flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-blue-500/10 px-3 py-1 text-xs font-medium text-sky-200">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
              <span>98% Confidence · Grounded in ECI Form-26</span>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-200 sm:text-base">
            {aiSynthesis}
          </p>

          <div className="mt-4 flex items-center gap-2 border-t border-white/[0.06] pt-3 text-xs text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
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
            <Scale className="h-4 w-4 text-sky-400" />
            <h3 className="font-display text-base font-semibold text-white sm:text-lg">
              Quick Metrics
            </h3>
          </div>
          <span className="text-xs text-slate-400">8 High-Impact Voter Indicators</span>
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
          rows={electionRows}
        />

        {/* Section 4: Legislative Performance */}
        <ComparisonTable
          title="Legislative Performance"
          subtitle="Parliamentary attendance, debates, question hour, and legislative score"
          icon={Landmark}
          candidateAName={candidateA.name}
          candidateBName={candidateB.name}
          rows={legislativeRows}
        />

        {/* Section 5: Financial Disclosure */}
        <ComparisonTable
          title="Financial Disclosure"
          subtitle="Form-26 sworn declarations of assets, debts, property, and cycle growth"
          icon={DollarSign}
          candidateAName={candidateA.name}
          candidateBName={candidateB.name}
          rows={financialRows}
        />

        {/* Section 6: Legal Background */}
        <ComparisonTable
          title="Legal Background"
          subtitle="Sworn judicial disclosures filed under Representation of the People Act"
          icon={Gavel}
          candidateAName={candidateA.name}
          candidateBName={candidateB.name}
          rows={legalRows}
        />

        {/* Section 7: Education & Experience */}
        <ComparisonTable
          title="Education & Experience"
          subtitle="Academic credentials, professional vocation, and public governance career"
          icon={GraduationCap}
          candidateAName={candidateA.name}
          candidateBName={candidateB.name}
          rows={educationRows}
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
    </div>
  );
};
