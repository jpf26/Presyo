"use client";

import { formatPHP } from "@/lib/format";
import type { CatalogItem } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Barcode, CheckCircle, Minus, Plus, Package } from "lucide-react";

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
      <div className="rounded-xl border border-error/30 bg-error-container p-4 text-on-error-container">
        <p className="font-medium">{error}</p>
        <p className="mt-1 text-sm">This barcode is not in the catalog.</p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low p-8 text-center text-on-surface-variant">
        <Package className="mx-auto mb-2 h-10 w-10 opacity-40" />
        <p>Scan or search for an item</p>
      </div>
    );
  }

  const displayQty = (item.quantity ?? 0) + pendingDelta;

  return (
    <div className="relative overflow-hidden rounded-xl border border-outline-variant bg-surface-container-lowest p-4 shadow-sm">
      <div className="absolute left-0 top-0 h-1 w-full bg-primary-container" />
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-headline text-xl font-semibold text-on-surface">{item.name}</h2>
          <p className="mt-1 flex items-center gap-1 text-sm text-secondary">
            <Barcode className="h-4 w-4" />
            {item.barcode}
          </p>
        </div>
        <Badge variant="success">
          <CheckCircle className="h-3.5 w-3.5" />
          Found
        </Badge>
      </div>

      {item.photoUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={item.photoUrl} alt={item.name} className="mt-3 h-32 w-full rounded-lg object-cover" />
      )}

      <div className="mt-4 border-t border-outline-variant/30 pt-4">
        <span className="text-xs font-medium uppercase tracking-wide text-secondary">Current Price</span>
        <p className="font-numeric-xl text-on-surface">{formatPHP(item.price)}</p>
      </div>

      {sellRestockEnabled && item.quantity !== null && (
        <div className="mt-4 flex items-center justify-between border-t border-outline-variant/30 pt-4">
          <div>
            <span className="text-xs font-medium uppercase tracking-wide text-secondary">Quantity</span>
            <p className="text-2xl font-bold">
              {displayQty}
              {pendingDelta !== 0 && (
                <span className="ml-2 text-base font-medium text-primary-container">
                  ({pendingDelta > 0 ? "+" : ""}
                  {pendingDelta} pending)
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" className="h-12 w-12 px-0" onClick={() => onDelta(-1)}>
              <Minus className="h-5 w-5" />
            </Button>
            <Button variant="secondary" className="h-12 w-12 px-0" onClick={() => onDelta(1)}>
              <Plus className="h-5 w-5" />
            </Button>
            {pendingDelta !== 0 && (
              <Button onClick={onConfirm} className="ml-2">
                Confirm
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
