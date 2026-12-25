import React, { useEffect, useState } from "react";
import { Check, FolderKanban, Layers, Loader2, Plus, X } from "lucide-react";
import { workspaceService } from "@/services/workspace.service";
import { Collection, Workspace, WorkspaceItemType } from "@/types/workspace";

interface SaveToWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemType: WorkspaceItemType;
  entityId: string;
  title: string;
  subtitle?: string;
  payload?: Record<string, unknown>;
  onSaved?: (message: string) => void;
}

export const SaveToWorkspaceModal: React.FC<SaveToWorkspaceModalProps> = ({
  isOpen,
  onClose,
  itemType,
  entityId,
  title,
  subtitle,
  payload,
  onSaved,
}) => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState("");
  const [selectedCollectionId, setSelectedCollectionId] = useState("");
  const [newWorkspaceTitle, setNewWorkspaceTitle] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setIsLoading(true);
    setError(null);

    Promise.all([
      workspaceService.listWorkspaces({ archived: "active", limit: 50 }),
      workspaceService.listCollections({ limit: 50 }),
    ])
      .then(([wsRes, colRes]) => {
        if (!active) return;
        setWorkspaces(wsRes.workspaces);
        setCollections(colRes.collections);
        if (wsRes.workspaces.length > 0 && !selectedWorkspaceId) {
          setSelectedWorkspaceId(wsRes.workspaces[0].id);
        }
      })
      .catch(() => {
        if (active) setError("Could not load workspaces.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, selectedWorkspaceId]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      let targetWsId = selectedWorkspaceId;

      if (newWorkspaceTitle.trim()) {
        const created = await workspaceService.createWorkspace({
          title: newWorkspaceTitle.trim(),
        });
        targetWsId = created.id;
      }

      if (!targetWsId && !selectedCollectionId) {
        setError("Select or create a workspace, or choose a collection.");
        setIsSubmitting(false);
        return;
      }

      const tags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      if (targetWsId) {
        await workspaceService.addWorkspaceItem(targetWsId, {
          itemType,
          entityId,
          title,
          subtitle,
          payload,
          tags,
        });
      }

      if (selectedCollectionId) {
        const colType =
          itemType === "COMPARISON"
            ? "COMPARISON"
            : itemType === "REPORT"
            ? "REPORT"
            : "CANDIDATE";
        await workspaceService.addCollectionItem(selectedCollectionId, {
          itemType: colType,
          entityId,
          title,
          subtitle,
          metadata: payload,
        });
      }

      onSaved?.("Saved to your research workspace.");
      setNewWorkspaceTitle("");
      onClose();
    } catch {
      setError("Failed to save item. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090814]/60 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-label="Save to Research Workspace"
        className="w-full max-w-md rounded-[24px] border border-[#D9D5FF] bg-white p-6 shadow-glass-elevated"
      >
        <div className="flex items-center justify-between border-b border-[#D9D5FF]/70 pb-3.5">
          <div className="flex items-center gap-2">
            <FolderKanban className="h-5 w-5 text-[#4C2FE5]" />
            <h2 className="font-display text-lg font-bold text-[#1A1745]">
              Save to Research Workspace
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1 text-[#5F6388] hover:bg-[#F3F0FF] hover:text-[#1A1745]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div className="rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] p-3">
            <div className="text-xs font-bold text-[#1A1745]">{title}</div>
            {subtitle && <div className="mt-0.5 text-[11px] text-[#5F6388]">{subtitle}</div>}
          </div>

          {isLoading ? (
            <div className="flex items-center justify-center py-6 text-xs text-[#5F6388]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#4C2FE5]" />
              Loading workspaces...
            </div>
          ) : (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1A1745]">
                  Target Workspace
                </label>
                <select
                  value={selectedWorkspaceId}
                  onChange={(e) => setSelectedWorkspaceId(e.target.value)}
                  className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs text-[#1A1745] focus:border-[#4C2FE5] focus:outline-none"
                >
                  <option value="">None</option>
                  {workspaces.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-[#1A1745]">
                  <Plus className="h-3.5 w-3.5 text-[#4C2FE5]" />
                  Or Create New Workspace
                </label>
                <input
                  type="text"
                  value={newWorkspaceTitle}
                  onChange={(e) => setNewWorkspaceTitle(e.target.value)}
                  placeholder="e.g. Lok Sabha 2029 Analysis"
                  className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs text-[#1A1745] focus:border-[#4C2FE5] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 flex items-center gap-1 text-xs font-semibold text-[#1A1745]">
                  <Layers className="h-3.5 w-3.5 text-[#6D4EFF]" />
                  Also Add to Collection (Optional)
                </label>
                <select
                  value={selectedCollectionId}
                  onChange={(e) => setSelectedCollectionId(e.target.value)}
                  className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs text-[#1A1745] focus:border-[#4C2FE5] focus:outline-none"
                >
                  <option value="">None</option>
                  {collections.map((col) => (
                    <option key={col.id} value={col.id}>
                      {col.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1A1745]">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="e.g. priority, lok-sabha, key-seat"
                  className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs text-[#1A1745] focus:border-[#4C2FE5] focus:outline-none"
                />
              </div>
            </>
          )}

          {error && <p className="text-xs font-medium text-[#DC2626]">{error}</p>}

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D9D5FF] bg-white px-4 py-2 text-xs font-semibold text-[#5F6388] hover:bg-[#F3F0FF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isLoading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-4 py-2 text-xs font-semibold text-white shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="h-3.5 w-3.5" />
              )}
              <span>Save</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
