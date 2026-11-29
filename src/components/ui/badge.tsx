import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wide transition-all duration-200",
  {
    variants: {
      variant: {
        default:
          "border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]",
        blue:
          "border-[#D9D5FF] bg-[#F3F0FF] text-[#4C2FE5]",
        cyan:
          "border-[#D9D5FF] bg-[#F3F0FF] text-[#6D4EFF]",
        emerald:
          "border-[#22C55E]/30 bg-[#22C55E]/10 text-[#15803D]",
        amber:
          "border-[#EF4444]/30 bg-[#EF4444]/10 text-[#DC2626]",
        outline:
          "border-[#D9D5FF] bg-white text-[#5F6388]",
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
