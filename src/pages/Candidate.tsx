import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Users,
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { GradientButton } from "@/components/GradientButton";
import { SearchBar } from "@/components/SearchBar";
import { SectionHeading } from "@/components/SectionHeading";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CandidateAISummary } from "@/components/analytics/CandidateAISummary";
import { CandidateAnalyticsDashboard } from "@/components/analytics/CandidateAnalyticsDashboard";
import { getApiErrorMessage } from "@/services/api";
import { candidateService } from "@/services/candidate.service";
import { CandidateProfile } from "@/types/candidate";
import { formatAssetCompact } from "@/lib/utils";

/**
 * Candidate directory (/candidates) and single candidate affidavit profile (/candidates/:id).
 */
export const Candidate: React.FC = () => {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();

  const [candidatesList, setCandidatesList] = useState<CandidateProfile[]>([]);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCandidates, setTotalCandidates] = useState<number>(0);

  const [selected, setSelected] = useState<CandidateProfile | undefined>(undefined);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      if (id) {
        const profile = await candidateService.getCandidateById(id);
        setSelected(profile);
      } else {
        setSelected(undefined);
        const res = await candidateService.getCandidates({ page, limit: 12 });
        setCandidatesList(res.candidates);
        setTotalPages(Math.max(1, res.totalPages));
        setTotalCandidates(res.total);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load candidate data."));
      if (id) {
        setSelected(undefined);
      } else {
        setCandidatesList([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [id, page]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // 1. Directory View (/candidates)
  if (!id) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <SectionHeading
          eyebrow="Public Profiles"
          title="Explore Candidates"
          subtitle="Browse structured affidavit dossiers across constituencies. Select any profile to inspect financial history and judicial filings."
          className="mb-10"
        />

        <SearchBar
          className="mb-14"
          showSuggestions={false}
          onSelectCandidate={(candidateId) =>
            navigate(`/candidates/${candidateId}`)
          }
        />

        {error && (
          <GlassCard className="mb-8 border-[#EF4444]/30 bg-[#EF4444]/5 p-6 text-center" hoverGlow={false}>
            <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[#EF4444]/15 text-[#EF4444]">
              <AlertCircle className="h-5 w-5" />
            </div>
            <p className="text-sm font-medium text-[#EF4444]">{error}</p>
            <button
              type="button"
              onClick={fetchData}
              className="mt-4 inline-flex items-center gap-2 rounded-[14px] border border-[#D9D5FF] bg-white px-4 py-2 text-xs font-semibold text-[#1A1745] transition hover:bg-[#F3F0FF]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
          </GlassCard>
        )}

        {isLoading && (
          <div className="grid gap-6 md:grid-cols-2">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-56 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80 p-6"
              />
            ))}
          </div>
        )}

        {!isLoading && !error && candidatesList.length === 0 && (
          <GlassCard className="p-10 text-center" hoverGlow={false}>
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="font-display text-lg font-bold text-[#1A1745]">
              No Candidates Found
            </h3>
            <p className="mt-2 text-sm text-[#5F6388]">
              No candidate records were returned by the database. Ensure the TCPD dataset has been imported.
            </p>
          </GlassCard>
        )}

        {!isLoading && !error && candidatesList.length > 0 && (
          <>
            <div className="grid gap-6 md:grid-cols-2">
              {candidatesList.map((candidate, idx) => (
                <motion.div
                  key={candidate.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: idx * 0.04 }}
                >
                  <GlassCard className="group flex h-full flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3.5">
                          <div
                            className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${candidate.accentGradient} font-display text-sm font-bold text-white shadow-sm`}
                          >
                            {candidate.initials}
                          </div>
                          <div>
                            <h3 className="font-display text-xl font-bold text-[#1A1745] transition-colors group-hover:text-[#4C2FE5]">
                              {candidate.name}
                            </h3>
                            <p className="text-xs text-[#5F6388]">
                              {candidate.party}
                            </p>
                          </div>
                        </div>
                        <Badge variant="default">
                          Score {candidate.affidavitScore}/100
                        </Badge>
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

                    <div className="mt-6 flex items-center justify-between border-t border-[#D9D5FF]/70 pt-4">
                      <div className="flex gap-5 text-xs">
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
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4C2FE5] transition hover:text-[#3F27C9]"
                      >
                        Open Profile <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </GlassCard>
                </motion.div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-[#D9D5FF] pt-6 text-xs text-[#5F6388]">
                <span>
                  Showing page <strong className="text-[#1A1745]">{page}</strong> of{" "}
                  <strong className="text-[#1A1745]">{totalPages.toLocaleString()}</strong> (
                  {totalCandidates.toLocaleString()} total candidates)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-[14px] border border-[#D9D5FF] bg-white px-3.5 py-2 font-medium text-[#1A1745] transition hover:bg-[#F3F0FF] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Previous</span>
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-[14px] border border-[#D9D5FF] bg-white px-3.5 py-2 font-medium text-[#1A1745] transition hover:bg-[#F3F0FF] disabled:cursor-not-allowed disabled:opacity-40"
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
      <div className="mx-auto max-w-5xl px-4 py-20 text-center sm:px-6 lg:px-8">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-[#4C2FE5]" />
        <p className="mt-4 text-sm text-[#5F6388]">
          Loading verified candidate dossier...
        </p>
      </div>
    );
  }

  // 3. Error / Not Found State for Candidate Profile
  if (error || !selected) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8">
        <Link
          to="/candidates"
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
              onClick={fetchData}
              className="inline-flex items-center gap-2 rounded-[14px] border border-[#D9D5FF] bg-white px-4 py-2 text-xs font-semibold text-[#1A1745] transition hover:bg-[#F3F0FF]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Retry</span>
            </button>
            <GradientButton to="/candidates" size="sm" variant="primary">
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
        to="/candidates"
        className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-[#5F6388] transition hover:text-[#4C2FE5]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>All Candidates</span>
      </Link>

      <GlassCard className="mb-8 rounded-[24px] p-6 sm:p-8" hoverGlow={false}>
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${selected.accentGradient} font-display text-xl font-bold text-white shadow-[0_10px_24px_rgba(76,47,229,0.22)]`}
            >
              {selected.initials}
            </div>
            <div>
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

          <GradientButton to={`/compare?a=${selected.id}`} size="md" variant="primary">
            Compare with Peer
          </GradientButton>
        </div>

        {/* Key Snapshot Tiles */}
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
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
        <TabsList className="w-full justify-start sm:w-auto">
          <TabsTrigger value="overview">AI Overview</TabsTrigger>
          <TabsTrigger value="assets">Interactive Analytics</TabsTrigger>
          <TabsTrigger value="history">Election History</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <CandidateAISummary candidate={selected} />
        </TabsContent>

        <TabsContent value="assets">
          <CandidateAnalyticsDashboard candidate={selected} />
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
    </div>
  );
};
