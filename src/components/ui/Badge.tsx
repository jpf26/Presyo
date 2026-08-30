import { cn } from "@/lib/utils";
import { HTMLAttributes } from "react";

export function Badge({
  className,
  variant = "default",
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: "default" | "success" | "warning" | "alert" }) {
  const variants = {
    default: "bg-surface-container text-on-surface-variant",
    success: "bg-secondary-container text-on-secondary-container",
    warning: "bg-secondary-fixed text-on-secondary-fixed-variant",
    alert: "bg-tertiary-container text-on-tertiary-container",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-label-sm",
        variants[variant],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
