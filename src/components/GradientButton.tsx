import React from "react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

interface GradientButtonProps {
  children: React.ReactNode;
  to?: string;
  href?: string;
  onClick?: () => void;
  variant?: "primary" | "secondary";
  size?: "sm" | "md" | "lg";
  className?: string;
  type?: "button" | "submit" | "reset";
  external?: boolean;
}

const sizeClasses = {
  sm: "h-9 px-4 text-xs rounded-[14px]",
  md: "h-11 px-6 text-sm rounded-[15px]",
  lg: "h-12 px-7 text-[15px] rounded-[16px]",
};

/**
 * Large rounded AI SaaS button (14-16px radius) with primary violet gradient
 * (#4C2FE5 -> #6D4EFF) and soft hover glow, or light lavender secondary pill.
 */
export const GradientButton: React.FC<GradientButtonProps> = ({
  children,
  to,
  href,
  onClick,
  variant = "primary",
  size = "md",
  className,
  type = "button",
  external = false,
}) => {
  const baseClasses = cn(
    "group relative inline-flex items-center justify-center gap-2.5 font-semibold tracking-tight transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C2FE5]/40 hover:scale-[1.02] active:scale-[0.98]",
    sizeClasses[size],
    variant === "primary"
      ? "bg-[linear-gradient(135deg,#4C2FE5,#6D4EFF)] hover:bg-[linear-gradient(135deg,#4026CC,#5D40F0)] text-white shadow-[0_10px_28px_-6px_rgba(76,47,229,0.45)] hover:shadow-[0_14px_34px_-6px_rgba(76,47,229,0.6)]"
      : "border border-[#D9D5FF] bg-white/95 text-[#1A1745] backdrop-blur-xl hover:border-[#8B6CFF] hover:bg-[#F3F0FF] shadow-[0_4px_14px_rgba(26,23,69,0.04)]",
    className
  );

  const innerContent = (
    <span className="relative z-10 inline-flex items-center gap-2">
      {children}
    </span>
  );

  if (to) {
    return (
      <Link to={to} className={baseClasses}>
        {innerContent}
      </Link>
    );
  }

  if (href) {
    return (
      <a
        href={href}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        className={baseClasses}
      >
        {innerContent}
      </a>
    );
  }

  return (
    <button type={type} onClick={onClick} className={baseClasses}>
      {innerContent}
    </button>
  );
};
