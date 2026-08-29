"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc/provider";
import { BarcodeScanner } from "@/components/staff/BarcodeScanner";
import { ItemCard } from "@/components/staff/ItemCard";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatPHP } from "@/lib/format";
import {
  cacheCatalog,
  getCachedCatalog,
  lookupCachedBarcode,
  searchCachedByName,
  updateCachedQuantity,
} from "@/lib/offline/catalog-db";
import type { CatalogItem } from "@/types";

export default function StaffScanPage() {
  const router = useRouter();
  const [online, setOnline] = useState(true);
  const [item, setItem] = useState<CatalogItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [manualBarcode, setManualBarcode] = useState("");
  const [nameQuery, setNameQuery] = useState("");
  const [searchResults, setSearchResults] = useState<CatalogItem[]>([]);
  const [pendingDelta, setPendingDelta] = useState(0);
  const [lastSynced, setLastSynced] = useState<string | null>(null);
  const [flashKey, setFlashKey] = useState(0);

  const { data: session, isLoading } = trpc.auth.me.useQuery();
  const syncCatalog = trpc.catalog.sync.useQuery(undefined, {
    enabled: session?.type === "staff" && online,
    refetchInterval: online ? 60_000 : false,
  });

  const utils = trpc.useUtils();

  const updateQty = trpc.items.updateQuantity.useMutation({
    onSuccess: (updated) => {
      setItem(updated);
      setPendingDelta(0);
      if (session?.type === "staff") {
        updateCachedQuantity(session.storeId, updated.id, updated.quantity ?? 0);
      }
    },
  });

  const logout = trpc.auth.staffLogout.useMutation({
    onSuccess: () => router.push("/staff/login"),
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
    if (!isLoading && (!session || session.type !== "staff")) {
      router.replace("/staff/login");
    }
  }, [session, isLoading, router]);

  useEffect(() => {
    if (syncCatalog.data) {
      cacheCatalog(syncCatalog.data).then(() => {
        setLastSynced(syncCatalog.data.syncedAt);
      });
    }
  }, [syncCatalog.data]);

  useEffect(() => {
    if (session?.type !== "staff") return;
    getCachedCatalog(session.storeId).then((cached) => {
      if (cached) setLastSynced(cached.syncedAt);
    });
  }, [session]);

  const showItem = useCallback((found: CatalogItem) => {
    setItem(found);
    setError(null);
    setPendingDelta(0);
    setFlashKey((k) => k + 1);
  }, []);

  const lookup = useCallback(
    async (barcode: string) => {
      if (!session || session.type !== "staff") return;
      setError(null);
      setPendingDelta(0);
      setSearchResults([]);

      if (online) {
        try {
          const found = await utils.items.lookup.fetch({ barcode });
          if (found) {
            showItem(found);
            return;
          }
        } catch {
          // fall through to cache
        }
      }

      const cached = await lookupCachedBarcode(session.storeId, barcode);
      if (cached) {
        showItem(cached);
      } else {
        setItem(null);
        setError("No item found");
      }
    },
    [session, online, utils.items.lookup, showItem],
  );

  useEffect(() => {
    if (!nameQuery || session?.type !== "staff") {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      const results = await searchCachedByName(session.storeId, nameQuery);
      setSearchResults(results);
    }, 200);
    return () => clearTimeout(timer);
  }, [nameQuery, session]);

  if (isLoading || !session || session.type !== "staff") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-neutral">Loading...</p>
      </div>
    );
  }

  const sellRestockEnabled = session.sellRestockEnabled;

  return (
    <div className="flex min-h-screen flex-col bg-background pb-safe">
      <header className="sticky top-0 z-50 flex h-touch-target items-center justify-between border-b border-outline-variant bg-surface px-3 pt-safe">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-on-surface">{session.storeName}</p>
          <p className="truncate text-xs text-neutral">{session.staffName}</p>
        </div>
        <div className="flex items-center gap-1.5">
          {!online && (
            <span className="rounded-full bg-surface-container px-2 py-0.5 text-xs font-medium text-on-surface-variant">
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

      <main className="flex flex-1 flex-col gap-3 p-3">
        <BarcodeScanner onScan={lookup} className="min-h-[52dvh] flex-1" />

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
                setItem({ ...item, quantity: newQty });
                updateCachedQuantity(session.storeId, item.id, newQty);
                setPendingDelta(0);
              }
            }
          }}
        />

        <div className="relative">
          <Icon
            name="search"
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-outline"
          />
          <Input
            placeholder="Search by name..."
            className="pl-10"
            value={nameQuery}
            onChange={(e) => setNameQuery(e.target.value)}
          />
          {nameQuery && (
            <button
              className="absolute right-3 top-1/2 -translate-y-1/2"
              onClick={() => { setNameQuery(""); setSearchResults([]); }}
            >
              <Icon name="close" size={16} className="text-outline" />
            </button>
          )}
          {searchResults.length > 0 && (
            <ul className="elevated absolute z-20 mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest">
              {searchResults.map((r) => (
                <li key={r.id}>
                  <button
                    className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-hover"
                    onClick={() => {
                      showItem(r);
                      setNameQuery("");
                      setSearchResults([]);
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
        </div>

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (manualBarcode.trim()) lookup(manualBarcode.trim());
          }}
        >
          <Input
            placeholder="Type the barcode"
            value={manualBarcode}
            onChange={(e) => setManualBarcode(e.target.value)}
          />
          <Button type="submit" variant="secondary">
            Look up
          </Button>
        </form>

        {lastSynced && (
          <p className="text-center text-xs text-on-surface-variant">
            Last sync {new Date(lastSynced).toLocaleString("en-PH")}
          </p>
        )}
      </main>
    </div>
  );
}