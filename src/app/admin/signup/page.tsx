"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { trpc } from "@/lib/trpc/provider";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Store, ArrowRight, Lock, Mail, Building2 } from "lucide-react";

export default function AdminSignupPage() {
  const router = useRouter();
  const utils = trpc.useUtils();
  const [organizationName, setOrganizationName] = useState("");
  const [storeName, setStoreName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [needsEmailConfirmation, setNeedsEmailConfirmation] = useState(false);

  const { data: isDemo } = trpc.auth.isDemoMode.useQuery(undefined, { retry: 1 });

  const signup = trpc.auth.adminSignup.useMutation({
    onSuccess: async (result) => {
      if (result.needsEmailConfirmation) {
        setNeedsEmailConfirmation(true);
        return;
      }
      await utils.auth.me.invalidate();
      router.push("/admin/dashboard");
    },
  });

  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;
  const errorMessage = formError ?? (mismatch ? "Passwords do not match" : null) ?? signup.error?.message;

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
            <h1 className="font-headline text-2xl font-semibold">Create your account</h1>
            <p className="mt-1 text-sm text-on-surface-variant">Set up MerchantPrice for your business</p>
          </div>
        </div>

        {isDemo && (
          <div className="rounded-lg bg-secondary-container/50 px-3 py-2 text-center text-sm text-on-secondary-container">
            Demo mode is on — sign up needs Supabase. Use{" "}
            <Link href="/admin/login" className="font-medium underline">
              demo login
            </Link>{" "}
            instead.
          </div>
        )}

        {needsEmailConfirmation ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-on-surface-variant">
              Account created. Check <strong>{email}</strong> for a confirmation link, then sign in.
            </p>
            <Button type="button" className="w-full" onClick={() => router.push("/admin/login")}>
              Back to sign in
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <form
            className="flex flex-col gap-4"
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
                storeName: storeName.trim() || undefined,
              });
            }}
          >
            <div>
              <label className="mb-1 block text-sm font-semibold" htmlFor="organizationName">
                Business name
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-outline" />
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
              <label className="mb-1 block text-sm font-semibold" htmlFor="storeName">
                First store <span className="font-normal text-on-surface-variant">(optional)</span>
              </label>
              <Input
                id="storeName"
                placeholder="Defaults to business name"
                value={storeName}
                onChange={(e) => setStoreName(e.target.value)}
                autoComplete="off"
              />
            </div>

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
                  autoComplete="email"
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
              <label className="mb-1 block text-sm font-semibold" htmlFor="confirmPassword">
                Confirm password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-outline" />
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
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        )}

        <p className="border-t border-outline-variant/30 pt-4 text-center text-sm text-on-surface-variant">
          Already have an account?{" "}
          <Link href="/admin/login" className="font-medium text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
