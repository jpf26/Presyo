import { cn } from "@/lib/utils";
import { HTMLAttributes } from "react";

export function Badge({
  className,
  variant = "default",
  children,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { variant?: "default" | "success" | "warning" }) {
  const variants = {
    default: "bg-secondary/10 text-secondary",
    success: "bg-accent/10 text-accent",
    warning: "bg-primary/10 text-primary-800",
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
