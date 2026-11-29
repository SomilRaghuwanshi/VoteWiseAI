import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-medium tracking-wide transition-all duration-200",
  {
    variants: {
      variant: {
        default:
          "border-blue-400/30 bg-blue-500/10 text-blue-200 shadow-[0_0_20px_-5px_rgba(37,99,235,0.3)]",
        blue:
          "border-blue-400/35 bg-blue-600/15 text-blue-100 shadow-[0_0_20px_-5px_rgba(37,99,235,0.35)]",
        cyan:
          "border-cyan-400/30 bg-cyan-500/10 text-cyan-200",
        emerald:
          "border-emerald-400/30 bg-emerald-500/10 text-emerald-200",
        amber:
          "border-amber-400/30 bg-amber-500/10 text-amber-200",
        outline:
          "border-white/12 bg-white/[0.04] text-slate-300 backdrop-blur-md",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
