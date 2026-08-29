import { cn } from "@/lib/utils";
import { InputHTMLAttributes, forwardRef } from "react";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        "min-h-touch-target w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 text-base text-on-surface outline-none transition-shadow placeholder:text-outline/70 focus:border-primary-container focus:ring-1 focus:ring-primary-container",
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = "Input";
