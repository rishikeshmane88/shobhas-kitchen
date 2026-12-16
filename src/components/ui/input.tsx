import * as React from "react";
import { cn } from "@/lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      "flex min-h-11 w-full rounded-xl border border-[#E6E0D4] bg-white px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#9C958B] transition-colors focus-visible:outline-none focus-visible:border-[#1F4D3A] focus-visible:ring-2 focus-visible:ring-[#1F4D3A]/20 disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    {...props}
  />
));
Input.displayName = "Input";
