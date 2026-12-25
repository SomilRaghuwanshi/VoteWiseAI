import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Download,
  Eye,
  Flag,
  FolderKanban,
  GitCompareArrows,
  History,
  Layers,
  MapPin,
  Plus,
  Search,
  Star,
} from "lucide-react";
import { workspaceService } from "@/services/workspace.service";
import { useLanguage } from "@/context/LanguageContext";
import { DashboardData } from "@/types/workspace";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { GlassCard } from "@/components/GlassCard";
import { GradientButton } from "@/components/GradientButton";
import { Badge } from "@/components/ui/badge";

export const Dashboard: React.FC = () => {
  const { t } = useLanguage();
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    workspaceService
      .getDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const stats = data?.statistics;

  const kpiCards = [
    {
      label: t.dashboard.candidatesViewed,
      value: stats?.candidatesViewed ?? 0,
      icon: Eye,
      to: "/candidates",
    },
    {
      label: t.dashboard.bookmarks,
      value: stats?.totalBookmarks ?? 0,
      icon: Bookmark,
      to: "/bookmarks",
    },
    {
      label: t.dashboard.comparisons,
      value: stats?.totalComparisons ?? 0,
      icon: GitCompareArrows,
      to: "/compare",
    },
    {
      label: t.dashboard.researchProjects,
      value: stats?.totalWorkspaces ?? 0,
      icon: FolderKanban,
      to: "/workspaces",
    },
    {
      label: t.dashboard.collections,
      value: stats?.totalCollections ?? 0,
      icon: Layers,
      to: "/collections",
    },
    {
      label: t.dashboard.savedReports,
      value: stats?.totalReports ?? 0,
      icon: Download,
      to: "/downloads",
    },
  ];

  return (
    <WorkspaceShell
      title={t.dashboard.title}
      subtitle={t.dashboard.subtitle}
      actions={
        <>
          <GradientButton to="/workspaces" size="sm" variant="primary">
            <Plus className="h-3.5 w-3.5" />
            <span>{t.dashboard.newWorkspace}</span>
          </GradientButton>
          <GradientButton to="/candidates" size="sm" variant="secondary">
            <Search className="h-3.5 w-3.5 text-[#4C2FE5]" />
            <span>{t.dashboard.exploreData}</span>
          </GradientButton>
        </>
      }
    >
      {isLoading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80"
              />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80" />
        </div>
      ) : (
        <div className="space-y-8">
          {/* KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {kpiCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: idx * 0.04 }}
                >
                  <Link to={card.to} className="block">
                    <GlassCard padding="sm" className="group sm:p-5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#5F6388]">
                          {card.label}
                        </span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
                          <Icon className="h-4 w-4" />
                        </div>
                      </div>
                      <div className="mt-3 flex items-baseline justify-between">
                        <span className="font-display text-3xl font-extrabold text-[#1A1745]">
                          {card.value}
                        </span>
                        <ArrowUpRight className="h-4 w-4 text-[#5F6388] transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#4C2FE5]" />
                      </div>
                    </GlassCard>
                  </Link>
                </motion.div>
              );
            })}
          </div>

          {/* Affinity Signals: Favorite Party, Favorite State, Most Viewed Candidate */}
          <div className="grid gap-4 sm:grid-cols-3">
            <GlassCard padding="sm" hoverGlow={false} className="sm:p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5F6388]">
                <Flag className="h-3.5 w-3.5 text-[#4C2FE5]" />
                <span>{t.dashboard.favoriteParty}</span>
              </div>
              <div className="mt-2 font-display text-lg font-bold text-[#1A1745]">
                {stats?.favoriteParty || t.dashboard.explorePartiesHint}
              </div>
            </GlassCard>

            <GlassCard padding="sm" hoverGlow={false} className="sm:p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5F6388]">
                <MapPin className="h-3.5 w-3.5 text-[#6D4EFF]" />
                <span>{t.dashboard.favoriteState}</span>
              </div>
              <div className="mt-2 font-display text-lg font-bold text-[#1A1745]">
                {stats?.favoriteState || t.dashboard.exploreStatesHint}
              </div>
            </GlassCard>

            <GlassCard padding="sm" hoverGlow={false} className="sm:p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#5F6388]">
                <Star className="h-3.5 w-3.5 text-[#22C55E]" />
                <span>{t.dashboard.mostViewedCandidate}</span>
              </div>
              <div className="mt-2 truncate font-display text-lg font-bold text-[#1A1745]">
                {stats?.mostViewedCandidateId && stats?.mostViewedCandidateName ? (
                  <Link
                    to={`/candidates/${stats.mostViewedCandidateId}`}
                    className="hover:text-[#4C2FE5]"
                  >
                    {stats.mostViewedCandidateName}
                  </Link>
                ) : (
                  t.dashboard.noViewsYet
                )}
              </div>
            </GlassCard>
          </div>

          {/* Active Research Workspaces */}
          <GlassCard padding="md" hoverGlow={false}>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FolderKanban className="h-4 w-4 text-[#4C2FE5]" />
                <h2 className="font-display text-lg font-bold text-[#1A1745]">
                  {t.dashboard.researchProjects}
                </h2>
              </div>
              <Link
                to="/workspaces"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#4C2FE5] hover:underline"
              >
                <span>{t.dashboard.viewAll}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {data && data.workspaces.length > 0 ? (
              <div className="grid gap-3.5 sm:grid-cols-2">
                {data.workspaces.map((ws) => (
                  <Link
                    key={ws.id}
                    to={`/workspaces/${ws.id}`}
                    className="group rounded-2xl border border-[#D9D5FF] bg-[#FAFAFF] p-4 transition hover:border-[#8B6CFF] hover:bg-[#F3F0FF]/60"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-3 w-3 shrink-0 rounded-full"
                          style={{ backgroundColor: ws.color }}
                        />
                        <span className="truncate font-display text-sm font-bold text-[#1A1745] group-hover:text-[#4C2FE5]">
                          {ws.title}
                        </span>
                      </div>
                      <Badge variant="outline" className="text-[10px]">
                        {(ws._count?.items ?? 0) + (ws._count?.notes ?? 0)} items
                      </Badge>
                    </div>
                    {ws.description && (
                      <p className="mt-1.5 line-clamp-1 text-xs text-[#5F6388]">
                        {ws.description}
                      </p>
                    )}
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#D9D5FF] p-6 text-center">
                <p className="text-sm text-[#5F6388]">
                  Create your first research workspace (e.g. Lok Sabha 2029, High Asset Candidates).
                </p>
                <Link
                  to="/workspaces"
                  className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-4 py-2 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create Workspace</span>
                </Link>
              </div>
            )}
          </GlassCard>

          {/* Bottom Grid: Recent Searches & Recent Activity */}
          <div className="grid gap-6 lg:grid-cols-2">
            <GlassCard padding="md" hoverGlow={false}>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <History className="h-4 w-4 text-[#4C2FE5]" />
                  <h2 className="font-display text-base font-bold text-[#1A1745]">
                    Recent Searches
                  </h2>
                </div>
                <Link
                  to="/search-history"
                  className="text-xs font-semibold text-[#4C2FE5] hover:underline"
                >
                  Manage
                </Link>
              </div>

              {data && data.recentSearches.length > 0 ? (
                <div className="space-y-2">
                  {data.recentSearches.map((item) => (
                    <Link
                      key={item.id}
                      to={`/candidates?query=${encodeURIComponent(item.query)}`}
                      className="flex items-center justify-between rounded-xl border border-[#D9D5FF]/70 bg-[#FAFAFF] px-3.5 py-2.5 text-xs transition hover:border-[#8B6CFF]"
                    >
                      <span className="truncate font-semibold text-[#1A1745]">
                        {item.query || "(Filtered browse)"}
                      </span>
                      <Badge variant="outline" className="text-[10px]">
                        {item.category}
                      </Badge>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#5F6388]">
                  Your recent searches will appear here automatically.
                </p>
              )}
            </GlassCard>

            <GlassCard padding="md" hoverGlow={false}>
              <div className="mb-4 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#6D4EFF]" />
                  <h2 className="font-display text-base font-bold text-[#1A1745]">
                    Recent Activity
                  </h2>
                </div>
                <Link
                  to="/activity"
                  className="text-xs font-semibold text-[#4C2FE5] hover:underline"
                >
                  Timeline
                </Link>
              </div>

              {data && data.recentActivity.length > 0 ? (
                <div className="space-y-2">
                  {data.recentActivity.slice(0, 6).map((act) => (
                    <div
                      key={act.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#D9D5FF]/70 bg-[#FAFAFF] px-3.5 py-2.5 text-xs"
                    >
                      <span className="truncate font-medium text-[#1A1745]">
                        {act.title}
                      </span>
                      <span className="shrink-0 text-[10px] text-[#5F6388]">
                        {new Date(act.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#5F6388]">
                  No recorded activity yet. Browse candidates or create a workspace to begin.
                </p>
              )}
            </GlassCard>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
};
