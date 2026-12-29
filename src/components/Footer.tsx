import React from "react";
import { Link } from "react-router-dom";
import { Github, ShieldCheck } from "lucide-react";
import logoMarkImg from "@/assets/logo-mark.png";
import { useLanguage } from "@/context/LanguageContext";

/**
 * Clean light-lavender SaaS footer with VoteWise AI brand mark,
 * navigation columns, and statutory transparency notice.
 */
export const Footer: React.FC = () => {
  const { t } = useLanguage();
  return (
    <footer className="relative overflow-hidden border-t border-[#D9D5FF] bg-white/70 backdrop-blur-xl">
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="flex flex-col justify-between gap-10 lg:flex-row lg:items-center">
          <div className="max-w-md">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 focus-visible:outline-none"
              aria-label="VoteWise AI Home"
            >
              <img
                src={logoMarkImg}
                alt="VoteWise AI"
                className="h-8 w-8 object-contain"
              />
              <span className="font-display text-lg font-extrabold tracking-tight text-[#1A1745]">
                VoteWise <span className="text-[#4C2FE5]">AI</span>
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-[#5F6388]">
              {t.footer.tagline}
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-3.5 py-1 text-xs font-semibold text-[#4C2FE5]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" />
              <span>{t.footer.nonPartisanBadge}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:flex md:flex-wrap md:gap-x-14 md:gap-y-6 text-sm">
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-[#4C2FE5]">
                {t.footer.platformHeading}
              </p>
              <ul className="space-y-2.5 text-[#5F6388]">
                <li>
                  <Link to="/" className="transition hover:text-[#1A1745]">
                    {t.nav.home}
                  </Link>
                </li>
                <li>
                  <Link to="/explorer" className="transition hover:text-[#1A1745]">
                    {t.nav.explorer}
                  </Link>
                </li>
                <li>
                  <Link to="/compare" className="transition hover:text-[#1A1745]">
                    {t.nav.compare}
                  </Link>
                </li>
                <li>
                  <Link to="/candidates" className="transition hover:text-[#1A1745]">
                    {t.nav.candidates}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-[#6D4EFF]">
                {t.footer.governanceHeading}
              </p>
              <ul className="space-y-2.5 text-[#5F6388]">
                <li>
                  <Link to="/about" className="transition hover:text-[#1A1745]">
                    {t.footer.aboutProject}
                  </Link>
                </li>
                <li>
                  <Link to="/about#methodology" className="transition hover:text-[#1A1745]">
                    {t.footer.methodology}
                  </Link>
                </li>
                <li>
                  <a
                    href="https://github.com/SomilRaghuwanshi"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 transition hover:text-[#1A1745]"
                  >
                    <Github className="h-3.5 w-3.5 text-[#4C2FE5]" />
                    {t.footer.githubSource}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#D9D5FF]/70 pt-6 text-xs text-[#5F6388] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {t.footer.copyrightSuffix}</p>
          <p className="font-medium text-[#4C2FE5]">{t.footer.groundedNote}</p>
        </div>
      </div>
    </footer>
  );
};
