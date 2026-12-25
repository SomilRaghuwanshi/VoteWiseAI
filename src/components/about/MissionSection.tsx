import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, Database, FileText, SearchCheck } from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { Badge } from "@/components/ui/badge";

const pipelineStages = [
  {
    icon: FileText,
    label: "Raw Disclosures",
    detail: "Fragmented PDFs, sworn affidavits, and government portals",
  },
  {
    icon: Database,
    label: "Normalized Engine",
    detail: "Validated PostgreSQL schemas, entities, and indexed relations",
  },
  {
    icon: SearchCheck,
    label: "Voter Clarity",
    detail: "Searchable profiles, side-by-side metrics, and visual trends",
  },
];

export const MissionSection: React.FC = () => {
  return (
    <section
      aria-labelledby="about-mission-heading"
      className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Editorial Left Column */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-7"
        >
          <Badge
            variant="blue"
            className="mb-4 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-[#4C2FE5]"
          >
            Our Mission
          </Badge>

          <h2
            id="about-mission-heading"
            className="font-display text-3xl font-bold tracking-tight text-[#1A1745] sm:text-4xl lg:text-[42px] lg:leading-[1.14]"
          >
            Building Transparency Through Technology
          </h2>

          <div className="mt-7 space-y-5 text-base leading-relaxed text-[#5F6388] sm:text-[17px]">
            <p>
              Every election generates thousands of pages of affidavits, financial
              disclosures, criminal records, educational qualifications, and
              constituency statistics.
            </p>
            <p>
              Unfortunately, this information is fragmented across PDFs and
              government portals, making it difficult for ordinary citizens to
              understand.
            </p>
            <p>
              VoteWise AI transforms verified public election records into an
              intuitive platform where anyone can search, compare, visualize, and
              analyze candidates with confidence.
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-[20px] border border-[#D9D5FF] bg-white/85 p-5 shadow-sm backdrop-blur-xl">
              <div className="text-xs font-bold uppercase tracking-wider text-[#5F6388]">
                Non-Partisan Stance
              </div>
              <p className="mt-2 text-sm font-semibold leading-snug text-[#1A1745]">
                Our goal is not to influence voting decisions.
              </p>
            </div>

            <div className="rounded-[20px] border border-[#8B6CFF]/50 bg-[#F3F0FF]/85 p-5 shadow-sm backdrop-blur-xl">
              <div className="text-xs font-bold uppercase tracking-wider text-[#4C2FE5]">
                Civic Mandate
              </div>
              <p className="mt-2 text-sm font-semibold leading-snug text-[#1A1745]">
                Our goal is to improve access to verified public information through
                technology.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Visual Data-Transformation Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5"
        >
          <GlassCard padding="lg" hoverGlow={false} className="relative">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#6D4EFF]/50 to-transparent"
            />

            <div className="mb-6 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-widest text-[#4C2FE5]">
                Data Transformation Flow
              </span>
              <span className="rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#4C2FE5]">
                Public Records
              </span>
            </div>

            <div className="space-y-4">
              {pipelineStages.map((stage, idx) => {
                const Icon = stage.icon;
                return (
                  <React.Fragment key={stage.label}>
                    <div className="flex items-start gap-4 rounded-2xl border border-[#D9D5FF]/80 bg-[#FAFAFF]/90 p-4 transition-colors duration-200 hover:border-[#8B6CFF] hover:bg-[#F3F0FF]/50">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] text-white shadow-sm">
                        <Icon className="h-[18px] w-[18px]" />
                      </div>
                      <div>
                        <h3 className="font-display text-sm font-bold text-[#1A1745]">
                          {stage.label}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[#5F6388]">
                          {stage.detail}
                        </p>
                      </div>
                    </div>
                    {idx < pipelineStages.length - 1 && (
                      <div className="flex justify-center" aria-hidden="true">
                        <ArrowRight className="h-4 w-4 rotate-90 text-[#8B6CFF]" />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
          </GlassCard>
        </motion.div>
      </div>
    </section>
  );
};
