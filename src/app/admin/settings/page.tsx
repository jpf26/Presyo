"use client";

import { trpc } from "@/lib/trpc/provider";
import { useSelectedStore } from "@/components/admin/StoreContext";
import { Card } from "@/components/ui/Card";
import type { StoreRow } from "@/types/router";

export default function AdminSettingsPage() {
  const { storeId } = useSelectedStore();
  const utils = trpc.useUtils();
  const { data: stores = [] } = trpc.stores.list.useQuery();
  const currentStore = stores.find((s: StoreRow) => s.id === storeId);

  const updateSettings = trpc.stores.updateSettings.useMutation({
    onSuccess: () => utils.stores.list.invalidate(),
  });

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <h1 className="font-headline text-2xl font-semibold">Settings</h1>
      <p className="text-secondary">Per-store settings for {currentStore?.name}</p>

      <Card>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-headline font-semibold">Sell / Restock Quantity Tracking</h2>
            <p className="mt-1 text-sm text-secondary">
              Allow staff to adjust inventory counts when scanning items.
            </p>
          </div>
          <button
            role="switch"
            aria-checked={currentStore?.sellRestockEnabled ?? false}
            onClick={() =>
              updateSettings.mutate({
                storeId,
                sellRestockEnabled: !currentStore?.sellRestockEnabled,
              })
            }
            className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${
              currentStore?.sellRestockEnabled ? "bg-primary-container" : "bg-outline-variant"
            }`}
          >
            <span
              className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                currentStore?.sellRestockEnabled ? "left-7" : "left-1"
              }`}
            />
          </button>
        </div>
      </Card>
    </div>
  );
}
