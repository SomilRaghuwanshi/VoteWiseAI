import React from "react";
import { cn } from "@/lib/utils";

export interface ComparisonRow {
  label: string;
  valA: React.ReactNode;
  valB: React.ReactNode;
  rawA?: number;
  rawB?: number;
  highlightAdvantage?: boolean;
  inverse?: boolean;
  subA?: string;
  subB?: string;
}

interface ComparisonTableProps {
  title: string;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  candidateAName: string;
  candidateBName: string;
  rows: ComparisonRow[];
  className?: string;
}

export const ComparisonTable: React.FC<ComparisonTableProps> = React.memo(({
  title,
  subtitle,
  icon: Icon,
  candidateAName,
  candidateBName,
  rows,
  className,
}) => {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[24px] border border-[#D9D5FF] bg-white/95 p-5 shadow-[0_8px_30px_rgba(76,47,229,0.06)] backdrop-blur-2xl sm:p-7",
        className
      )}
    >
      {/* Top subtle highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#6D4EFF]/35 to-transparent"
      />

      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D9D5FF]/70 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#1A1745] sm:text-lg">
              {title}
            </h3>
            {subtitle && <p className="text-xs text-[#5F6388]">{subtitle}</p>}
          </div>
        </div>

        {/* Column Headings */}
        <div className="hidden sm:flex items-center gap-8 pr-2 text-xs font-semibold uppercase tracking-wider text-[#5F6388]">
          <span className="w-28 text-right text-[#4C2FE5] truncate" title={candidateAName}>
            {candidateAName.split(" ")[0]}
          </span>
          <span className="w-28 text-right text-[#6D4EFF] truncate" title={candidateBName}>
            {candidateBName.split(" ")[0]}
          </span>
        </div>
      </div>

      {/* Rows Table (Cards on Mobile, Aligned Table Rows on Tablet & Desktop) */}
      <div className="mt-3 space-y-2.5 sm:mt-0 sm:space-y-0 sm:divide-y sm:divide-[#D9D5FF]/40">
        {rows.map((row, idx) => {
          let advantage: "A" | "B" | "equal" = "equal";
          if (
            row.highlightAdvantage &&
            typeof row.rawA === "number" &&
            typeof row.rawB === "number"
          ) {
            if (row.rawA === row.rawB) advantage = "equal";
            else if (row.inverse) {
              advantage = row.rawA < row.rawB ? "A" : "B";
            } else {
              advantage = row.rawA > row.rawB ? "A" : "B";
            }
          }

          return (
            <div
              key={row.label || idx}
              className="group grid grid-cols-1 gap-2 rounded-2xl border border-[#D9D5FF]/70 bg-[#FAFAFF]/80 px-3.5 py-3 transition-colors hover:bg-[#F3F0FF] sm:grid-cols-12 sm:items-center sm:gap-4 sm:rounded-xl sm:border-0 sm:bg-transparent sm:px-3 sm:py-3.5 sm:even:bg-[#F3F0FF]/55"
            >
              {/* Metric Title */}
              <div className="sm:col-span-6 flex items-center">
                <span className="text-xs sm:text-sm font-semibold sm:font-medium text-[#1A1745] sm:text-[#5F6388] group-hover:text-[#1A1745]">
                  {row.label}
                </span>
              </div>

              {/* Candidate A Value */}
              <div className="sm:col-span-3 flex sm:justify-end items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5F6388] sm:hidden">
                  <span className="h-2 w-2 rounded-full bg-[#4C2FE5]" />
                  {candidateAName.split(" ")[0]}:
                </span>
                <div className="text-right">
                  <div
                    className={cn(
                      "text-xs sm:text-sm font-semibold transition-colors",
                      advantage === "A"
                        ? "text-[#16A34A]"
                        : "text-[#1A1745]"
                    )}
                  >
                    {row.valA}
                  </div>
                  {row.subA && (
                    <div className="text-[10px] text-[#5F6388]">{row.subA}</div>
                  )}
                </div>
              </div>

              {/* Candidate B Value */}
              <div className="sm:col-span-3 flex sm:justify-end items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#5F6388] sm:hidden">
                  <span className="h-2 w-2 rounded-full bg-[#8B6CFF]" />
                  {candidateBName.split(" ")[0]}:
                </span>
                <div className="text-right">
                  <div
                    className={cn(
                      "text-xs sm:text-sm font-semibold transition-colors",
                      advantage === "B"
                        ? "text-[#16A34A]"
                        : "text-[#1A1745]"
                    )}
                  >
                    {row.valB}
                  </div>
                  {row.subB && (
                    <div className="text-[10px] text-[#5F6388]">{row.subB}</div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
