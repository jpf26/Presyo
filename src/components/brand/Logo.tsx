import Image from "next/image";
import { cn } from "@/lib/utils";

const MARK = "/brand/priceko-mark.png";
const WORDMARK = "/brand/priceko-wordmark.png";

const markClass = {
  sm: "h-9 w-9",
  md: "h-14 w-14",
  lg: "h-24 w-24",
} as const;

const wordmarkClass = {
  sm: "h-7 w-auto",
  md: "h-9 w-auto",
  lg: "h-11 w-auto",
} as const;

export function Logo({
  className,
  variant = "lockup",
  size = "md",
  tagline = false,
}: {
  className?: string;
  variant?: "mark" | "wordmark" | "lockup";
  size?: "sm" | "md" | "lg";
  tagline?: boolean;
}) {
  const mark = (
    <Image
      src={MARK}
      alt={variant === "lockup" ? "" : "PriceKo"}
      width={434}
      height={434}
      className={cn("shrink-0", markClass[size])}
      sizes={size === "lg" ? "96px" : size === "md" ? "56px" : "36px"}
      priority={size === "lg"}
    />
  );
  const wordmark = (
    <Image
      src={WORDMARK}
      alt="PriceKo"
      width={722}
      height={186}
      className={wordmarkClass[size]}
      sizes={size === "lg" ? "220px" : size === "md" ? "160px" : "120px"}
      priority={size === "lg"}
    />
  );

  if (variant === "mark") {
    return <span className={cn("inline-flex", className)}>{mark}</span>;
  }
  if (variant === "wordmark") {
    return <span className={cn("inline-flex items-center", className)}>{wordmark}</span>;
  }

  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      {mark}
      {wordmark}
      {tagline && (
        <p className="font-label-sm uppercase tracking-[0.14em] text-on-surface-variant">
          Scan. Check. Know.
        </p>
      )}
    </div>
  );
}

export function BrandLoading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
      <Logo variant="mark" size="sm" />
      <p className="text-on-surface-variant">Loading...</p>
    </div>
  );
}
