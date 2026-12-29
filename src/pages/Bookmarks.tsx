import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, ExternalLink, Search, Trash2 } from "lucide-react";
import { workspaceService } from "@/services/workspace.service";
import { BookmarkItem, Workspace } from "@/types/workspace";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { GlassCard } from "@/components/GlassCard";
import { Badge } from "@/components/ui/badge";

const ENTITY_TYPES = [
  "ALL",
  "CANDIDATE",
  "PARTY",
  "CONSTITUENCY",
  "COMPARISON",
  "CHART",
  "ANALYTICS",
  "REPORT",
];

export const Bookmarks: React.FC = () => {
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [entityType, setEntityType] = useState("ALL");
  const [workspaceFilter, setWorkspaceFilter] = useState("");
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const loadBookmarks = useCallback(async () => {
    setIsLoading(true);
    try {
      const [bmRes, wsRes] = await Promise.all([
        workspaceService.listBookmarks({
          entityType: entityType === "ALL" ? undefined : entityType,
          workspaceId: workspaceFilter || undefined,
          search: search.trim() || undefined,
          limit: 50,
        }),
        workspaceService.listWorkspaces({ archived: "active", limit: 50 }),
      ]);
      setBookmarks(bmRes.bookmarks);
      setWorkspaces(wsRes.workspaces);
    } catch {
      // Ignore
    } finally {
      setIsLoading(false);
    }
  }, [entityType, search, workspaceFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadBookmarks();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadBookmarks]);

  const handleAssignWorkspace = async (bm: BookmarkItem, wsId: string) => {
    const updated = await workspaceService.updateBookmark(bm.id, {
      workspaceId: wsId || null,
    });
    setBookmarks((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
  };

  const handleDelete = async (id: string) => {
    await workspaceService.deleteBookmark(id);
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const resolveLink = (bm: BookmarkItem): string | null => {
    if (bm.entityType === "CANDIDATE") return `/candidates/${encodeURIComponent(bm.entityId)}`;
    if (bm.entityType === "COMPARISON") {
      const [a, b] = bm.entityId.split("__");
      if (a && b) return `/compare?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`;
      return "/compare";
    }
    if (bm.entityType === "PARTY") return `/candidates?category=Candidate&party=${encodeURIComponent(bm.entityId)}`;
    if (bm.entityType === "CONSTITUENCY") return `/candidates?category=Candidate&constituency=${encodeURIComponent(bm.entityId)}`;
    return null;
  };

  return (
    <WorkspaceShell
      title="Bookmarks"
      subtitle="Saved candidates, parties, constituencies, comparisons, charts, and reports."
    >
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-[#D9D5FF] bg-white/90 p-3 shadow-sm">
        <div className="relative w-full min-w-0 sm:min-w-[200px] sm:flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F6388]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter bookmarks by title, category, or tag..."
            className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] py-2 pl-9 pr-3 text-xs text-[#1A1745]"
          />
        </div>

        <select
          value={entityType}
          onChange={(e) => setEntityType(e.target.value)}
          aria-label="Filter by bookmark type"
          className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs font-medium text-[#1A1745] sm:w-auto"
        >
          {ENTITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t === "ALL" ? "All Categories" : t}
            </option>
          ))}
        </select>

        <select
          value={workspaceFilter}
          onChange={(e) => setWorkspaceFilter(e.target.value)}
          aria-label="Filter by workspace"
          className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs font-medium text-[#1A1745] sm:w-auto"
        >
          <option value="">All Workspaces</option>
          {workspaces.map((ws) => (
            <option key={ws.id} value={ws.id}>
              {ws.title}
            </option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80" />
          ))}
        </div>
      ) : bookmarks.length === 0 ? (
        <GlassCard className="text-center" hoverGlow={false}>
          <Bookmark className="mx-auto mb-3 h-7 w-7 text-[#4C2FE5]" />
          <h2 className="font-display text-lg font-bold text-[#1A1745]">No bookmarks yet</h2>
          <p className="mt-1 text-xs text-[#5F6388]">
            Click the Bookmark icon on any candidate profile or comparison to save it here.
          </p>
        </GlassCard>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {bookmarks.map((bm) => {
            const href = resolveLink(bm);
            return (
              <GlassCard key={bm.id} padding="sm" className="sm:p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="blue" className="text-[10px]">
                        {bm.entityType}
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">
                        {bm.category}
                      </Badge>
                    </div>
                    <h3 className="mt-2 truncate font-display text-base font-bold text-[#1A1745]">
                      {href ? (
                        <Link to={href} className="inline-flex items-center gap-1 hover:text-[#4C2FE5]">
                          <span>{bm.title}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        </Link>
                      ) : (
                        bm.title
                      )}
                    </h3>
                    {bm.subtitle && (
                      <p className="mt-0.5 truncate text-xs text-[#5F6388]">{bm.subtitle}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleDelete(bm.id)}
                    aria-label="Remove bookmark"
                    className="rounded-lg p-1.5 text-[#5F6388] hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                {bm.tags.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {bm.tags.map((tag) => (
                      <Badge key={tag} variant="outline" className="text-[10px]">
                        #{tag}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#D9D5FF]/70 pt-3 text-[11px] text-[#5F6388]">
                  <span>Added {new Date(bm.createdAt).toLocaleDateString()}</span>
                  <select
                    value={bm.workspaceId || ""}
                    onChange={(e) => void handleAssignWorkspace(bm, e.target.value)}
                    aria-label="Assign bookmark workspace"
                    className="w-full rounded-lg border border-[#D9D5FF] bg-[#FAFAFF] px-2 py-1 text-[11px] text-[#1A1745] sm:w-auto"
                  >
                    <option value="">No Workspace</option>
                    {workspaces.map((ws) => (
                      <option key={ws.id} value={ws.id}>
                        {ws.title}
                      </option>
                    ))}
                  </select>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}
    </WorkspaceShell>
  );
};
