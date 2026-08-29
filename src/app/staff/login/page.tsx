"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { trpc } from "@/lib/trpc/provider";
import { Button } from "@/components/ui/Button";
import type { StoreRow } from "@/types/router";
import { Store, Delete } from "lucide-react";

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
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-lg border border-outline-variant/50 bg-surface-container-low text-primary-container">
            <Store className="h-8 w-8" />
          </div>
          <h1 className="font-headline text-2xl font-semibold">Staff Login</h1>
          <p className="text-sm text-secondary">Enter your store PIN</p>
        </div>

        {isDemo && (
          <div className="rounded-lg bg-secondary-container/50 px-3 py-2 text-center text-sm">
            Demo PIN: <strong>1234</strong>
          </div>
        )}

        <select
          className="min-h-touch-target w-full rounded-lg border border-outline-variant px-3"
          value={storeId}
          onChange={(e) => setStoreId(e.target.value)}
        >
          <option value="">Select your store</option>
          {stores.map((s: StoreRow) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>

        <div className="flex justify-center gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-4 w-4 rounded-full border-2 ${
                pin.length > i ? "border-primary-container bg-primary-container" : "border-outline-variant"
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((key) =>
            key === "" ? (
              <div key="empty" />
            ) : (
              <button
                key={key}
                type="button"
                className="flex h-14 items-center justify-center rounded-xl border border-outline-variant bg-surface-container-lowest text-xl font-semibold active:bg-surface-container"
                onClick={() => (key === "del" ? setPin((p) => p.slice(0, -1)) : handlePin(key))}
              >
                {key === "del" ? <Delete className="h-5 w-5" /> : key}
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
          Continue
        </Button>

        <p className="text-center text-sm text-secondary">
          Admin?{" "}
          <Link href="/admin/login" className="text-primary-container hover:underline">
            Admin login
          </Link>
        </p>
      </div>
    </main>
  );
}
