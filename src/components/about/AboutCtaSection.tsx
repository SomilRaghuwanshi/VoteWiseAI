import React from "react";
import { motion } from "framer-motion";
import { ArrowLeftRight, ArrowRight, FileCheck2 } from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { GradientButton } from "@/components/GradientButton";

export const AboutCtaSection: React.FC = () => {
  return (
    <section
      aria-labelledby="about-cta-heading"
      className="mx-auto max-w-5xl px-4 pb-8 pt-6 sm:px-6 lg:px-8"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-50px" }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <GlassCard
          padding="lg"
          hoverGlow={false}
          className="relative overflow-hidden text-center sm:p-14"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/2 h-56 w-[520px] -translate-x-1/2 rounded-full bg-[#6D4EFF]/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#6D4EFF]/50 to-transparent"
          />

          <div className="relative z-10">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-4 py-1.5 text-xs font-semibold text-[#4C2FE5]">
              <FileCheck2 className="h-3.5 w-3.5 text-[#22C55E]" />
              <span>Open Civic Access · Built for Clarity</span>
            </div>

            <h2
              id="about-cta-heading"
              className="font-display text-3xl font-bold tracking-tight text-[#1A1745] sm:text-4xl"
            >
              Explore Election Data Like Never Before
            </h2>

            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#5F6388] sm:text-base">
              Experience a modern platform built to make public election
              information accessible, transparent, and understandable for everyone.
            </p>

            <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
              <GradientButton to="/candidates" size="lg" variant="primary" className="w-full sm:w-auto">
                <span>Explore Candidates</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </GradientButton>

              <GradientButton to="/compare" size="lg" variant="secondary" className="w-full sm:w-auto">
                <ArrowLeftRight className="h-4 w-4 text-[#4C2FE5]" />
                <span>Compare Candidates</span>
              </GradientButton>
            </div>
          </div>
        </GlassCard>
      </motion.div>
    </section>
  );
};
