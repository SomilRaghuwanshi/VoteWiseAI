import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, GitCompareArrows, ShieldCheck, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { GradientButton } from "@/components/GradientButton";

export const AboutHero: React.FC = () => {
  return (
    <section
      aria-labelledby="about-hero-heading"
      className="relative overflow-hidden pt-14 pb-20 sm:pt-20 sm:pb-28 lg:pt-24 lg:pb-32"
    >
      {/* Subtle grid texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-grid-subtle opacity-70 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]"
      />

      {/* Animated GPU-composited gradient blobs */}
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, 24, -12, 0], y: [0, -18, 12, 0], scale: [1, 1.06, 0.97, 1] }}
        transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -top-28 left-[-8%] h-[420px] w-[520px] rounded-full bg-gradient-to-br from-[#4C2FE5]/18 via-[#6D4EFF]/14 to-transparent blur-3xl will-change-transform"
      />
      <motion.div
        aria-hidden="true"
        animate={{ x: [0, -28, 14, 0], y: [0, 20, -14, 0], scale: [1, 0.96, 1.05, 1] }}
        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute -bottom-24 right-[-8%] h-[440px] w-[560px] rounded-full bg-gradient-to-tl from-[#8B6CFF]/20 via-[#6D4EFF]/10 to-transparent blur-3xl will-change-transform"
      />

      <div className="relative z-10 mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="mb-7 flex justify-center"
        >
          <Badge
            variant="blue"
            className="gap-2 border-[#D9D5FF] bg-white/90 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#4C2FE5] shadow-sm backdrop-blur-xl"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#6D4EFF]" />
            <span>Open Election Intelligence Platform</span>
          </Badge>
        </motion.div>

        <motion.h1
          id="about-hero-heading"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-[#1A1745] sm:text-5xl lg:text-[64px]"
        >
          Know Your Candidates.{" "}
          <span className="text-gradient-accent block mt-1 sm:mt-2">
            Understand Every Election.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-7 max-w-3xl text-base leading-relaxed text-[#5F6388] sm:text-lg lg:text-[19px]"
        >
          VoteWise AI is a full-stack election intelligence platform that transforms
          official public election records into structured insights, interactive
          analytics, and transparent candidate comparisons—helping citizens make
          informed democratic decisions.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="mt-10 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4"
        >
          <GradientButton to="/candidates" size="lg" variant="primary" className="w-full sm:w-auto">
            <span>Explore Candidates</span>
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </GradientButton>

          <GradientButton to="/compare" size="lg" variant="secondary" className="w-full sm:w-auto">
            <GitCompareArrows className="h-4 w-4 text-[#4C2FE5]" />
            <span>Compare Leaders</span>
          </GradientButton>
        </motion.div>

        {/* Subtle technical trust strip */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-14 inline-flex flex-wrap items-center justify-center gap-x-7 gap-y-3 rounded-[20px] border border-[#D9D5FF] bg-white/80 px-6 py-3.5 text-xs font-medium text-[#5F6388] shadow-glass backdrop-blur-xl"
        >
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
            PostgreSQL + Prisma Normalized Schema
          </span>
          <span className="hidden h-3.5 w-px bg-[#D9D5FF] sm:inline-block" />
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-3.5 w-3.5 text-[#4C2FE5]" />
            Fact-Grounded Civic Pipeline
          </span>
          <span className="hidden h-3.5 w-px bg-[#D9D5FF] sm:inline-block" />
          <span className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#6D4EFF]" />
            Trigram Indexed Search &amp; Analytics
          </span>
        </motion.div>
      </div>
    </section>
  );
};
