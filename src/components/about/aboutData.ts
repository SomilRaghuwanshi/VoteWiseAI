import type { LucideIcon } from "lucide-react";
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  BrainCircuit,
  CalendarClock,
  CheckCircle2,
  Cloud,
  Code2,
  Database,
  Eye,
  FileDown,
  FileSearch,
  Gauge,
  GitBranch,
  History,
  Layers,
  Lock,
  Map as MapIcon,
  Network,
  Scale,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  Workflow,
  BookmarkCheck,
} from "lucide-react";

export interface ArchitectureLayer {
  step: string;
  title: string;
  description: string;
  icon: LucideIcon;
  items: string[];
}

export interface CoreFeatureItem {
  title: string;
  description: string;
  icon: LucideIcon;
  tag: string;
}

export interface EngineeringPrinciple {
  step: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

export interface TechStackBadge {
  name: string;
  category: string;
  icon: LucideIcon;
}

export interface ImpactStatement {
  title: string;
  detail: string;
  icon: LucideIcon;
}

export interface RoadmapItem {
  phase: string;
  title: string;
  detail: string;
  icon: LucideIcon;
}

export const ARCHITECTURE_LAYERS: ArchitectureLayer[] = [
  {
    step: "01",
    title: "Frontend",
    description:
      "Component-driven interface built for fast client routing, responsive layouts, and interactive data exploration.",
    icon: Code2,
    items: ["React", "TypeScript", "Tailwind CSS", "Vite"],
  },
  {
    step: "02",
    title: "Backend",
    description:
      "Typed service-repository Express layer handling query optimization, caching, validation, and AI orchestration.",
    icon: Server,
    items: ["Node.js", "Express", "TypeScript", "REST APIs"],
  },
  {
    step: "03",
    title: "Database",
    description:
      "Normalized relational schema storing candidates, constituencies, parties, elections, and contest results.",
    icon: Database,
    items: ["PostgreSQL", "Prisma ORM"],
  },
  {
    step: "04",
    title: "Data Pipeline",
    description:
      "Structured ingestion pipeline transforming raw electoral records into deduplicated, indexed entities.",
    icon: Workflow,
    items: ["Election Dataset", "Normalization", "Validation", "Indexing"],
  },
  {
    step: "05",
    title: "Analytics",
    description:
      "Real-time SQL aggregations and visual breakdowns across vote shares, assets, and multi-cycle performance.",
    icon: BarChart3,
    items: ["Charts", "Comparisons", "Aggregation", "Trend Analysis"],
  },
  {
    step: "06",
    title: "Deployment",
    description:
      "Continuous deployment across edge-cached static hosting and managed Node/PostgreSQL cloud infrastructure.",
    icon: Cloud,
    items: ["Render", "Vercel", "GitHub"],
  },
];

export const CORE_FEATURES: CoreFeatureItem[] = [
  {
    title: "Candidate Intelligence",
    description:
      "Search and explore comprehensive candidate profiles including education, profession, criminal records, assets, liabilities, and electoral history.",
    icon: Users,
    tag: "Dossiers",
  },
  {
    title: "Interactive Comparison",
    description:
      "Compare candidates side-by-side using structured metrics and visual insights.",
    icon: ArrowLeftRight,
    tag: "Side-by-Side",
  },
  {
    title: "Election Analytics",
    description:
      "Analyze trends through dynamic dashboards, constituency statistics, and party-level visualizations.",
    icon: Activity,
    tag: "Telemetry",
  },
  {
    title: "Verified Public Data",
    description:
      "Every statistic displayed originates from publicly available election records.",
    icon: ShieldCheck,
    tag: "Source Grounded",
  },
  {
    title: "High Performance Search",
    description:
      "Fast filtering, pagination, and optimized database queries provide a responsive browsing experience.",
    icon: Search,
    tag: "Trigram Indexed",
  },
  {
    title: "AI Ready Architecture",
    description:
      "Designed with a modular AI layer capable of generating structured summaries and intelligent comparisons while keeping factual data separate from generated insights.",
    icon: BrainCircuit,
    tag: "Modular RAG",
  },
];

export const ENGINEERING_PRINCIPLES: EngineeringPrinciple[] = [
  {
    step: "01",
    title: "Transparency",
    description: "Only verified public records.",
    icon: Eye,
  },
  {
    step: "02",
    title: "Accuracy",
    description: "Database-driven analytics with structured validation.",
    icon: CheckCircle2,
  },
  {
    step: "03",
    title: "Performance",
    description: "Optimized APIs, indexing, caching and pagination.",
    icon: Gauge,
  },
  {
    step: "04",
    title: "Scalability",
    description: "Modular architecture built for future election datasets.",
    icon: Layers,
  },
  {
    step: "05",
    title: "Accessibility",
    description: "Designed for every voter.",
    icon: Users,
  },
  {
    step: "06",
    title: "Security",
    description: "Secure backend architecture with validated API requests.",
    icon: Lock,
  },
];

export const TECH_STACK_BADGES: TechStackBadge[] = [
  { name: "React", category: "UI", icon: Code2 },
  { name: "TypeScript", category: "Language", icon: FileSearch },
  { name: "Node.js", category: "Runtime", icon: Server },
  { name: "Express", category: "API", icon: Network },
  { name: "PostgreSQL", category: "Database", icon: Database },
  { name: "Prisma", category: "ORM", icon: Layers },
  { name: "Tailwind CSS", category: "Styling", icon: Sparkles },
  { name: "Vite", category: "Bundler", icon: Gauge },
  { name: "REST API", category: "Protocol", icon: Workflow },
  { name: "Render", category: "Backend Host", icon: Cloud },
  { name: "Vercel", category: "Frontend Edge", icon: Cloud },
  { name: "GitHub", category: "Source Control", icon: GitBranch },
];

export const IMPACT_STATEMENTS: ImpactStatement[] = [
  {
    title: "Democracy depends on informed voters.",
    detail:
      "Clear civic records give citizens a factual baseline before evaluating campaign promises.",
    icon: Scale,
  },
  {
    title: "Structured candidate comparisons reduce information overload.",
    detail:
      "Aligned side-by-side metrics turn scattered disclosures into quick, apples-to-apples decisions.",
    icon: ArrowLeftRight,
  },
  {
    title: "Verified election data improves transparency.",
    detail:
      "Direct grounding in public electoral filings keeps every profile auditable and non-partisan.",
    icon: ShieldCheck,
  },
  {
    title: "Interactive analytics make public information easier to understand.",
    detail:
      "Charts and multi-cycle breakdowns surface historical context that raw tables conceal.",
    icon: BarChart3,
  },
  {
    title: "Technology should simplify democracy—not complicate it.",
    detail:
      "Fast search, readable typography, and zero clutter keep civic research effortless for everyone.",
    icon: Sparkles,
  },
];

export const ROADMAP_ITEMS: RoadmapItem[] = [
  {
    phase: "Q1 · Intelligence",
    title: "AI Candidate Summaries",
    detail: "Automated, citation-backed synthesis across multi-cycle affidavit filings.",
    icon: Sparkles,
  },
  {
    phase: "Q1 · Modeling",
    title: "Election Trend Prediction",
    detail: "Historical vote-swing and turnout modeling grounded in verified constituency series.",
    icon: TrendingUp,
  },
  {
    phase: "Q2 · Geospatial",
    title: "Interactive India Election Map",
    detail: "Drill-down Parliamentary and Assembly constituency boundaries with live overlays.",
    icon: MapIcon,
  },
  {
    phase: "Q2 · Longitudinal",
    title: "Constituency Timeline",
    detail: "Chronological seat history tracking party shifts, margins, and voter turnout.",
    icon: CalendarClock,
  },
  {
    phase: "Q3 · Profiles",
    title: "Candidate Career History",
    detail: "Unified political trajectory across constituencies, offices held, and party switches.",
    icon: History,
  },
  {
    phase: "Q3 · Export",
    title: "PDF Report Export",
    detail: "One-click printable voter briefs and structured candidate comparison dossiers.",
    icon: FileDown,
  },
  {
    phase: "Q4 · Workspace",
    title: "Saved Comparisons",
    detail: "Shareable and bookmarkable candidate matchup links for researchers and voters.",
    icon: BookmarkCheck,
  },
  {
    phase: "Q4 · Analytics",
    title: "Advanced Election Analytics",
    detail: "Cross-state cohort queries, asset velocity metrics, and deeper legislative scorecards.",
    icon: BarChart3,
  },
];
