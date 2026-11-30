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
    votes?: number;
    voteSharePct?: number;
    marginPct?: number;
    position?: number;
    party?: string;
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

export type SearchCategoryType =
  | "All"
  | "Candidate"
  | "Party"
  | "Constituency"
  | "State";

export type SearchFilterType =
  | SearchCategoryType
  | "Education"
  | "Profession";

export interface SearchFilterOptions {
  categories: SearchCategoryType[];
  states: string[];
  educations: string[];
  professions: string[];
}

export interface SearchSuggestionItem {
  id: string;
  text: string;
  subtext?: string;
  type: "Candidate" | "Party" | "Constituency" | "State" | "Education" | "Profession";
  candidateId?: string;
  entityId?: string;
  filterValue?: string;
  stateName?: string;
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

export const FILTER_OPTIONS: { id: SearchCategoryType; label: string }[] = [
  { id: "All", label: "All" },
  { id: "Candidate", label: "Candidate" },
  { id: "Party", label: "Party" },
  { id: "Constituency", label: "Constituency" },
  { id: "State", label: "State" },
];

export const FEATURES: FeatureItem[] = [
  {
    id: "ai-comparison",
    title: "AI Comparison",
    description:
      "Side-by-side synthesis of two or more candidates across net worth, pending cases, education, and voting attendance.",
    tag: "Multi-Entity Diff",
    iconName: "Sparkles",
    accent: "from-[#4C2FE5]/15 to-[#6D4EFF]/15 text-[#4C2FE5]",
  },
  {
    id: "smart-search",
    title: "Smart Search",
    description:
      "Natural-language query engine across candidate names, constituencies, party affiliations, and affidavit clauses.",
    tag: "Semantic Index",
    iconName: "Search",
    accent: "from-[#6D4EFF]/15 to-[#8B6CFF]/15 text-[#4C2FE5]",
  },
  {
    id: "affidavit-analysis",
    title: "Affidavit Analysis",
    description:
      "Structured extraction from dense scanned Form-26 PDFs into verified, citation-backed civic intelligence.",
    tag: "Document AI",
    iconName: "FileText",
    accent: "from-[#4C2FE5]/15 to-[#8B6CFF]/15 text-[#6D4EFF]",
  },
  {
    id: "criminal-record-insights",
    title: "Criminal Record Insights",
    description:
      "Clear categorization of pending charges, IPC sections, and case timelines without sensationalism or partisan spin.",
    tag: "Judicial Clarity",
    iconName: "ShieldAlert",
    accent: "from-[#EF4444]/15 to-[#6D4EFF]/10 text-[#EF4444]",
  },
  {
    id: "asset-visualization",
    title: "Asset Visualization",
    description:
      "Interactive breakdowns of movable, immovable, and liability declarations tracked across multiple election cycles.",
    tag: "Wealth Delta",
    iconName: "BarChart3",
    accent: "from-[#22C55E]/15 to-[#4C2FE5]/10 text-[#16A34A]",
  },
  {
    id: "election-history",
    title: "Election History",
    description:
      "Longitudinal record of past constituencies, party switches, vote share margins, and legislative participation.",
    tag: "Timeline View",
    iconName: "History",
    accent: "from-[#8B6CFF]/20 to-[#4C2FE5]/15 text-[#4C2FE5]",
  },
];
