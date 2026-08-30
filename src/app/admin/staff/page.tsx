"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/provider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { lettersOnly } from "@/lib/staff-name";
import { invalidateAdminLists } from "@/lib/trpc/invalidate";
import type { StaffRow, StoreRow } from "@/types/router";

const emptyForm = { storeId: "", name: "", pin: "" };

export default function AdminStaffPage() {
  const utils = trpc.useUtils();
  const { data: stores = [] } = trpc.stores.list.useQuery();
  const { data: staff = [] } = trpc.staff.list.useQuery();
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);

  const createStaff = trpc.staff.create.useMutation({
    onSuccess: async () => {
      await invalidateAdminLists(utils);
      resetForm();
    },
  });

  const updateStaff = trpc.staff.update.useMutation({
    onSuccess: async () => {
      await invalidateAdminLists(utils);
      resetForm();
    },
  });

  const editing = Boolean(editId);
  const mutation = editing ? updateStaff : createStaff;
  const storeName = (id: string) => stores.find((s: StoreRow) => s.id === id)?.name ?? id;

  function resetForm() {
    setShowForm(false);
    setEditId(null);
    setForm(emptyForm);
  }

  function startEdit(s: StaffRow) {
    setShowForm(true);
    setEditId(s.id);
    setForm({ storeId: s.storeId, name: s.name, pin: "" });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (editId) {
      updateStaff.mutate({
        staffId: editId,
        storeId: form.storeId,
        name: form.name,
        pin: form.pin || undefined,
      });
      return;
    }
    createStaff.mutate(form);
  }

  return (
    <div className="space-y-6 pb-20 md:pb-4">
      <div className="flex items-center justify-between">
        <h1 className="font-headline text-2xl">Staff</h1>
        <Button onClick={() => { resetForm(); setShowForm(true); }}>
          <Icon name="add" size={18} /> Add staff
        </Button>
      </div>

      {showForm && (
        <Card>
          <form className="space-y-2.5" onSubmit={handleSubmit}>
            <h2 className="font-headline font-bold">{editing ? "Edit staff" : "Add staff"}</h2>
            <select
              className="field-focus min-h-touch-target w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3"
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
              placeholder={editing ? "New PIN (leave blank to keep)" : "4-digit PIN"}
              maxLength={4}
              inputMode="numeric"
              pattern={editing && !form.pin ? undefined : "\\d{4}"}
              value={form.pin}
              onChange={(e) => setForm({ ...form, pin: e.target.value.replace(/\D/g, "").slice(0, 4) })}
              required={!editing}
            />
            {mutation.error && (
              <p className="text-sm text-error">{mutation.error.message}</p>
            )}
            <div className="flex gap-2">
              <Button type="submit" disabled={mutation.isPending}>
                {editing ? "Save" : "Add"}
              </Button>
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
              <th className="px-4 py-2 font-label-md text-on-surface">Store</th>
              <th className="px-2 py-2 w-14" />
            </tr>
          </thead>
          <tbody>
            {staff.map((s: StaffRow) => (
              <tr key={s.id} className="border-b border-outline-variant hover:bg-hover">
                <td className="px-4 py-2.5">{s.name}</td>
                <td className="px-4 py-2.5 text-on-surface-variant">{storeName(s.storeId)}</td>
                <td className="px-1 py-1">
                  <button
                    type="button"
                    className="flex h-touch-target w-touch-target items-center justify-center rounded-lg text-on-surface-variant hover:bg-hover"
                    onClick={() => startEdit(s)}
                    aria-label={`Edit ${s.name}`}
                  >
                    <Icon name="edit" size={20} />
                  </button>
                </td>
              </tr>
            ))}
            {staff.length === 0 && (
              <tr>
                <td colSpan={3} className="px-3 py-8 text-center text-on-surface-variant">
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
