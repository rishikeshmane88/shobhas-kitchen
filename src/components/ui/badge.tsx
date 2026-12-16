import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-tight tracking-tight",
  {
    variants: {
      variant: {
        default: "border-[#E6E0D4] bg-[#EFECE4] text-[#6B655D]",
        veg: "border-[#D3E4DC] bg-[#EBF3EF] text-[#1F4D3A]",
        upvas: "border-[#F2DFB8] bg-[#FDF5E6] text-[#9A5B13]",
        nonveg: "border-[#EED3CD] bg-[#F9ECE9] text-[#8C3B2B]",
        info: "border-[#E6E0D4] bg-[#F7F5F0] text-[#6B655D]",
        warning: "border-[#F2DFB8] bg-[#FDF5E6] text-[#9A5B13]",
        danger: "border-[#F4D0D0] bg-[#FDECEC] text-[#A62C2B]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}
