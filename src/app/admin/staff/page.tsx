"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/provider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { lettersOnly } from "@/lib/staff-name";
import type { StaffRow, StoreRow } from "@/types/router";

export default function AdminStaffPage() {
  const utils = trpc.useUtils();
  const { data: stores = [] } = trpc.stores.list.useQuery();
  const { data: staff = [] } = trpc.staff.list.useQuery();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ storeId: "", name: "", pin: "" });

  const createStaff = trpc.staff.create.useMutation({
    onSuccess: () => {
      utils.staff.list.invalidate();
      setShowForm(false);
      setForm({ storeId: "", name: "", pin: "" });
    },
  });

  const storeName = (id: string) => stores.find((s: StoreRow) => s.id === id)?.name ?? id;

  return (
    <div className="space-y-3 pb-20 md:pb-4">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-xl">Staff</h1>
        <Button onClick={() => setShowForm(true)}>
          <Icon name="add" size={18} /> Add staff
        </Button>
      </div>

      {showForm && (
        <Card>
          <form
            className="space-y-2.5"
            onSubmit={(e) => {
              e.preventDefault();
              createStaff.mutate(form);
            }}
          >
            <select
              className="min-h-touch-target w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3"
              value={form.storeId}
              onChange={(e) => setForm({ ...form, storeId: e.target.value })}
              required
            >
              <option value="">Pick a store</option>
              {stores.map((s: StoreRow) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
            <div>
              <Input
                placeholder="Name"
                value={form.name}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => setForm({ ...form, name: lettersOnly(e.target.value) })}
                required
              />
              <p className="mt-1 text-xs text-on-surface-variant">Letters only — no spaces or numbers</p>
            </div>
            <Input
              placeholder="4-digit PIN"
              maxLength={4}
              inputMode="numeric"
              pattern="\d{4}"
              value={form.pin}
              onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, "").slice(0, 4) })}
              required
            />
            {createStaff.error && (
              <p className="text-sm text-error">{createStaff.error.message}</p>
            )}
            <div className="flex gap-2">
              <Button type="submit" disabled={createStaff.isPending}>Add</Button>
              <Button type="button" variant="secondary" onClick={() => setShowForm(false)}>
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
              <th className="px-4 py-2 font-label-md text-on-surface">Store</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((s: StaffRow) => (
              <tr key={s.id} className="border-b border-outline-variant hover:bg-hover">
                <td className="px-4 py-2.5">{s.name}</td>
                <td className="px-4 py-2.5 text-on-surface-variant">{storeName(s.storeId)}</td>
              </tr>
            ))}
            {staff.length === 0 && (
              <tr>
                <td colSpan={2} className="px-3 py-8 text-center text-neutral">
                  No staff yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
