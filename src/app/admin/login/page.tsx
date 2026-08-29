"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { trpc } from "@/lib/trpc/provider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Store, ArrowRight, Lock, Mail } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { data: isDemo } = trpc.auth.isDemoMode.useQuery(undefined, { retry: 1 });

  const login = trpc.auth.adminLogin.useMutation({
    onSuccess: () => router.push("/admin/dashboard"),
  });

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden p-4">
      <div className="pointer-events-none absolute inset-0 opacity-[0.03]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_#2563eb,_transparent)]" />
      </div>

      <div className="relative z-10 flex w-full max-w-[420px] flex-col gap-6 rounded-xl border border-outline-variant/30 bg-surface-container-lowest p-8 shadow-[0px_10px_15px_-3px_rgba(0,0,0,0.05)]">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-outline-variant/50 bg-surface-container-low text-primary-container">
            <Store className="h-8 w-8" />
          </div>
          <div>
            <h1 className="font-headline text-2xl font-semibold">MerchantPrice</h1>
            <p className="mt-1 text-sm text-on-surface-variant">Secure merchant portal access</p>
          </div>
        </div>

        {isDemo && (
          <div className="rounded-lg bg-secondary-container/50 px-3 py-2 text-center text-sm text-on-secondary-container">
            Demo mode: <strong>admin@demo.com</strong> / <strong>demo1234</strong>
          </div>
        )}

        <form
          className="flex flex-col gap-4"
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
              <Mail className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-outline" />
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
              <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-outline" />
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
            Sign In
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <div className="flex flex-col items-center gap-2 border-t border-outline-variant/30 pt-4 text-sm text-on-surface-variant">
          <p className="text-center">
            Don&apos;t have an account?{" "}
            <Link href="/admin/signup" className="font-medium text-primary hover:underline">
              Sign up
            </Link>
          </p>
          <p className="text-center">
            Staff?{" "}
            <Link href="/staff/login" className="font-medium text-primary hover:underline">
              Staff login
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
