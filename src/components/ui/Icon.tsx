import { cn } from "@/lib/utils";

export function Icon({
  name,
  className,
  size = 20,
}: {
  name: string;
  className?: string;
  size?: number;
}) {
  return (
    <span
      className={cn("material-symbols-outlined filled", className)}
      style={{ fontSize: size, width: size, height: size }}
      aria-hidden
    >
      {name}
    </span>
  );
}
