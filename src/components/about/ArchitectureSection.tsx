import React from "react";
import { motion } from "framer-motion";
import { GlassCard } from "@/components/GlassCard";
import { SectionHeading } from "@/components/SectionHeading";
import { ARCHITECTURE_LAYERS } from "./aboutData";

export const ArchitectureSection: React.FC = () => {
  return (
    <section
      aria-labelledby="about-architecture-heading"
      className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
    >
      <SectionHeading
        headingId="about-architecture-heading"
        eyebrow="System Design"
        title="Platform Architecture"
        subtitle="A clean, layered full-stack architecture engineered for structured electoral data, low-latency search, and verifiable analytics."
        className="mb-14"
      />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {ARCHITECTURE_LAYERS.map((layer, idx) => {
          const Icon = layer.icon;
          return (
            <motion.div
              key={layer.title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.45, delay: idx * 0.05, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -4 }}
            >
              <GlassCard className="group flex h-full flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5] shadow-sm transition-all duration-300 group-hover:border-[#6D4EFF] group-hover:bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="font-mono text-xs font-semibold tracking-widest text-[#8B6CFF]">
                      LAYER {layer.step}
                    </span>
                  </div>

                  <h3 className="mt-5 font-display text-xl font-bold text-[#1A1745] transition-colors group-hover:text-[#4C2FE5]">
                    {layer.title}
                  </h3>

                  <p className="mt-2.5 text-sm leading-relaxed text-[#5F6388]">
                    {layer.description}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap gap-2 border-t border-[#D9D5FF]/70 pt-4">
                  {layer.items.map((item) => (
                    <span
                      key={item}
                      className="rounded-full border border-[#D9D5FF] bg-[#FAFAFF] px-3 py-1 text-xs font-semibold text-[#1A1745] transition-colors group-hover:border-[#8B6CFF]/60 group-hover:bg-[#F3F0FF]"
                    >
                      {item}
                    </span>
                  ))}
                </div>
              </GlassCard>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
};
