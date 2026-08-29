"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/provider";
import { useSelectedStore } from "@/components/admin/StoreContext";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { formatPHP } from "@/lib/format";
import type { ItemRow } from "@/types/router";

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
        alert("Naka-lista na ang barcode na 'to. I-edit na lang.");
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
    <div className="space-y-3 pb-20 md:pb-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-headline text-xl">Items</h1>
        <Button onClick={() => { resetForm(); setShowForm(true); }}>
          <Icon name="add" size={18} /> Magdagdag
        </Button>
      </div>

      <div className="relative">
        <Icon name="search" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
        <Input
          placeholder="Hanapin..."
          className="pl-10"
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

      {showForm && (
        <Card>
          <form onSubmit={handleSubmit} className="space-y-2.5">
            <h2 className="font-headline font-bold">{editId ? "I-edit" : "Bagong item"}</h2>
            {!editId && (
              <Input
                placeholder="Barcode"
                value={form.barcode}
                onChange={(e) => setForm({ ...form, barcode: e.target.value })}
                required
              />
            )}
            <Input
              placeholder="Pangalan"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <Input
              type="number"
              step="0.01"
              placeholder="Presyo (₱)"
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
              Ibang presyo sa store na &apos;to
            </label>
            {form.useStoreOverride && (
              <Input
                type="number"
                step="0.01"
                placeholder="Presyo dito (₱)"
                value={form.storePrice}
                onChange={(e) => setForm({ ...form, storePrice: e.target.value })}
              />
            )}
            <div className="flex gap-2">
              <Button type="submit">{editId ? "I-save" : "Idagdag"}</Button>
              <Button type="button" variant="secondary" onClick={resetForm}>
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
              <th className="px-4 py-2 font-label-md text-on-surface">Barcode</th>
              <th className="px-4 py-2 font-label-md text-on-surface">Name</th>
              <th className="px-4 py-2 font-label-md text-on-surface">Presyo</th>
              <th className="px-4 py-2 font-label-md text-on-surface">Qty</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {isLoading && (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-neutral">
                  Sandali...
                </td>
              </tr>
            )}
            {!isLoading && filtered.length === 0 && (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-neutral">
                  {search ? "Walang nahanap." : "Wala pang items. Magdagdag na."}
                </td>
              </tr>
            )}
            {filtered.map((item: ItemRow) => (
              <tr key={item.id} className="border-b border-outline-variant hover:bg-hover">
                <td className="px-4 py-2.5 font-data">{item.barcode}</td>
                <td className="px-4 py-2.5">{item.name}</td>
                <td className="px-4 py-2.5">
                  <span className="font-price-sm">
                    {formatPHP(item.catalog?.price ?? item.basePrice)}
                  </span>
                  {item.catalog?.hasOverride && (
                    <span className="ml-1.5 font-label-sm text-on-surface-variant">dito</span>
                  )}
                </td>
                <td className="px-4 py-2.5 font-data">{item.catalog?.quantity ?? "—"}</td>
                <td className="px-4 py-2.5">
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
