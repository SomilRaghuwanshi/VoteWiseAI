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

export const MetricCard: React.FC<MetricCardProps> = React.memo(({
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
        "group relative flex flex-col justify-between overflow-hidden rounded-[24px] border border-[#D9D5FF] bg-white/95 p-5 shadow-[0_8px_30px_rgba(76,47,229,0.06)] backdrop-blur-xl transition-all duration-300 hover:border-[#8B6CFF] hover:shadow-[0_14px_34px_rgba(76,47,229,0.12)]",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between text-xs text-[#5F6388]">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5F6388]">
          {label}
        </span>
        <div className="flex h-7 w-7 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]">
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
              ? "border-[#4C2FE5]/35 bg-[#F3F0FF]"
              : "border-[#D9D5FF]/60 bg-[#FAFAFF]"
          )}
        >
          <div className="truncate text-[10px] text-[#5F6388]" title={nameA}>
            {nameA.split(" ")[0]}
          </div>
          <div
            className={cn(
              "mt-1 font-display text-base font-bold tracking-tight sm:text-lg",
              edge === "A" ? "text-[#4C2FE5]" : "text-[#1A1745]"
            )}
          >
            {valA}
            {unit && <span className="ml-0.5 text-xs font-normal text-[#5F6388]">{unit}</span>}
          </div>
        </div>

        {/* Candidate B side */}
        <div
          className={cn(
            "rounded-xl border p-2.5 transition-colors",
            edge === "B"
              ? "border-[#6D4EFF]/35 bg-[#F3F0FF]"
              : "border-[#D9D5FF]/60 bg-[#FAFAFF]"
          )}
        >
          <div className="truncate text-[10px] text-[#5F6388]" title={nameB}>
            {nameB.split(" ")[0]}
          </div>
          <div
            className={cn(
              "mt-1 font-display text-base font-bold tracking-tight sm:text-lg",
              edge === "B" ? "text-[#6D4EFF]" : "text-[#1A1745]"
            )}
          >
            {valB}
            {unit && <span className="ml-0.5 text-xs font-normal text-[#5F6388]">{unit}</span>}
          </div>
        </div>
      </div>

      {/* Comparative Ratio Bar */}
      {hasNumeric && total > 0 && (
        <div className="space-y-1">
          <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[#F3F0FF]">
            <div
              style={{ width: `${pctA}%` }}
              className="h-full bg-[#4C2FE5] transition-all duration-500"
              title={`${nameA}: ${pctA}%`}
            />
            <div
              style={{ width: `${100 - pctA}%` }}
              className="h-full bg-[#8B6CFF] transition-all duration-500"
              title={`${nameB}: ${100 - pctA}%`}
            />
          </div>
          <div className="flex justify-between text-[10px] text-[#5F6388]">
            <span>{pctA}%</span>
            <span>{100 - pctA}%</span>
          </div>
        </div>
      )}
    </div>
  );
});
