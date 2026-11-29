import React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface GlassCardProps extends HTMLMotionProps<"div"> {
  children: React.ReactNode;
  hoverGlow?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

const paddingMap = {
  none: "",
  sm: "p-4 sm:p-5",
  md: "p-6 sm:p-8",
  lg: "p-8 sm:p-10",
};

/**
 * Enterprise frosted glass card with 24-28px smooth rounded corners,
 * subtle specular top edge, and soft cerulean blue hover glow.
 */
export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  className,
  hoverGlow = true,
  padding = "md",
  ...props
}) => {
  return (
    <motion.div
      className={cn(
        "relative overflow-hidden rounded-[26px] glass-surface border border-white/[0.08] backdrop-blur-2xl transition-all duration-300",
        hoverGlow && "glass-surface-hover hover:border-blue-400/35",
        paddingMap[padding],
        className
      )}
      {...props}
    >
      {/* Specular top-edge highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent"
      />
      {children}
    </motion.div>
  );
};
