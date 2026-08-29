"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { trpc } from "@/lib/trpc/provider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/brand/Logo";
import { Icon } from "@/components/ui/Icon";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { data: isDemo } = trpc.auth.isDemoMode.useQuery(undefined, { retry: 1 });

  const login = trpc.auth.adminLogin.useMutation({
    onSuccess: () => router.push("/admin/dashboard"),
  });

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="flex w-full max-w-[400px] flex-col gap-5 rounded-xl border border-outline-variant bg-surface-container-lowest p-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <Logo stacked />
          <p className="text-sm text-on-surface-variant">Presyo, agad.</p>
        </div>

        {isDemo && (
          <div className="rounded-xl bg-secondary-container px-3 py-2 text-center text-sm text-on-secondary-container">
            Demo: <strong>admin@demo.com</strong> / <strong>demo1234</strong>
          </div>
        )}

        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            login.mutate({ email, password });
          }}
        >
          <div>
            <label className="mb-1 block text-sm font-semibold" htmlFor="email">
              Email
            </label>
            <div className="relative">
              <Icon name="mail" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
              <Input
                id="email"
                type="email"
                className="pl-10"
                placeholder="you@store.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <Icon name="lock" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
              <Input
                id="password"
                type="password"
                className="pl-10"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
          </div>

          {login.error && (
            <p className="text-sm text-error">{login.error.message}</p>
          )}

          <Button type="submit" disabled={login.isPending} className="w-full">
            Mag-sign in
          </Button>
        </form>

        <div className="flex flex-col items-center gap-1.5 border-t border-outline-variant/40 pt-3 text-sm text-on-surface-variant">
          <p className="text-center">
            Wala pang account?{" "}
            <Link href="/admin/signup" className="font-semibold text-primary hover:underline">
              Mag-sign up
            </Link>
          </p>
          <p className="text-center">
            Staff?{" "}
            <Link href="/staff/login" className="font-semibold text-primary hover:underline">
              Dito mag-login
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
