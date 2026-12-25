import React, { useCallback, useEffect, useState } from "react";
import { Layers, Plus, Trash2, X } from "lucide-react";
import { workspaceService } from "@/services/workspace.service";
import { Collection } from "@/types/workspace";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { GlassCard } from "@/components/GlassCard";
import { Badge } from "@/components/ui/badge";

const PRESET_COLLECTIONS = [
  "Top Leaders",
  "Women Candidates",
  "Interesting Seats",
  "Economically Strong Candidates",
];

export const Collections: React.FC = () => {
  const [collections, setCollections] = useState<Collection[]>([]);
  const [selected, setSelected] = useState<Collection | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [saving, setSaving] = useState(false);

  const loadCollections = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await workspaceService.listCollections({ limit: 50 });
      setCollections(res.collections);
    } catch {
      // Ignore
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCollections();
  }, [loadCollections]);

  const openCollection = async (id: string) => {
    const full = await workspaceService.getCollectionById(id);
    setSelected(full);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      await workspaceService.createCollection({
        title: title.trim(),
        description: description.trim() || undefined,
        tags: tagsText
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      setTitle("");
      setDescription("");
      setTagsText("");
      setModalOpen(false);
      await loadCollections();
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCollection = async (id: string) => {
    await workspaceService.deleteCollection(id);
    if (selected?.id === id) setSelected(null);
    await loadCollections();
  };

  const handleRemoveItem = async (colId: string, itemId: string) => {
    await workspaceService.removeCollectionItem(colId, itemId);
    await openCollection(colId);
    await loadCollections();
  };

  return (
    <WorkspaceShell
      title="Collections"
      subtitle="Reusable thematic folders for organizing bookmarks, candidates, comparisons, and reports."
      actions={
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-[14px] bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-4 py-2 text-xs font-semibold text-white shadow-sm"
        >
          <Plus className="h-4 w-4" />
          <span>New Collection</span>
        </button>
      }
    >
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80" />
          ))}
        </div>
      ) : collections.length === 0 ? (
        <GlassCard className="text-center" hoverGlow={false}>
          <Layers className="mx-auto mb-3 h-7 w-7 text-[#4C2FE5]" />
          <h2 className="font-display text-lg font-bold text-[#1A1745]">No collections yet</h2>
          <p className="mt-1 text-xs text-[#5F6388]">
            Create a reusable folder from a template or start from scratch.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {PRESET_COLLECTIONS.map((tpl) => (
              <button
                key={tpl}
                type="button"
                onClick={() => {
                  setTitle(tpl);
                  setModalOpen(true);
                }}
                className="rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-3 py-1.5 text-xs font-semibold text-[#4C2FE5]"
              >
                + {tpl}
              </button>
            ))}
          </div>
        </GlassCard>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3.5 lg:col-span-6">
            {collections.map((col) => (
              <GlassCard
                key={col.id}
                padding="sm"
                className="cursor-pointer sm:p-5"
                onClick={() => void openCollection(col.id)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#1A1745]">
                      {col.title}
                    </h3>
                    {col.description && (
                      <p className="mt-1 text-xs text-[#5F6388]">{col.description}</p>
                    )}
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      <Badge variant="blue" className="text-[10px]">
                        {col._count?.items ?? 0} items
                      </Badge>
                      {col.tags.map((tag) => (
                        <Badge key={tag} variant="outline" className="text-[10px]">
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleDeleteCollection(col.id);
                    }}
                    aria-label="Delete collection"
                    className="rounded-lg p-1.5 text-[#5F6388] hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </GlassCard>
            ))}
          </div>

          <div className="lg:col-span-6">
            <GlassCard padding="md" hoverGlow={false}>
              {selected ? (
                <div className="space-y-4">
                  <div className="border-b border-[#D9D5FF]/70 pb-3">
                    <h2 className="font-display text-lg font-bold text-[#1A1745]">
                      {selected.title}
                    </h2>
                    <p className="text-xs text-[#5F6388]">
                      {selected.items?.length ?? 0} saved items in this folder
                    </p>
                  </div>

                  {selected.items && selected.items.length > 0 ? (
                    <div className="space-y-2.5">
                      {selected.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] p-3"
                        >
                          <div className="min-w-0">
                            <Badge variant="outline" className="mb-1 text-[10px]">
                              {item.itemType}
                            </Badge>
                            <div className="truncate text-xs font-bold text-[#1A1745]">
                              {item.title}
                            </div>
                            {item.subtitle && (
                              <div className="truncate text-[11px] text-[#5F6388]">
                                {item.subtitle}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleRemoveItem(selected.id, item.id)}
                            className="rounded-lg p-1.5 text-[#5F6388] hover:bg-[#EF4444]/10 hover:text-[#EF4444]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#5F6388]">
                      This collection is empty. Save candidates or comparisons into it from any profile page.
                    </p>
                  )}
                </div>
              ) : (
                <p className="py-8 text-center text-xs text-[#5F6388]">
                  Select a collection on the left to inspect its items.
                </p>
              )}
            </GlassCard>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#090814]/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-[24px] border border-[#D9D5FF] bg-white p-6 shadow-glass-elevated">
            <div className="flex items-center justify-between border-b border-[#D9D5FF]/70 pb-3">
              <h2 className="font-display text-lg font-bold text-[#1A1745]">New Collection</h2>
              <button type="button" onClick={() => setModalOpen(false)}>
                <X className="h-4 w-4 text-[#5F6388]" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Collection title (e.g. Women Candidates)"
                className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs text-[#1A1745]"
              />
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Description..."
                className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs text-[#1A1745]"
              />
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Tags (comma-separated)"
                className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs text-[#1A1745]"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-[#D9D5FF] px-4 py-2 text-xs font-semibold text-[#5F6388]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-4 py-2 text-xs font-semibold text-white"
                >
                  {saving ? "Creating..." : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
};
