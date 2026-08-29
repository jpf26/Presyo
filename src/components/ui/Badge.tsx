import { cn } from "@/lib/utils";
import { HTMLAttributes } from "react";

export function Badge({
  className,
  variant = "default",
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: "default" | "success" | "warning" }) {
  const variants = {
    default: "bg-secondary-container text-on-secondary-container border-outline-variant/30",
    success: "bg-accent-container text-accent border-accent/20",
    warning: "bg-surface-container text-on-surface-variant border-outline-variant/40",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        variants[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
