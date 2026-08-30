"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/provider";
import { useSelectedStore } from "@/components/admin/StoreContext";
import { AddItemFlow } from "@/components/admin/AddItemFlow";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { Switch } from "@/components/ui/Switch";
import { formatPHP } from "@/lib/format";
import { invalidateAdminLists } from "@/lib/trpc/invalidate";
import type { ItemRow } from "@/types/router";

export default function AdminItemsPage() {
  const { storeId } = useSelectedStore();
  const utils = trpc.useUtils();
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({
    barcode: "",
    name: "",
    basePrice: "",
    storePrice: "",
    useStoreOverride: false,
  });

  const { data: items = [], isLoading } = trpc.items.list.useQuery(
    { storeId },
    { enabled: !!storeId },
  );

  const updateItem = trpc.items.update.useMutation({
    onSuccess: async () => {
      await invalidateAdminLists(utils, storeId);
      resetForm();
    },
  });

  const filtered = items.filter(
    (i: ItemRow) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.barcode.includes(search),
  );

  function resetForm() {
    setEditId(null);
    setForm({ barcode: "", name: "", basePrice: "", storePrice: "", useStoreOverride: false });
  }

  function startEdit(item: {
    id: string;
    barcode: string;
    name: string;
    basePrice: number;
    catalog?: ItemRow["catalog"];
  }) {
    setAdding(false);
    setEditId(item.id);
    setForm({
      barcode: item.barcode,
      name: item.name,
      basePrice: String(item.basePrice),
      storePrice: item.catalog?.hasOverride ? String(item.catalog.price) : "",
      useStoreOverride: item.catalog?.hasOverride ?? false,
    });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editId) return;
    const basePrice = parseFloat(form.basePrice);
    const storePrice = form.storePrice ? parseFloat(form.storePrice) : undefined;

    if (form.useStoreOverride && storePrice) {
      updateItem.mutate({
        itemId: editId,
        storeId,
        storePrice,
      });
    } else if (form.useStoreOverride === false && items.find((i: ItemRow) => i.id === editId)?.catalog?.hasOverride) {
      updateItem.mutate({ itemId: editId, storeId, resetToDefault: true, name: form.name, basePrice });
    } else {
      updateItem.mutate({
        itemId: editId,
        name: form.name,
        basePrice,
      });
    }
  }

  return (
    <div className="space-y-6 pb-20 md:pb-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-headline text-2xl">Items</h1>
        <Button onClick={() => { resetForm(); setAdding(true); }}>
          <Icon name="add" size={18} /> Add item
        </Button>
      </div>

      <div className="relative">
        <Icon name="search" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
        <Input
          placeholder="Search items"
          className="rounded-full pl-10"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button
            className="absolute right-3 top-1/2 -translate-y-1/2 text-outline"
            onClick={() => setSearch("")}
          >
            <Icon name="close" size={16} />
          </button>
        )}
      </div>

      {editId && (
        <Card>
          <form onSubmit={handleSubmit} className="space-y-2.5">
            <h2 className="font-headline font-bold">Edit item</h2>
            <Input
              placeholder="Item name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <Input
              type="number"
              step="0.01"
              placeholder="Price (₱)"
              value={form.basePrice}
              onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
              required={!form.useStoreOverride}
              disabled={form.useStoreOverride}
            />
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>Different price at this store</span>
              <Switch
                checked={form.useStoreOverride}
                onCheckedChange={(useStoreOverride) => setForm({ ...form, useStoreOverride })}
                aria-label="Different price at this store"
              />
            </label>
            {form.useStoreOverride && (
              <Input
                type="number"
                step="0.01"
                placeholder="Price here (₱)"
                value={form.storePrice}
                onChange={(e) => setForm({ ...form, storePrice: e.target.value })}
              />
            )}
            <div className="flex gap-2">
              <Button type="submit">Save</Button>
              <Button type="button" variant="outline" onClick={resetForm}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="overflow-hidden p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-outline-variant bg-surface-container-low">
            <tr>
              <th className="px-4 py-2 font-label-md text-on-surface">Name</th>
              <th className="px-4 py-2 font-label-md text-on-surface">Price</th>
              <th className="px-4 py-2 font-label-md text-on-surface">Qty</th>
              <th className="px-2 py-2 w-14" />
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-on-surface-variant">
                  Loading...
                </td>
              </tr>
            )}
            {!isLoading && filtered.length === 0 && (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-on-surface-variant">
                  {search ? "Nothing matched." : "No items yet. Add one to start."}
                </td>
              </tr>
            )}
            {filtered.map((item: ItemRow) => (
              <tr key={item.id} className="border-b border-outline-variant hover:bg-hover">
                <td className="px-4 py-2.5">{item.name}</td>
                <td className="px-4 py-2.5">
                  <span className="font-price-sm">
                    {formatPHP(item.catalog?.price ?? item.basePrice)}
                  </span>
                  {item.catalog?.hasOverride && (
                    <span className="ml-1.5 font-label-sm text-on-surface-variant">this store</span>
                  )}
                </td>
                <td className="px-4 py-2.5 font-data">{item.catalog?.quantity ?? "—"}</td>
                <td className="px-1 py-1">
                  <button
                    type="button"
                    className="flex h-touch-target w-touch-target items-center justify-center rounded-lg text-on-surface-variant hover:bg-hover"
                    onClick={() => startEdit(item)}
                    aria-label={`Edit ${item.name}`}
                  >
                    <Icon name="edit" size={20} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {adding && (
        <AddItemFlow
          onClose={() => setAdding(false)}
          onCreated={async () => {
            await invalidateAdminLists(utils, storeId);
            setAdding(false);
          }}
          onAlreadyListed={(item) => {
            const listed = items.find((i: ItemRow) => i.id === item.id);
            startEdit(listed ?? item);
          }}
        />
      )}
    </div>
  );
}
