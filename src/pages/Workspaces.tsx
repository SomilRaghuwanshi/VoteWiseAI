import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Archive,
  ArchiveRestore,
  Copy,
  Edit3,
  FolderKanban,
  LayoutGrid,
  List,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { workspaceService } from "@/services/workspace.service";
import { Workspace } from "@/types/workspace";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { GlassCard } from "@/components/GlassCard";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const WORKSPACE_COLORS = [
  "#4C2FE5",
  "#6D4EFF",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#EC4899",
];

const WORKSPACE_ICONS = [
  "FolderKanban",
  "Landmark",
  "BarChart3",
  "Users",
  "Scale",
  "FileText",
];

const PRESET_TEMPLATES = [
  "Lok Sabha 2029",
  "Madhya Pradesh Election",
  "Top Women Candidates",
  "High Asset Candidates",
  "Criminal Record Study",
];

export const Workspaces: React.FC = () => {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [archivedFilter, setArchivedFilter] = useState<"active" | "archived" | "all">("active");
  const [sortBy, setSortBy] = useState<"updatedAt" | "createdAt" | "title">("updatedAt");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingWs, setEditingWs] = useState<Workspace | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [color, setColor] = useState(WORKSPACE_COLORS[0]);
  const [icon, setIcon] = useState(WORKSPACE_ICONS[0]);
  const [tagsText, setTagsText] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchWorkspaces = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await workspaceService.listWorkspaces({
        search: search.trim() || undefined,
        archived: archivedFilter,
        sortBy,
        limit: 50,
      });
      setWorkspaces(res.workspaces);
    } catch {
      // Non-fatal
    } finally {
      setIsLoading(false);
    }
  }, [archivedFilter, search, sortBy]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchWorkspaces();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchWorkspaces]);

  const openCreateModal = (presetTitle = "") => {
    setEditingWs(null);
    setTitle(presetTitle);
    setDescription("");
    setColor(WORKSPACE_COLORS[0]);
    setIcon(WORKSPACE_ICONS[0]);
    setTagsText("");
    setModalOpen(true);
  };

  const openEditModal = (ws: Workspace) => {
    setEditingWs(ws);
    setTitle(ws.title);
    setDescription(ws.description || "");
    setColor(ws.color || WORKSPACE_COLORS[0]);
    setIcon(ws.icon || WORKSPACE_ICONS[0]);
    setTagsText(ws.tags.join(", "));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      if (editingWs) {
        await workspaceService.updateWorkspace(editingWs.id, {
          title: title.trim(),
          description: description.trim() || null,
          color,
          icon,
          tags,
        });
      } else {
        await workspaceService.createWorkspace({
          title: title.trim(),
          description: description.trim() || undefined,
          color,
          icon,
          tags,
        });
      }
      setModalOpen(false);
      await fetchWorkspaces();
    } catch {
      // Ignore
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (id: string) => {
    await workspaceService.duplicateWorkspace(id);
    await fetchWorkspaces();
  };

  const handleToggleArchive = async (ws: Workspace) => {
    await workspaceService.updateWorkspace(ws.id, { isArchived: !ws.isArchived });
    await fetchWorkspaces();
  };

  const handleDelete = async (id: string) => {
    await workspaceService.deleteWorkspace(id);
    setWorkspaces((prev) => prev.filter((w) => w.id !== id));
  };

  return (
    <WorkspaceShell
      title="Research Workspaces"
      subtitle="Create dedicated election projects to organize candidates, comparisons, notes, and analytics."
      actions={
        <button
          type="button"
          onClick={() => openCreateModal()}
          className="inline-flex items-center gap-1.5 rounded-[14px] bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-105"
        >
          <Plus className="h-4 w-4" />
          <span>Create Workspace</span>
        </button>
      }
    >
      {/* Controls Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D9D5FF] bg-white/90 p-3 shadow-sm">
        <div className="relative w-full min-w-0 sm:min-w-[200px] sm:flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5F6388]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search workspaces or tags..."
            className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] py-2 pl-9 pr-3 text-xs text-[#1A1745] focus:border-[#4C2FE5] focus:outline-none"
          />
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <select
            value={archivedFilter}
            onChange={(e) => setArchivedFilter(e.target.value as "active" | "archived" | "all")}
            aria-label="Filter workspaces"
            className="flex-1 rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs font-medium text-[#1A1745] sm:flex-none"
          >
            <option value="active">Active</option>
            <option value="archived">Archived</option>
            <option value="all">All</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "updatedAt" | "createdAt" | "title")}
            aria-label="Sort workspaces"
            className="flex-1 rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs font-medium text-[#1A1745] sm:flex-none"
          >
            <option value="updatedAt">Recently Updated</option>
            <option value="createdAt">Newest Created</option>
            <option value="title">Alphabetical</option>
          </select>

          <div className="inline-flex rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              className={cn(
                "rounded-lg p-1.5",
                viewMode === "grid" ? "bg-[#4C2FE5] text-white" : "text-[#5F6388]"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              aria-label="List view"
              className={cn(
                "rounded-lg p-1.5",
                viewMode === "list" ? "bg-[#4C2FE5] text-white" : "text-[#5F6388]"
              )}
            >
              <List className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-5 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80"
            />
          ))}
        </div>
      ) : workspaces.length === 0 ? (
        <GlassCard className="text-center" hoverGlow={false}>
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
            <FolderKanban className="h-6 w-6" />
          </div>
          <h2 className="font-display text-lg font-bold text-[#1A1745]">
            No workspaces found
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-[#5F6388]">
            Start a research project from a quick template or create your own custom workspace.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {PRESET_TEMPLATES.map((tpl) => (
              <button
                key={tpl}
                type="button"
                onClick={() => openCreateModal(tpl)}
                className="rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-3 py-1.5 text-xs font-semibold text-[#4C2FE5] hover:border-[#8B6CFF]"
              >
                + {tpl}
              </button>
            ))}
          </div>
        </GlassCard>
      ) : (
        <div className={cn(viewMode === "grid" ? "grid gap-5 md:grid-cols-2" : "space-y-3.5")}>
          {workspaces.map((ws, idx) => (
            <motion.div
              key={ws.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: idx * 0.03 }}
            >
              <GlassCard
                padding="sm"
                className={cn(
                  "group sm:p-5",
                  viewMode === "list" && "flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      to={`/workspaces/${ws.id}`}
                      className="flex min-w-0 items-center gap-3"
                    >
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm"
                        style={{ backgroundColor: ws.color }}
                      >
                        <FolderKanban className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-base font-bold text-[#1A1745] group-hover:text-[#4C2FE5]">
                          {ws.title}
                        </h3>
                        <p className="text-[11px] text-[#5F6388]">
                          Updated {new Date(ws.updatedAt).toLocaleDateString()} ·{" "}
                          {ws._count?.items ?? 0} items · {ws._count?.notes ?? 0} notes
                        </p>
                      </div>
                    </Link>

                    {ws.isArchived && <Badge variant="outline">Archived</Badge>}
                  </div>

                  {ws.description && (
                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-[#5F6388]">
                      {ws.description}
                    </p>
                  )}

                  {ws.tags.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {ws.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-[10px]">
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div
                  className={cn(
                    "flex items-center justify-between gap-2 border-[#D9D5FF]/70 pt-3",
                    viewMode === "grid" ? "mt-4 border-t" : "shrink-0"
                  )}
                >
                  <Link
                    to={`/workspaces/${ws.id}`}
                    className="rounded-lg bg-[#F3F0FF] px-3 py-1.5 text-xs font-semibold text-[#4C2FE5] hover:bg-[#E8E2FF]"
                  >
                    Open
                  </Link>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(ws)}
                      title="Rename / Edit"
                      className="rounded-lg p-1.5 text-[#5F6388] hover:bg-[#F3F0FF] hover:text-[#4C2FE5]"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDuplicate(ws.id)}
                      title="Duplicate"
                      className="rounded-lg p-1.5 text-[#5F6388] hover:bg-[#F3F0FF] hover:text-[#4C2FE5]"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleArchive(ws)}
                      title={ws.isArchived ? "Unarchive" : "Archive"}
                      className="rounded-lg p-1.5 text-[#5F6388] hover:bg-[#F3F0FF] hover:text-[#4C2FE5]"
                    >
                      {ws.isArchived ? (
                        <ArchiveRestore className="h-3.5 w-3.5" />
                      ) : (
                        <Archive className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(ws.id)}
                      title="Delete"
                      className="rounded-lg p-1.5 text-[#5F6388] hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </GlassCard>
            </motion.div>
          ))}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090814]/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[24px] border border-[#D9D5FF] bg-white p-6 shadow-glass-elevated">
            <div className="flex items-center justify-between border-b border-[#D9D5FF]/70 pb-3">
              <h2 className="font-display text-lg font-bold text-[#1A1745]">
                {editingWs ? "Edit Workspace" : "New Research Workspace"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[#5F6388] hover:bg-[#F3F0FF]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1A1745]">
                  Title
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Lok Sabha 2029, BJP Research"
                  className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs text-[#1A1745] focus:border-[#4C2FE5] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1A1745]">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Scope, key questions, and constituencies covered..."
                  className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs text-[#1A1745] focus:border-[#4C2FE5] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#1A1745]">
                  Accent Color
                </label>
                <div className="flex gap-2">
                  {WORKSPACE_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={cn(
                        "h-7 w-7 rounded-full border-2 transition",
                        color === c ? "scale-110 border-[#1A1745]" : "border-transparent"
                      )}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#1A1745]">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="e.g. 2029, youth-leaders, assets"
                  className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs text-[#1A1745] focus:border-[#4C2FE5] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#D9D5FF] bg-white px-4 py-2 text-xs font-semibold text-[#5F6388]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Saving..." : editingWs ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
};
