"use client";

import { cn } from "@/lib/utils";
import { Store, UserCircle, LogOut, LayoutDashboard, Package, Building2, Settings } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { trpc } from "@/lib/trpc/provider";

const navItems = [
  { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/items", label: "Items", icon: Package },
  { href: "/admin/stores", label: "Stores", icon: Building2 },
  { href: "/admin/staff", label: "Staff", icon: UserCircle },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminShell({
  children,
  storeId,
  onStoreChange,
  stores,
}: {
  children: React.ReactNode;
  storeId: string;
  onStoreChange: (id: string) => void;
  stores: { id: string; name: string }[];
}) {
  const pathname = usePathname();
  const logout = trpc.auth.adminLogout.useMutation({
    onSuccess: () => {
      window.location.href = "/admin/login";
    },
  });

  return (
    <div className="min-h-screen bg-background">
      <header className="fixed top-0 z-50 flex h-touch-target w-full items-center justify-between border-b border-outline-variant bg-surface px-4 pt-safe">
        <Link href="/admin/dashboard" className="font-headline text-lg font-bold text-primary-container">
          MerchantPrice
        </Link>
        <div className="flex items-center gap-2">
          <select
            value={storeId}
            onChange={(e) => onStoreChange(e.target.value)}
            className="max-w-[180px] truncate rounded-lg border border-outline-variant bg-surface-container-lowest px-2 py-1 text-sm"
          >
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => logout.mutate()}
            className="flex h-touch-target w-touch-target items-center justify-center rounded-full text-primary hover:bg-surface-container-high"
            aria-label="Log out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div className="flex pt-[calc(env(safe-area-inset-top)+48px)]">
        <nav className="hidden w-56 shrink-0 border-r border-outline-variant bg-surface p-4 md:block">
          <ul className="space-y-1">
            {navItems.map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    pathname === href
                      ? "bg-secondary-container text-on-secondary-container"
                      : "text-secondary hover:bg-surface-container-low",
                  )}
                >
                  <Icon className="h-5 w-5" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>

      <nav className="fixed bottom-0 flex h-[70px] w-full items-center justify-around border-t border-outline-variant bg-surface pb-safe md:hidden">
        {navItems.slice(0, 4).map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex flex-col items-center gap-1 px-3 py-1 text-xs",
              pathname === href ? "text-primary-container" : "text-secondary",
            )}
          >
            <Icon className="h-5 w-5" />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
