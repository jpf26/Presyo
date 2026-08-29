import { cn } from "@/lib/utils";
import { HTMLAttributes } from "react";

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-outline-variant bg-surface-container-lowest p-4",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
