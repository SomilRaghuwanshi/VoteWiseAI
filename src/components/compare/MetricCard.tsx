import React from "react";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  valA: string | number;
  valB: string | number;
  rawA?: number;
  rawB?: number;
  nameA: string;
  nameB: string;
  inverse?: boolean; // If lower is better (e.g. Criminal Cases, Liabilities)
  className?: string;
  unit?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  icon: Icon,
  valA,
  valB,
  rawA,
  rawB,
  nameA,
  nameB,
  inverse = false,
  className,
  unit,
}) => {
  // Determine edge
  const hasNumeric = typeof rawA === "number" && typeof rawB === "number";
  let edge: "A" | "B" | "equal" = "equal";

  if (hasNumeric && rawA !== undefined && rawB !== undefined) {
    if (rawA === rawB) edge = "equal";
    else if (inverse) {
      edge = rawA < rawB ? "A" : "B";
    } else {
      edge = rawA > rawB ? "A" : "B";
    }
  }

  // Calculate percentage bar width if both are positive numbers
  const total = (rawA || 0) + (rawB || 0);
  const pctA = total > 0 && hasNumeric ? Math.round(((rawA || 0) / total) * 100) : 50;

  return (
    <div
      className={cn(
        "group relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-white/[0.08] bg-[#0B1728]/85 p-5 backdrop-blur-xl transition-all duration-300 hover:border-blue-400/35 hover:bg-[#0E1E34]",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span className="font-semibold uppercase tracking-wider text-[11px] text-slate-300">
          {label}
        </span>
        <div className="flex h-7 w-7 items-center justify-center rounded-xl border border-blue-400/30 bg-blue-500/10 text-sky-300">
          <Icon className="h-3.5 w-3.5" />
        </div>
      </div>

      {/* Values Display: A vs B */}
      <div className="my-3 grid grid-cols-2 gap-2 text-center">
        {/* Candidate A side */}
        <div
          className={cn(
            "rounded-xl border p-2.5 transition-colors",
            edge === "A"
              ? "border-blue-400/30 bg-blue-600/15"
              : "border-white/[0.04] bg-white/[0.02]"
          )}
        >
          <div className="truncate text-[10px] text-slate-400" title={nameA}>
            {nameA.split(" ")[0]}
          </div>
          <div
            className={cn(
              "mt-1 font-display text-base font-bold tracking-tight sm:text-lg",
              edge === "A" ? "text-white" : "text-slate-300"
            )}
          >
            {valA}
            {unit && <span className="ml-0.5 text-xs font-normal text-slate-400">{unit}</span>}
          </div>
        </div>

        {/* Candidate B side */}
        <div
          className={cn(
            "rounded-xl border p-2.5 transition-colors",
            edge === "B"
              ? "border-sky-400/30 bg-sky-500/15"
              : "border-white/[0.04] bg-white/[0.02]"
          )}
        >
          <div className="truncate text-[10px] text-slate-400" title={nameB}>
            {nameB.split(" ")[0]}
          </div>
          <div
            className={cn(
              "mt-1 font-display text-base font-bold tracking-tight sm:text-lg",
              edge === "B" ? "text-white" : "text-slate-300"
            )}
          >
            {valB}
            {unit && <span className="ml-0.5 text-xs font-normal text-slate-400">{unit}</span>}
          </div>
        </div>
      </div>

      {/* Comparative Ratio Bar */}
      {hasNumeric && total > 0 && (
        <div className="space-y-1">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06] flex">
            <div
              style={{ width: `${pctA}%` }}
              className="h-full bg-blue-600 transition-all duration-500"
              title={`${nameA}: ${pctA}%`}
            />
            <div
              style={{ width: `${100 - pctA}%` }}
              className="h-full bg-sky-400 transition-all duration-500"
              title={`${nameB}: ${100 - pctA}%`}
            />
          </div>
          <div className="flex justify-between text-[10px] text-slate-500">
            <span>{pctA}%</span>
            <span>{100 - pctA}%</span>
          </div>
        </div>
      )}
    </div>
  );
};
