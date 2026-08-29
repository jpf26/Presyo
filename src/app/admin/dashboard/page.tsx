"use client";

import { trpc } from "@/lib/trpc/provider";
import { useSelectedStore } from "@/components/admin/StoreContext";
import { Card } from "@/components/ui/Card";
import { formatPHP } from "@/lib/format";
import Link from "next/link";
import type { ItemRow, StoreRow } from "@/types/router";

export default function AdminDashboardPage() {
  const { storeId } = useSelectedStore();
  const { data: items = [] } = trpc.items.list.useQuery({ storeId }, { enabled: !!storeId });
  const { data: stores = [] } = trpc.stores.list.useQuery();
  const { data: staff = [] } = trpc.staff.list.useQuery();

  const currentStore = stores.find((s: StoreRow) => s.id === storeId);

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <div>
        <h1 className="font-headline text-2xl font-semibold">Dashboard</h1>
        <p className="text-secondary">{currentStore?.name ?? "Select a store"}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-sm text-secondary">Total Items</p>
          <p className="font-numeric-xl text-3xl">{items.length}</p>
        </Card>
        <Card>
          <p className="text-sm text-secondary">Stores</p>
          <p className="font-numeric-xl text-3xl">{stores.length}</p>
        </Card>
        <Card>
          <p className="text-sm text-secondary">Staff</p>
          <p className="font-numeric-xl text-3xl">{staff.length}</p>
        </Card>
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-headline text-lg font-semibold">Recent Items</h2>
          <Link href="/admin/items" className="text-sm text-primary-container hover:underline">
            View all
          </Link>
        </div>
        <ul className="divide-y divide-outline-variant/30">
          {items.slice(0, 5).map((item: ItemRow) => (
            <li key={item.id} className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium">{item.name}</p>
                <p className="text-sm text-secondary">{item.barcode}</p>
              </div>
              <p className="font-semibold">
                {formatPHP(item.catalog?.price ?? item.basePrice)}
                {item.catalog?.hasOverride && (
                  <span className="ml-1 text-xs text-amber-600">override</span>
                )}
              </p>
            </li>
          ))}
          {items.length === 0 && (
            <li className="py-6 text-center text-secondary">No items yet. Add your first item.</li>
          )}
        </ul>
      </Card>
    </div>
  );
}
