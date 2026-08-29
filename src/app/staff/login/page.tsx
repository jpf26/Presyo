"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { trpc } from "@/lib/trpc/provider";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/brand/Logo";
import { Icon } from "@/components/ui/Icon";
import type { StoreRow } from "@/types/router";

export default function StaffLoginPage() {
  const router = useRouter();
  const [storeId, setStoreId] = useState("");
  const [pin, setPin] = useState("");

  const { data: stores = [] } = trpc.stores.listPublic.useQuery();
  const { data: isDemo } = trpc.auth.isDemoMode.useQuery();

  const login = trpc.auth.staffLogin.useMutation({
    onSuccess: () => router.push("/staff/scan"),
  });

  const handlePin = (digit: string) => {
    if (pin.length < 4) setPin((p) => p + digit);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-5">
        <div className="flex flex-col items-center gap-2 text-center">
          <Logo stacked />
          <p className="text-sm text-on-surface-variant">Ilagay ang PIN</p>
        </div>

        {isDemo && (
          <div className="rounded-xl bg-secondary-container px-3 py-2 text-center text-sm text-on-secondary-container">
            Demo PIN: <strong>1234</strong>
          </div>
        )}

        <select
          className="min-h-touch-target w-full rounded-xl border border-outline-variant bg-surface-container-lowest px-3"
          value={storeId}
          onChange={(e) => setStoreId(e.target.value)}
        >
          <option value="">Piliin ang tindahan</option>
          {stores.map((s: StoreRow) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        <div className="flex justify-center gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-3.5 w-3.5 rounded-full border-2 transition-colors ${
                pin.length > i ? "border-primary-container bg-primary-container" : "border-outline-variant"
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((key) =>
            key === "" ? (
              <div key="empty" />
            ) : (
              <button
                key={key}
                type="button"
                className="flex h-14 items-center justify-center rounded-xl border border-outline-variant bg-surface-container-lowest text-xl font-bold active:bg-surface-container"
                onClick={() => (key === "del" ? setPin((p) => p.slice(0, -1)) : handlePin(key))}
              >
                {key === "del" ? <Icon name="backspace" size={22} /> : key}
              </button>
            ),
          )}
        </div>

        {login.error && <p className="text-center text-sm text-error">{login.error.message}</p>}

        <Button
          className="w-full"
          disabled={!storeId || pin.length !== 4 || login.isPending}
          onClick={() => login.mutate({ storeId, pin })}
        >
          Pasok
        </Button>

        <p className="text-center text-sm text-secondary">
          Admin?{" "}
          <Link href="/admin/login" className="font-semibold text-primary hover:underline">
            Dito mag-login
          </Link>
        </p>
      </div>
    </main>
  );
}
