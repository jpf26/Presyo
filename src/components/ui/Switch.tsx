"use client";

import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes } from "react";

interface SwitchProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

export function Switch({
  checked,
  onCheckedChange,
  className,
  disabled,
  ...props
}: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative h-8 w-14 shrink-0 appearance-none rounded-full border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-50",
        checked
          ? "border-primary bg-primary"
          : "border-on-surface bg-surface-container-highest",
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          "pointer-events-none absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full shadow-[0_1px_3px_rgba(28,25,23,0.35)] transition-transform",
          checked ? "left-7 bg-surface-container-lowest" : "left-1 bg-on-surface",
        )}
      />
    </button>
  );
}
