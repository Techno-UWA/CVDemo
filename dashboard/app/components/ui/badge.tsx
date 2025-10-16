import * as React from "react";
import { cn } from "@/lib/utils";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: "default" | "outline";
}

export const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = "default", ...props }, ref) => (
    <span
      ref={ref}
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium uppercase tracking-wide",
        variant === "default"
          ? "border-slate-700 bg-slate-800 text-slate-100"
          : "border-slate-600 text-slate-300",
        className,
      )}
      {...props}
    />
  ),
);

Badge.displayName = "Badge";
