"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { trpc } from "@/lib/trpc/provider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/brand/Logo";
import { Icon } from "@/components/ui/Icon";

export default function AdminLoginPage() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { data: session, isPending: sessionPending } = trpc.auth.me.useQuery();
  const { data: isDemo } = trpc.auth.isDemoMode.useQuery(undefined, { retry: 1 });

  useEffect(() => {
    if (session?.type === "admin") router.replace("/admin/dashboard");
  }, [session, router]);

  const login = trpc.auth.adminLogin.useMutation({
    onSuccess: (loggedIn) => {
      utils.auth.me.setData(undefined, loggedIn);
      router.push("/admin/dashboard");
      router.refresh();
    },
  });

  if (sessionPending || session?.type === "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-neutral">Loading...</p>
      </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <div className="flex w-full max-w-[400px] flex-col gap-5 rounded-2xl border border-outline-variant bg-surface-container-lowest p-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <Logo stacked />
        </div>

        {isDemo && (
          <div className="rounded-lg bg-secondary-container px-3 py-2 text-center text-sm text-on-secondary-container">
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
            <label className="mb-1 block font-label-md text-on-surface" htmlFor="email">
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
            <label className="mb-1 block font-label-md text-on-surface" htmlFor="password">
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
            Sign in
          </Button>
        </form>

        <div className="flex flex-col items-center gap-1.5 border-t border-outline-variant/40 pt-3 text-sm text-on-surface-variant">
          <p className="text-center">
            No account yet?{" "}
            <Link href="/admin/signup" className="font-medium text-primary hover:underline">
              Sign up
            </Link>
          </p>
          <p className="text-center">
            Staff?{" "}
            <Link href="/staff/login" className="font-medium text-primary hover:underline">
              Staff log in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
