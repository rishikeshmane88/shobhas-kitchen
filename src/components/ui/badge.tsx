import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-tight tracking-tight",
  {
    variants: {
      variant: {
        default: "border-[#E8D9C3] bg-[#F4EAD9] text-[#6E5141]",
        veg: "border-[#C9E4D2] bg-[#EBF5EE] text-[#1F5E3B]",
        upvas: "border-[#F5D594] bg-[#FEF4DF] text-[#9C4E08]",
        nonveg: "border-[#F3C8C8] bg-[#FCECEC] text-[#9B1C1C]",
        info: "border-[#E8D9C3] bg-[#FBF6EE] text-[#6E5141]",
        warning: "border-[#F5D594] bg-[#FEF4DF] text-[#9C4E08]",
        danger: "border-[#F3BDBD] bg-[#FEEBEB] text-[#991B1B]",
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
