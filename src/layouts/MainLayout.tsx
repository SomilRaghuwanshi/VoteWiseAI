import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AiAssistantWidget } from "@/components/ai/AiAssistantWidget";

interface MainLayoutProps {
  children: React.ReactNode;
}

/**
 * Root page layout featuring the #FAFAFF canvas with a subtle radial purple glow
 * inspired by modern AI SaaS interfaces, floating navbar, and soft section blending.
 */
export const MainLayout: React.FC<MainLayoutProps> = ({ children }) => {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#FAFAFF] text-[#1A1745] selection:bg-[#4C2FE5]/15 selection:text-[#4C2FE5] overflow-x-hidden">
      {/* 1. Primary bottom-left radial purple glow sweeping across #FAFAFF */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-75"
        style={{
          background:
            "radial-gradient(circle at bottom left, #5B34E8 0%, #6D4EFF 18%, #B6A5FF 45%, #E8E2FF 72%, #FAFAFF 100%)",
        }}
      />

      {/* 2. Subtle top-right ambient lavender blend so every section blends seamlessly */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-[18%] -right-[10%] h-[680px] w-[780px] rounded-full bg-[#8B6CFF]/15 blur-3xl"
      />

      {/* 3. Ultra-subtle lavender coordinate grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-grid-subtle opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_80%)]"
      />

      <Navbar />
      <main className="relative z-10 flex-1">{children}</main>
      <Footer />
      <AiAssistantWidget />
    </div>
  );
};
