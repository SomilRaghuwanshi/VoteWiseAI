import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  Clock,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { getApiErrorMessage } from "@/services/api";
import { workspaceService } from "@/services/workspace.service";
import { AdminAnalyticsData } from "@/types/workspace";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { GlassCard } from "@/components/GlassCard";
import { Badge } from "@/components/ui/badge";

function summarizeUserAgent(ua: string | null): string {
  if (!ua) return "Unknown client";
  const browser = /Edg/i.test(ua)
    ? "Edge"
    : /Chrome/i.test(ua)
      ? "Chrome"
      : /Firefox/i.test(ua)
        ? "Firefox"
        : /Safari/i.test(ua)
          ? "Safari"
          : "Browser";
  const os = /Windows/i.test(ua)
    ? "Windows"
    : /Mac OS/i.test(ua)
      ? "macOS"
      : /Android/i.test(ua)
        ? "Android"
        : /iPhone|iPad/i.test(ua)
          ? "iOS"
          : /Linux/i.test(ua)
            ? "Linux"
            : "Device";
  return `${browser} · ${os}`;
}

export const AdminAnalytics: React.FC = () => {
  const { isHindi } = useLanguage();
  const [data, setData] = useState<AdminAnalyticsData | null>(null);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnalytics = useCallback(() => {
    setIsLoading(true);
    setError(null);
    workspaceService
      .getAdminAnalytics()
      .then((res) => setData(res))
      .catch((err) => {
        setError(getApiErrorMessage(err, "Unable to load admin login analytics."));
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const filteredUsers = useMemo(() => {
    if (!data?.users) return [];
    const needle = query.trim().toLowerCase();
    if (!needle) return data.users;
    return data.users.filter(
      (u) =>
        u.name.toLowerCase().includes(needle) ||
        u.email.toLowerCase().includes(needle)
    );
  }, [data?.users, query]);

  const summary = data?.summary;

  return (
    <WorkspaceShell
      title={isHindi ? "एडमिन लॉगिन विश्लेषण" : "Admin Login Analytics"}
      subtitle={
        isHindi
          ? "केवल एडमिन के लिए: पंजीकृत उपयोगकर्ता, सक्रिय सत्र और प्लेटफ़ॉर्म उपयोग।"
          : "Owner-only visibility into signed-in users, active sessions, and platform usage."
      }
      actions={
        <button
          type="button"
          onClick={loadAnalytics}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9D5FF] bg-white px-4 py-2 text-xs font-semibold text-[#4C2FE5] shadow-sm transition hover:border-[#8B6CFF] hover:bg-[#F3F0FF] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
          <span>{isHindi ? "रीफ़्रेश करें" : "Refresh"}</span>
        </button>
      }
    >
      {isLoading ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80"
              />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-[24px] border border-[#D9D5FF] bg-white/80" />
        </div>
      ) : error ? (
        <GlassCard padding="md" hoverGlow={false} className="border-[#EF4444]/35">
          <div className="flex items-start gap-3 text-sm text-[#DC2626]">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-bold">
                {isHindi ? "एडमिन डेटा लोड नहीं हो सका" : "Unable to access Admin Analytics"}
              </p>
              <p className="mt-1 text-xs">{error}</p>
            </div>
          </div>
        </GlassCard>
      ) : summary ? (
        <div className="space-y-7">
          {/* Headline KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: isHindi ? "कुल लॉगिन उपयोगकर्ता" : "Total Signed-In Users",
                value: summary.totalUsers,
                sub: isHindi
                  ? `30 दिनों में सक्रिय: ${summary.activeLast30d}`
                  : `${summary.activeLast30d} active in 30d`,
                icon: Users,
              },
              {
                label: isHindi ? "पिछले 24 घंटे" : "Active (Last 24h)",
                value: summary.activeLast24h,
                sub: isHindi ? "दैनिक सक्रिय उपयोगकर्ता" : "Daily active logins",
                icon: Clock,
              },
              {
                label: isHindi ? "पिछले 7 दिन" : "Active (Last 7d)",
                value: summary.activeLast7d,
                sub: isHindi ? "साप्ताहिक सक्रिय उपयोगकर्ता" : "Weekly active logins",
                icon: Activity,
              },
              {
                label: isHindi ? "कुल लॉगिन सत्र" : "Total Login Sessions",
                value: summary.totalSessions,
                sub: isHindi
                  ? `${summary.activeSessions} वर्तमान में सक्रिय`
                  : `${summary.activeSessions} currently active`,
                icon: ShieldCheck,
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <GlassCard key={card.label} padding="sm" hoverGlow={false} className="sm:p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#5F6388]">
                      {card.label}
                    </span>
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
                      <Icon className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="mt-2 font-display text-3xl font-extrabold text-[#1A1745]">
                    {card.value}
                  </div>
                  <p className="mt-1 text-[11px] text-[#5F6388]">{card.sub}</p>
                </GlassCard>
              );
            })}
          </div>

          {/* Platform Activity Summary Strip */}
          <GlassCard padding="sm" hoverGlow={false} className="sm:p-5">
            <div className="grid grid-cols-2 gap-4 text-center sm:grid-cols-5">
              {[
                { label: isHindi ? "वर्कस्पेस" : "Workspaces", val: summary.totalWorkspaces },
                { label: isHindi ? "बुकमार्क" : "Bookmarks", val: summary.totalBookmarks },
                { label: isHindi ? "तुलनाएँ" : "Saved Comparisons", val: summary.totalSavedComparisons },
                { label: isHindi ? "खोज इतिहास" : "Recorded Searches", val: summary.totalSearches },
                { label: isHindi ? "डाउनलोड" : "Reports Exported", val: summary.totalDownloads },
              ].map((stat, statIdx) => (
                <div
                  key={stat.label}
                  className={`rounded-2xl border border-[#D9D5FF]/70 bg-[#FAFAFF] p-3 ${
                    statIdx === 4 ? "col-span-2 sm:col-span-1" : ""
                  }`}
                >
                  <div className="font-display text-xl font-extrabold text-[#4C2FE5]">{stat.val}</div>
                  <div className="mt-0.5 text-[11px] font-semibold text-[#5F6388]">{stat.label}</div>
                </div>
              ))}
            </div>
          </GlassCard>

          {/* Registered Users List */}
          <GlassCard padding="md" hoverGlow={false}>
            <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-display text-lg font-bold text-[#1A1745]">
                  {isHindi ? "लॉगिन किए गए उपयोगकर्ता" : "Registered Users"} ({filteredUsers.length})
                </h2>
                <p className="text-xs text-[#5F6388]">
                  {isHindi
                    ? "नवीनतम लॉगिन के अनुसार क्रमबद्ध"
                    : "Ordered by most recent Google sign-in"}
                </p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5F6388]" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={isHindi ? "नाम या ईमेल खोजें..." : "Filter by name or email..."}
                  className="w-full rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] py-2 pl-9 pr-3 text-xs text-[#1A1745] focus:border-[#4C2FE5] focus:outline-none"
                />
              </div>
            </div>

            {filteredUsers.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#5F6388]">
                {isHindi ? "कोई उपयोगकर्ता नहीं मिला।" : "No matching users found."}
              </p>
            ) : (
              <>
                {/* Mobile Card List (<768px) */}
                <div className="space-y-3 md:hidden">
                  {filteredUsers.map((u) => (
                    <div
                      key={u.id}
                      className="rounded-2xl border border-[#D9D5FF]/80 bg-[#FAFAFF] p-3.5 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        {u.profileImage ? (
                          <img
                            src={u.profileImage}
                            alt={u.name}
                            className="h-9 w-9 shrink-0 rounded-full border border-[#D9D5FF] object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#4C2FE5] text-[11px] font-bold text-white">
                            {u.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-[#1A1745]">{u.name}</p>
                          <p className="truncate text-[11px] text-[#5F6388]">{u.email}</p>
                        </div>
                      </div>
                      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-[#D9D5FF]/60 pt-2.5 text-center">
                        <div>
                          <span className="block text-[10px] text-[#5F6388]">
                            {isHindi ? "सत्र" : "Sessions"}
                          </span>
                          <span className="font-bold text-[#1A1745]">{u._count.sessions}</span>
                        </div>
                        <div>
                          <span className="block text-[10px] text-[#5F6388]">
                            {isHindi ? "वर्कस्पेस" : "Workspaces"}
                          </span>
                          <span className="font-bold text-[#1A1745]">{u._count.workspaces}</span>
                        </div>
                        <div>
                          <span className="block text-[10px] text-[#5F6388]">
                            {isHindi ? "दृश्य/खोज" : "Views/Search"}
                          </span>
                          <span className="font-bold text-[#4C2FE5]">
                            {u.statistics?.candidatesViewed ?? 0} / {u.statistics?.totalSearches ?? 0}
                          </span>
                        </div>
                      </div>
                      <div className="mt-2 text-[10px] text-[#5F6388]">
                        {isHindi ? "अंतिम लॉगिन:" : "Last login:"}{" "}
                        {new Date(u.lastLogin).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tablet & Desktop Table (>=768px) */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#D9D5FF] text-[11px] font-bold uppercase tracking-wider text-[#5F6388]">
                        <th className="py-2.5 pr-4">{isHindi ? "उपयोगकर्ता" : "User"}</th>
                        <th className="py-2.5 px-3">{isHindi ? "सत्र" : "Sessions"}</th>
                        <th className="py-2.5 px-3">{isHindi ? "वर्कस्पेस" : "Workspaces"}</th>
                        <th className="py-2.5 px-3">{isHindi ? "खोज / दृश्य" : "Views / Searches"}</th>
                        <th className="py-2.5 pl-3">{isHindi ? "अंतिम लॉगिन" : "Last Login"}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D9D5FF]/60">
                      {filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-[#F3F0FF]/40">
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-2.5">
                              {u.profileImage ? (
                                <img
                                  src={u.profileImage}
                                  alt={u.name}
                                  className="h-8 w-8 rounded-full border border-[#D9D5FF] object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#4C2FE5] text-[11px] font-bold text-white">
                                  {u.name.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-[#1A1745]">{u.name}</p>
                                <p className="truncate text-[11px] text-[#5F6388]">{u.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-3 font-semibold text-[#1A1745]">
                            {u._count.sessions}
                          </td>
                          <td className="py-3 px-3 font-semibold text-[#1A1745]">
                            {u._count.workspaces}
                          </td>
                          <td className="py-3 px-3 text-[#5F6388]">
                            {u.statistics?.candidatesViewed ?? 0} / {u.statistics?.totalSearches ?? 0}
                          </td>
                          <td className="py-3 pl-3 text-[#5F6388]">
                            {new Date(u.lastLogin).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </GlassCard>

          {/* Recent Login Sessions */}
          <GlassCard padding="md" hoverGlow={false}>
            <h2 className="mb-4 font-display text-lg font-bold text-[#1A1745]">
              {isHindi ? "हालिया लॉगिन सत्र" : "Recent Login Sessions"}
            </h2>
            <div className="space-y-2.5">
              {data.recentSessions.map((sess) => {
                const isRevoked = Boolean(sess.revokedAt);
                const isExpired = new Date(sess.expiresAt).getTime() <= Date.now();
                return (
                  <div
                    key={sess.id}
                    className="flex flex-col justify-between gap-2 rounded-2xl border border-[#D9D5FF]/70 bg-[#FAFAFF] p-3 text-xs sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-[#1A1745]">
                        {sess.user.name}{" "}
                        <span className="font-normal text-[#5F6388]">({sess.user.email})</span>
                      </p>
                      <p className="text-[11px] text-[#5F6388]">
                        {summarizeUserAgent(sess.userAgent)} ·{" "}
                        {new Date(sess.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <Badge
                      variant={isRevoked || isExpired ? "outline" : "blue"}
                      className="shrink-0 text-[10px]"
                    >
                      {isRevoked
                        ? isHindi
                          ? "लॉगआउट"
                          : "Logged Out"
                        : isExpired
                          ? isHindi
                            ? "समाप्त"
                            : "Expired"
                          : isHindi
                            ? "सक्रिय"
                            : "Active"}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </GlassCard>
        </div>
      ) : null}
    </WorkspaceShell>
  );
};
