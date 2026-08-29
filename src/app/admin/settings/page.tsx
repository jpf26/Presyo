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
    <div className="space-y-3 pb-20 md:pb-4">
      <h1 className="font-headline text-xl">Settings</h1>
      <p className="text-sm text-neutral">{currentStore?.name}</p>

      <Card>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-headline font-bold">Bilangin ang stocks</h2>
            <p className="mt-0.5 text-sm text-neutral">
              Pwede baguhin ng staff ang dami pag nag-scan.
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
              currentStore?.sellRestockEnabled ? "bg-primary" : "border border-outline bg-surface-container-lowest"
            }`}
          >
            <span
              className={`absolute top-1 h-6 w-6 rounded-full bg-surface-container-lowest transition-transform ${
                currentStore?.sellRestockEnabled ? "left-7" : "left-1"
              }`}
            />
          </button>
        </div>
      </Card>
    </div>
  );
}
