import React, { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bookmark,
  ChevronDown,
  FolderKanban,
  Github,
  Layers,
  LayoutDashboard,
  LogIn,
  LogOut,
  Menu,
  Moon,
  Settings,
  ShieldCheck,
  Sun,
  User,
  X,
} from "lucide-react";
import logoMarkImg from "@/assets/logo-mark.png";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/hooks/useTheme";
import { workspaceService } from "@/services/workspace.service";
import { cn } from "@/lib/utils";

export const Navbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { isDark, toggleTheme } = useTheme();
  const { user, isAuthenticated, isLoading, logout, setPreferences } = useAuth();
  const { language, isHindi, toggleLanguage, t } = useLanguage();

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.profileImage]);

  const navItems = [
    { label: t.nav.home, to: "/" },
    { label: t.nav.explorer, to: "/explorer" },
    { label: t.nav.compare, to: "/compare" },
    { label: t.nav.candidates, to: "/candidates" },
    { label: t.nav.about, to: "/about" },
  ];

  const handleToggleLanguage = () => {
    const next = toggleLanguage();
    if (isAuthenticated) {
      void workspaceService
        .updateSettings({ language: next })
        .then((updated) => setPreferences(updated))
        .catch(() => {});
    }
  };

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileOpen(false);
    await logout();
    navigate("/");
  };

  const userInitials = user?.name
    ? user.name
        .split(" ")
        .map((w) => w[0])
        .filter(Boolean)
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "U";

  return (
    <header className="sticky top-3 z-50 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between rounded-2xl border border-[#D9D5FF]/90 bg-white/80 px-4 shadow-[0_8px_30px_rgba(76,47,229,0.08)] backdrop-blur-xl sm:h-[72px] sm:px-6">
        {/* Brand Logo */}
        <Link
          to="/"
          className="group flex items-center gap-2.5 focus-visible:outline-none"
          aria-label="VoteWise AI Home"
        >
          <img
            src={logoMarkImg}
            alt="VoteWise AI"
            className="h-8 w-8 object-contain transition-transform duration-300 group-hover:scale-105 sm:h-9 sm:w-9"
          />
          <span className="font-display text-lg font-extrabold tracking-tight text-[#1A1745] sm:text-xl">
            VoteWise <span className="text-[#4C2FE5]">AI</span>
          </span>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden items-center gap-1.5 md:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              onMouseEnter={() => {
                if (item.to === "/explorer") void import("@/pages/ElectionExplorer");
                else if (item.to === "/compare") void import("@/pages/Compare");
                else if (item.to === "/candidates") void import("@/pages/Candidate");
                else if (item.to === "/about") void import("@/pages/About");
              }}
              className={({ isActive }) =>
                cn(
                  "rounded-xl px-4 py-2 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "border border-[#D9D5FF] bg-[#F3F0FF] font-semibold text-[#4C2FE5]"
                    : "text-[#5F6388] hover:bg-[#F3F0FF]/70 hover:text-[#1A1745]"
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex items-center gap-2.5">
          <a
            href="https://github.com/SomilRaghuwanshi"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1.5 rounded-[14px] border border-[#D9D5FF] bg-white px-3.5 py-2 text-xs font-semibold text-[#5F6388] transition-all duration-200 hover:border-[#8B6CFF] hover:bg-[#F3F0FF] hover:text-[#1A1745] sm:inline-flex"
          >
            <Github className="h-3.5 w-3.5 text-[#4C2FE5]" />
            <span>{t.nav.github}</span>
          </a>

          {/* Language Toggle (EN / हिं) */}
          <button
            type="button"
            onClick={handleToggleLanguage}
            aria-label={isHindi ? t.nav.switchToEnglish : t.nav.switchToHindi}
            title={isHindi ? t.nav.switchToEnglish : t.nav.switchToHindi}
            className={cn(
              "inline-flex h-10 items-center justify-center rounded-[14px] border border-[#D9D5FF] bg-white px-2.5 text-xs font-bold shadow-sm transition-all duration-200 hover:scale-[1.04] hover:border-[#8B6CFF] hover:bg-[#F3F0FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C2FE5]/40",
              isHindi ? "text-[#4C2FE5] bg-[#F3F0FF]" : "text-[#1A1745]"
            )}
            data-lang={language}
          >
            {isHindi ? "हिं / EN" : "EN / हिं"}
          </button>

          {/* Day / Night Mode Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Switch to bright mode" : "Switch to dark mode"}
            aria-pressed={isDark}
            title={isDark ? "Switch to bright mode" : "Switch to dark mode"}
            className={cn(
              "inline-flex h-10 w-10 items-center justify-center rounded-[14px] border border-[#D9D5FF] bg-white shadow-sm transition-all duration-200 hover:scale-[1.04] hover:border-[#8B6CFF] hover:bg-[#F3F0FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C2FE5]/40",
              isDark ? "text-amber-300" : "text-[#4C2FE5]"
            )}
          >
            <AnimatePresence mode="wait" initial={false}>
              {isDark ? (
                <motion.span
                  key="sun"
                  initial={{ opacity: 0, rotate: -45, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 45, scale: 0.7 }}
                  transition={{ duration: 0.18 }}
                  className="inline-flex"
                >
                  <Sun className="h-[18px] w-[18px]" />
                </motion.span>
              ) : (
                <motion.span
                  key="moon"
                  initial={{ opacity: 0, rotate: 45, scale: 0.7 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: -45, scale: 0.7 }}
                  transition={{ duration: 0.18 }}
                  className="inline-flex"
                >
                  <Moon className="h-[18px] w-[18px]" />
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          {/* Auth Action: Sign in with Google OR Avatar Dropdown */}
          {isLoading && !isAuthenticated && (
            <div
              aria-hidden="true"
              className="hidden h-10 w-24 animate-pulse rounded-[14px] border border-[#D9D5FF] bg-[#F3F0FF]/70 sm:block dark:border-[#2C2F5A] dark:bg-[#171936]"
            />
          )}

          {!isLoading && !isAuthenticated && (
            <Link
              to="/login"
              className="hidden items-center gap-1.5 rounded-[14px] bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_22px_-6px_rgba(76,47,229,0.5)] transition-all duration-200 hover:scale-[1.02] hover:brightness-105 sm:inline-flex"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>{t.nav.signInWithGoogle}</span>
            </Link>
          )}

          {isAuthenticated && user && (
            <div ref={menuRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="flex items-center gap-2 rounded-[14px] border border-[#D9D5FF] bg-white py-1.5 pl-1.5 pr-2.5 text-xs font-semibold text-[#1A1745] shadow-sm transition hover:border-[#8B6CFF] hover:bg-[#F3F0FF]"
              >
                {user.profileImage && !avatarFailed ? (
                  <img
                    src={user.profileImage}
                    alt={user.name}
                    className="h-7 w-7 rounded-lg object-cover"
                    referrerPolicy="no-referrer"
                    fetchPriority="high"
                    onError={() => setAvatarFailed(true)}
                  />
                ) : (
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] text-[11px] font-bold text-white">
                    {userInitials}
                  </div>
                )}
                <span className="max-w-[110px] truncate hidden lg:inline">
                  {user.name.split(" ")[0]}
                </span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-[#5F6388] transition-transform",
                    menuOpen && "rotate-180"
                  )}
                />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-2xl border border-[#D9D5FF] bg-white/95 p-2 shadow-glass-elevated backdrop-blur-2xl"
                  >
                    <div className="border-b border-[#D9D5FF]/70 px-3 py-2.5">
                      <p className="truncate text-xs font-bold text-[#1A1745]">{user.name}</p>
                      <p className="truncate text-[11px] text-[#5F6388]">{user.email}</p>
                    </div>

                    <div className="mt-1.5 space-y-0.5">
                      {[
                        { label: t.nav.dashboard, to: "/dashboard", icon: LayoutDashboard },
                        { label: t.nav.profile, to: "/profile", icon: User },
                        { label: t.nav.researchWorkspace, to: "/workspaces", icon: FolderKanban },
                        { label: t.nav.bookmarks, to: "/bookmarks", icon: Bookmark },
                        { label: t.nav.collections, to: "/collections", icon: Layers },
                        { label: t.nav.settings, to: "/settings", icon: Settings },
                        ...(user?.isAdmin
                          ? [
                              {
                                label: isHindi ? "एडमिन विश्लेषण" : "Admin Analytics",
                                to: "/admin",
                                icon: ShieldCheck,
                              },
                            ]
                          : []),
                      ].map((item) => {
                        const Icon = item.icon;
                        return (
                          <Link
                            key={item.to}
                            to={item.to}
                            role="menuitem"
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#5F6388] transition hover:bg-[#F3F0FF] hover:text-[#4C2FE5]"
                          >
                            <Icon className="h-4 w-4" />
                            <span>{item.label}</span>
                          </Link>
                        );
                      })}
                    </div>

                    <div className="mt-1.5 border-t border-[#D9D5FF]/70 pt-1.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[#EF4444] transition hover:bg-[#EF4444]/10"
                      >
                        <LogOut className="h-4 w-4" />
                        <span>{t.nav.logout}</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#1A1745] transition hover:bg-[#E8E2FF] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="mx-auto mt-2 max-w-7xl overflow-hidden rounded-2xl border border-[#D9D5FF] bg-white/95 shadow-glass-elevated backdrop-blur-xl md:hidden"
          >
            <div className="space-y-1.5 px-4 py-4">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "block rounded-xl px-4 py-2.5 text-sm font-semibold transition-all",
                      isActive
                        ? "border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]"
                        : "text-[#5F6388] hover:bg-[#F3F0FF]/60 hover:text-[#1A1745]"
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}

              {isAuthenticated ? (
                <div className="space-y-1 border-t border-[#D9D5FF]/70 pt-2.5">
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-[#4C2FE5] hover:bg-[#F3F0FF]"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    <span>{t.nav.dashboard}</span>
                  </Link>
                  <Link
                    to="/workspaces"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-[#5F6388] hover:bg-[#F3F0FF]"
                  >
                    <FolderKanban className="h-4 w-4" />
                    <span>{t.nav.researchWorkspace}</span>
                  </Link>
                  <Link
                    to="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-[#5F6388] hover:bg-[#F3F0FF]"
                  >
                    <User className="h-4 w-4" />
                    <span>{t.nav.profile}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-[#EF4444] hover:bg-[#EF4444]/10"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{t.nav.logout}</span>
                  </button>
                </div>
              ) : (
                <div className="pt-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] py-2.5 text-xs font-semibold text-white"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>{t.nav.signInWithGoogle}</span>
                  </Link>
                </div>
              )}

              <div className="pt-1">
                <a
                  href="https://github.com/SomilRaghuwanshi"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] py-2.5 text-xs font-semibold text-[#1A1745]"
                >
                  <Github className="h-4 w-4 text-[#4C2FE5]" />
                  <span>GitHub Repository</span>
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
