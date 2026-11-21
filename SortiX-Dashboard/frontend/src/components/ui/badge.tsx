import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#1A8084] focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-[#B5D9DC] bg-[#D8EAEC] text-[#127F84] dark:border-[#519294]/30 dark:bg-[#1A8084]/20 dark:text-[#8CC0BE]",
        secondary:
          "border-[#E5E3DC] bg-[#F3F1EA] text-[#4A4943] dark:border-white/10 dark:bg-slate-800 dark:text-slate-200",
        destructive:
          "border-[#CC2632]/25 bg-[#FDECEC] text-[#CC2632] dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-400",
        warning:
          "border-[#D9A43E]/30 bg-[#FCF4E4] text-[#A47218] dark:border-amber-500/35 dark:bg-amber-500/10 dark:text-amber-400",
        success:
          "border-[#B5D9DC]/80 bg-[#D8EAEC]/70 text-[#127F84] dark:border-[#519294]/35 dark:bg-[#1A8084]/20 dark:text-[#8CC0BE]",
        outline:
          "border-[#E5E3DC] text-[#191814] dark:text-slate-100 dark:border-white/15",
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
