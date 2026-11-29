import React from "react";
import { Link } from "react-router-dom";
import { Github, ShieldCheck } from "lucide-react";
import logoImg from "@/assets/logo.png";

/**
 * Clean, minimal modern footer with dark + blue enterprise styling,
 * brand mark, navigation links, and statutory transparency notice.
 */
export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-white/[0.08] bg-[#050D19] relative overflow-hidden">
      {/* Subtle bottom ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/2 h-36 w-[800px] -translate-x-1/2 rounded-full bg-blue-600/[0.06] blur-3xl"
      />

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-center">
          <div className="max-w-md">
            <Link
              to="/"
              className="inline-flex items-center focus-visible:outline-none"
              aria-label="VoteWise AI Home"
            >
              <img
                src={logoImg}
                alt="VoteWise AI"
                className="h-8 w-auto object-contain"
              />
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              AI-powered candidate comparison using public election affidavit
              data. Grounded in Form-26 filings and official parliamentary records.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-sky-400/20 bg-blue-500/10 px-3 py-1 text-xs font-medium text-sky-300">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
              <span>Non-Partisan Civic Intelligence Platform</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-14 gap-y-6 text-sm">
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-sky-400/90">
                Platform
              </p>
              <ul className="space-y-2.5 text-slate-300">
                <li>
                  <Link to="/" className="transition hover:text-white">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/compare" className="transition hover:text-white">
                    Compare
                  </Link>
                </li>
                <li>
                  <Link to="/candidates" className="transition hover:text-white">
                    Candidates
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-sky-400/90">
                Governance
              </p>
              <ul className="space-y-2.5 text-slate-300">
                <li>
                  <Link to="/about" className="transition hover:text-white">
                    About Project
                  </Link>
                </li>
                <li>
                  <Link to="/about#methodology" className="transition hover:text-white">
                    Methodology & Ethics
                  </Link>
                </li>
                <li>
                  <a
                    href="https://github.com/SomilRaghuwanshi"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 transition hover:text-white"
                  >
                    <Github className="h-3.5 w-3.5" />
                    GitHub Source
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/[0.07] pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} VoteWise AI. Static frontend showcase with verified affidavit disclosures.</p>
          <p className="text-slate-400">Public Disclosure Intelligence · Election Commission Data Grounded</p>
        </div>
      </div>
    </footer>
  );
};
