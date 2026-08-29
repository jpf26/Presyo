import Link from "next/link";
import { Store, ScanBarcode, Shield } from "lucide-react";

export default function HomePage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden p-6">
      <div className="pointer-events-none absolute inset-0 opacity-[0.04]">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_#2563eb,_transparent_60%)]" />
      </div>

      <div className="relative z-10 max-w-lg text-center">
        <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-xl border border-outline-variant/50 bg-surface-container-low text-primary-container">
          <Store className="h-10 w-10" />
        </div>
        <h1 className="font-headline text-4xl font-bold tracking-tight text-on-background">
          MerchantPrice
        </h1>
        <p className="mt-3 text-lg text-on-surface-variant">
          Barcode price lookup for Philippine merchants. Manage your catalog, scan in-store, and work offline.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <Link
            href="/admin/login"
            className="group flex flex-col items-center gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-6 transition-colors hover:border-primary-container hover:bg-surface-container-low"
          >
            <Shield className="h-8 w-8 text-primary-container" />
            <span className="font-headline text-lg font-semibold">Admin Portal</span>
            <span className="text-sm text-secondary">Manage items, stores & staff</span>
          </Link>
          <Link
            href="/staff/login"
            className="group flex flex-col items-center gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest p-6 transition-colors hover:border-primary-container hover:bg-surface-container-low"
          >
            <ScanBarcode className="h-8 w-8 text-primary-container" />
            <span className="font-headline text-lg font-semibold">Staff Scanner</span>
            <span className="text-sm text-secondary">Scan barcodes & check prices</span>
          </Link>
        </div>

        <p className="mt-8 text-sm text-secondary">
          Demo mode available — no setup required. Admin: admin@demo.com / demo1234 · Staff PIN: 1234
        </p>
      </div>
    </main>
  );
}
