import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Bold,
  Check,
  Eye,
  Heading2,
  Italic,
  List,
  Loader2,
  Lock,
  Pin,
  Plus,
  StickyNote,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { workspaceService } from "@/services/workspace.service";
import { NoteItem, Workspace } from "@/types/workspace";
import { GlassCard } from "@/components/GlassCard";
import { MarkdownRenderer } from "@/components/ai/MarkdownRenderer";
import { cn } from "@/lib/utils";

interface CandidateNotesPanelProps {
  candidateId: string;
  candidateName: string;
}

export const CandidateNotesPanel: React.FC<CandidateNotesPanelProps> = ({
  candidateId,
  candidateName,
}) => {
  const { isAuthenticated } = useAuth();
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [title, setTitle] = useState(`${candidateName} — Research Notes`);
  const [content, setContent] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [workspaceId, setWorkspaceId] = useState<string>("");
  const [isPinned, setIsPinned] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const dirtyRef = useRef(false);

  const loadNotes = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    try {
      const [notesRes, wsRes] = await Promise.all([
        workspaceService.listNotes({ candidateId, limit: 20 }),
        workspaceService.listWorkspaces({ archived: "active", limit: 50 }),
      ]);
      setNotes(notesRes.notes);
      setWorkspaces(wsRes.workspaces);

      if (notesRes.notes.length > 0) {
        const first = notesRes.notes[0];
        setActiveNoteId(first.id);
        setTitle(first.title);
        setContent(first.content);
        setTagsText(first.tags.join(", "));
        setWorkspaceId(first.workspaceId || "");
        setIsPinned(first.isPinned);
      } else {
        setActiveNoteId(null);
        setTitle(`${candidateName} — Research Notes`);
        setContent("");
        setTagsText("");
        setWorkspaceId("");
        setIsPinned(false);
      }
      dirtyRef.current = false;
      setSaveStatus("idle");
    } catch {
      // Non-fatal
    } finally {
      setIsLoading(false);
    }
  }, [candidateId, candidateName, isAuthenticated]);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  const selectNote = (note: NoteItem) => {
    setActiveNoteId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setTagsText(note.tags.join(", "));
    setWorkspaceId(note.workspaceId || "");
    setIsPinned(note.isPinned);
    dirtyRef.current = false;
    setSaveStatus("idle");
  };

  const startNewNote = () => {
    setActiveNoteId(null);
    setTitle(`${candidateName} — Note ${notes.length + 1}`);
    setContent("");
    setTagsText("");
    setIsPinned(false);
    dirtyRef.current = false;
    setSaveStatus("idle");
    setPreviewMode(false);
  };

  const persistNote = useCallback(
    async (isAutosave = true) => {
      if (!isAuthenticated) return;
      if (!content.trim() && !activeNoteId) return;

      const parsedTags = tagsText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);

      setSaveStatus("saving");
      try {
        if (activeNoteId) {
          const updated = await workspaceService.updateNote(activeNoteId, {
            title: title.trim() || `${candidateName} — Research Notes`,
            content,
            tags: parsedTags,
            isPinned,
            workspaceId: workspaceId || null,
            skipActivity: isAutosave,
          });
          setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
        } else {
          const created = await workspaceService.createNote({
            title: title.trim() || `${candidateName} — Research Notes`,
            content,
            candidateId,
            candidateName,
            workspaceId: workspaceId || null,
            tags: parsedTags,
            isPinned,
          });
          setActiveNoteId(created.id);
          setNotes((prev) => [created, ...prev]);
        }
        dirtyRef.current = false;
        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
      }
    },
    [
      activeNoteId,
      candidateId,
      candidateName,
      content,
      isAuthenticated,
      isPinned,
      tagsText,
      title,
      workspaceId,
    ]
  );

  // Debounced autosave (1.2s)
  useEffect(() => {
    if (!isAuthenticated || !dirtyRef.current) return;
    const timer = setTimeout(() => {
      void persistNote(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, [title, content, tagsText, isPinned, workspaceId, isAuthenticated, persistNote]);

  const insertMarkdown = (prefix: string, suffix = "") => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = content.slice(start, end) || "text";
    const next = `${content.slice(0, start)}${prefix}${selected}${suffix}${content.slice(end)}`;
    dirtyRef.current = true;
    setContent(next);
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    }, 0);
  };

  const handleDeleteNote = async (id: string) => {
    try {
      await workspaceService.deleteNote(id);
      const remaining = notes.filter((n) => n.id !== id);
      setNotes(remaining);
      if (remaining.length > 0) {
        selectNote(remaining[0]);
      } else {
        startNewNote();
      }
    } catch {
      // Ignore
    }
  };

  if (!isAuthenticated) {
    return (
      <GlassCard className="mt-8 text-center" hoverGlow={false}>
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
          <Lock className="h-5 w-5" />
        </div>
        <h3 className="font-display text-lg font-bold text-[#1A1745]">
          Private Research Notes
        </h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-[#5F6388]">
          Sign in with Google to save private Markdown notes, pin key observations,
          and organize candidate research across your workspaces.
        </p>
        <Link
          to="/login"
          className="mt-4 inline-flex items-center gap-2 rounded-[14px] bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-5 py-2.5 text-xs font-semibold text-white shadow-sm"
        >
          Sign in with Google
        </Link>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="mt-8" hoverGlow={false}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9D5FF]/70 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
            <StickyNote className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#1A1745] sm:text-lg">
              Private Candidate Notes
            </h3>
            <p className="text-xs text-[#5F6388]">
              Markdown supported · Autosaves to your PostgreSQL workspace
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {saveStatus === "saving" && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#5F6388]">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4C2FE5]" />
              Saving...
            </span>
          )}
          {saveStatus === "saved" && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
              <Check className="h-3.5 w-3.5" />
              Saved
            </span>
          )}
          {saveStatus === "error" && (
            <span className="text-xs font-semibold text-[#DC2626]">Save failed</span>
          )}
          <button
            type="button"
            onClick={startNewNote}
            className="inline-flex items-center gap-1 rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] px-3 py-1.5 text-xs font-semibold text-[#4C2FE5] transition hover:border-[#8B6CFF]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Note</span>
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="mt-4 h-40 animate-pulse rounded-2xl bg-[#F3F0FF]/70" />
      ) : (
        <div className="mt-5 grid gap-5 lg:grid-cols-12">
          {/* Existing notes list */}
          {notes.length > 0 && (
            <div className="space-y-2 lg:col-span-4">
              {notes.map((note) => (
                <div
                  key={note.id}
                  className={cn(
                    "group flex items-start justify-between gap-2 rounded-2xl border p-3 transition",
                    activeNoteId === note.id
                      ? "border-[#4C2FE5] bg-[#F3F0FF]"
                      : "border-[#D9D5FF] bg-[#FAFAFF] hover:border-[#8B6CFF]"
                  )}
                >
                  <button
                    type="button"
                    onClick={() => selectNote(note)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div className="flex items-center gap-1.5">
                      {note.isPinned && <Pin className="h-3 w-3 shrink-0 text-[#4C2FE5]" />}
                      <span className="truncate text-xs font-bold text-[#1A1745]">
                        {note.title}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-[#5F6388]">
                      {note.content || "Empty note"}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteNote(note.id)}
                    aria-label="Delete note"
                    className="rounded-lg p-1 text-[#5F6388] opacity-60 transition hover:bg-[#EF4444]/10 hover:text-[#EF4444] group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Markdown Editor */}
          <div className={cn("space-y-3", notes.length > 0 ? "lg:col-span-8" : "lg:col-span-12")}>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  dirtyRef.current = true;
                  setTitle(e.target.value);
                }}
                placeholder="Note title..."
                className="min-w-[200px] flex-1 rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3.5 py-2 text-sm font-semibold text-[#1A1745] focus:border-[#4C2FE5] focus:outline-none"
              />

              <select
                value={workspaceId}
                onChange={(e) => {
                  dirtyRef.current = true;
                  setWorkspaceId(e.target.value);
                }}
                aria-label="Assign note to workspace"
                className="rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2 text-xs font-medium text-[#1A1745] focus:border-[#4C2FE5] focus:outline-none"
              >
                <option value="">No Workspace</option>
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.title}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  dirtyRef.current = true;
                  setIsPinned((prev) => !prev);
                }}
                aria-pressed={isPinned}
                className={cn(
                  "inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-semibold transition",
                  isPinned
                    ? "border-[#4C2FE5] bg-[#F3F0FF] text-[#4C2FE5]"
                    : "border-[#D9D5FF] bg-white text-[#5F6388]"
                )}
              >
                <Pin className="h-3.5 w-3.5" />
                <span>{isPinned ? "Pinned" : "Pin"}</span>
              </button>
            </div>

            {/* Formatting Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-2.5 py-1.5">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => insertMarkdown("**", "**")}
                  title="Bold"
                  className="rounded-lg p-1.5 text-[#5F6388] hover:bg-[#F3F0FF] hover:text-[#4C2FE5]"
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown("*", "*")}
                  title="Italic"
                  className="rounded-lg p-1.5 text-[#5F6388] hover:bg-[#F3F0FF] hover:text-[#4C2FE5]"
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown("## ")}
                  title="Heading"
                  className="rounded-lg p-1.5 text-[#5F6388] hover:bg-[#F3F0FF] hover:text-[#4C2FE5]"
                >
                  <Heading2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => insertMarkdown("- ")}
                  title="Bullet list"
                  className="rounded-lg p-1.5 text-[#5F6388] hover:bg-[#F3F0FF] hover:text-[#4C2FE5]"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPreviewMode((prev) => !prev)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition",
                  previewMode
                    ? "bg-[#4C2FE5] text-white"
                    : "text-[#5F6388] hover:bg-[#F3F0FF] hover:text-[#1A1745]"
                )}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>{previewMode ? "Edit" : "Preview"}</span>
              </button>
            </div>

            {previewMode ? (
              <div className="min-h-[160px] rounded-2xl border border-[#D9D5FF] bg-[#FAFAFF] p-4">
                {content.trim() ? (
                  <MarkdownRenderer content={content} />
                ) : (
                  <p className="text-xs text-[#5F6388]">Nothing to preview yet.</p>
                )}
              </div>
            ) : (
              <textarea
                ref={textareaRef}
                rows={6}
                value={content}
                onChange={(e) => {
                  dirtyRef.current = true;
                  setContent(e.target.value);
                }}
                placeholder="Write Markdown notes on affidavit findings, asset changes, constituency history..."
                className="w-full rounded-2xl border border-[#D9D5FF] bg-[#FAFAFF] p-3.5 text-sm leading-relaxed text-[#1A1745] placeholder:text-[#5F6388]/70 focus:border-[#4C2FE5] focus:outline-none"
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                type="text"
                value={tagsText}
                onChange={(e) => {
                  dirtyRef.current = true;
                  setTagsText(e.target.value);
                }}
                placeholder="Tags (comma-separated, e.g. assets, 2024, priority)"
                className="min-w-[220px] flex-1 rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-1.5 text-xs text-[#1A1745] focus:border-[#4C2FE5] focus:outline-none"
              />

              <button
                type="button"
                onClick={() => void persistNote(false)}
                disabled={saveStatus === "saving"}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-105 disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" />
                <span>Save Note</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </GlassCard>
  );
};
