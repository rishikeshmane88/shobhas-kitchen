import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DF6A18]/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#FBF6EE] cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#A61C1C] text-white hover:bg-[#881515] shadow-[0_1px_3px_rgba(166,28,28,0.22)]",
        secondary:
          "bg-[#F4EAD9] text-[#24150E] hover:bg-[#EADBC3] border border-[#E8D9C3]/60",
        outline:
          "border border-[#E8D9C3] bg-white text-[#24150E] hover:border-[#DF6A18]/45 hover:bg-[#FBF6EE]",
        destructive:
          "bg-[#991B1B] text-white hover:bg-[#7F1D1D] shadow-[0_1px_2px_rgba(153,27,27,0.2)]",
        ghost: "text-[#6E5141] hover:bg-[#F4EAD9] hover:text-[#24150E]",
        amber:
          "bg-[#DF6A18] text-white hover:bg-[#C2570E] shadow-[0_1px_3px_rgba(223,106,24,0.22)]",
      },
      size: {
        default: "min-h-11 px-4 py-2.5",
        sm: "min-h-9 rounded-lg px-3 text-xs",
        lg: "h-12 px-5 text-sm rounded-xl",
        icon: "h-11 w-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  ),
);
Button.displayName = "Button";
