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
import type { FeatureItem } from "@/data/candidates";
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
 * Glassmorphic feature card with 26px smooth rounded corners,
 * deep dark slate-navy surface, sky-blue accents, and soft hover glow.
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
      whileHover={{ y: -6 }}
      className="h-full"
    >
      <GlassCard className="group flex h-full flex-col justify-between rounded-[28px] border-white/[0.08] bg-[#0B1728]/85 p-7 hover:border-blue-400/40 hover:shadow-[0_24px_70px_-15px_rgba(37,99,235,0.3)]">
        <div>
          <div className="mb-6 flex items-center justify-between">
            <div
              className={cn(
                "flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-400/30 bg-gradient-to-br from-blue-600/30 to-sky-400/20 text-sky-200 shadow-md transition-transform duration-300 group-hover:scale-105"
              )}
            >
              <Icon className="h-5 w-5" />
            </div>
            <span className="rounded-full border border-sky-400/20 bg-blue-500/10 px-3 py-1 text-[11px] font-semibold text-sky-300">
              {feature.tag}
            </span>
          </div>

          <h3 className="font-display text-xl font-bold text-white transition-colors group-hover:text-sky-200">
            {feature.title}
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            {feature.description}
          </p>
        </div>

        <div className="mt-6 flex items-center gap-2 text-xs font-semibold text-sky-300/80 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <span className="h-1.5 w-1.5 rounded-full bg-sky-400 shadow-[0_0_6px_#38BDF8]" />
          <span>Public affidavit verified</span>
        </div>
      </GlassCard>
    </motion.div>
  );
};
