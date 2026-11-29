import React from "react";
import { Link } from "react-router-dom";
import { Github, ShieldCheck } from "lucide-react";
import logoMarkImg from "@/assets/logo-mark.png";

/**
 * Clean light-lavender SaaS footer with VoteWise AI brand mark,
 * navigation columns, and statutory transparency notice.
 */
export const Footer: React.FC = () => {
  return (
    <footer className="relative overflow-hidden border-t border-[#D9D5FF] bg-white/70 backdrop-blur-xl">
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-center">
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
              AI-powered candidate comparison using public election affidavit
              data. Grounded in Form-26 filings and official parliamentary records.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-3.5 py-1 text-xs font-semibold text-[#4C2FE5]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#22C55E]" />
              <span>Non-Partisan Civic Intelligence Platform</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-14 gap-y-6 text-sm">
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-[#4C2FE5]">
                Platform
              </p>
              <ul className="space-y-2.5 text-[#5F6388]">
                <li>
                  <Link to="/" className="transition hover:text-[#1A1745]">
                    Home
                  </Link>
                </li>
                <li>
                  <Link to="/compare" className="transition hover:text-[#1A1745]">
                    Compare
                  </Link>
                </li>
                <li>
                  <Link to="/candidates" className="transition hover:text-[#1A1745]">
                    Candidates
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-[#6D4EFF]">
                Governance
              </p>
              <ul className="space-y-2.5 text-[#5F6388]">
                <li>
                  <Link to="/about" className="transition hover:text-[#1A1745]">
                    About Project
                  </Link>
                </li>
                <li>
                  <Link to="/about#methodology" className="transition hover:text-[#1A1745]">
                    Methodology & Ethics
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
                    GitHub Source
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-[#D9D5FF]/70 pt-6 text-xs text-[#5F6388] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} VoteWise AI. Verified election intelligence powered by public disclosures.</p>
          <p className="font-medium text-[#4C2FE5]">Public Disclosure Intelligence · Election Commission Data Grounded</p>
        </div>
      </div>
    </footer>
  );
};
