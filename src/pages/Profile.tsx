import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  Bookmark,
  Calendar,
  Flag,
  FolderKanban,
  GitCompareArrows,
  History,
  Mail,
  MapPin,
  Save,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { workspaceService } from "@/services/workspace.service";
import { ProfileData } from "@/types/workspace";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { GlassCard } from "@/components/GlassCard";
import { Badge } from "@/components/ui/badge";

export const Profile: React.FC = () => {
  const { setUser } = useAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    let active = true;
    workspaceService
      .getProfile()
      .then((res) => {
        if (!active) return;
        setProfile(res);
        setNameInput(res.user.name);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim() || !profile) return;
    setSavingName(true);
    try {
      const updated = await workspaceService.updateProfile(nameInput.trim());
      setProfile({ ...profile, user: updated });
      setUser(updated);
    } catch {
      // Ignore
    } finally {
      setSavingName(false);
    }
  };

  return (
    <WorkspaceShell
      title="Researcher Profile"
      subtitle="Account identity, election research preferences, and cross-platform summary."
    >
      {isLoading || !profile ? (
        <div className="space-y-6">
          <div className="h-44 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80" />
          <div className="h-64 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80" />
        </div>
      ) : (
        <div className="space-y-7">
          {/* Header Card */}
          <GlassCard padding="md" hoverGlow={false}>
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                {profile.user.profileImage ? (
                  <img
                    src={profile.user.profileImage}
                    alt={profile.user.name}
                    className="h-16 w-16 rounded-2xl border border-[#D9D5FF] object-cover shadow-sm"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] font-display text-xl font-bold text-white">
                    {profile.user.name.slice(0, 2).toUpperCase()}
                  </div>
                )}

                <div>
                  <h2 className="font-display text-xl font-bold text-[#1A1745]">
                    {profile.user.name}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[#5F6388]">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3.5 w-3.5 text-[#4C2FE5]" />
                      {profile.user.email}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-[#6D4EFF]" />
                      Member since {new Date(profile.user.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSaveName} className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  aria-label="Display name"
                  className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs font-medium text-[#1A1745] focus:border-[#4C2FE5] focus:outline-none sm:w-auto"
                />
                <button
                  type="submit"
                  disabled={savingName}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50 sm:w-auto"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{savingName ? "Saving..." : "Save"}</span>
                </button>
              </form>
            </div>

            {/* Favorites + Quick Stats */}
            <div className="mt-6 grid gap-3 border-t border-[#D9D5FF]/70 pt-5 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#D9D5FF] bg-[#FAFAFF] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-[#5F6388]">
                  <Flag className="h-3.5 w-3.5 text-[#4C2FE5]" /> Favorite Party
                </div>
                <div className="mt-1 font-display text-base font-bold text-[#1A1745]">
                  {profile.statistics.favoriteParty || "Not determined yet"}
                </div>
              </div>

              <div className="rounded-2xl border border-[#D9D5FF] bg-[#FAFAFF] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-[#5F6388]">
                  <MapPin className="h-3.5 w-3.5 text-[#6D4EFF]" /> Favorite State
                </div>
                <div className="mt-1 font-display text-base font-bold text-[#1A1745]">
                  {profile.statistics.favoriteState || "Not determined yet"}
                </div>
              </div>

              <div className="rounded-2xl border border-[#D9D5FF] bg-[#FAFAFF] p-3.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-[#5F6388]">
                  <MapPin className="h-3.5 w-3.5 text-[#22C55E]" /> Favorite Constituency
                </div>
                <div className="mt-1 font-display text-base font-bold text-[#1A1745]">
                  {profile.statistics.favoriteConstituency || "Not determined yet"}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Total Searches", val: profile.statistics.totalSearches },
                { label: "Candidates Viewed", val: profile.statistics.candidatesViewed },
                { label: "Bookmarks", val: profile.statistics.totalBookmarks },
                { label: "Avg Session", val: `${profile.statistics.avgSessionMinutes.toFixed(1)}m` },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF]/50 p-3 text-center"
                >
                  <div className="font-display text-xl font-extrabold text-[#4C2FE5]">
                    {stat.val}
                  </div>
                  <div className="text-[11px] font-medium text-[#5F6388]">{stat.label}</div>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Projects, Bookmarks, Comparisons */}
          <div className="grid gap-6 lg:grid-cols-2">
            <GlassCard padding="md" hoverGlow={false}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#1A1745]">
                  <FolderKanban className="h-4 w-4 text-[#4C2FE5]" /> Research Projects
                </h3>
                <Link to="/workspaces" className="text-xs font-semibold text-[#4C2FE5]">
                  All
                </Link>
              </div>
              {profile.workspaces.length > 0 ? (
                <div className="space-y-2">
                  {profile.workspaces.map((ws) => (
                    <Link
                      key={ws.id}
                      to={`/workspaces/${ws.id}`}
                      className="flex items-center justify-between rounded-xl border border-[#D9D5FF]/70 bg-[#FAFAFF] px-3.5 py-2.5 text-xs hover:border-[#8B6CFF]"
                    >
                      <span className="font-semibold text-[#1A1745]">{ws.title}</span>
                      <Badge variant="outline">{ws._count?.items ?? 0} items</Badge>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#5F6388]">No research workspaces yet.</p>
              )}
            </GlassCard>

            <GlassCard padding="md" hoverGlow={false}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#1A1745]">
                  <Bookmark className="h-4 w-4 text-[#6D4EFF]" /> Recent Bookmarks
                </h3>
                <Link to="/bookmarks" className="text-xs font-semibold text-[#4C2FE5]">
                  All
                </Link>
              </div>
              {profile.bookmarks.length > 0 ? (
                <div className="space-y-2">
                  {profile.bookmarks.slice(0, 5).map((bm) => (
                    <div
                      key={bm.id}
                      className="flex items-center justify-between rounded-xl border border-[#D9D5FF]/70 bg-[#FAFAFF] px-3.5 py-2.5 text-xs"
                    >
                      <span className="truncate font-semibold text-[#1A1745]">{bm.title}</span>
                      <Badge variant="outline" className="text-[10px]">
                        {bm.entityType}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#5F6388]">No bookmarks saved yet.</p>
              )}
            </GlassCard>

            <GlassCard padding="md" hoverGlow={false}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#1A1745]">
                  <GitCompareArrows className="h-4 w-4 text-[#4C2FE5]" /> Saved Comparisons
                </h3>
                <Link to="/compare" className="text-xs font-semibold text-[#4C2FE5]">
                  Compare
                </Link>
              </div>
              {profile.comparisons.length > 0 ? (
                <div className="space-y-2">
                  {profile.comparisons.map((cmp) => (
                    <Link
                      key={cmp.id}
                      to={`/compare?a=${encodeURIComponent(cmp.candidateAId)}&b=${encodeURIComponent(cmp.candidateBId)}`}
                      className="block rounded-xl border border-[#D9D5FF]/70 bg-[#FAFAFF] px-3.5 py-2.5 text-xs hover:border-[#8B6CFF]"
                    >
                      <div className="font-semibold text-[#1A1745]">{cmp.title}</div>
                      <div className="text-[11px] text-[#5F6388]">
                        {cmp.candidateAName} vs {cmp.candidateBName}
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#5F6388]">No saved comparisons yet.</p>
              )}
            </GlassCard>

            <GlassCard padding="md" hoverGlow={false}>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 font-display text-base font-bold text-[#1A1745]">
                  <History className="h-4 w-4 text-[#4C2FE5]" /> Recent Searches &amp; Activity
                </h3>
                <Link to="/activity" className="text-xs font-semibold text-[#4C2FE5]">
                  View all
                </Link>
              </div>
              {profile.recentActivity.length > 0 ? (
                <div className="space-y-2">
                  {profile.recentActivity.slice(0, 5).map((act) => (
                    <div
                      key={act.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#D9D5FF]/70 bg-[#FAFAFF] px-3.5 py-2 text-xs"
                    >
                      <span className="inline-flex items-center gap-1.5 truncate text-[#1A1745]">
                        <Activity className="h-3 w-3 shrink-0 text-[#4C2FE5]" />
                        {act.title}
                      </span>
                      <span className="shrink-0 text-[10px] text-[#5F6388]">
                        {new Date(act.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#5F6388]">No recent activity recorded.</p>
              )}
            </GlassCard>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
};
