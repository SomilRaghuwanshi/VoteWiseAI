import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bookmark,
  FolderKanban,
  GitCompareArrows,
  Pin,
  Plus,
  StickyNote,
  Trash2,
} from "lucide-react";
import { workspaceService } from "@/services/workspace.service";
import { WorkspaceDetail as WorkspaceDetailType } from "@/types/workspace";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { GlassCard } from "@/components/GlassCard";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const WorkspaceDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [workspace, setWorkspace] = useState<WorkspaceDetailType | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [creatingNote, setCreatingNote] = useState(false);

  const loadWorkspace = useCallback(async () => {
    if (!id) return;
    setIsLoading(true);
    try {
      const data = await workspaceService.getWorkspaceById(id);
      setWorkspace(data);
    } catch {
      setWorkspace(null);
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadWorkspace();
  }, [loadWorkspace]);

  const handleRemoveItem = async (itemId: string) => {
    if (!id) return;
    await workspaceService.removeWorkspaceItem(id, itemId);
    await loadWorkspace();
  };

  const handleCreateNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !noteContent.trim()) return;
    setCreatingNote(true);
    try {
      await workspaceService.createNote({
        title: noteTitle.trim() || "Workspace Research Note",
        content: noteContent,
        workspaceId: id,
      });
      setNoteTitle("");
      setNoteContent("");
      await loadWorkspace();
    } finally {
      setCreatingNote(false);
    }
  };

  const handleDeleteNote = async (noteId: string) => {
    await workspaceService.deleteNote(noteId);
    await loadWorkspace();
  };

  return (
    <WorkspaceShell
      title={workspace ? workspace.title : "Research Workspace"}
      subtitle={workspace?.description || "Saved candidates, comparisons, notes, and analytics snapshots."}
      actions={
        <Link
          to="/workspaces"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9D5FF] bg-white px-3.5 py-2 text-xs font-semibold text-[#1A1745] hover:bg-[#F3F0FF]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All Workspaces</span>
        </Link>
      }
    >
      {isLoading ? (
        <div className="h-64 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80" />
      ) : !workspace ? (
        <GlassCard className="text-center" hoverGlow={false}>
          <p className="text-sm text-[#5F6388]">Workspace not found.</p>
        </GlassCard>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="h-3.5 w-3.5 rounded-full"
              style={{ backgroundColor: workspace.color }}
            />
            <span className="text-xs text-[#5F6388]">
              Created {new Date(workspace.createdAt).toLocaleDateString()}
            </span>
            {workspace.tags.map((tag) => (
              <Badge key={tag} variant="outline" className="text-[10px]">
                #{tag}
              </Badge>
            ))}
          </div>

          <Tabs defaultValue="items" className="w-full">
            <TabsList className="no-scrollbar w-full justify-start overflow-x-auto sm:w-auto sm:overflow-visible">
              <TabsTrigger value="items">
                Saved Items ({workspace.items.length})
              </TabsTrigger>
              <TabsTrigger value="notes">
                Notes ({workspace.notes.length})
              </TabsTrigger>
              <TabsTrigger value="comparisons">
                Comparisons ({workspace.savedComparisons.length})
              </TabsTrigger>
              <TabsTrigger value="bookmarks">
                Bookmarks ({workspace.bookmarks.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="items">
              {workspace.items.length === 0 ? (
                <GlassCard className="text-center" hoverGlow={false}>
                  <FolderKanban className="mx-auto mb-2 h-6 w-6 text-[#4C2FE5]" />
                  <p className="text-sm text-[#5F6388]">
                    No items saved in this workspace yet. Use &ldquo;Save to Workspace&rdquo; on any candidate or comparison page.
                  </p>
                </GlassCard>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {workspace.items.map((item) => (
                    <GlassCard key={item.id} padding="sm" className="sm:p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <Badge variant="outline" className="mb-1.5 text-[10px]">
                            {item.itemType}
                          </Badge>
                          <h3 className="truncate font-display text-base font-bold text-[#1A1745]">
                            {item.itemType === "CANDIDATE" && item.entityId ? (
                              <Link
                                to={`/candidates/${item.entityId}`}
                                className="hover:text-[#4C2FE5]"
                              >
                                {item.title}
                              </Link>
                            ) : (
                              item.title
                            )}
                          </h3>
                          {item.subtitle && (
                            <p className="mt-0.5 text-xs text-[#5F6388]">{item.subtitle}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleRemoveItem(item.id)}
                          aria-label="Remove item"
                          className="rounded-lg p-1.5 text-[#5F6388] hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </GlassCard>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="notes" className="space-y-5">
              <GlassCard padding="sm" hoverGlow={false} className="sm:p-5">
                <form onSubmit={handleCreateNote} className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#1A1745]">
                    <StickyNote className="h-4 w-4 text-[#4C2FE5]" />
                    <span>Add Workspace Note</span>
                  </div>
                  <input
                    type="text"
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                    placeholder="Note title..."
                    className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs text-[#1A1745]"
                  />
                  <textarea
                    rows={3}
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="Write research observations (Markdown supported)..."
                    className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs text-[#1A1745]"
                  />
                  <button
                    type="submit"
                    disabled={creatingNote || !noteContent.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{creatingNote ? "Saving..." : "Add Note"}</span>
                  </button>
                </form>
              </GlassCard>

              {workspace.notes.map((note) => (
                <GlassCard key={note.id} padding="sm" className="sm:p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        {note.isPinned && <Pin className="h-3.5 w-3.5 text-[#4C2FE5]" />}
                        <h3 className="font-display text-base font-bold text-[#1A1745]">
                          {note.title}
                        </h3>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-[#5F6388]">
                        {note.content}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteNote(note.id)}
                      className="rounded-lg p-1.5 text-[#5F6388] hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </GlassCard>
              ))}
            </TabsContent>

            <TabsContent value="comparisons">
              {workspace.savedComparisons.length === 0 ? (
                <GlassCard className="text-center" hoverGlow={false}>
                  <GitCompareArrows className="mx-auto mb-2 h-6 w-6 text-[#4C2FE5]" />
                  <p className="text-sm text-[#5F6388]">No saved comparisons in this workspace.</p>
                </GlassCard>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {workspace.savedComparisons.map((cmp) => (
                    <GlassCard key={cmp.id} padding="sm" className="sm:p-5">
                      <Link
                        to={`/compare?a=${encodeURIComponent(cmp.candidateAId)}&b=${encodeURIComponent(cmp.candidateBId)}`}
                        className="font-display text-base font-bold text-[#1A1745] hover:text-[#4C2FE5]"
                      >
                        {cmp.title}
                      </Link>
                      <p className="mt-1 text-xs text-[#5F6388]">
                        {cmp.candidateAName} vs {cmp.candidateBName}
                      </p>
                      {cmp.notes && (
                        <p className="mt-2 text-xs text-[#5F6388]">{cmp.notes}</p>
                      )}
                    </GlassCard>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="bookmarks">
              {workspace.bookmarks.length === 0 ? (
                <GlassCard className="text-center" hoverGlow={false}>
                  <Bookmark className="mx-auto mb-2 h-6 w-6 text-[#4C2FE5]" />
                  <p className="text-sm text-[#5F6388]">No bookmarks assigned to this workspace.</p>
                </GlassCard>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {workspace.bookmarks.map((bm) => (
                    <GlassCard key={bm.id} padding="sm" className="sm:p-5">
                      <Badge variant="outline" className="mb-1 text-[10px]">
                        {bm.entityType}
                      </Badge>
                      <h3 className="font-display text-base font-bold text-[#1A1745]">
                        {bm.title}
                      </h3>
                      {bm.subtitle && (
                        <p className="mt-0.5 text-xs text-[#5F6388]">{bm.subtitle}</p>
                      )}
                    </GlassCard>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      )}
    </WorkspaceShell>
  );
};
