"use client";

import { useState } from "react";
import { trpc } from "@/lib/trpc/provider";
import { useSelectedStore } from "@/components/admin/StoreContext";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Switch } from "@/components/ui/Switch";
import { invalidateAdminLists } from "@/lib/trpc/invalidate";
import type { StoreRow } from "@/types/router";

export default function AdminSettingsPage() {
  const { storeId } = useSelectedStore();
  const utils = trpc.useUtils();
  const { data: stores = [] } = trpc.stores.list.useQuery();
  const { data: session } = trpc.auth.me.useQuery();
  const currentStore = stores.find((s: StoreRow) => s.id === storeId);
  const currentEmail = session?.type === "admin" ? session.email : "";

  const [emailForm, setEmailForm] = useState({ email: "", currentPassword: "" });
  const [emailDone, setEmailDone] = useState<string | null>(null);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordDone, setPasswordDone] = useState<string | null>(null);
  const [passwordMismatch, setPasswordMismatch] = useState(false);

  const updateSettings = trpc.stores.updateSettings.useMutation({
    onSuccess: async () => {
      await invalidateAdminLists(utils, storeId);
    },
  });

  const changeEmail = trpc.auth.changeEmail.useMutation({
    onSuccess: (result) => {
      utils.auth.me.invalidate();
      setEmailForm({ email: "", currentPassword: "" });
      setEmailDone(
        result.needsConfirm
          ? "Check your inbox to confirm the new email."
          : "Email updated.",
      );
    },
  });

  const changePassword = trpc.auth.changePassword.useMutation({
    onSuccess: () => {
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setPasswordDone("Password changed.");
    },
  });

  return (
    <div className="space-y-6 pb-20 md:pb-4">
      <h1 className="font-headline text-2xl">Settings</h1>
      <p className="text-sm text-on-surface-variant">{currentStore?.name}</p>

      <Card>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-headline font-bold">Count stocks</h2>
            <p className="mt-0.5 text-sm text-on-surface-variant">
              Staff can change the quantity when they scan.
            </p>
          </div>
          <Switch
            checked={currentStore?.sellRestockEnabled ?? false}
            onCheckedChange={(sellRestockEnabled) =>
              updateSettings.mutate({ storeId, sellRestockEnabled })
            }
            disabled={!storeId || updateSettings.isPending}
            aria-label="Count stocks"
          />
        </div>
      </Card>

      <Card>
        <h2 className="font-headline font-bold">Change email</h2>
        <p className="mt-0.5 text-sm text-on-surface-variant">Now: {currentEmail || "—"}</p>
        <form
          className="mt-3 space-y-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            setEmailDone(null);
            changeEmail.mutate({
              email: emailForm.email,
              currentPassword: emailForm.currentPassword,
            });
          }}
        >
          <Input
            type="email"
            placeholder="New email"
            value={emailForm.email}
            onChange={(e) => setEmailForm({ ...emailForm, email: e.target.value })}
            required
            autoComplete="email"
          />
          <Input
            type="password"
            placeholder="Current password"
            value={emailForm.currentPassword}
            onChange={(e) => setEmailForm({ ...emailForm, currentPassword: e.target.value })}
            required
            autoComplete="current-password"
          />
          {changeEmail.error && (
            <p className="text-sm text-error">{changeEmail.error.message}</p>
          )}
          {emailDone && <p className="text-sm text-primary">{emailDone}</p>}
          <Button type="submit" disabled={changeEmail.isPending}>
            Update email
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="font-headline font-bold">Change password</h2>
        <form
          className="mt-3 space-y-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            setPasswordDone(null);
            if (passwordForm.newPassword !== passwordForm.confirmPassword) {
              setPasswordMismatch(true);
              return;
            }
            setPasswordMismatch(false);
            changePassword.mutate({
              currentPassword: passwordForm.currentPassword,
              newPassword: passwordForm.newPassword,
            });
          }}
        >
          <Input
            type="password"
            placeholder="Current password"
            value={passwordForm.currentPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
            required
            autoComplete="current-password"
          />
          <Input
            type="password"
            placeholder="New password"
            value={passwordForm.newPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
            required
            minLength={6}
            autoComplete="new-password"
          />
          <Input
            type="password"
            placeholder="Repeat new password"
            value={passwordForm.confirmPassword}
            onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
            required
            minLength={6}
            autoComplete="new-password"
          />
          {passwordMismatch && (
            <p className="text-sm text-error">Passwords do not match</p>
          )}
          {changePassword.error && (
            <p className="text-sm text-error">{changePassword.error.message}</p>
          )}
          {passwordDone && <p className="text-sm text-primary">{passwordDone}</p>}
          <Button type="submit" disabled={changePassword.isPending}>
            Update password
          </Button>
        </form>
      </Card>
    </div>
  );
}
