"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/provider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { invalidateAdminLists } from "@/lib/trpc/invalidate";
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
    onSuccess: async () => {
      await invalidateAdminLists(utils);
      setShowForm(false);
      setName("");
      setAddress("");
    },
  });

  const copyPrices = trpc.stores.copyPrices.useMutation({
    onSuccess: async (result) => {
      alert(`Copied ${result.copied} prices.`);
      await invalidateAdminLists(utils);
    },
  });

  return (
    <div className="space-y-6 pb-20 md:pb-4">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-2xl">Stores</h1>
        <Button onClick={() => setShowForm(true)}>
          <Icon name="add" size={18} /> Add store
        </Button>
      </div>

      {showForm && (
        <Card>
          <form
            className="space-y-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              createStore.mutate({ name, address: address || undefined });
            }}
          >
            <Input placeholder="Store name" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input placeholder="Address (optional)" value={address} onChange={(e) => setAddress(e.target.value)} />
            <div className="flex gap-2">
              <Button type="submit">Add</Button>
              <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {stores.map((store: StoreRow) => (
          <Card key={store.id}>
            <h2 className="font-headline text-base font-bold">{store.name}</h2>
            {store.address && <p className="mt-0.5 text-sm text-on-surface-variant">{store.address}</p>}
            <p className="mt-2 text-sm text-on-surface-variant">
              Stocks:{" "}
              <span className="font-semibold text-on-surface">
                {store.sellRestockEnabled ? "On" : "Off"}
              </span>
            </p>
          </Card>
        ))}
      </div>

      {stores.length >= 2 && (
        <Card>
          <h2 className="font-headline mb-1 text-base font-bold">Copy prices</h2>
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <label className="mb-1 block font-label-sm text-on-surface">From</label>
              <select
                className="field-focus rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2"
                value={copyFrom}
                onChange={(e) => setCopyFrom(e.target.value)}
              >
                <option value="">Pick one</option>
                {stores.map((s: StoreRow) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block font-label-sm text-on-surface">To</label>
              <select
                className="field-focus rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2"
                value={copyTo}
                onChange={(e) => setCopyTo(e.target.value)}
              >
                <option value="">Pick one</option>
                {stores.map((s: StoreRow) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <Button
              disabled={!copyFrom || !copyTo || copyFrom === copyTo}
              onClick={() => copyPrices.mutate({ fromStoreId: copyFrom, toStoreId: copyTo })}
            >
              Copy
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
