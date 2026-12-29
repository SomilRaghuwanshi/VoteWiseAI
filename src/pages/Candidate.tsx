import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FolderPlus,
  Globe,
  GraduationCap,
  MapPin,
  RefreshCw,
  RotateCcw,
  SearchX,
  ShieldAlert,
  User,
  X,
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { GradientButton } from "@/components/GradientButton";
import { SearchBar } from "@/components/SearchBar";
import { SectionHeading } from "@/components/SectionHeading";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CandidateAISummary } from "@/components/analytics/CandidateAISummary";
import { CandidateAnalyticsDashboard } from "@/components/analytics/CandidateAnalyticsDashboard";
import { CandidateNotesPanel } from "@/components/workspace/CandidateNotesPanel";
import { SaveToWorkspaceModal } from "@/components/workspace/SaveToWorkspaceModal";
import { useAuth } from "@/context/AuthContext";
import { getApiErrorMessage } from "@/services/api";
import { candidateService } from "@/services/candidate.service";
import {
  openPrintableReport,
  triggerFileDownload,
  workspaceService,
} from "@/services/workspace.service";
import {
  SearchEntityCandidate,
  SearchEntityConstituency,
  SearchEntityParty,
  SearchEntityState,
  searchService,
  UnifiedSearchResult,
} from "@/services/search.service";
import {
  CandidateProfile,
  SearchCategoryType,
  SearchFilterOptions,
  SearchFilterType,
} from "@/types/candidate";
import { formatAssetCompact } from "@/lib/utils";

function normalizeCategoryParam(raw: string | null): SearchCategoryType {
  const lower = (raw || "").trim().toLowerCase();
  if (lower === "candidate") return "Candidate";
  if (lower === "party") return "Party";
  if (lower === "constituency") return "Constituency";
  if (lower === "state") return "State";
  return "All";
}

/**
 * Candidate search & directory (/candidates, /search) and single candidate affidavit profile (/candidates/:id).
 */
