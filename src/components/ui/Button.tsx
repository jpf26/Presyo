import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes, forwardRef } from "react";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "success";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

const variants: Record<Variant, string> = {
  primary: "bg-primary text-on-primary hover:bg-primary-700",
  secondary: "border border-outline bg-surface-container-lowest text-on-surface hover:bg-hover",
  ghost: "text-secondary hover:bg-hover",
  danger: "bg-error text-white hover:bg-error/90",
  success: "bg-accent text-on-accent hover:bg-accent/90",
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
