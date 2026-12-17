import * as React from "react";
import { cn } from "@/lib/utils";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-20 w-full rounded-xl border border-[#E8D9C3] bg-white px-3.5 py-2.5 text-sm text-[#24150E] placeholder:text-[#9E8271] transition-colors focus-visible:outline-none focus-visible:border-[#DF6A18] focus-visible:ring-2 focus-visible:ring-[#DF6A18]/25 disabled:cursor-not-allowed disabled:opacity-50",
      className,
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";
