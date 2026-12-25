import React, { useCallback, useEffect, useState } from "react";
import { Download, FileText, Trash2 } from "lucide-react";
import { triggerFileDownload, workspaceService } from "@/services/workspace.service";
import { DownloadHistoryItem } from "@/types/workspace";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { GlassCard } from "@/components/GlassCard";
import { Badge } from "@/components/ui/badge";

export const DownloadsPage: React.FC = () => {
  const [items, setItems] = useState<DownloadHistoryItem[]>([]);
  const [exportType, setExportType] = useState("ALL");
  const [isLoading, setIsLoading] = useState(true);

  const loadDownloads = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await workspaceService.listDownloads({
        exportType: exportType === "ALL" ? undefined : exportType,
        limit: 40,
      });
      setItems(res.items);
    } finally {
      setIsLoading(false);
    }
  }, [exportType]);

  useEffect(() => {
    void loadDownloads();
  }, [loadDownloads]);

  const handleRedownload = (item: DownloadHistoryItem) => {
    const payload = JSON.stringify(
      {
        title: item.title,
        exportType: item.exportType,
        exportedAt: item.createdAt,
        metadata: item.metadata || {},
      },
      null,
      2
    );
    triggerFileDownload(
      payload,
      item.format === "json" ? item.fileName : `${item.fileName}.json`,
      "application/json"
    );
  };

  const handleDelete = async (id: string) => {
    await workspaceService.deleteDownload(id);
    setItems((prev) => prev.filter((d) => d.id !== id));
  };

  return (
    <WorkspaceShell
      title="Download History"
      subtitle="Log of exported PDF reports, analytics snapshots, comparison exports, and CSV files."
      actions={
        <select
          value={exportType}
          onChange={(e) => setExportType(e.target.value)}
          aria-label="Filter export type"
          className="rounded-xl border border-[#D9D5FF] bg-white px-3 py-2 text-xs font-medium text-[#1A1745]"
        >
          <option value="ALL">All Exports</option>
          <option value="PDF_REPORT">PDF Reports</option>
          <option value="COMPARISON_EXPORT">Comparison Exports</option>
          <option value="ANALYTICS_EXPORT">Analytics Exports</option>
          <option value="CSV_EXPORT">CSV Exports</option>
        </select>
      }
    >
      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-2xl border border-[#D9D5FF] bg-white/80" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <GlassCard className="text-center" hoverGlow={false}>
          <Download className="mx-auto mb-2 h-7 w-7 text-[#4C2FE5]" />
          <h2 className="font-display text-lg font-bold text-[#1A1745]">No exports logged yet</h2>
          <p className="mt-1 text-xs text-[#5F6388]">
            Export any candidate dossier or comparison report to view and re-download it here.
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
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-xs font-bold text-[#1A1745]">
                        {item.title}
                      </span>
                      <Badge variant="blue" className="text-[10px]">
                        {item.format.toUpperCase()}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-[#5F6388]">
                      {item.fileName} · {new Date(item.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRedownload(item)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#F3F0FF] px-3 py-1.5 text-xs font-semibold text-[#4C2FE5] hover:bg-[#E8E2FF]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(item.id)}
                    aria-label="Delete download record"
                    className="rounded-lg p-1.5 text-[#5F6388] hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}
    </WorkspaceShell>
  );
};
