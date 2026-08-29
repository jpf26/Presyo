"use client";

import { formatPHP } from "@/lib/format";
import type { CatalogItem } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export function ItemCard({
  item,
  sellRestockEnabled,
  pendingDelta,
  onDelta,
  onConfirm,
  error,
}: {
  item: CatalogItem | null;
  sellRestockEnabled: boolean;
  pendingDelta: number;
  onDelta: (d: number) => void;
  onConfirm: () => void;
  error?: string | null;
}) {
  if (error) {
    return (
      <div className="rounded-xl border border-error/30 bg-error-container px-4 py-3 text-on-error-container">
        <p className="font-semibold">{error}</p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low px-4 py-6 text-center text-on-surface-variant">
        <Icon name="barcode_scanner" size={36} className="mx-auto mb-1 opacity-50" />
        <p className="font-medium">I-scan ang barcode</p>
      </div>
    );
  }

  const displayQty = (item.quantity ?? 0) + pendingDelta;

  return (
    <div className="found-flash relative overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="font-price">{formatPHP(item.price)}</p>
        <Badge variant="success">
          <Icon name="check_circle" size={14} />
          Nahanap
        </Badge>
      </div>

      <h2 className="mt-1 font-headline text-base font-semibold text-on-surface">{item.name}</h2>
      <p className="mt-0.5 flex items-center gap-1 text-xs text-secondary">
        <Icon name="barcode" size={14} />
        {item.barcode}
      </p>

      {item.photoUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.photoUrl} alt={item.name} className="mt-2 h-24 w-full rounded-lg object-cover" />
      )}

      {sellRestockEnabled && item.quantity !== null && (
        <div className="mt-3 flex items-center justify-between border-t border-outline-variant/30 pt-3">
          <div>
            <p className="text-2xl font-extrabold leading-none">
              {displayQty}
              {pendingDelta !== 0 && (
                <span className="ml-1.5 text-sm font-semibold text-primary">
                  {pendingDelta > 0 ? "+" : ""}
                  {pendingDelta}
                </span>
              )}
            </p>
            <span className="text-xs text-secondary">Stocks</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" className="h-12 w-12 px-0" onClick={() => onDelta(-1)}>
              <Icon name="remove" size={22} />
            </Button>
            <Button variant="secondary" className="h-12 w-12 px-0" onClick={() => onDelta(1)}>
              <Icon name="add" size={22} />
            </Button>
            {pendingDelta !== 0 && (
              <Button variant="success" onClick={onConfirm} className="ml-1">
                Sige
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
