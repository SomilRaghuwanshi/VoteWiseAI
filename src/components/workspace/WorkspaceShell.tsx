import React from "react";
import { NavLink } from "react-router-dom";
import {
  Activity,
  Bookmark,
  Download,
  FolderKanban,
  History,
  Layers,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  User,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { cn } from "@/lib/utils";

interface WorkspaceShellProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  title,
  subtitle,
  actions,
  children,
}) => {
  const { user } = useAuth();
  const { isHindi, t } = useLanguage();

  const workspaceNavItems = [
    { label: t.workspaceNav.dashboard, to: "/dashboard", icon: LayoutDashboard },
    { label: t.workspaceNav.workspaces, to: "/workspaces", icon: FolderKanban },
    { label: t.workspaceNav.bookmarks, to: "/bookmarks", icon: Bookmark },
    { label: t.workspaceNav.collections, to: "/collections", icon: Layers },
    { label: t.workspaceNav.activity, to: "/activity", icon: Activity },
    { label: t.workspaceNav.searchHistory, to: "/search-history", icon: History },
    { label: t.workspaceNav.downloads, to: "/downloads", icon: Download },
    { label: t.workspaceNav.profile, to: "/profile", icon: User },
    { label: t.workspaceNav.settings, to: "/settings", icon: Settings },
    ...(user?.isAdmin
      ? [
          {
            label: isHindi ? "एडमिन विश्लेषण" : "Admin Analytics",
            to: "/admin",
            icon: ShieldCheck,
          },
        ]
      : []),
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Mobile / Tablet horizontal nav */}
      <nav
        aria-label="Workspace navigation"
        className="no-scrollbar mb-6 flex items-center gap-2 overflow-x-auto pb-1 lg:hidden"
      >
        {workspaceNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all",
                  isActive
                    ? "border-[#4C2FE5] bg-[#F3F0FF] text-[#4C2FE5]"
                    : "border-[#D9D5FF] bg-white/85 text-[#5F6388] hover:border-[#8B6CFF] hover:text-[#1A1745]"
                )
              }
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:col-span-3 lg:block">
          <div className="sticky top-24 space-y-4 rounded-[24px] border border-[#D9D5FF] bg-white/90 p-4 shadow-glass backdrop-blur-xl">
            {user && (
              <div className="flex items-center gap-3 border-b border-[#D9D5FF]/70 pb-4">
                {user.profileImage ? (
                  <img
                    src={user.profileImage}
                    alt={user.name}
                    className="h-10 w-10 rounded-full border border-[#D9D5FF] object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] text-xs font-bold text-white">
                    {user.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-bold text-[#1A1745]">
                    {user.name}
                  </p>
                  <p className="truncate text-[11px] text-[#5F6388]">{user.email}</p>
                </div>
              </div>
            )}

            <nav aria-label="Workspace sidebar" className="space-y-1">
              {workspaceNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all",
                        isActive
                          ? "border border-[#D9D5FF] bg-[#F3F0FF] font-semibold text-[#4C2FE5]"
                          : "text-[#5F6388] hover:bg-[#F3F0FF]/70 hover:text-[#1A1745]"
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <div className="min-w-0 lg:col-span-9">
          <div className="mb-7 flex flex-col justify-between gap-4 border-b border-[#D9D5FF]/70 pb-5 sm:flex-row sm:items-center">
            <div>
              <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#1A1745] sm:text-3xl">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 text-sm text-[#5F6388]">{subtitle}</p>
              )}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
          </div>

          {children}
        </div>
      </div>
    </div>
  );
};
