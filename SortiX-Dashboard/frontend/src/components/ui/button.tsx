import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-xl text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1A8084] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-[#1A8084] text-white font-semibold shadow-xs hover:bg-[#14686B]",
        destructive:
          "bg-[#CC2632] text-white shadow-xs hover:bg-[#B21F2A]",
        outline:
          "border border-[#E5E3DC] bg-white text-[#191814] hover:bg-[#F3F1EA] hover:text-[#127F84] dark:border-white/10 dark:bg-transparent dark:hover:bg-white/5 dark:text-slate-200",
        secondary:
          "bg-[#D8EAEC] text-[#127F84] hover:bg-[#C6E1E4] dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700",
        ghost:
          "hover:bg-[#D8EAEC]/60 hover:text-[#127F84] dark:hover:bg-white/5 dark:hover:text-slate-100",
        link: "text-[#127F84] dark:text-[#8CC0BE] underline-offset-4 hover:underline",
        estop:
          "bg-[#CC2632] text-white font-bold tracking-wider shadow-sm hover:bg-[#B21F2A] border border-rose-500/40 active:scale-95",
        emerald:
          "bg-[#1A8084] text-white font-semibold shadow-xs hover:bg-[#14686B]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 rounded-lg px-3 text-xs",
        lg: "h-12 rounded-xl px-8 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
