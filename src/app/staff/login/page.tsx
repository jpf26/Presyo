"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { trpc } from "@/lib/trpc/provider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/brand/Logo";
import { Icon } from "@/components/ui/Icon";
import { lettersOnly } from "@/lib/staff-name";

export default function StaffLoginPage() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");

  const { data: session, isPending: sessionPending } = trpc.auth.me.useQuery();
  const { data: isDemo } = trpc.auth.isDemoMode.useQuery();

  useEffect(() => {
    if (session?.type === "staff") router.replace("/staff/scan");
  }, [session, router]);

  const login = trpc.auth.staffLogin.useMutation({
    onSuccess: async (loggedIn) => {
      utils.auth.me.setData(undefined, loggedIn);
      try {
        await utils.catalog.sync.prefetch();
      } catch {
        // Scan page will load the catalog.
      }
      router.push("/staff/scan");
      router.refresh();
    },
  });

  const handlePin = (digit: string) => {
    if (pin.length < 4) setPin((p) => p + digit);
  };

  if (sessionPending || session?.type === "staff") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-neutral">Loading...</p>
      </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-5">
        <div className="flex flex-col items-center gap-2 text-center">
          <Logo stacked />
          <p className="text-sm text-on-surface-variant">Type your name and PIN</p>
        </div>

        {isDemo && (
          <div className="rounded-lg bg-secondary-container px-3 py-2 text-center text-sm text-on-secondary-container">
            Demo: <strong>Maria</strong> / PIN <strong>1234</strong>
          </div>
        )}

        <Input
          placeholder="Your name"
          value={name}
          autoComplete="username"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          onChange={(e) => setName(lettersOnly(e.target.value))}
        />

        <div className="flex justify-center gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`h-3.5 w-3.5 rounded-full border-2 transition-colors ${
                pin.length > i ? "border-primary bg-primary" : "border-outline"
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
                className="flex h-14 items-center justify-center rounded-lg border border-outline-variant bg-surface-container-lowest text-xl font-bold active:bg-hover"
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
          disabled={!name || pin.length !== 4 || login.isPending}
          onClick={() => login.mutate({ name, pin })}
        >
          Log in
        </Button>

        <p className="text-center text-sm text-neutral">
          Admin?{" "}
          <Link href="/admin/login" className="font-medium text-secondary hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </main>
  );
}
