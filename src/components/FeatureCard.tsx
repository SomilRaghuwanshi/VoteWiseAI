import React from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  FileText,
  History,
  Search,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import type { FeatureItem } from "@/types/candidate";
import { cn } from "@/lib/utils";

const iconMap = {
  Sparkles,
  Search,
  FileText,
  ShieldAlert,
  BarChart3,
  History,
};

interface FeatureCardProps {
  feature: FeatureItem;
  index: number;
}

/**
 * White SaaS feature card with 24px corners, thin lavender border (#D9D5FF),
 * Lucide purple icon badge, and soft hover lift.
 */
export const FeatureCard: React.FC<FeatureCardProps> = ({ feature, index }) => {
  const Icon = iconMap[feature.iconName];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{
        duration: 0.45,
        delay: index * 0.06,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={{ y: -5 }}
      className="h-full"
    >
      <GlassCard className="group flex h-full flex-col justify-between rounded-[24px] border-[#D9D5FF] bg-white/95 p-7 hover:border-[#8B6CFF] hover:shadow-[0_20px_50px_-14px_rgba(76,47,229,0.16)]">
        <div>
          <div className="mb-6 flex items-center justify-between">
            <div
              className={cn(
                "flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5] shadow-sm transition-transform duration-300 group-hover:scale-105 group-hover:bg-[#4C2FE5] group-hover:text-white"
              )}
            >
              <Icon className="h-5 w-5" />
            </div>
            <span className="rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-3 py-1 text-[11px] font-semibold text-[#4C2FE5]">
              {feature.tag}
            </span>
          </div>

          <h3 className="font-display text-xl font-bold text-[#1A1745] transition-colors group-hover:text-[#4C2FE5]">
            {feature.title}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-[#5F6388]">
            {feature.description}
          </p>
        </div>

        <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-[#4C2FE5] opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <span className="h-1.5 w-1.5 rounded-full bg-[#22C55E]" />
          <span>Public affidavit verified</span>
        </div>
      </GlassCard>
    </motion.div>
  );
};
