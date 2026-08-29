"use client";

import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/Icon";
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
      <header className="fixed top-0 z-50 flex h-touch-target w-full items-center justify-between border-b border-outline-variant bg-surface px-3 pt-safe">
        <Link href="/admin/dashboard" className="font-headline text-lg font-extrabold text-primary">
          Presyo
        </Link>
        <div className="flex items-center gap-1.5">
          <select
            value={storeId}
            onChange={(e) => onStoreChange(e.target.value)}
            className="max-w-[180px] truncate rounded-xl border border-outline-variant bg-surface-container-lowest px-2 py-1 text-sm"
          >
            {stores.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => logout.mutate()}
            className="flex h-touch-target w-touch-target items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-high"
            aria-label="Log out"
          >
            <Icon name="logout" size={20} />
          </button>
        </div>
      </header>

      <div className="flex pt-[calc(env(safe-area-inset-top)+48px)]">
        <nav className="hidden w-52 shrink-0 border-r border-outline-variant bg-surface p-3 md:block">
          <ul className="space-y-0.5">
            {navItems.map(({ href, label, icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={cn(
                    "flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors",
                    pathname === href
                      ? "bg-secondary-container text-on-secondary-container"
                      : "text-secondary hover:bg-surface-container-low",
                  )}
                >
                  <Icon name={icon} size={20} />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <main className="flex-1 p-3 md:p-5">{children}</main>
      </div>

      <nav className="fixed bottom-0 flex h-[64px] w-full items-center justify-around border-t border-outline-variant bg-surface pb-safe md:hidden">
        {navItems.map(({ href, label, icon }) => (
          <Link
            key={href}
            href={href}
            className={cn(
              "flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-semibold",
              pathname === href ? "text-primary" : "text-secondary",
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
