import React from "react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "center" | "left";
  className?: string;
  headingId?: string;
}

/**
 * Editorial section header with lavender pill eyebrow badge,
 * Inter 700 display title (#1A1745), and clean readable subtitle (#5F6388).
 */
export const SectionHeading: React.FC<SectionHeadingProps> = ({
  eyebrow,
  title,
  subtitle,
  align = "center",
  className,
  headingId,
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "max-w-2xl",
        align === "center" ? "mx-auto text-center" : "text-left",
        className
      )}
    >
      {eyebrow && (
        <div className="mb-4">
          <Badge variant="blue" className="px-3.5 py-1 text-[11px] font-semibold uppercase tracking-widest text-[#4C2FE5]">
            {eyebrow}
          </Badge>
        </div>
      )}
      <h2
        id={headingId}
        className="font-display text-3xl font-bold tracking-tight text-[#1A1745] sm:text-4xl lg:text-[42px] lg:leading-[1.14]"
      >
        {title}
      </h2>
      {subtitle && (
        <p className="mt-4 text-base leading-relaxed text-[#5F6388] sm:text-lg">
          {subtitle}
        </p>
      )}
    </motion.div>
  );
};
