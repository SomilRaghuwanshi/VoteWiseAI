import React from "react";
import { MotionConfig } from "framer-motion";
import {
  AboutCtaSection,
  AboutHero,
  ArchitectureSection,
  CoreFeaturesSection,
  ImpactAndRoadmapSection,
  MissionSection,
  PrinciplesAndStackSection,
} from "@/components/about";

/**
 * Redesigned About page communicating VoteWise AI's civic mission,
 * full-stack data engineering architecture, principles, and product roadmap.
 */
export const About: React.FC = () => {
  return (
    <MotionConfig reducedMotion="user">
      <div className="pb-24 sm:pb-32">
        <AboutHero />

        <div className="space-y-24 sm:space-y-32">
          <MissionSection />
          <ArchitectureSection />
          <CoreFeaturesSection />
          <PrinciplesAndStackSection />
          <ImpactAndRoadmapSection />
          <AboutCtaSection />
        </div>
      </div>
    </MotionConfig>
  );
};
