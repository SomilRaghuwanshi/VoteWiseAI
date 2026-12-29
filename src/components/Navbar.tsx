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

/**
 * Floating semi-transparent navbar with desktop layout preserved on >=1024px,
 * and a slide-in drawer + persistent logo and profile/login for tablet & mobile.
 */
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

  // Lock background scroll & close drawer on Escape when tablet/mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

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
    <>
      <header className="sticky top-3 z-50 px-3 sm:px-6 lg:px-8">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 rounded-2xl border border-[#D9D5FF]/90 bg-white/80 px-3 shadow-[0_8px_30px_rgba(76,47,229,0.08)] backdrop-blur-xl sm:h-[72px] sm:px-6">
          {/* Brand Logo (always visible) */}
          <Link
            to="/"
            className="group flex shrink-0 items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C2FE5]/40 sm:gap-2.5"
            aria-label="VoteWise AI Home"
          >
            <img
              src={logoMarkImg}
              alt="VoteWise AI"
              className="h-8 w-8 object-contain transition-transform duration-300 group-hover:scale-105 sm:h-9 sm:w-9"
            />
            <span className="font-display text-base font-extrabold tracking-tight text-[#1A1745] sm:text-xl">
              VoteWise <span className="text-[#4C2FE5]">AI</span>
            </span>
          </Link>

          {/* Desktop Links (>=1024px unchanged) */}
          <nav className="hidden items-center gap-1.5 lg:flex" aria-label="Primary navigation">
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
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <a
              href="https://github.com/SomilRaghuwanshi"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden items-center gap-1.5 rounded-[14px] border border-[#D9D5FF] bg-white px-3.5 py-2 text-xs font-semibold text-[#5F6388] transition-all duration-200 hover:border-[#8B6CFF] hover:bg-[#F3F0FF] hover:text-[#1A1745] lg:inline-flex"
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
                "hidden h-10 items-center justify-center rounded-[14px] border border-[#D9D5FF] bg-white px-2.5 text-xs font-bold shadow-sm transition-all duration-200 hover:scale-[1.04] hover:border-[#8B6CFF] hover:bg-[#F3F0FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C2FE5]/40 sm:inline-flex",
                isHindi ? "bg-[#F3F0FF] text-[#4C2FE5]" : "text-[#1A1745]"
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

            {/* Auth Action: Always visible on mobile, tablet, and desktop */}
            {isLoading && !isAuthenticated && (
              <div
                aria-hidden="true"
                className="h-10 w-16 animate-pulse rounded-[14px] border border-[#D9D5FF] bg-[#F3F0FF]/70 sm:w-24 dark:border-[#2C2F5A] dark:bg-[#171936]"
              />
            )}

            {!isLoading && !isAuthenticated && (
              <Link
                to="/login"
                className="inline-flex h-10 items-center gap-1.5 rounded-[14px] bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-3 py-2 text-xs font-semibold text-white shadow-[0_8px_22px_-6px_rgba(76,47,229,0.5)] transition-all duration-200 hover:scale-[1.02] hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C2FE5]/50 sm:px-4"
              >
                <LogIn className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">{isHindi ? "लॉगिन" : "Sign in"}</span>
                <span className="hidden sm:inline">{t.nav.signInWithGoogle}</span>
              </Link>
            )}

            {isAuthenticated && user && (
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-label="User account menu"
                  className="flex h-10 items-center gap-2 rounded-[14px] border border-[#D9D5FF] bg-white py-1.5 pl-1.5 pr-2 text-xs font-semibold text-[#1A1745] shadow-sm transition hover:border-[#8B6CFF] hover:bg-[#F3F0FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C2FE5]/40 sm:pr-2.5"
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
                  <span className="hidden max-w-[110px] truncate lg:inline">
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

            {/* Hamburger Trigger (shown on tablet <1024px & mobile) */}
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#1A1745] transition hover:bg-[#E8E2FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C2FE5]/40 lg:hidden"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Smooth Slide-In Tablet/Mobile Drawer with Backdrop (<1024px) */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
              className="fixed inset-0 bg-[#090814]/45 backdrop-blur-sm"
              aria-hidden="true"
            />

            {/* Slide-in Panel */}
            <motion.aside
              id="mobile-nav-drawer"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="fixed inset-y-0 right-0 flex w-[min(86vw,340px)] flex-col overflow-y-auto border-l border-[#D9D5FF] bg-white/95 p-5 shadow-2xl backdrop-blur-2xl dark:border-[#2C2F5A] dark:bg-[#0F0E24]/95"
            >
              <div className="flex items-center justify-between border-b border-[#D9D5FF]/70 pb-4 dark:border-[#2C2F5A]">
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2.5"
                >
                  <img src={logoMarkImg} alt="VoteWise AI" className="h-8 w-8 object-contain" />
                  <span className="font-display text-lg font-extrabold tracking-tight text-[#1A1745] dark:text-[#F4F3FF]">
                    VoteWise <span className="text-[#4C2FE5]">AI</span>
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation menu"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#1A1745] transition hover:bg-[#E8E2FF] dark:border-[#2C2F5A] dark:bg-[#191B3A] dark:text-[#F4F3FF]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <nav aria-label="Mobile navigation" className="mt-4 space-y-1.5">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === "/"}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "flex min-h-[44px] items-center rounded-xl px-4 py-2.5 text-sm font-semibold transition-all",
                        isActive
                          ? "border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]"
                          : "text-[#5F6388] hover:bg-[#F3F0FF]/60 hover:text-[#1A1745] dark:text-[#B4B9DF]"
                      )
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>

              {isAuthenticated && user ? (
                <div className="mt-5 space-y-1 border-t border-[#D9D5FF]/70 pt-4 dark:border-[#2C2F5A]">
                  <p className="px-4 pb-1 text-[11px] font-bold uppercase tracking-wider text-[#5F6388]">
                    {user.name}
                  </p>
                  {[
                    { label: t.nav.dashboard, to: "/dashboard", icon: LayoutDashboard },
                    { label: t.nav.researchWorkspace, to: "/workspaces", icon: FolderKanban },
                    { label: t.nav.bookmarks, to: "/bookmarks", icon: Bookmark },
                    { label: t.nav.collections, to: "/collections", icon: Layers },
                    { label: t.nav.profile, to: "/profile", icon: User },
                    { label: t.nav.settings, to: "/settings", icon: Settings },
                    ...(user.isAdmin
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
                        onClick={() => setMobileOpen(false)}
                        className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-4 py-2 text-sm font-semibold text-[#5F6388] hover:bg-[#F3F0FF] hover:text-[#4C2FE5] dark:text-[#B4B9DF]"
                      >
                        <Icon className="h-4 w-4 text-[#4C2FE5]" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-4 py-2 text-sm font-semibold text-[#EF4444] hover:bg-[#EF4444]/10"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>{t.nav.logout}</span>
                  </button>
                </div>
              ) : (
                <div className="mt-5 border-t border-[#D9D5FF]/70 pt-4 dark:border-[#2C2F5A]">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] py-2.5 text-sm font-semibold text-white shadow-sm"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>{t.nav.signInWithGoogle}</span>
                  </Link>
                </div>
              )}

              <div className="mt-auto space-y-2.5 border-t border-[#D9D5FF]/70 pt-4 dark:border-[#2C2F5A]">
                <button
                  type="button"
                  onClick={handleToggleLanguage}
                  className="flex min-h-[44px] w-full items-center justify-between rounded-xl border border-[#D9D5FF] bg-[#FAFAFF] px-4 py-2 text-xs font-bold text-[#1A1745] dark:border-[#2C2F5A] dark:bg-[#171936] dark:text-[#F4F3FF]"
                >
                  <span>{isHindi ? "भाषा / Language" : "Language / भाषा"}</span>
                  <span className="text-[#4C2FE5]">{isHindi ? "हिन्दी (Switch to EN)" : "English (हिन्दी)"}</span>
                </button>
                <a
                  href="https://github.com/SomilRaghuwanshi"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] py-2.5 text-xs font-semibold text-[#1A1745] dark:border-[#2C2F5A] dark:bg-[#171936] dark:text-[#F4F3FF]"
                >
                  <Github className="h-4 w-4 text-[#4C2FE5]" />
                  <span>GitHub Repository</span>
                </a>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
