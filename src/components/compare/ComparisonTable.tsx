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

export const ComparisonTable: React.FC<ComparisonTableProps> = ({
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
        "relative overflow-hidden rounded-[28px] border border-white/[0.08] bg-[#0B1728]/90 p-5 shadow-glass backdrop-blur-2xl sm:p-7",
        className
      )}
    >
      {/* Top subtle highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-400/30 to-transparent"
      />

      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-blue-400/30 bg-blue-500/10 text-sky-300">
            <Icon className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-white sm:text-lg">
              {title}
            </h3>
            {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
          </div>
        </div>

        {/* Column Headings */}
        <div className="hidden sm:flex items-center gap-8 text-xs font-semibold uppercase tracking-wider text-slate-400 pr-2">
          <span className="w-28 text-right text-sky-300 truncate" title={candidateAName}>
            {candidateAName.split(" ")[0]}
          </span>
          <span className="w-28 text-right text-blue-400 truncate" title={candidateBName}>
            {candidateBName.split(" ")[0]}
          </span>
        </div>
      </div>

      {/* Rows Table */}
      <div className="divide-y divide-white/[0.04]">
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
              className="group grid grid-cols-1 gap-2 py-3.5 transition-colors hover:bg-white/[0.02] sm:grid-cols-12 sm:items-center sm:gap-4 sm:px-2 rounded-xl"
            >
              {/* Metric Title */}
              <div className="sm:col-span-6 flex items-center">
                <span className="text-xs sm:text-sm font-medium text-slate-300 group-hover:text-white">
                  {row.label}
                </span>
              </div>

              {/* Candidate A Value */}
              <div className="sm:col-span-3 flex sm:justify-end items-center justify-between">
                <span className="text-[11px] text-slate-500 sm:hidden">
                  {candidateAName.split(" ")[0]}:
                </span>
                <div className="text-right">
                  <div
                    className={cn(
                      "text-xs sm:text-sm font-semibold transition-colors",
                      advantage === "A"
                        ? "text-emerald-300"
                        : "text-white"
                    )}
                  >
                    {row.valA}
                  </div>
                  {row.subA && (
                    <div className="text-[10px] text-slate-500">{row.subA}</div>
                  )}
                </div>
              </div>

              {/* Candidate B Value */}
              <div className="sm:col-span-3 flex sm:justify-end items-center justify-between">
                <span className="text-[11px] text-slate-500 sm:hidden">
                  {candidateBName.split(" ")[0]}:
                </span>
                <div className="text-right">
                  <div
                    className={cn(
                      "text-xs sm:text-sm font-semibold transition-colors",
                      advantage === "B"
                        ? "text-emerald-300"
                        : "text-white"
                    )}
                  >
                    {row.valB}
                  </div>
                  {row.subB && (
                    <div className="text-[10px] text-slate-500">{row.subB}</div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
