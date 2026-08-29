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
    <div className="space-y-4 pb-20 md:pb-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-headline text-xl font-extrabold">{currentStore?.name ?? "Piliin ang tindahan"}</h1>
          <p className="text-sm text-secondary">
            <span className="font-semibold text-on-surface">{items.length}</span> items
            <span className="mx-1.5 text-outline-variant">·</span>
            <span className="font-semibold text-on-surface">{stores.length}</span> stores
            <span className="mx-1.5 text-outline-variant">·</span>
            <span className="font-semibold text-on-surface">{staff.length}</span> staff
          </p>
        </div>
        <Link href="/admin/items" className="text-sm font-semibold text-primary hover:underline">
          Tingnan lahat
        </Link>
      </div>

      <Card className="p-0">
        <ul className="divide-y divide-outline-variant/30">
          {items.slice(0, 8).map((item: ItemRow) => (
            <li key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate font-medium">{item.name}</p>
                <p className="text-xs text-secondary">{item.barcode}</p>
              </div>
              <p className="font-price-sm shrink-0">
                {formatPHP(item.catalog?.price ?? item.basePrice)}
              </p>
            </li>
          ))}
          {items.length === 0 && (
            <li className="px-3 py-8 text-center text-secondary">Wala pang items. Magdagdag na.</li>
          )}
        </ul>
      </Card>
    </div>
  );
}