export const Candidate: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [workspaceNotice, setWorkspaceNotice] = useState<string | null>(null);
  const lastTrackedSearchRef = useRef<string>("");
  const lastTrackedCandidateRef = useRef<string>("");

  const backSearch =
    (location.state as { backSearch?: string } | null)?.backSearch || "";
  const backToDirectoryHref = backSearch ? `/candidates${backSearch}` : "/candidates";

  // Filter & pagination state synced directly with URL query params so navigation preserves all filters
  const urlQuery = searchParams.get("query") || searchParams.get("q") || "";
  const urlCategory = normalizeCategoryParam(searchParams.get("category"));
  const urlState = searchParams.get("state") || "";
  const urlEducation = searchParams.get("education") || "";
  const urlProfession = searchParams.get("profession") || "";
  const urlParty = searchParams.get("party") || "";
  const urlConstituency = searchParams.get("constituency") || "";
  const rawPage = parseInt(searchParams.get("page") || "1", 10);
  const page = Number.isNaN(rawPage) || rawPage < 1 ? 1 : rawPage;

  // Separate controlled input text for instant typing + 300ms debounced backend sync
  const [inputQuery, setInputQuery] = useState<string>(urlQuery);

  const [filterOptions, setFilterOptions] = useState<SearchFilterOptions>({
    categories: ["All", "Candidate", "Party", "Constituency", "State"],
    states: [],
    educations: [],
    professions: [],
  });

  const [resultsList, setResultsList] = useState<UnifiedSearchResult[]>([]);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalResults, setTotalResults] = useState<number>(0);
  const [groupCounts, setGroupCounts] = useState<{
    candidates: number;
    parties: number;
    constituencies: number;
    states: number;
  }>({ candidates: 0, parties: 0, constituencies: 0, states: 0 });

  const [selected, setSelected] = useState<CandidateProfile | undefined>(undefined);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Sync local input box when navigating back/forward via browser history
  useEffect(() => {
    setInputQuery(urlQuery);
  }, [urlQuery]);

  // Helper to update URL search params (push history for discrete filter/drilldown/page actions)
  const updateSearchFilters = useCallback(
    (
      updates: Partial<{
        query: string;
        category: SearchCategoryType;
        state: string;
        education: string;
        profession: string;
        party: string;
        constituency: string;
        page: number;
      }>,
      resetPage = true,
      replaceHistory = false
    ) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete("q");

          const apply = (key: string, val: string | undefined) => {
            if (val !== undefined) {
              const trimmed = val.trim();
              if (trimmed) next.set(key, trimmed);
              else next.delete(key);
            }
          };

          apply("query", updates.query);
          if (updates.category !== undefined) {
            if (updates.category && updates.category !== "All") {
              next.set("category", updates.category);
            } else {
              next.delete("category");
            }
          }
          apply("state", updates.state);
          apply("education", updates.education);
          apply("profession", updates.profession);
          apply("party", updates.party);
          apply("constituency", updates.constituency);

          if (updates.page !== undefined) {
            if (updates.page > 1) next.set("page", String(updates.page));
            else next.delete("page");
          } else if (resetPage) {
            next.delete("page");
          }

          return next;
        },
        { replace: replaceHistory }
      );
    },
    [setSearchParams]
  );

  // Debounce text search input by 300ms before updating URL query parameter
  useEffect(() => {
    if (id) return;
    if (inputQuery.trim() === urlQuery.trim()) return;

    const timer = setTimeout(() => {
      updateSearchFilters({ query: inputQuery }, true, true);
    }, 300);

    return () => clearTimeout(timer);
  }, [id, inputQuery, urlQuery, updateSearchFilters]);

  // Fetch distinct State, Education, Profession options from backend once
  useEffect(() => {
    if (id) return;
    let isCurrent = true;
    searchService
      .getFilterOptions()
      .then((opts) => {
        if (isCurrent) setFilterOptions(opts);
      })
      .catch(() => {
        // Non-fatal; dropdowns retain empty arrays cleanly
      });

    return () => {
      isCurrent = false;
    };
  }, [id]);

  const fetchData = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading(true);
      setError(null);

      try {
        if (id) {
          const profile = await candidateService.getCandidateById(id, signal);
          if (!signal?.aborted) {
            setSelected(profile);
            if (isAuthenticated && lastTrackedCandidateRef.current !== profile.id) {
              lastTrackedCandidateRef.current = profile.id;
              void workspaceService
                .recordRecentView({
                  entityType: "CANDIDATE",
                  entityId: profile.id,
                  title: profile.name,
                  subtitle: `${profile.partyShort} · ${profile.constituency}, ${profile.state}`,
                  metadata: {
                    state: profile.state,
                    party: profile.partyShort,
                    constituency: profile.constituency,
                  },
                })
                .catch(() => {});
            }
          }
        } else {
          setSelected(undefined);
          const res = await searchService.search(
            {
              query: urlQuery,
              category: urlCategory,
              state: urlState,
              education: urlEducation,
              profession: urlProfession,
              party: urlParty,
              constituency: urlConstituency,
              page,
              limit: 12,
            },
            12,
            signal
          );
          if (signal?.aborted) return;
          setResultsList(res.results || []);
          setTotalPages(res.availablePages ?? res.totalPages ?? 0);
          setTotalResults(res.totalCount ?? res.total ?? 0);
          setGroupCounts({
            candidates: res.counts?.candidates ?? 0,
            parties: res.counts?.parties ?? 0,
            constituencies: res.counts?.constituencies ?? 0,
            states: res.counts?.states ?? 0,
          });

          const hasSearchInput = Boolean(
            urlQuery || urlState || urlEducation || urlProfession || urlParty || urlConstituency
          );
          const searchSig = JSON.stringify({
            urlQuery,
            urlCategory,
            urlState,
            urlEducation,
            urlProfession,
            urlParty,
            urlConstituency,
          });
          if (
            isAuthenticated &&
            hasSearchInput &&
            page === 1 &&
            lastTrackedSearchRef.current !== searchSig
          ) {
            lastTrackedSearchRef.current = searchSig;
            void workspaceService
              .recordSearchHistory({
                query: urlQuery,
                category: urlCategory,
                filters: {
                  state: urlState,
                  education: urlEducation,
                  profession: urlProfession,
                  party: urlParty,
                  constituency: urlConstituency,
                },
                resultsCount: res.totalCount ?? res.total ?? 0,
              })
              .catch(() => {});
          }
        }
      } catch (err) {
        if (signal?.aborted) return;
        setError(getApiErrorMessage(err, "Failed to load search results."));
        if (id) {
          setSelected(undefined);
        } else {
          setResultsList([]);
        }
      } finally {
        if (!signal?.aborted) setIsLoading(false);
      }
    },
    [
      id,
      isAuthenticated,
      urlQuery,
      urlCategory,
      urlState,
      urlEducation,
      urlProfession,
      urlParty,
      urlConstituency,
      page,
    ]
  );

  useEffect(() => {
    if (!isAuthenticated || !selected) {
      setIsBookmarked(false);
      return;
    }
    let active = true;
    workspaceService
      .listBookmarks({ entityType: "CANDIDATE", limit: 100 })
      .then((res) => {
        if (active) {
          setIsBookmarked(res.bookmarks.some((b) => b.entityId === selected.id));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAuthenticated, selected]);

  const handleToggleBookmark = async () => {
    if (!selected) return;
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location } });
      return;
    }
    if (isBookmarked) {
      await workspaceService.deleteBookmarkByEntity("CANDIDATE", selected.id);
      setIsBookmarked(false);
      setWorkspaceNotice("Removed from bookmarks.");
    } else {
      await workspaceService.upsertBookmark({
        entityType: "CANDIDATE",
        entityId: selected.id,
        title: selected.name,
        subtitle: `${selected.partyShort} · ${selected.constituency}, ${selected.state}`,
        category: selected.partyShort || "Candidate",
        metadata: { state: selected.state, party: selected.partyShort },
      });
      setIsBookmarked(true);
      setWorkspaceNotice("Saved to your bookmarks.");
    }
  };

  const handleExportCandidatePdf = async () => {
    if (!selected) return;
    openPrintableReport(`${selected.name} — Civic Affidavit Dossier`, [
      {
        heading: "Candidate Overview",
        rows: [
          ["Full Name", selected.name],
          ["Party", `${selected.party} (${selected.partyShort})`],
          ["Constituency", `${selected.constituency}, ${selected.state}`],
          ["Education", selected.education],
          ["Profession", selected.profession || "Public Representative"],
        ],
      },
      {
        heading: "Financial & Legal Disclosures",
        rows: [
          ["Net Assets", formatAssetCompact(selected.netAssetsMillions)],
          ["Liabilities", formatAssetCompact(selected.liabilitiesMillions)],
          ["Pending Criminal Cases", String(selected.criminalCases)],
          ["Attendance Rate", `${selected.attendanceRate}%`],
          ["Affidavit Score", `${selected.affidavitScore}/100`],
        ],
      },
      {
        heading: "Electoral History",
        rows: selected.electionHistory.map((e) => [
          `${e.year} · ${e.constituency}`,
          `${e.result} (${e.voteShare})`,
        ]),
      },
    ]);

    if (isAuthenticated) {
      await workspaceService
        .recordDownload({
          exportType: "PDF_REPORT",
          title: `${selected.name} Affidavit Dossier`,
          fileName: `${selected.name.toLowerCase().replace(/\s+/g, "-")}-dossier.pdf`,
          format: "pdf",
          entityId: selected.id,
          metadata: { state: selected.state, party: selected.partyShort },
        })
        .catch(() => {});
      setWorkspaceNotice("Report logged to your Download History.");
    }
  };

  const handleExportCandidateCsv = async () => {
    if (!selected) return;
    const csvRows = [
      ["Name", "Party", "Constituency", "State", "Education", "NetAssetsM", "CriminalCases", "AffidavitScore"].join(","),
      [
        `"${selected.name.replace(/"/g, '""')}"`,
        `"${selected.partyShort}"`,
        `"${selected.constituency.replace(/"/g, '""')}"`,
        `"${selected.state.replace(/"/g, '""')}"`,
        `"${selected.education.replace(/"/g, '""')}"`,
        selected.netAssetsMillions,
        selected.criminalCases,
        selected.affidavitScore,
      ].join(","),
    ].join("\n");
    const fileName = `${selected.name.toLowerCase().replace(/\s+/g, "-")}-profile.csv`;
    triggerFileDownload(csvRows, fileName, "text/csv;charset=utf-8");

    if (isAuthenticated) {
      await workspaceService
        .recordDownload({
          exportType: "CSV_EXPORT",
          title: `${selected.name} Profile CSV`,
          fileName,
          format: "csv",
          entityId: selected.id,
        })
        .catch(() => {});
      setWorkspaceNotice("CSV exported and saved to Download History.");
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    fetchData(controller.signal);
    return () => controller.abort();
  }, [fetchData]);

  const clearAllFilters = () => {
    setInputQuery("");
    setSearchParams({}, { replace: false });
  };

  const hasActiveFilters = Boolean(
    urlQuery ||
      urlCategory !== "All" ||
      urlState ||
      urlEducation ||
      urlProfession ||
      urlParty ||
      urlConstituency
  );

  // 1. Directory & Multi-Filter Search View (/candidates and /search)
  if (!id) {
    const stateItems = resultsList.filter(
      (r): r is SearchEntityState => r.type === "State"
    );
    const constituencyItems = resultsList.filter(
      (r): r is SearchEntityConstituency => r.type === "Constituency"
    );
    const partyItems = resultsList.filter(
      (r): r is SearchEntityParty => r.type === "Party"
    );
    const candidateItems = resultsList.filter(
      (r): r is SearchEntityCandidate => r.type === "Candidate"
    );
    const activeGroupTypes = [
      stateItems.length > 0,
      constituencyItems.length > 0,
      partyItems.length > 0,
      candidateItems.length > 0,
    ].filter(Boolean).length;
    const showGroupHeaders = activeGroupTypes > 1 || (urlCategory === "All" && Boolean(urlQuery));

    const renderStateCard = (item: SearchEntityState, idx: number) => (
      <motion.div
        key={`state-${item.id}`}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: idx * 0.03 }}
      >
        <GlassCard className="group flex h-full flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 sm:gap-4">
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
                  <Globe className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold text-[#1A1745] transition-colors group-hover:text-[#4C2FE5] sm:text-xl">
                    {item.name}
                  </h3>
                  <p className="text-xs text-[#5F6388]">
                    {item.code ? `Code: ${item.code}` : "Indian State / UT"}
                  </p>
                </div>
              </div>
              <Badge variant="default" className="shrink-0">State</Badge>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#D9D5FF]/70 pt-4 text-xs">
            <div className="flex flex-wrap gap-x-5 gap-y-1.5">
              <div>
                <span className="text-[#5F6388]">Candidates: </span>
                <span className="font-semibold text-[#1A1745]">
                  {(item.candidatesCount ?? 0).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-[#5F6388]">Constituencies: </span>
                <span className="font-semibold text-[#1A1745]">
                  {(item.constituenciesCount ?? 0).toLocaleString()}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setInputQuery("");
                updateSearchFilters(
                  {
                    category: "Candidate",
                    state: item.name,
                    party: "",
                    constituency: "",
                    query: "",
                  },
                  true
                );
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#4C2FE5] transition hover:text-[#3F27C9]"
            >
              View Candidates <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </GlassCard>
      </motion.div>
    );

    const renderConstituencyCard = (item: SearchEntityConstituency, idx: number) => {
      const stateLabel =
        typeof item.state === "string"
          ? item.state
          : item.state?.name || "India";

      return (
        <motion.div
          key={`const-${item.id}`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: idx * 0.03 }}
        >
          <GlassCard className="group flex h-full flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3 sm:gap-4">
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg font-bold text-[#1A1745] transition-colors group-hover:text-[#4C2FE5] sm:text-xl">
                      {item.name}
                    </h3>
                    <p className="text-xs text-[#5F6388]">
                      {stateLabel} · Level {item.level}
                    </p>
                  </div>
                </div>
                <Badge variant="default" className="shrink-0">Constituency</Badge>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#D9D5FF]/70 pt-4 text-xs">
              <div>
                <span className="text-[#5F6388]">Election Records: </span>
                <span className="font-semibold text-[#1A1745]">
                  {(item.resultsCount ?? 0).toLocaleString()}
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setInputQuery("");
                  updateSearchFilters(
                    {
                      category: "Candidate",
                      constituency: item.name,
                      state: stateLabel,
                      party: "",
                      query: "",
                    },
                    true
                  );
                }}
                className="inline-flex items-center gap-1 font-semibold text-[#4C2FE5] transition hover:text-[#3F27C9]"
              >
                View Candidates <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </GlassCard>
        </motion.div>
      );
    };

    const renderPartyCard = (item: SearchEntityParty, idx: number) => (
      <motion.div
        key={`party-${item.id}`}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, delay: idx * 0.03 }}
      >
        <GlassCard className="group flex h-full flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 sm:gap-4">
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] font-display text-xs font-bold text-white shadow-sm">
                  {item.abbreviation.slice(0, 4)}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold text-[#1A1745] transition-colors group-hover:text-[#4C2FE5] sm:text-xl">
                    {item.name || item.abbreviation}
                  </h3>
                  <p className="text-xs text-[#5F6388]">
                    Abbreviation: {item.abbreviation}
                  </p>
                </div>
              </div>
              <Badge variant="default" className="shrink-0">Party</Badge>
            </div>

            <div className="mt-4 flex flex-wrap gap-3 text-xs text-[#5F6388]">
              <span className="inline-flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-[#4C2FE5]" />
                {item.isNational ? "National Party" : "Registered Party"}
              </span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#D9D5FF]/70 pt-4 text-xs">
            <div className="flex flex-wrap gap-x-5 gap-y-1.5">
              <div>
                <span className="text-[#5F6388]">Candidates: </span>
                <span className="font-semibold text-[#1A1745]">
                  {(item.candidatesCount ?? 0).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-[#5F6388]">Contests: </span>
                <span className="font-semibold text-[#1A1745]">
                  {(item.contestsCount ?? 0).toLocaleString()}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setInputQuery("");
                updateSearchFilters(
                  {
                    category: "Candidate",
                    party: item.abbreviation,
                    constituency: "",
                    query: "",
                  },
                  true
                );
              }}
              className="inline-flex items-center gap-1 font-semibold text-[#4C2FE5] transition hover:text-[#3F27C9]"
            >
              View Candidates <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </GlassCard>
      </motion.div>
    );

    const renderCandidateCard = (candidate: SearchEntityCandidate, idx: number) => (
      <motion.div
        key={candidate.id}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: idx * 0.04 }}
      >
        <GlassCard className="group flex h-full flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 sm:gap-4">
              <div className="flex min-w-0 items-center gap-3.5">
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${candidate.accentGradient} font-display text-sm font-bold text-white shadow-sm`}
                >
                  {candidate.initials}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-lg font-bold text-[#1A1745] transition-colors group-hover:text-[#4C2FE5] sm:text-xl">
                    {candidate.name}
                  </h3>
                  <p className="text-xs text-[#5F6388]">{candidate.party}</p>
                </div>
              </div>
              <Badge variant="default" className="shrink-0">Score {candidate.affidavitScore}/100</Badge>
            </div>

            <div className="mt-4 flex flex-wrap gap-3 text-xs text-[#5F6388]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#4C2FE5]" />
                {candidate.constituency}, {candidate.state}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <GraduationCap className="h-3.5 w-3.5 text-[#6D4EFF]" />
                {candidate.education}
              </span>
            </div>

            <p className="mt-4 text-sm leading-relaxed text-[#5F6388]">
              {candidate.aiSummary}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#D9D5FF]/70 pt-4">
            <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs">
              <div>
                <span className="text-[#5F6388]">Net Assets: </span>
                <span className="font-semibold text-[#1A1745]">
                  {formatAssetCompact(candidate.netAssetsMillions)}
                </span>
              </div>
              <div>
                <span className="text-[#5F6388]">Cases: </span>
                <span
                  className={
                    candidate.criminalCases === 0
                      ? "font-semibold text-[#16A34A]"
                      : "font-semibold text-[#EF4444]"
                  }
                >
                  {candidate.criminalCases}
                </span>
              </div>
            </div>

            <Link
              to={`/candidates/${candidate.id}`}
              state={{ backSearch: location.search }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#4C2FE5] transition hover:text-[#3F27C9]"
            >
              Open Profile <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </GlassCard>
      </motion.div>
    );

    return (
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <SectionHeading
          eyebrow="Public Profiles"
          title="Explore Candidates"
          subtitle="Search candidates, parties, constituencies, and states. Filter dynamically by category, state, education, and profession."
          className="mb-10"
        />

        <SearchBar
          className="mb-10"
          showSuggestions={false}
          queryValue={inputQuery}
          onQueryChange={(val) => setInputQuery(val)}
          activeFilterValue={urlCategory as SearchFilterType}
          onFilterChange={(cat) =>
            updateSearchFilters({ category: normalizeCategoryParam(cat) }, true)
          }
          stateValue={urlState}
          onStateChange={(st) =>
            updateSearchFilters(
              {
                state: st,
                ...(st && urlCategory === "All" ? { category: "Candidate" } : {}),
              },
              true
            )
          }
          educationValue={urlEducation}
          onEducationChange={(edu) => updateSearchFilters({ education: edu }, true)}
          professionValue={urlProfession}
          onProfessionChange={(prof) => updateSearchFilters({ profession: prof }, true)}
          filterOptionsOverride={filterOptions}
          onResetAllFilters={clearAllFilters}
        />

        {/* Active filter bar & result totals */}
        {!isLoading && !error && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-xs text-[#5F6388]">
            <div className="flex flex-wrap items-center gap-2">
              <span>
                Found <strong className="text-[#1A1745]">{totalResults.toLocaleString()}</strong>{" "}
                matching result{totalResults === 1 ? "" : "s"}
              </span>
              {urlParty && (
                <button
                  type="button"
                  onClick={() => updateSearchFilters({ party: "" }, true)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-2.5 py-0.5 font-semibold text-[#4C2FE5] hover:bg-[#E8E2FF]"
                >
                  <span>Party: {urlParty}</span>
                  <X className="h-3 w-3" />
                </button>
              )}
              {urlConstituency && (
                <button
                  type="button"
                  onClick={() => updateSearchFilters({ constituency: "" }, true)}
                  className="inline-flex items-center gap-1 rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-2.5 py-0.5 font-semibold text-[#4C2FE5] hover:bg-[#E8E2FF]"
                >
                  <span>Constituency: {urlConstituency}</span>
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D9D5FF] bg-white px-3 py-1 font-semibold text-[#4C2FE5] transition hover:bg-[#F3F0FF]"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset All Filters</span>
              </button>
            )}
          </div>
        )}

        {error && (
          <GlassCard className="mb-8 border-[#EF4444]/30 bg-[#EF4444]/5 p-6 text-center" hoverGlow={false}>
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#EF4444]/15 text-[#EF4444]">
              <AlertCircle className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-[#EF4444]">{error}</p>
            <button
              type="button"
              onClick={() => fetchData()}
              className="mt-4 inline-flex items-center gap-2 rounded-[14px] border border-[#D9D5FF] bg-white px-4 py-2 text-xs font-semibold text-[#1A1745] transition hover:bg-[#F3F0FF]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </GlassCard>
        )}

        {isLoading && (
          <div className="grid gap-6 md:grid-cols-2">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="h-56 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80 p-6"
              />
            ))}
          </div>
        )}

        {!isLoading && !error && resultsList.length === 0 && (
          <GlassCard className="p-10 text-center" hoverGlow={false}>
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
              <SearchX className="h-6 w-6" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#1A1745]">
              No matching results found
            </h3>
            <p className="mt-2 text-sm text-[#5F6388]">
              Try adjusting your search keywords, changing the category tab, or clearing active filters.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="mt-5 inline-flex items-center gap-1.5 rounded-[14px] border border-[#D9D5FF] bg-[#F3F0FF] px-4 py-2 text-xs font-semibold text-[#4C2FE5] transition hover:bg-[#E8E2FF]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear All Filters</span>
              </button>
            )}
          </GlassCard>
        )}

        {!isLoading && !error && resultsList.length > 0 && (
          <>
            <div className="space-y-8">
              {stateItems.length > 0 && (
                <div className="space-y-4">
                  {showGroupHeaders && (
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5F6388]">
                      <Globe className="h-4 w-4 text-[#4C2FE5]" />
                      <span>States ({groupCounts.states || stateItems.length})</span>
                    </div>
                  )}
                  <div className="grid gap-6 md:grid-cols-2">
                    {stateItems.map(renderStateCard)}
                  </div>
                </div>
              )}

              {constituencyItems.length > 0 && (
                <div className="space-y-4">
                  {showGroupHeaders && (
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5F6388]">
                      <MapPin className="h-4 w-4 text-[#4C2FE5]" />
                      <span>
                        Constituencies ({(groupCounts.constituencies || constituencyItems.length).toLocaleString()})
                      </span>
                    </div>
                  )}
                  <div className="grid gap-6 md:grid-cols-2">
                    {constituencyItems.map(renderConstituencyCard)}
                  </div>
                </div>
              )}

              {partyItems.length > 0 && (
                <div className="space-y-4">
                  {showGroupHeaders && (
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5F6388]">
                      <Building2 className="h-4 w-4 text-[#4C2FE5]" />
                      <span>
                        Parties ({(groupCounts.parties || partyItems.length).toLocaleString()})
                      </span>
                    </div>
                  )}
                  <div className="grid gap-6 md:grid-cols-2">
                    {partyItems.map(renderPartyCard)}
                  </div>
                </div>
              )}

              {candidateItems.length > 0 && (
                <div className="space-y-4">
                  {showGroupHeaders && (
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5F6388]">
                      <User className="h-4 w-4 text-[#4C2FE5]" />
                      <span>
                        Candidates ({(groupCounts.candidates || candidateItems.length).toLocaleString()})
                      </span>
                    </div>
                  )}
                  <div className="grid gap-6 md:grid-cols-2">
                    {candidateItems.map(renderCandidateCard)}
                  </div>
                </div>
              )}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#D9D5FF] pt-6 text-xs text-[#5F6388]">
                <span>
                  Showing page <strong className="text-[#1A1745]">{page}</strong> of{" "}
                  <strong className="text-[#1A1745]">{totalPages.toLocaleString()}</strong> (
                  {totalResults.toLocaleString()} total results)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() =>
                      updateSearchFilters({ page: Math.max(1, page - 1) }, false)
                    }
                    className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-1 rounded-[14px] border border-[#D9D5FF] bg-white px-3.5 py-2 font-medium text-[#1A1745] transition hover:bg-[#F3F0FF] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() =>
                      updateSearchFilters({ page: Math.min(totalPages, page + 1) }, false)
                    }
                    className="inline-flex min-h-[40px] sm:min-h-0 items-center gap-1 rounded-[14px] border border-[#D9D5FF] bg-white px-3.5 py-2 font-medium text-[#1A1745] transition hover:bg-[#F3F0FF] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  // 2. Loading State for Candidate Profile (/candidates/:id)
  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="h-5 w-32 animate-pulse rounded-lg bg-[#F3F0FF]" />
        <div className="h-52 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80 p-8" />
        <div className="h-10 w-80 animate-pulse rounded-xl bg-[#F3F0FF]" />
        <div className="h-80 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80 p-8" />
      </div>
    );
  }

  // 3. Error / Not Found State for Candidate Profile
  if (error || !selected) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Link
          to={backToDirectoryHref}
          className="mb-8 inline-flex items-center gap-2 text-sm text-[#5F6388] transition hover:text-[#4C2FE5]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>All Candidates</span>
        </Link>

        <GlassCard className="p-8 text-center" hoverGlow={false}>
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EF4444]/15 text-[#EF4444]">
            <AlertCircle className="h-6 w-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#1A1745]">
            Candidate Profile Unavailable
          </h2>
          <p className="mt-2 text-sm text-[#5F6388]">
            {error || `No dossier found for candidate "${id}".`}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => fetchData()}
              className="inline-flex items-center gap-2 rounded-[14px] border border-[#D9D5FF] bg-white px-4 py-2 text-xs font-semibold text-[#1A1745] transition hover:bg-[#F3F0FF]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
            <GradientButton to={backToDirectoryHref} size="sm" variant="primary">
              Browse Directory
            </GradientButton>
          </div>
        </GlassCard>
      </div>
    );
  }

  // 4. Detailed Candidate Dossier View
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <Link
        to={backToDirectoryHref}
        className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-[#5F6388] transition hover:text-[#4C2FE5]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>All Candidates</span>
      </Link>

      <GlassCard className="mb-8 rounded-[24px] p-6 sm:p-8" hoverGlow={false}>
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex min-w-0 items-center gap-4">
            <div
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${selected.accentGradient} font-display text-xl font-bold text-white shadow-[0_10px_24px_rgba(76,47,229,0.22)]`}
            >
              {selected.initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-display text-2xl font-extrabold text-[#1A1745] sm:text-3xl">
                  {selected.name}
                </h1>
                <Badge variant="default">{selected.partyShort}</Badge>
              </div>
              <p className="mt-1 text-sm text-[#5F6388]">
                {selected.party} · {selected.constituency}, {selected.state}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleToggleBookmark()}
              className={`inline-flex items-center gap-1.5 rounded-[14px] border px-3.5 py-2 text-xs font-semibold transition ${
                isBookmarked
                  ? "border-[#4C2FE5] bg-[#F3F0FF] text-[#4C2FE5]"
                  : "border-[#D9D5FF] bg-white text-[#5F6388] hover:border-[#8B6CFF] hover:text-[#1A1745]"
              }`}
            >
              <Bookmark className="h-3.5 w-3.5" />
              <span>{isBookmarked ? "Bookmarked" : "Bookmark"}</span>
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
              className="inline-flex items-center gap-1.5 rounded-[14px] border border-[#D9D5FF] bg-white px-3.5 py-2 text-xs font-semibold text-[#5F6388] transition hover:border-[#8B6CFF] hover:bg-[#F3F0FF] hover:text-[#1A1745]"
            >
              <FolderPlus className="h-3.5 w-3.5 text-[#4C2FE5]" />
              <span>Save to Workspace</span>
            </button>

            <button
              type="button"
              onClick={() => void handleExportCandidatePdf()}
              className="inline-flex items-center gap-1.5 rounded-[14px] border border-[#D9D5FF] bg-white px-3.5 py-2 text-xs font-semibold text-[#5F6388] transition hover:border-[#8B6CFF] hover:bg-[#F3F0FF] hover:text-[#1A1745]"
            >
              <Download className="h-3.5 w-3.5 text-[#4C2FE5]" />
              <span>PDF</span>
            </button>

            <button
              type="button"
              onClick={() => void handleExportCandidateCsv()}
              className="inline-flex items-center gap-1.5 rounded-[14px] border border-[#D9D5FF] bg-white px-3.5 py-2 text-xs font-semibold text-[#5F6388] transition hover:border-[#8B6CFF] hover:bg-[#F3F0FF] hover:text-[#1A1745]"
            >
              <Download className="h-3.5 w-3.5 text-[#6D4EFF]" />
              <span>CSV</span>
            </button>

            <GradientButton to={`/compare?a=${selected.id}`} size="md" variant="primary">
              Compare with Peer
            </GradientButton>
          </div>
        </div>

        {workspaceNotice && (
          <div className="mt-4 rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] px-3.5 py-2 text-xs font-medium text-[#4C2FE5]">
            {workspaceNotice}
          </div>
        )}

        {/* Key Snapshot Tiles */}
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-2xl border border-[#D9D5FF] bg-[#FAFAFF] p-4">
            <span className="text-xs text-[#5F6388]">Net Assets</span>
            <div className="mt-1 font-display text-xl font-bold text-[#1A1745]">
              {formatAssetCompact(selected.netAssetsMillions)}
            </div>
          </div>
          <div className="rounded-2xl border border-[#D9D5FF] bg-[#FAFAFF] p-4">
            <span className="text-xs text-[#5F6388]">Pending Cases</span>
            <div className="mt-1 flex items-center gap-1.5 font-display text-xl font-bold">
              {selected.criminalCases === 0 ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-[#22C55E]" />
                  <span className="text-[#16A34A]">0</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="h-4 w-4 text-[#EF4444]" />
                  <span className="text-[#EF4444]">
                    {selected.criminalCases}
                  </span>
                </>
              )}
            </div>
          </div>
          <div className="rounded-2xl border border-[#D9D5FF] bg-[#FAFAFF] p-4">
            <span className="text-xs text-[#5F6388]">Attendance</span>
            <div className="mt-1 font-display text-xl font-bold text-[#4C2FE5]">
              {selected.attendanceRate}%
            </div>
          </div>
          <div className="rounded-2xl border border-[#D9D5FF] bg-[#FAFAFF] p-4">
            <span className="text-xs text-[#5F6388]">Affidavit Score</span>
            <div className="mt-1 font-display text-xl font-bold text-[#6D4EFF]">
              {selected.affidavitScore}/100
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Interactive shadcn Tabs */}
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="no-scrollbar w-full justify-start overflow-x-auto sm:w-auto sm:overflow-visible">
          <TabsTrigger value="overview">AI Overview</TabsTrigger>
          <TabsTrigger value="assets">Interactive Analytics</TabsTrigger>
          <TabsTrigger value="history">Election History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <CandidateAISummary candidate={selected} />
        </TabsContent>

        <TabsContent value="assets">
          <CandidateAnalyticsDashboard key={selected.id} candidate={selected} />
        </TabsContent>

        <TabsContent value="history">
          <GlassCard hoverGlow={false}>
            <h3 className="mb-5 font-display text-lg font-bold text-[#1A1745]">
              Past Electoral Contests
            </h3>
            {selected.electionHistory.length === 0 ? (
              <p className="text-sm text-[#5F6388]">
                No historical election contests recorded for this candidate.
              </p>
            ) : (
              <div className="space-y-3">
                {selected.electionHistory.map((entry, idx) => (
                  <div
                    key={`${entry.year}-${entry.constituency}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D9D5FF]/80 bg-[#FAFAFF] p-4"
                  >
                    <div>
                      <div className="font-display text-base font-semibold text-[#1A1745]">
                        {entry.year} · {entry.constituency}
                      </div>
                      <div className="text-xs text-[#5F6388]">
                        Vote Share: {entry.voteShare}
                      </div>
                    </div>
                    <Badge
                      variant={entry.result === "Won" ? "emerald" : "outline"}
                    >
                      {entry.result}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>
        </TabsContent>
      </Tabs>

      <CandidateNotesPanel candidateId={selected.id} candidateName={selected.name} />

      <SaveToWorkspaceModal
        isOpen={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        itemType="CANDIDATE"
        entityId={selected.id}
        title={selected.name}
        subtitle={`${selected.partyShort} · ${selected.constituency}, ${selected.state}`}
        payload={{
          partyShort: selected.partyShort,
          constituency: selected.constituency,
          state: selected.state,
          affidavitScore: selected.affidavitScore,
        }}
        onSaved={(msg) => setWorkspaceNotice(msg)}
      />
    </div>
  );
};
