import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";

export function Logo({
  className,
  markOnly = false,
  stacked = false,
}: {
  className?: string;
  markOnly?: boolean;
  stacked?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2",
        stacked && "flex-col gap-3",
        className,
      )}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-container text-on-primary">
        <Icon name="sell" size={22} />
      </span>
      {!markOnly && (
        <span className="font-headline text-xl font-extrabold tracking-tight text-on-surface">
          Presyo
        </span>
      )}
    </div>
  );
}
