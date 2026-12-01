import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Compass,
  FileCheck2,
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { AnimatedCounter } from "@/components/AnimatedCounter";
import { FeatureCard } from "@/components/FeatureCard";
import { GlassCard } from "@/components/GlassCard";
import { GradientButton } from "@/components/GradientButton";
import { HeroMockup } from "@/components/HeroMockup";
import { SearchBar } from "@/components/SearchBar";
import { SectionHeading } from "@/components/SectionHeading";
import { Badge } from "@/components/ui/badge";
import { FEATURES, PlatformStat } from "@/types/candidate";
import { AnalyticsOverview, analyticsService } from "@/services/analytics.service";
import { getApiErrorMessage } from "@/services/api";

/**
 * VoteWise AI flagship landing page featuring cinematic Hero + 3D AI Orb Mockup,
 * AI Search Bar, 6-Card Feature Grid, and Animated Stats powered by live PostgreSQL analytics.
 */
export const Home: React.FC = () => {
  const [platformStats, setPlatformStats] = useState<PlatformStat[]>([
    {
      id: "candidates-tracked",
      label: "Verified Candidates",
      value: 0,
      suffix: "",
      sublabel: "Across Lok Sabha & Vidhan Sabha",
    },
    {
      id: "election-cycles",
      label: "Elections Analyzed",
      value: 0,
      suffix: "",
      sublabel: "Assembly & General election datasets",
    },
    {
      id: "constituencies-tracked",
      label: "Constituencies",
      value: 0,
      suffix: "",
      sublabel: "National & state electoral districts",
    },
    {
      id: "states-covered",
      label: "States & Parties",
      value: 0,
      suffix: "",
      sublabel: "Active political coverage",
    },
  ]);
  const [overviewData, setOverviewData] = useState<AnalyticsOverview | null>(null);
  const [isStatsLoading, setIsStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  // Fetch live overview statistics from backend
  useEffect(() => {
    let isCurrent = true;
    setIsStatsLoading(true);
    setStatsError(null);

    analyticsService
      .getOverview()
      .then((data) => {
        if (!isCurrent) return;
        setOverviewData(data);
        setPlatformStats([
          {
            id: "candidates-tracked",
            label: "Verified Candidates",
            value: data.totalCandidates,
            suffix: "+",
            sublabel: "Across Lok Sabha & Vidhan Sabha",
          },
          {
            id: "election-cycles",
            label: "Elections Analyzed",
            value: data.totalElections,
            suffix: "+",
            sublabel: "Assembly & General election datasets",
          },
          {
            id: "constituencies-tracked",
            label: "Constituencies",
            value: data.totalConstituencies,
            suffix: "",
            sublabel: `${data.totalStates} States & Union Territories`,
          },
          {
            id: "parties-tracked",
            label: "Political Parties",
            value: data.totalParties,
            suffix: "",
            sublabel: "Registered parties in TCPD database",
          },
        ]);
      })
      .catch((err) => {
        if (isCurrent) {
          setStatsError(getApiErrorMessage(err, "Unable to fetch live database statistics."));
        }
      })
      .finally(() => {
        if (isCurrent) setIsStatsLoading(false);
      });

    return () => {
      isCurrent = false;
    };
  }, []);
  return (
    <div className="pb-28">
      {/* 1. CINEMATIC HERO SECTION */}
      <section className="relative min-h-[calc(100vh-72px)] flex flex-col justify-center overflow-hidden pb-16 pt-10 sm:pb-24 sm:pt-16 lg:pt-20">
        {/* Soft architectural lavender backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-40 right-[-10%] h-[600px] w-[900px] rounded-[100%] bg-gradient-to-b from-[#6D4EFF]/15 via-[#8B6CFF]/10 to-transparent blur-3xl"
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 w-full">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
            {/* Left Copy & CTAs */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="lg:col-span-6 z-10"
            >
              {/* Eyebrow */}
              <div className="mb-6">
                <Badge variant="blue" className="gap-2 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#4C2FE5]">
                  <Sparkles className="h-3.5 w-3.5 text-[#6D4EFF]" />
                  <span>Activate VoteWise Intelligence</span>
                </Badge>
              </div>

              <h1 className="font-display text-4xl font-extrabold leading-[1.06] tracking-tight text-[#1A1745] sm:text-5xl lg:text-[60px]">
                Understand Candidates{" "}
                <span className="text-gradient-accent block sm:inline">
                  Beyond Manifestos.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base font-normal leading-relaxed text-[#5F6388] sm:text-lg">
                Empower your vote with VoteWise&apos;s intuitive, full-spectrum candidate
                intelligence system—synthesizing sworn election affidavits, asset
                declarations, and judicial records with unprecedented clarity.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <GradientButton to="/compare" size="lg" variant="primary">
                  <span>Compare Candidates</span>
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                </GradientButton>

                <GradientButton href="#search" size="lg" variant="secondary">
                  <Compass className="h-4 w-4 text-[#4C2FE5]" />
                  <span>Explore Disclosures</span>
                </GradientButton>
              </div>

              {/* Minimal trust micro-row */}
              <div className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-[#D9D5FF] pt-6 text-xs font-medium text-[#5F6388]">
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#22C55E]" />
                  Form-26 Public Filings
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#4C2FE5]" />
                  Non-Partisan Verified
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#6D4EFF]" />
                  Source-Linked Metrics
                </span>
              </div>
            </motion.div>

            {/* Right Election AI Hub Mockup */}
            <div className="lg:col-span-6 relative">
              <HeroMockup overview={overviewData} />

              {/* Floating quick pills */}
              <div className="hidden sm:flex flex-col gap-2.5 absolute -bottom-6 right-2 z-30">
                <Link
                  to="/candidates"
                  className="group flex items-center gap-2 rounded-[14px] bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] px-4 py-2 text-xs font-semibold text-white shadow-[0_10px_25px_-6px_rgba(76,47,229,0.5)] transition-all duration-300 hover:scale-105 hover:brightness-105"
                >
                  <div className="flex h-4 w-4 items-center justify-center rounded-full bg-white/20">
                    <Search className="h-2.5 w-2.5 text-white" />
                  </div>
                  <span>Browse Candidates</span>
                </Link>

                <Link
                  to="/compare"
                  className="flex items-center gap-2 rounded-[14px] border border-[#D9D5FF] bg-white/95 px-4 py-2 text-xs font-semibold text-[#1A1745] shadow-glass backdrop-blur-xl transition-all duration-300 hover:border-[#8B6CFF] hover:bg-[#F3F0FF]"
                >
                  <Users className="h-3.5 w-3.5 text-[#4C2FE5]" />
                  <span>Side-by-Side Compare</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SEARCH SECTION */}
      <section id="search" className="py-20 sm:py-28 relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Instant Civic Lookup"
            title="Ask anything across public filings"
            subtitle="Explore candidate backgrounds, financial disclosures, and judicial declarations in seconds with AI search."
            className="mb-12"
          />

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.5 }}
          >
            <SearchBar />
          </motion.div>
        </div>
      </section>

      {/* 3. FEATURE SECTION (6 Glass Cards) */}
      <section className="py-20 sm:py-28 relative">
        {/* Ambient glow behind feature cards */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[500px] w-[900px] rounded-full bg-blue-600/[0.08] blur-3xl"
        />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
          <SectionHeading
            eyebrow="Platform Capabilities"
            title="Structured clarity from raw disclosures"
            subtitle="Every metric is distilled directly from official election affidavits into verifiable visual intelligence."
            className="mb-16"
          />

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((feature, index) => (
              <FeatureCard key={feature.id} feature={feature} index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. STATS SECTION (Animated Counters) */}
      <section className="py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-50px" }}
            transition={{ duration: 0.55 }}
          >
            <GlassCard
              padding="lg"
              hoverGlow={false}
              className="relative overflow-hidden rounded-[24px] border-[#D9D5FF] bg-white/95 backdrop-blur-xl"
            >
              {/* Soft lavender glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-0 h-40 w-3/4 -translate-x-1/2 rounded-full bg-gradient-to-r from-[#6D4EFF]/10 via-[#8B6CFF]/15 to-[#4C2FE5]/10 blur-3xl"
              />

              {statsError && (
                <div className="mb-6 rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-4 py-2 text-center text-xs font-medium text-[#DC2626]">
                  {statsError}
                </div>
              )}

              <div className="relative grid grid-cols-2 gap-8 md:grid-cols-4 md:gap-6">
                {platformStats.map((stat, idx) => (
                  <div
                    key={stat.id}
                    className={`flex flex-col items-center text-center ${
                      idx !== 0 ? "md:border-l md:border-[#D9D5FF]" : ""
                    }`}
                  >
                    <div className="font-display text-3xl font-extrabold tracking-tight text-[#4C2FE5] sm:text-4xl lg:text-[44px]">
                      <span className="text-gradient">
                        {isStatsLoading ? (
                          <span
                            aria-label="Loading statistic"
                            className="inline-block h-9 w-24 animate-pulse rounded-xl bg-[#F3F0FF] align-middle"
                          />
                        ) : (
                          <AnimatedCounter
                            target={stat.value}
                            suffix={stat.suffix}
                          />
                        )}
                      </span>
                    </div>
                    <div className="mt-2 text-sm font-bold text-[#1A1745]">
                      {stat.label}
                    </div>
                    <div className="mt-1 text-xs text-[#5F6388]">
                      {stat.sublabel}
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          </motion.div>
        </div>
      </section>

      {/* 5. MINIMAL BOTTOM CTA */}
      <section className="pt-10 sm:pt-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <GlassCard className="relative overflow-hidden rounded-[24px] p-8 text-center sm:p-14 border-[#D9D5FF] bg-white/95">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-24 left-1/2 h-52 w-[480px] -translate-x-1/2 rounded-full bg-[#6D4EFF]/20 blur-3xl"
            />
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#D9D5FF] bg-[#F3F0FF] px-3.5 py-1 text-xs font-semibold text-[#4C2FE5]">
              <FileCheck2 className="h-3.5 w-3.5 text-[#22C55E]" />
              <span>100% Non-Partisan · Grounded in Public Affidavits</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#1A1745] sm:text-3xl lg:text-4xl">
              Ready to evaluate candidates side by side?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-[#5F6388] sm:text-base">
              Launch an instant AI comparison or search verified candidate
              affidavit profiles across constituencies before you cast your ballot.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <GradientButton to="/compare" size="lg" variant="primary">
                <span>Start Comparing</span>
                <ArrowRight className="h-4 w-4" />
              </GradientButton>
              <GradientButton to="/candidates" size="lg" variant="secondary">
                <span>Browse Candidates</span>
              </GradientButton>
            </div>
          </GlassCard>
        </div>
      </section>
    </div>
  );
};
