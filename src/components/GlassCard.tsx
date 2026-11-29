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
 * Clean white glassmorphic card with 24px border radius,
 * thin lavender border (#D9D5FF), and very soft shadow.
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
        "relative overflow-hidden rounded-[24px] glass-surface border border-[#D9D5FF] bg-white/90 backdrop-blur-xl transition-all duration-300",
        hoverGlow && "glass-surface-hover hover:border-[#8B6CFF]",
        paddingMap[padding],
        className
      )}
      {...props}
    >
      {children}
    </motion.div>
  );
};
