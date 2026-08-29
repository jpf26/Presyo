"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/provider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import type { StoreRow } from "@/types/router";

export default function AdminStoresPage() {
  const utils = trpc.useUtils();
  const { data: stores = [] } = trpc.stores.list.useQuery();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [copyFrom, setCopyFrom] = useState("");
  const [copyTo, setCopyTo] = useState("");

  const createStore = trpc.stores.create.useMutation({
    onSuccess: () => {
      utils.stores.list.invalidate();
      setShowForm(false);
      setName("");
      setAddress("");
    },
  });

  const copyPrices = trpc.stores.copyPrices.useMutation({
    onSuccess: (result) => {
      alert(`Copied ${result.copied} price overrides.`);
      utils.items.list.invalidate();
    },
  });

  return (
    <div className="space-y-6 pb-20 md:pb-6">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-2xl font-semibold">Stores</h1>
        <Button onClick={() => setShowForm(true)}>Add Store</Button>
      </div>

      {showForm && (
        <Card>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              createStore.mutate({ name, address: address || undefined });
            }}
          >
            <Input placeholder="Store name" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input placeholder="Address (optional)" value={address} onChange={(e) => setAddress(e.target.value)} />
            <div className="flex gap-2">
              <Button type="submit">Create</Button>
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {stores.map((store: StoreRow) => (
          <Card key={store.id}>
            <h2 className="font-headline text-lg font-semibold">{store.name}</h2>
            {store.address && <p className="mt-1 text-sm text-secondary">{store.address}</p>}
            <p className="mt-2 text-sm">
              Sell/Restock:{" "}
              <span className={store.sellRestockEnabled ? "text-green-700" : "text-secondary"}>
                {store.sellRestockEnabled ? "Enabled" : "Disabled"}
              </span>
            </p>
          </Card>
        ))}
      </div>

      {stores.length >= 2 && (
        <Card>
          <h2 className="font-headline mb-3 text-lg font-semibold">Copy Prices Between Stores</h2>
          <p className="mb-4 text-sm text-secondary">
            Push all price overrides from one store to another.
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium">From</label>
              <select
                className="rounded-lg border border-outline-variant px-3 py-2"
                value={copyFrom}
                onChange={(e) => setCopyFrom(e.target.value)}
              >
                <option value="">Select store</option>
                {stores.map((s: StoreRow) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">To</label>
              <select
                className="rounded-lg border border-outline-variant px-3 py-2"
                value={copyTo}
                onChange={(e) => setCopyTo(e.target.value)}
              >
                <option value="">Select store</option>
                {stores.map((s: StoreRow) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <Button
              disabled={!copyFrom || !copyTo || copyFrom === copyTo}
              onClick={() => copyPrices.mutate({ fromStoreId: copyFrom, toStoreId: copyTo })}
            >
              Copy Prices
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
