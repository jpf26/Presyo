"use client";

import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/brand/Logo";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { trpc } from "@/lib/trpc/provider";

const navItems = [
  { href: "/admin/dashboard", label: "Home", icon: "home" },
  { href: "/admin/items", label: "Items", icon: "inventory_2" },
  { href: "/admin/stores", label: "Stores", icon: "storefront" },
  { href: "/admin/staff", label: "Staff", icon: "badge" },
  { href: "/admin/settings", label: "Settings", icon: "settings" },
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
      <header className="fixed top-0 z-50 flex h-touch-target w-full items-center justify-between border-b border-outline-variant bg-surface px-4 pt-safe md:px-8">
        <Link href="/admin/dashboard" className="flex items-center gap-2" aria-label="PriceKo home">
          <Logo variant="mark" size="sm" />
          <Logo variant="wordmark" size="sm" className="hidden sm:inline-flex" />
        </Link>
        <div className="flex items-center gap-2">
          <select
            value={storeId}
            onChange={(e) => onStoreChange(e.target.value)}
            className="field-focus max-w-[180px] truncate rounded-lg border border-outline-variant bg-surface-container-lowest px-2 py-1 font-data text-sm"
          >
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => logout.mutate()}
            className="flex h-touch-target w-touch-target items-center justify-center rounded-lg text-on-surface-variant hover:bg-hover"
            aria-label="Log out"
          >
            <Icon name="logout" size={20} />
          </button>
        </div>
      </header>

      <div className="flex pt-[calc(env(safe-area-inset-top)+48px)]">
        <nav className="hidden w-[280px] shrink-0 border-r border-outline-variant bg-surface-container-low p-4 md:block">
          <ul className="space-y-1">
            {navItems.map(({ href, label, icon }) => {
              const active = pathname === href;
              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={cn(
                      "relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      active
                        ? "bg-surface-container-lowest text-primary"
                        : "text-on-surface-variant hover:bg-hover",
                    )}
                  >
                    {active && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-primary" />
                    )}
                    <Icon name={icon} size={20} />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <main className="mx-auto w-full max-w-[1200px] flex-1 p-4 md:p-8">{children}</main>
      </div>

      <nav className="fixed bottom-0 flex h-[64px] w-full items-center justify-around border-t border-outline-variant bg-surface-container-low pb-safe md:hidden">
        {navItems.map(({ href, label, icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex flex-col items-center gap-0.5 px-3 py-1 font-label-sm",
              pathname === href ? "text-primary" : "text-on-surface-variant",
            )}
          >
            <Icon name={icon} size={22} />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
