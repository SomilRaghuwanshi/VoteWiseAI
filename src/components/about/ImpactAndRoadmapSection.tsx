import React from "react";
import { motion } from "framer-motion";
import { GlassCard } from "@/components/GlassCard";
import { SectionHeading } from "@/components/SectionHeading";
import { Badge } from "@/components/ui/badge";
import { IMPACT_STATEMENTS, ROADMAP_ITEMS } from "./aboutData";

export const ImpactAndRoadmapSection: React.FC = () => {
  return (
    <div className="space-y-24 sm:space-y-32">
      {/* SECTION 7 — IMPACT */}
      <section
        aria-labelledby="about-impact-heading"
        className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <SectionHeading
          headingId="about-impact-heading"
          eyebrow="Civic Impact"
          title="Why VoteWise AI Matters"
          subtitle="Clear access to verifiable public records strengthens democratic participation without partisan noise."
          className="mb-14"
        />

        <div className="grid gap-6 md:grid-cols-6">
          {IMPACT_STATEMENTS.map((item, idx) => {
            const Icon = item.icon;
            // Balanced 2+2+1 on tablet, 2+3 grid on desktop so all 5 cards align symmetrically
            const spanClass =
              idx < 2
                ? "md:col-span-3"
                : idx < 4
                  ? "md:col-span-3 lg:col-span-2"
                  : "md:col-span-6 lg:col-span-2";
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{
                  duration: 0.45,
                  delay: idx * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
                whileHover={{ y: -4 }}
                className={spanClass}
              >
                <GlassCard className="group flex h-full flex-col justify-between">
                  <div>
                    <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5] shadow-sm transition-colors duration-300 group-hover:bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] group-hover:text-white">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="font-display text-lg font-bold leading-snug text-[#1A1745] sm:text-xl">
                      {item.title}
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#5F6388]">
                      {item.detail}
                    </p>
                  </div>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* SECTION 8 — FUTURE ROADMAP */}
      <section
        aria-labelledby="about-roadmap-heading"
        className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8"
      >
        <SectionHeading
          headingId="about-roadmap-heading"
          eyebrow="Future Roadmap"
          title="Upcoming Features"
          subtitle="Planned capabilities extending VoteWise AI's relational data core, geospatial mapping, and analytical depth."
          className="mb-14"
        />

        <div className="relative">
          {/* Center timeline spine on md+ screens, left spine on mobile */}
          <div
            aria-hidden="true"
            className="absolute bottom-4 left-5 top-4 w-px bg-gradient-to-b from-[#4C2FE5]/50 via-[#8B6CFF]/40 to-transparent md:left-1/2 md:-translate-x-1/2"
          />

          <ol className="space-y-6 md:space-y-8">
            {ROADMAP_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              const isLeft = idx % 2 === 0;
              return (
                <motion.li
                  key={item.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{
                    duration: 0.42,
                    delay: idx * 0.04,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="relative grid items-center pl-14 md:grid-cols-2 md:gap-12 md:pl-0"
                >
                  {/* Node indicator */}
                  <div
                    aria-hidden="true"
                    className="absolute left-1.5 top-6 flex h-7 w-7 items-center justify-center rounded-full border border-[#8B6CFF] bg-white shadow-sm md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2"
                  >
                    <span className="h-2.5 w-2.5 rounded-full bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)]" />
                  </div>

                  <div className={isLeft ? "md:col-start-1" : "md:col-start-2"}>
                    <GlassCard
                      padding="sm"
                      className="group sm:p-6"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5] transition-colors group-hover:bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] group-hover:text-white">
                            <Icon className="h-[18px] w-[18px]" />
                          </div>
                          <div>
                            <Badge
                              variant="outline"
                              className="mb-1 px-2.5 py-0.5 text-[10px] uppercase tracking-wider"
                            >
                              {item.phase}
                            </Badge>
                            <h3 className="font-display text-base font-bold text-[#1A1745] sm:text-lg">
                              {item.title}
                            </h3>
                          </div>
                        </div>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-[#5F6388]">
                        {item.detail}
                      </p>
                    </GlassCard>
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </section>
    </div>
  );
};
