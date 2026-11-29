import React from "react";
import { motion } from "framer-motion";
import { FILTER_OPTIONS, SearchFilterType } from "@/types/candidate";
import { cn } from "@/lib/utils";

interface FilterChipsProps {
  activeFilter: SearchFilterType;
  onFilterChange: (filter: SearchFilterType) => void;
  className?: string;
}

export const FilterChips: React.FC<FilterChipsProps> = ({
  activeFilter,
  onFilterChange,
  className,
}) => {
  return (
    <div
      role="tablist"
      aria-label="Filter search results by category"
      className={cn(
        "no-scrollbar flex items-center gap-1.5 overflow-x-auto py-1",
        className
      )}
    >
      {FILTER_OPTIONS.map((filter) => {
        const isActive = activeFilter === filter.id;

        return (
          <button
            key={filter.id}
            role="tab"
            aria-selected={isActive}
            type="button"
            onClick={() => onFilterChange(filter.id)}
            className={cn(
              "relative shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C2FE5]/40",
              isActive ? "text-white" : "text-[#5F6388] hover:text-[#1A1745]"
            )}
          >
            {/* Smooth background highlight animation */}
            {isActive && (
              <motion.div
                layoutId="activeFilterChip"
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                className="absolute inset-0 rounded-full bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] shadow-[0_6px_16px_-4px_rgba(76,47,229,0.45)]"
              />
            )}

            {!isActive && (
              <span className="absolute inset-0 rounded-full border border-[#D9D5FF] bg-white/80 transition-colors hover:bg-[#F3F0FF]" />
            )}

            <span className="relative z-10">{filter.label}</span>
          </button>
        );
      })}
    </div>
  );
};
