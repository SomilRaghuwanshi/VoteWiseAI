import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Check, Loader2, Save, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/hooks/useTheme";
import { searchService } from "@/services/search.service";
import { workspaceService } from "@/services/workspace.service";
import { clearAuthTokens } from "@/services/api";
import { UserPreference } from "@/types/workspace";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { GlassCard } from "@/components/GlassCard";

export const SettingsPage: React.FC = () => {
  const navigate = useNavigate();
  const { setPreferences, setUser } = useAuth();
  const { setTheme } = useTheme();
  const { setLanguage, t } = useLanguage();
  const [form, setForm] = useState<Partial<UserPreference>>({
    theme: "light",
    language: "en",
    emailNotifications: true,
    electionAlerts: true,
    defaultState: "",
    defaultElectionYear: 2024,
    defaultDashboard: "overview",
    profilePublic: false,
    trackSearchHistory: true,
  });
  const [states, setStates] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([workspaceService.getSettings(), searchService.getFilterOptions()])
      .then(([prefs, opts]) => {
        if (!active) return;
        setForm({
          ...prefs,
          defaultState: prefs.defaultState || "",
        });
        setStates(opts.states);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      const updated = await workspaceService.updateSettings({
        theme: form.theme,
        language: form.language,
        emailNotifications: form.emailNotifications,
        electionAlerts: form.electionAlerts,
        defaultState: form.defaultState || null,
        defaultElectionYear: form.defaultElectionYear || null,
        defaultDashboard: form.defaultDashboard,
        profilePublic: form.profilePublic,
        trackSearchHistory: form.trackSearchHistory,
      });
      setPreferences(updated);
      if (updated.language === "hi" || updated.language === "en") {
        setLanguage(updated.language);
      }
      if (updated.theme === "dark" || updated.theme === "light") {
        setTheme(updated.theme);
      } else if (updated.theme === "system") {
        const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches;
        setTheme(prefersDark ? "dark" : "light");
      }
      setSavedNotice(true);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await workspaceService.deleteAccount();
      clearAuthTokens();
      setUser(null);
      setPreferences(null);
      navigate("/", { replace: true });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <WorkspaceShell
      title={t.settings.title}
      subtitle={t.settings.subtitle}
    >
      {isLoading ? (
        <div className="h-80 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80" />
      ) : (
        <div className="space-y-6">
          <GlassCard padding="md" hoverGlow={false}>
            <form onSubmit={handleSave} className="space-y-6">
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1A1745]">
                    {t.settings.theme}
                  </label>
                  <select
                    value={form.theme || "light"}
                    onChange={(e) =>
                      setForm({ ...form, theme: e.target.value as "light" | "dark" | "system" })
                    }
                    className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2.5 text-xs text-[#1A1745]"
                  >
                    <option value="light">{t.settings.brightMode}</option>
                    <option value="dark">{t.settings.darkMode}</option>
                    <option value="system">{t.settings.systemDefault}</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1A1745]">
                    {t.settings.language}
                  </label>
                  <select
                    value={form.language || "en"}
                    onChange={(e) => {
                      const nextLang = e.target.value === "hi" ? "hi" : "en";
                      setForm({ ...form, language: nextLang });
                      setLanguage(nextLang);
                    }}
                    className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2.5 text-xs text-[#1A1745]"
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi (हिन्दी)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1A1745]">
                    {t.settings.defaultState}
                  </label>
                  <select
                    value={form.defaultState || ""}
                    onChange={(e) => setForm({ ...form, defaultState: e.target.value })}
                    className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2.5 text-xs text-[#1A1745]"
                  >
                    <option value="">{t.settings.allIndia}</option>
                    {states.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1A1745]">
                    {t.settings.defaultElectionYear}
                  </label>
                  <input
                    type="number"
                    min={1950}
                    max={2050}
                    value={form.defaultElectionYear ?? ""}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        defaultElectionYear: e.target.value ? parseInt(e.target.value, 10) : null,
                      })
                    }
                    placeholder="e.g. 2024"
                    className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2.5 text-xs text-[#1A1745]"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#1A1745]">
                    {t.settings.defaultDashboardView}
                  </label>
                  <select
                    value={form.defaultDashboard || "overview"}
                    onChange={(e) => setForm({ ...form, defaultDashboard: e.target.value })}
                    className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-2.5 text-xs text-[#1A1745]"
                  >
                    <option value="overview">{t.settings.overview}</option>
                    <option value="workspaces">{t.settings.researchWorkspaces}</option>
                    <option value="bookmarks">{t.settings.bookmarks}</option>
                    <option value="activity">{t.settings.activityTimeline}</option>
                  </select>
                </div>
              </div>

              {/* Toggles */}
              <div className="space-y-3 border-t border-[#D9D5FF]/70 pt-5">
                {[
                  {
                    key: "emailNotifications" as const,
                    label: t.settings.emailNotifications,
                    desc: t.settings.emailNotificationsDesc,
                  },
                  {
                    key: "electionAlerts" as const,
                    label: t.settings.electionAlerts,
                    desc: t.settings.electionAlertsDesc,
                  },
                  {
                    key: "trackSearchHistory" as const,
                    label: t.settings.trackSearchHistory,
                    desc: t.settings.trackSearchHistoryDesc,
                  },
                  {
                    key: "profilePublic" as const,
                    label: t.settings.profilePublic,
                    desc: t.settings.profilePublicDesc,
                  },
                ].map((toggle) => (
                  <label
                    key={toggle.key}
                    className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-[#D9D5FF]/80 bg-[#FAFAFF] p-3.5"
                  >
                    <div>
                      <div className="text-xs font-bold text-[#1A1745]">{toggle.label}</div>
                      <div className="text-[11px] text-[#5F6388]">{toggle.desc}</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(form[toggle.key])}
                      onChange={(e) => setForm({ ...form, [toggle.key]: e.target.checked })}
                      className="h-4 w-4 accent-[#4C2FE5]"
                    />
                  </label>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-5 py-2.5 text-xs font-semibold text-white shadow-sm disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  <span>{t.settings.savePreferences}</span>
                </button>
                {savedNotice && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D]">
                    <Check className="h-3.5 w-3.5" />
                    {t.settings.settingsSaved}
                  </span>
                )}
              </div>
            </form>
          </GlassCard>

          {/* Danger Zone: Delete Account */}
          <GlassCard padding="md" hoverGlow={false} className="border-[#EF4444]/40">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#DC2626]">
                  <AlertTriangle className="h-4 w-4" />
                  {t.settings.deleteAccount}
                </h2>
                <p className="mt-1 text-xs text-[#5F6388]">
                  {t.settings.deleteAccountDesc}
                </p>
              </div>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="shrink-0 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-4 py-2 text-xs font-semibold text-[#DC2626]"
                >
                  {t.settings.deleteAccount}
                </button>
              ) : (
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-xl border border-[#D9D5FF] px-3 py-2 text-xs font-semibold text-[#5F6388]"
                  >
                    {t.settings.cancel}
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void handleDeleteAccount()}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#EF4444] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>{deleting ? t.settings.deleting : t.settings.confirmDelete}</span>
                  </button>
                </div>
              )}
            </div>
          </GlassCard>
        </div>
      )}
    </WorkspaceShell>
  );
};
