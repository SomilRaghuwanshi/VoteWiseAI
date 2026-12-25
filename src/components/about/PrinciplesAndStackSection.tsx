import React from "react";
import { motion } from "framer-motion";
import { GlassCard } from "@/components/GlassCard";
import { SectionHeading } from "@/components/SectionHeading";
import { ENGINEERING_PRINCIPLES, TECH_STACK_BADGES } from "./aboutData";

export const PrinciplesAndStackSection: React.FC = () => {
  return (
    <div className="space-y-24 sm:space-y-32">
      {/* SECTION 5 — ENGINEERING PRINCIPLES */}
      <section
        aria-labelledby="about-principles-heading"
        className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <SectionHeading
          headingId="about-principles-heading"
          eyebrow="Reliability & Craft"
          title="Engineering Principles"
          subtitle="Every endpoint, schema constraint, and interface decision adheres to six foundational engineering standards."
          className="mb-14"
        />

        <div className="relative">
          {/* Vertical glowing timeline rail */}
          <div
            aria-hidden="true"
            className="absolute bottom-6 left-6 top-6 w-px bg-gradient-to-b from-[#4C2FE5]/50 via-[#8B6CFF]/40 to-transparent sm:left-8"
          />

          <ol className="space-y-5">
            {ENGINEERING_PRINCIPLES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.li
                  key={item.title}
                  initial={{ opacity: 0, x: -14 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{
                    duration: 0.42,
                    delay: idx * 0.05,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="relative pl-16 sm:pl-20"
                >
                  {/* Timeline node */}
                  <div className="absolute left-0 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-2xl border border-[#D9D5FF] bg-white text-[#4C2FE5] shadow-glass sm:left-2">
                    <Icon className="h-5 w-5" />
                  </div>

                  <GlassCard padding="sm" className="group sm:px-7 sm:py-5">
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs font-bold text-[#6D4EFF]">
                          {item.step}
                        </span>
                        <h3 className="font-display text-lg font-bold text-[#1A1745] transition-colors group-hover:text-[#4C2FE5]">
                          {item.title}
                        </h3>
                      </div>
                      <p className="text-sm font-medium text-[#5F6388] sm:text-right">
                        {item.description}
                      </p>
                    </div>
                  </GlassCard>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </section>

      {/* SECTION 6 — TECH STACK */}
      <section
        aria-labelledby="about-techstack-heading"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <SectionHeading
          headingId="about-techstack-heading"
          eyebrow="Production Tooling"
          title="Tech Stack"
          subtitle="End-to-end TypeScript architecture backed by indexed relational storage and automated cloud delivery."
          className="mb-12"
        />

        <GlassCard padding="lg" hoverGlow={false} className="relative">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#6D4EFF]/45 to-transparent"
          />

          <div className="flex flex-wrap items-center justify-center gap-3.5 sm:gap-4">
            {TECH_STACK_BADGES.map((tech, idx) => {
              const Icon = tech.icon;
              return (
                <motion.div
                  key={tech.name}
                  initial={{ opacity: 0, scale: 0.94 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.32, delay: idx * 0.03 }}
                  whileHover={{ y: -2 }}
                  className="group inline-flex items-center gap-2.5 rounded-full border border-[#D9D5FF] bg-white/95 px-4 py-2.5 shadow-sm transition-all duration-200 hover:border-[#8B6CFF] hover:bg-[#F3F0FF] hover:shadow-glass"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F3F0FF] text-[#4C2FE5] transition-colors group-hover:bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] group-hover:text-white">
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-sm font-semibold text-[#1A1745]">
                    {tech.name}
                  </span>
                  <span className="rounded-full bg-[#FAFAFF] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#5F6388]">
                    {tech.category}
                  </span>
                </motion.div>
              );
            })}
          </div>
        </GlassCard>
      </section>
    </div>
  );
};
