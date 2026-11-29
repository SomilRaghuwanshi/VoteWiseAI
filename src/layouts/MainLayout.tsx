import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

interface MainLayoutProps {
  children: React.ReactNode;
}

/**
 * Root page layout providing the deep midnight navy canvas, ambient volumetric blue glows,
 * architectural light canopy curve (inspired by Imagine Software reference), sticky navigation bar, and footer.
 */
export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#07111F] text-slate-100 selection:bg-blue-600/30 selection:text-blue-100 overflow-x-hidden">
      {/* 1. Volumetric sky & deep blue ambient radial gradients */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-hero-mesh"
      />

      {/* 2. Architectural Curved Canopy Backdrop (inspired by the Imagine Software reference image) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-[15%] -left-[10%] h-[750px] w-[130vw] max-w-[1700px] rounded-[100%] border-b border-sky-300/15 bg-gradient-to-b from-sky-400/[0.09] via-blue-600/[0.04] to-transparent blur-2xl"
      />

      {/* 3. Subtle ambient cyan/sky light horizon */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-[30%] -right-[15%] h-[500px] w-[650px] rounded-full bg-blue-500/[0.06] blur-3xl"
      />

      {/* 4. Coordinate grid overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-grid-subtle opacity-40 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_75%)]"
      />

      <Navbar />
      <main className="relative z-10 flex-1">{children}</main>
      <Footer />
    </div>
  );
};
