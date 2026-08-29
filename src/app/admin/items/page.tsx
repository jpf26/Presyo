"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/provider";
import { useSelectedStore } from "@/components/admin/StoreContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { formatPHP } from "@/lib/format";
import type { ItemRow } from "@/types/router";
import { Search, Plus, X } from "lucide-react";

export default function AdminItemsPage() {
  const { storeId } = useSelectedStore();
  const utils = trpc.useUtils();
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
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

  const createItem = trpc.items.create.useMutation({
    onSuccess: () => {
      utils.items.list.invalidate();
      resetForm();
    },
    onError: (err) => {
      if (err.data?.code === "CONFLICT") {
        alert("This barcode already exists. Edit the existing item instead.");
      }
    },
  });

  const updateItem = trpc.items.update.useMutation({
    onSuccess: () => {
      utils.items.list.invalidate();
      resetForm();
    },
  });

  const filtered = items.filter(
    (i: ItemRow) =>
      i.name.toLowerCase().includes(search.toLowerCase()) ||
      i.barcode.includes(search),
  );

  function resetForm() {
    setShowForm(false);
    setEditId(null);
    setForm({ barcode: "", name: "", basePrice: "", storePrice: "", useStoreOverride: false });
  }

  function startEdit(item: ItemRow) {
    setEditId(item.id);
    setForm({
      barcode: item.barcode,
      name: item.name,
      basePrice: String(item.basePrice),
      storePrice: item.catalog?.hasOverride ? String(item.catalog.price) : "",
      useStoreOverride: item.catalog?.hasOverride ?? false,
    });
    setShowForm(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const basePrice = parseFloat(form.basePrice);
    const storePrice = form.storePrice ? parseFloat(form.storePrice) : undefined;

    if (editId) {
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
    } else {
      createItem.mutate({
        barcode: form.barcode,
        name: form.name,
        basePrice,
        storeId: form.useStoreOverride ? storeId : undefined,
        storePrice: form.useStoreOverride ? storePrice : undefined,
      });
    }
  }

  return (
    <div className="space-y-4 pb-20 md:pb-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-headline text-2xl font-semibold">Items</h1>
        <Button onClick={() => { resetForm(); setShowForm(true); }}>
          <Plus className="h-4 w-4" /> Add Item
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-outline" />
        <Input
          placeholder="Search by name or barcode..."
          className="pl-10"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button
            className="absolute right-3 top-1/2 -translate-y-1/2 text-outline"
            onClick={() => setSearch("")}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {showForm && (
        <Card>
          <form onSubmit={handleSubmit} className="space-y-3">
            <h2 className="font-headline font-semibold">{editId ? "Edit Item" : "Add Item"}</h2>
            {!editId && (
              <Input
                placeholder="Barcode"
                value={form.barcode}
                onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                required
              />
            )}
            <Input
              placeholder="Item name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <Input
              type="number"
              step="0.01"
              placeholder="Default price (₱)"
              value={form.basePrice}
              onChange={(e) => setForm({ ...form, basePrice: e.target.value })}
              required={!form.useStoreOverride || !editId}
              disabled={!!editId && form.useStoreOverride}
            />
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={form.useStoreOverride}
                onChange={(e) => setForm({ ...form, useStoreOverride: e.target.checked })}
              />
              Store-specific price override
            </label>
            {form.useStoreOverride && (
              <Input
                type="number"
                step="0.01"
                placeholder="Store price (₱)"
                value={form.storePrice}
                onChange={(e) => setForm({ ...form, storePrice: e.target.value })}
              />
            )}
            <div className="flex gap-2">
              <Button type="submit">{editId ? "Save" : "Create"}</Button>
              <Button type="button" variant="secondary" onClick={resetForm}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card className="overflow-hidden p-0">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-outline-variant/30 bg-surface-container-low">
            <tr>
              <th className="px-4 py-3 font-semibold">Barcode</th>
              <th className="px-4 py-3 font-semibold">Name</th>
              <th className="px-4 py-3 font-semibold">Price</th>
              <th className="px-4 py-3 font-semibold">Qty</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-secondary">
                  Loading...
                </td>
              </tr>
            )}
            {filtered.map((item: ItemRow) => (
              <tr key={item.id} className="border-b border-outline-variant/20 hover:bg-surface-container-low/50">
                <td className="px-4 py-4 font-mono text-xs">{item.barcode}</td>
                <td className="px-4 py-4">{item.name}</td>
                <td className="px-4 py-4">
                  {formatPHP(item.catalog?.price ?? item.basePrice)}
                  {item.catalog?.hasOverride && (
                    <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">
                      override
                    </span>
                  )}
                </td>
                <td className="px-4 py-4">{item.catalog?.quantity ?? "—"}</td>
                <td className="px-4 py-4">
                  <Button variant="ghost" className="h-8 px-2 text-sm" onClick={() => startEdit(item)}>
                    Edit
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
