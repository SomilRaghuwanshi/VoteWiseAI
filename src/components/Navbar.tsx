import React, { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Github, Menu, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";
import logoImg from "@/assets/logo.png";

const navItems = [
  { label: "Home", to: "/" },
  { label: "Compare", to: "/compare" },
  { label: "Candidates", to: "/candidates" },
  { label: "About", to: "/about" },
];

/**
 * Transparent glass navbar with VoteWise AI branding, rounded navigation pills,
 * minimal icons, and smooth hover animations.
 */
export const Navbar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#07111F]/75 backdrop-blur-2xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:h-[76px] sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link
          to="/"
          className="group flex items-center focus-visible:outline-none"
          aria-label="VoteWise AI Home"
        >
          <img
            src={logoImg}
            alt="VoteWise AI"
            className="h-8 w-auto object-contain transition-transform duration-300 group-hover:scale-105 sm:h-9"
          />
        </Link>

        {/* Desktop Links (Pill Style) */}
        <nav className="hidden items-center gap-1.5 md:flex rounded-full border border-white/[0.06] bg-white/[0.02] p-1 backdrop-blur-xl">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                cn(
                  "rounded-full px-4 py-1.5 text-xs font-semibold tracking-wide transition-all duration-200",
                  isActive
                    ? "bg-blue-600/20 text-white border border-blue-400/40 shadow-[0_0_15px_-3px_rgba(37,99,235,0.4)]"
                    : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Action: GitHub Pill Button + Mobile Drawer Toggle */}
        <div className="flex items-center gap-3">
          <Link
            to="/compare"
            className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-blue-600/20 px-3.5 py-1.5 text-xs font-semibold text-sky-200 transition-all duration-300 hover:bg-blue-600/35 hover:border-sky-300 hover:text-white shadow-[0_0_20px_-5px_rgba(37,99,235,0.4)]"
          >
            <Sparkles className="h-3 w-3 text-sky-300" />
            <span>Launch Engine</span>
          </Link>

          <a
            href="https://github.com/SomilRaghuwanshi"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-200 transition-all duration-300 hover:border-blue-400/50 hover:bg-white/[0.08] hover:text-white sm:inline-flex shadow-sm"
          >
            <Github className="h-3.5 w-3.5" />
            <span>GitHub</span>
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-slate-200 transition hover:bg-white/[0.08] md:hidden"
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
            className="overflow-hidden border-t border-white/[0.06] bg-[#07111F]/95 backdrop-blur-2xl md:hidden"
          >
            <div className="space-y-1.5 px-4 py-5">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "block rounded-2xl px-4 py-2.5 text-sm font-semibold transition-all",
                      isActive
                        ? "bg-blue-600/20 text-white border border-blue-400/30"
                        : "text-slate-300 hover:bg-white/[0.05] hover:text-white"
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}

              <div className="pt-3">
                <a
                  href="https://github.com/SomilRaghuwanshi"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/[0.04] py-2.5 text-xs font-semibold text-slate-200"
                >
                  <Github className="h-4 w-4" />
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
