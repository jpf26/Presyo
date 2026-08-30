"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc/provider";
import { BarcodeScanner } from "@/components/staff/BarcodeScanner";
import { ItemCard } from "@/components/staff/ItemCard";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatPHP } from "@/lib/format";
import { barcodesMatch } from "@/lib/barcode";
import { BrandLoading, Logo } from "@/components/brand/Logo";
import { PriceBar } from "@/components/ui/PriceBar";
import {
  cacheCatalog,
  getCachedCatalog,
  updateCachedQuantity,
} from "@/lib/offline/catalog-db";
import type { CatalogItem } from "@/types";

export default function StaffScanPage() {
  const router = useRouter();
  const [online, setOnline] = useState(true);
  const [item, setItem] = useState<CatalogItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [manualBarcode, setManualBarcode] = useState("");
  const [nameQuery, setNameQuery] = useState("");
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [pendingDelta, setPendingDelta] = useState(0);
  const [lastSynced, setLastSynced] = useState<string | null>(null);
  const [flashKey, setFlashKey] = useState(0);

  const sessionQuery = trpc.auth.me.useQuery();
  const session = sessionQuery.data;
  const sessionPending =
    sessionQuery.isPending || (sessionQuery.isFetching && session == null);
  const syncCatalog = trpc.catalog.sync.useQuery(undefined, {
    enabled: session?.type === "staff",
    refetchInterval: online ? 60_000 : false,
    retry: 1,
  });

  const utils = trpc.useUtils();

  const updateQty = trpc.items.updateQuantity.useMutation({
    onSuccess: (updated) => {
      setItem(updated);
      setPendingDelta(0);
      setCatalog((items) => items.map((i) => (i.id === updated.id ? updated : i)));
      if (session?.type === "staff") {
        updateCachedQuantity(session.storeId, updated.id, updated.quantity ?? 0);
      }
    },
  });

  const logout = trpc.auth.staffLogout.useMutation({
    onSuccess: () => {
      utils.auth.me.setData(undefined, null);
      router.push("/staff/login");
    },
  });

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    setOnline(navigator.onLine);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    if (sessionPending) return;
    if (!session || session.type !== "staff") {
      router.replace("/staff/login");
    }
  }, [session, sessionPending, router]);

  useEffect(() => {
    if (syncCatalog.data) {
      setCatalog(syncCatalog.data.items);
      cacheCatalog(syncCatalog.data).then(() => {
        setLastSynced(syncCatalog.data.syncedAt);
      });
    }
  }, [syncCatalog.data]);

  useEffect(() => {
    if (session?.type !== "staff") return;
    getCachedCatalog(session.storeId).then((cached) => {
      if (!cached) return;
      setLastSynced(cached.syncedAt);
      setCatalog((current) => (current.length > 0 ? current : cached.items));
    });
  }, [session]);

  const showItem = useCallback((found: CatalogItem) => {
    setItem(found);
    setError(null);
    setPendingDelta(0);
    setFlashKey((k) => k + 1);
    setScanning(false);
  }, []);

  const lookup = useCallback(
    async (barcode: string) => {
      if (!session || session.type !== "staff") return;
      const trimmed = barcode.trim();
      if (!trimmed) return;

      setScanning(false);
      setError(null);
      setPendingDelta(0);
      setNameQuery("");

      const local = catalog.find((i) => barcodesMatch(i.barcode, trimmed));
      if (local) {
        showItem(local);
        return;
      }

      if (online) {
        try {
          const found = await utils.items.lookup.fetch({ barcode: trimmed });
          if (found) {
            showItem(found);
            setCatalog((items) => (items.some((i) => i.id === found.id) ? items : [...items, found]));
            return;
          }
        } catch {
          // fall through
        }
      }

      setItem(null);
      setError("No item found");
    },
    [session, online, catalog, utils.items.lookup, showItem],
  );

  const searchResults = useMemo(() => {
    const q = nameQuery.trim().toLowerCase();
    if (!q) return [];
    return catalog.filter((i) => i.name.toLowerCase().includes(q)).slice(0, 12);
  }, [nameQuery, catalog]);

  if (sessionPending || !session || session.type !== "staff") {
    return <BrandLoading />;
  }

  const sellRestockEnabled = session.sellRestockEnabled;

  return (
    <div className="flex min-h-screen flex-col bg-background pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
      <header className="sticky top-0 z-50 flex h-touch-target items-center justify-between border-b border-outline-variant bg-surface px-4 pt-safe">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          <Logo variant="mark" size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-on-surface">{session.storeName}</p>
            <p className="truncate text-xs text-on-surface-variant">{session.staffName}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          {!online && (
            <span className="rounded-full bg-surface-container px-2.5 py-0.5 font-label-sm text-on-surface-variant">
              Offline
            </span>
          )}
          <button
            onClick={() => logout.mutate()}
            className="flex h-10 w-10 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-high"
            aria-label="Log out"
          >
            <Icon name="logout" size={20} />
          </button>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-6 p-4">
        {!item && !error && (
          <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
            <Logo variant="mark" size="lg" />
            <p className="font-headline text-2xl text-primary">Scan the barcode</p>
            <p className="text-sm text-on-surface-variant">See the price. Done.</p>
          </div>
        )}

        {(item || error) && (
          <ItemCard
            key={flashKey}
            item={item}
            error={error}
            sellRestockEnabled={sellRestockEnabled}
            pendingDelta={pendingDelta}
            onDelta={(d) => setPendingDelta((p) => p + d)}
            onConfirm={() => {
              if (item && pendingDelta !== 0) {
                if (online) {
                  updateQty.mutate({ itemId: item.id, delta: pendingDelta });
                } else {
                  const newQty = Math.max(0, (item.quantity ?? 0) + pendingDelta);
                  const updated = { ...item, quantity: newQty };
                  setItem(updated);
                  setCatalog((items) => items.map((i) => (i.id === item.id ? updated : i)));
                  updateCachedQuantity(session.storeId, item.id, newQty);
                  setPendingDelta(0);
                }
              }
            }}
          />
        )}

        <div className="relative">
          <div className="relative">
            <Icon
              name="search"
              size={18}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-outline"
            />
            <Input
              placeholder="Search by name"
              className="rounded-full pl-10"
              value={nameQuery}
              onChange={(e) => setNameQuery(e.target.value)}
            />
            {nameQuery && (
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2"
                onClick={() => setNameQuery("")}
              >
                <Icon name="close" size={16} className="text-outline" />
              </button>
            )}
          </div>
          {searchResults.length > 0 && (
            <ul className="elevated absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-2xl bg-surface-container-lowest">
              {searchResults.map((r) => (
                <li key={r.id}>
                  <button
                    className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-hover"
                    onClick={() => {
                      showItem(r);
                      setNameQuery("");
                    }}
                  >
                    <span>
                      <p className="font-medium">{r.name}</p>
                      <p className="font-data text-on-surface-variant">{r.barcode}</p>
                    </span>
                    <span className="font-price-sm shrink-0">{formatPHP(r.price)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {nameQuery.trim() && searchResults.length === 0 && !syncCatalog.isLoading && (
            <p className="elevated absolute z-20 mt-1 w-full rounded-2xl bg-surface-container-lowest px-3 py-2.5 text-sm text-on-surface-variant">
              Nothing matched.
            </p>
          )}
        </div>

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (manualBarcode.trim()) {
              lookup(manualBarcode.trim());
              setManualBarcode("");
            }
          }}
        >
          <Input
            placeholder="Type the barcode"
            value={manualBarcode}
            onChange={(e) => setManualBarcode(e.target.value)}
          />
          <Button type="submit" variant="outline">
            Look up
          </Button>
        </form>

        {lastSynced && (
          <p className="text-center text-xs text-on-surface-variant">
            Last sync {new Date(lastSynced).toLocaleString("en-PH")}
          </p>
        )}
        {syncCatalog.isLoading && catalog.length === 0 && (
          <p className="text-center text-xs text-on-surface-variant">Loading items...</p>
        )}
      </main>

      <PriceBar
        title={item ? formatPHP(item.price) : "Scan the barcode"}
        subtitle={item ? item.name : "See the price"}
        onAction={() => {
          setError(null);
          void utils.catalog.sync.invalidate();
          setScanning(true);
        }}
      />

      {scanning && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-inverse-surface pt-safe">
          <header className="flex h-touch-target shrink-0 items-center justify-between px-3">
            <p className="font-headline text-base text-inverse-on-surface">Scan the barcode</p>
            <button
              type="button"
              onClick={() => setScanning(false)}
              className="flex h-10 w-10 items-center justify-center rounded-full text-inverse-on-surface hover:bg-white/10"
              aria-label="Close scanner"
            >
              <Icon name="close" size={22} />
            </button>
          </header>
          <div className="flex min-h-0 flex-1 flex-col p-3">
            <BarcodeScanner
              onScan={lookup}
              className="min-h-0 flex-1 rounded-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
