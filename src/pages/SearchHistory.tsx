import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, History, Search, Trash2 } from "lucide-react";
import { workspaceService } from "@/services/workspace.service";
import { SearchHistoryItem } from "@/types/workspace";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { GlassCard } from "@/components/GlassCard";
import { Badge } from "@/components/ui/badge";

export const SearchHistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<SearchHistoryItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await workspaceService.listSearchHistory({ page, limit: 20 });
      setItems(res.items);
      setTotalPages(res.totalPages);
    } finally {
      setIsLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const handleSearchAgain = (item: SearchHistoryItem) => {
    const params = new URLSearchParams();
    if (item.query) params.set("query", item.query);
    if (item.category && item.category !== "All") params.set("category", item.category);
    if (item.filters) {
      for (const [k, v] of Object.entries(item.filters)) {
        if (typeof v === "string" && v.trim()) params.set(k, v.trim());
      }
    }
    navigate(`/candidates?${params.toString()}`);
  };

  const handleDelete = async (id: string) => {
    await workspaceService.deleteSearchHistoryItem(id);
    await loadHistory();
  };

  const handleClearAll = async () => {
    await workspaceService.clearSearchHistory();
    setPage(1);
    setItems([]);
    setTotalPages(0);
  };

  return (
    <WorkspaceShell
      title="Search History"
      subtitle="Automatically stored search queries and filter presets across your sessions."
      actions={
        items.length > 0 ? (
          <button
            type="button"
            onClick={() => void handleClearAll()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-3.5 py-2 text-xs font-semibold text-[#DC2626]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear History</span>
          </button>
        ) : undefined
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl border border-[#D9D5FF] bg-white/80" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <GlassCard className="text-center" hoverGlow={false}>
          <History className="mx-auto mb-2 h-7 w-7 text-[#4C2FE5]" />
          <h2 className="font-display text-lg font-bold text-[#1A1745]">
            No search history recorded
          </h2>
          <p className="mt-1 text-xs text-[#5F6388]">
            Searches performed in the Explore Candidates directory while signed in appear here.
          </p>
        </GlassCard>
      ) : (
        <GlassCard padding="md" hoverGlow={false}>
          <div className="space-y-2.5">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D9D5FF]/80 bg-[#FAFAFF] p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-bold text-[#1A1745]">
                      {item.query || "(Filtered Search)"}
                    </span>
                    <Badge variant="blue" className="text-[10px]">
                      {item.category}
                    </Badge>
                    <span className="text-[11px] text-[#5F6388]">
                      {item.resultsCount.toLocaleString()} results
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[#5F6388]">
                    <span>{new Date(item.createdAt).toLocaleString()}</span>
                    {item.filters &&
                      Object.entries(item.filters)
                        .filter(([, v]) => Boolean(v))
                        .map(([k, v]) => (
                          <Badge key={k} variant="outline" className="text-[10px]">
                            {k}: {String(v)}
                          </Badge>
                        ))}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSearchAgain(item)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#F3F0FF] px-3 py-1.5 text-xs font-semibold text-[#4C2FE5] hover:bg-[#E8E2FF]"
                  >
                    <Search className="h-3.5 w-3.5" />
                    <span>Search Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    aria-label="Delete search entry"
                    className="rounded-lg p-1.5 text-[#5F6388] hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-5 flex items-center justify-between border-t border-[#D9D5FF]/70 pt-4 text-xs text-[#5F6388]">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#D9D5FF] px-3 py-1.5 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#D9D5FF] px-3 py-1.5 disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </GlassCard>
      )}
    </WorkspaceShell>
  );
};
