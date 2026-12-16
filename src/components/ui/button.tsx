import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F4D3A]/35 focus-visible:ring-offset-2 focus-visible:ring-offset-[#F7F5F0] cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#1F4D3A] text-white hover:bg-[#173B2C] shadow-[0_1px_2px_rgba(31,77,58,0.18)]",
        secondary:
          "bg-[#EFECE4] text-[#1C1917] hover:bg-[#E6E0D4] border border-transparent",
        outline:
          "border border-[#E6E0D4] bg-white text-[#1C1917] hover:bg-[#F7F5F0]",
        destructive:
          "bg-[#A62C2B] text-white hover:bg-[#8A2322] shadow-[0_1px_2px_rgba(166,44,43,0.18)]",
        ghost: "text-[#6B655D] hover:bg-[#EFECE4] hover:text-[#1C1917]",
        amber:
          "bg-[#C86D3B] text-white hover:bg-[#B25C2E] shadow-[0_1px_2px_rgba(200,109,59,0.18)]",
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
