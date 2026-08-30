"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { trpc } from "@/lib/trpc/provider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Logo } from "@/components/brand/Logo";
import { Icon } from "@/components/ui/Icon";

export default function AdminSignupPage() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [organizationName, setOrganizationName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);

  const { data: session, isPending: sessionPending } = trpc.auth.me.useQuery();
  const { data: isDemo } = trpc.auth.isDemoMode.useQuery(undefined, { retry: 1 });

  useEffect(() => {
    if (session?.type === "admin") router.replace("/admin/dashboard");
  }, [session, router]);

  const signup = trpc.auth.adminSignup.useMutation({
    onSuccess: (loggedIn) => {
      utils.auth.me.setData(undefined, loggedIn);
      router.push("/admin/dashboard");
      router.refresh();
    },
  });

  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;
  const errorMessage = formError ?? (mismatch ? "Passwords do not match" : null) ?? signup.error?.message;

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
          <p className="text-sm text-on-surface-variant">Get started with Presyo</p>
        </div>

        {isDemo && (
          <div className="rounded-lg bg-secondary-container px-3 py-2 text-center text-sm text-on-secondary-container">
            Demo mode —{" "}
            <Link href="/admin/login" className="font-medium underline">
              sign in here
            </Link>
            .
          </div>
        )}

        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            setFormError(null);
            if (password !== confirmPassword) {
              setFormError("Passwords do not match");
              return;
            }
            signup.mutate({
              email,
              password,
              organizationName,
            });
          }}
        >
          <div>
            <label className="mb-1 block font-label-md text-on-surface" htmlFor="organizationName">
              Store name
            </label>
            <div className="relative">
              <Icon name="storefront" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
              <Input
                id="organizationName"
                className="pl-10"
                placeholder="e.g. Santos Sari-sari"
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                required
                autoComplete="organization"
              />
            </div>
          </div>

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
                autoComplete="email"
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
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block font-label-md text-on-surface" htmlFor="confirmPassword">
              Repeat password
            </label>
            <div className="relative">
              <Icon name="lock" size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-outline" />
              <Input
                id="confirmPassword"
                type="password"
                className="pl-10"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
              />
            </div>
          </div>

          {errorMessage && <p className="text-sm text-error">{errorMessage}</p>}

          <Button type="submit" disabled={signup.isPending || isDemo || mismatch} className="w-full">
            Create account
          </Button>
        </form>

        <p className="border-t border-outline-variant/40 pt-3 text-center text-sm text-on-surface-variant">
          Already have an account?{" "}
          <Link href="/admin/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
