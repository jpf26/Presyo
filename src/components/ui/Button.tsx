import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes, forwardRef } from "react";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const variants: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-container elevated",
  secondary: "bg-secondary-container text-on-secondary-container hover:brightness-95 elevated",
  outline: "border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-hover",
  ghost: "text-primary hover:bg-surface-container",
  danger: "bg-error text-on-error hover:bg-error/90",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", children, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        "inline-flex min-h-touch-target items-center justify-center gap-2 rounded-lg px-4 font-medium text-sm transition-colors disabled:opacity-50",
        variants[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  ),
);
Button.displayName = "Button";
