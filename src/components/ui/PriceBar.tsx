import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export function PriceBar({
  title,
  subtitle,
  actionLabel = "Scan",
  onAction,
}: {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction: () => void;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 bg-primary px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-[1200px] items-center gap-3">
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "truncate font-headline leading-tight text-on-primary",
              subtitle ? "text-2xl" : "text-lg",
            )}
          >
            {title}
          </p>
          {subtitle && (
            <p className="truncate text-sm text-on-primary/70">{subtitle}</p>
          )}
        </div>
        <Button
          type="button"
          variant="secondary"
          onClick={onAction}
          className="shrink-0 px-5"
        >
          <Icon name="barcode_scanner" size={20} />
          {actionLabel}
        </Button>
      </div>
    </div>
  );
}
