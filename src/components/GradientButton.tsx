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
  sm: "h-9 px-4 text-xs rounded-full",
  md: "h-11 px-6 text-sm rounded-full",
  lg: "h-12 px-7 text-[15px] rounded-full",
};

/**
 * Ultra-modern rounded pill button with vivid blue gradient and luminous glow,
 * or frosted glass secondary pill.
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
    "group relative inline-flex items-center justify-center gap-2.5 font-medium tracking-tight transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400/70 hover:scale-[1.02] active:scale-[0.98]",
    sizeClasses[size],
    variant === "primary"
      ? "bg-gradient-to-r from-[#2563EB] via-[#1D4ED8] to-[#3B82F6] text-white shadow-[0_10px_32px_-6px_rgba(37,99,235,0.65)] hover:shadow-[0_16px_45px_-4px_rgba(37,99,235,0.85)] hover:brightness-110"
      : "border border-white/12 bg-white/[0.04] text-slate-100 backdrop-blur-xl hover:border-blue-400/50 hover:bg-white/[0.08] hover:text-white shadow-sm",
    className
  );

  const innerContent = (
    <>
      {variant === "primary" && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-t from-transparent via-white/10 to-white/25 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-2">
        {children}
      </span>
    </>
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
