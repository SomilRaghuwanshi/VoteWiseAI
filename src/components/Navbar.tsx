import React, { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Github, Menu, Moon, Sun, X } from "lucide-react";
import logoMarkImg from "@/assets/logo-mark.png";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

const navItems = [
  { label: "Home", to: "/" },
  { label: "Compare", to: "/compare" },
  { label: "Candidates", to: "/candidates" },
  { label: "About", to: "/about" },
];

/**
 * Floating semi-transparent navbar with blur background, sticky scroll behavior,
 * and Day/Night theme toggle.
 */
export const Navbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isDark, toggleTheme } = useTheme();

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
              className={({ isActive }) =>
                cn(
                  "rounded-xl px-4 py-2 text-sm font-medium transition-all duration-200",
                  isActive
                    ? "bg-[#F3F0FF] text-[#4C2FE5] font-semibold border border-[#D9D5FF]"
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
            <span>GitHub</span>
          </a>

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
                        ? "bg-[#F3F0FF] text-[#4C2FE5] border border-[#D9D5FF]"
                        : "text-[#5F6388] hover:bg-[#F3F0FF]/60 hover:text-[#1A1745]"
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}

              <div className="pt-2">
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
