export interface CandidateProfile {
  id: string;
  name: string;
  initials: string;
  party: string;
  partyShort: string;
  constituency: string;
  state: string;
  age: number;
  education: string;
  profession?: string;
  netAssetsMillions: number;
  liabilitiesMillions: number;
  criminalCases: number;
  seriousCases: number;
  attendanceRate: number;
  affidavitScore: number;
  assetGrowthPct: number;
  termsServed: number;
  accentGradient: string;
  aiSummary: string;
  keyHighlights: string[];
  assetHistory: { year: string; value: number }[];
  electionHistory: {
    year: string;
    constituency: string;
    result: "Won" | "Runner-up";
    voteShare: string;
  }[];
}

export interface Candidate extends CandidateProfile {
  profession: string;
  isTrending?: boolean;
  trendingReason?: string;
  photo?: string;

  // Comparison Engine Extended Metrics
  currentPosition?: string;
  electionsContested?: number;
  electionsWon?: number;
  winRate?: number;
  voteSharePct?: number;
  winningMargin?: string;
  firstElectionYear?: number;
  debatesParticipated?: number;
  privateMemberBills?: number;
  questionsAsked?: number;
  committeeMemberships?: number;
  parliamentaryScore?: number;
  annualIncomeMillions?: number;
  movablePropertyMillions?: number;
  immovablePropertyMillions?: number;
  loansMillions?: number;
  convictions?: number;
  pendingCasesCount?: number;
  politicalExperienceYears?: number;
  previousPublicOffices?: string;
}

export type SearchFilterType =
  | "All"
  | "Candidate"
  | "Party"
  | "Constituency"
  | "State"
  | "Education"
  | "Profession";

export interface SearchSuggestionItem {
  id: string;
  text: string;
  subtext?: string;
  type: "Candidate" | "Party" | "Constituency" | "State" | "Education" | "Profession";
  candidateId?: string;
}

export interface RecentSearchItem {
  id: string;
  query: string;
  candidateId?: string;
  candidateName?: string;
  party?: string;
  constituency?: string;
  timestamp: number;
}

export interface FeatureItem {
  id: string;
  title: string;
  description: string;
  tag: string;
  iconName:
    | "Sparkles"
    | "Search"
    | "FileText"
    | "ShieldAlert"
    | "BarChart3"
    | "History";
  accent: string;
}

export interface PlatformStat {
  id: string;
  label: string;
  value: number;
  suffix: string;
  sublabel: string;
}

export const FILTER_OPTIONS: { id: SearchFilterType; label: string }[] = [
  { id: "All", label: "All" },
  { id: "Candidate", label: "Candidate" },
  { id: "Party", label: "Party" },
  { id: "Constituency", label: "Constituency" },
  { id: "State", label: "State" },
  { id: "Education", label: "Education" },
  { id: "Profession", label: "Profession" },
];

export const FEATURES: FeatureItem[] = [
  {
    id: "ai-comparison",
    title: "AI Comparison",
    description:
      "Side-by-side synthesis of two or more candidates across net worth, pending cases, education, and voting attendance.",
    tag: "Multi-Entity Diff",
    iconName: "Sparkles",
    accent: "from-blue-600/20 to-sky-400/20 text-sky-300",
  },
  {
    id: "smart-search",
    title: "Smart Search",
    description:
      "Natural-language query engine across candidate names, constituencies, party affiliations, and affidavit clauses.",
    tag: "Semantic Index",
    iconName: "Search",
    accent: "from-blue-500/20 to-cyan-500/20 text-cyan-300",
  },
  {
    id: "affidavit-analysis",
    title: "Affidavit Analysis",
    description:
      "Structured extraction from dense scanned Form-26 PDFs into verified, citation-backed civic intelligence.",
    tag: "Document AI",
    iconName: "FileText",
    accent: "from-sky-500/20 to-blue-600/20 text-sky-300",
  },
  {
    id: "criminal-record-insights",
    title: "Criminal Record Insights",
    description:
      "Clear categorization of pending charges, IPC sections, and case timelines without sensationalism or partisan spin.",
    tag: "Judicial Clarity",
    iconName: "ShieldAlert",
    accent: "from-amber-500/20 to-rose-500/20 text-amber-300",
  },
  {
    id: "asset-visualization",
    title: "Asset Visualization",
    description:
      "Interactive breakdowns of movable, immovable, and liability declarations tracked across multiple election cycles.",
    tag: "Wealth Delta",
    iconName: "BarChart3",
    accent: "from-emerald-500/20 to-teal-500/20 text-emerald-300",
  },
  {
    id: "election-history",
    title: "Election History",
    description:
      "Longitudinal record of past constituencies, party switches, vote share margins, and legislative participation.",
    tag: "Timeline View",
    iconName: "History",
    accent: "from-sky-500/20 to-blue-700/20 text-sky-300",
  },
];
