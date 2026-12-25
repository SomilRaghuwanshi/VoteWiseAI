import React from "react";
import { motion } from "framer-motion";
import { GlassCard } from "@/components/GlassCard";
import { SectionHeading } from "@/components/SectionHeading";
import { Badge } from "@/components/ui/badge";
import { CORE_FEATURES } from "./aboutData";

export const CoreFeaturesSection: React.FC = () => {
  return (
    <section
      aria-labelledby="about-features-heading"
      className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
    >
      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[460px] w-[820px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#6D4EFF]/[0.07] blur-3xl"
      />

      <SectionHeading
        headingId="about-features-heading"
        eyebrow="Core Capabilities"
        title="Core Features"
        subtitle="Built around structured public records, fast database queries, and a strict boundary between verified statistics and AI synthesis."
        className="mb-14"
      />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {CORE_FEATURES.map((feature, idx) => {
          const Icon = feature.icon;
          return (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4 }}
            >
              <GlassCard className="group flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5] shadow-sm transition-transform duration-300 group-hover:scale-105">
                      <Icon className="h-5 w-5" />
                    </div>
                    <Badge variant="outline" className="text-[11px] font-semibold">
                      {feature.tag}
                    </Badge>
                  </div>

                  <h3 className="mt-5 font-display text-xl font-bold text-[#1A1745] transition-colors group-hover:text-[#4C2FE5]">
                    {feature.title}
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-[#5F6388]">
                    {feature.description}
                  </p>
                </div>

                <div
                  aria-hidden="true"
                  className="mt-6 h-0.5 w-12 rounded-full bg-gradient-to-r from-[#4C2FE5] to-[#8B6CFF] opacity-40 transition-all duration-300 group-hover:w-20 group-hover:opacity-100"
                />
              </GlassCard>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};
