import React, { useCallback, useEffect, useState } from "react";
import { Activity, ChevronLeft, ChevronRight } from "lucide-react";
import { workspaceService } from "@/services/workspace.service";
import { ActivityItem } from "@/types/workspace";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { GlassCard } from "@/components/GlassCard";
import { Badge } from "@/components/ui/badge";

const ACTION_FILTERS = [
  { value: "ALL", label: "All Activity" },
  { value: "VIEWED_CANDIDATE", label: "Viewed Candidate" },
  { value: "COMPARED_CANDIDATES", label: "Compared Candidates" },
  { value: "BOOKMARKED", label: "Bookmarked" },
  { value: "DOWNLOADED_REPORT", label: "Downloaded Report" },
  { value: "CREATED_WORKSPACE", label: "Created Workspace" },
  { value: "CREATED_COLLECTION", label: "Created Collection" },
  { value: "UPDATED_NOTES", label: "Updated Notes" },
  { value: "SAVED_COMPARISON", label: "Saved Comparison" },
];

export const ActivityPage: React.FC = () => {
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [actionType, setActionType] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const loadActivity = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await workspaceService.listActivity({
        actionType: actionType === "ALL" ? undefined : actionType,
        page,
        limit: 20,
      });
      setItems(res.items);
      setTotalPages(res.totalPages);
    } finally {
      setIsLoading(false);
    }
  }, [actionType, page]);

  useEffect(() => {
    void loadActivity();
  }, [loadActivity]);

  return (
    <WorkspaceShell
      title="Activity Timeline"
      subtitle="Complete audit log of your candidate views, comparisons, bookmarks, notes, and exports."
      actions={
        <select
          value={actionType}
          onChange={(e) => {
            setActionType(e.target.value);
            setPage(1);
          }}
          aria-label="Filter activity"
          className="rounded-xl border border-[#D9D5FF] bg-white px-3 py-2 text-xs font-medium text-[#1A1745]"
        >
          {ACTION_FILTERS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.label}
            </option>
          ))}
        </select>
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
          <Activity className="mx-auto mb-2 h-7 w-7 text-[#4C2FE5]" />
          <h2 className="font-display text-lg font-bold text-[#1A1745]">No activity yet</h2>
          <p className="mt-1 text-xs text-[#5F6388]">
            Your research timeline updates automatically as you explore VoteWise AI.
          </p>
        </GlassCard>
      ) : (
        <GlassCard padding="md" hoverGlow={false}>
          <ol className="relative space-y-4 border-l border-[#D9D5FF] pl-5">
            {items.map((item) => (
              <li key={item.id} className="relative">
                <span className="absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-[#4C2FE5]" />
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#D9D5FF]/70 bg-[#FAFAFF] p-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline" className="text-[10px]">
                        {item.actionType.replace(/_/g, " ")}
                      </Badge>
                      <span className="text-xs font-bold text-[#1A1745]">{item.title}</span>
                    </div>
                    {item.description && (
                      <p className="mt-1 text-[11px] text-[#5F6388]">{item.description}</p>
                    )}
                  </div>
                  <span className="text-[11px] text-[#5F6388]">
                    {new Date(item.createdAt).toLocaleString()}
                  </span>
                </div>
              </li>
            ))}
          </ol>

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between border-t border-[#D9D5FF]/70 pt-4 text-xs text-[#5F6388]">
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
