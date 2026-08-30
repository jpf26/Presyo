import { cn } from "@/lib/utils";
import { HTMLAttributes } from "react";

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "elevated rounded-2xl bg-surface-container-lowest p-4",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}
