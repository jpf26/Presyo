"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc/provider";
import { BarcodeScanner } from "@/components/staff/BarcodeScanner";
import { ItemCard } from "@/components/staff/ItemCard";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import {
  cacheCatalog,
  getCachedCatalog,
  lookupCachedBarcode,
  searchCachedByName,
  updateCachedQuantity,
} from "@/lib/offline/catalog-db";
import type { CatalogItem } from "@/types";
import { LogOut, Search, Wifi, WifiOff, X } from "lucide-react";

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
            setItem(found);
            return;
          }
        } catch {
          // fall through to cache
        }
      }

      const cached = await lookupCachedBarcode(session.storeId, barcode);
      if (cached) {
        setItem(cached);
      } else {
        setItem(null);
        setError("Item not found");
      }
    },
    [session, online, utils.items.lookup],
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
        <p className="text-secondary">Loading...</p>
      </div>
    );
  }

  const sellRestockEnabled = session.sellRestockEnabled;

  return (
    <div className="flex min-h-screen flex-col bg-background pb-safe">
      <header className="sticky top-0 z-50 flex h-touch-target items-center justify-between border-b border-outline-variant bg-surface px-4 pt-safe">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-on-surface">{session.storeName}</p>
          <p className="truncate text-xs text-secondary">{session.staffName}</p>
        </div>
        <div className="flex items-center gap-2">
          {online ? (
            <span title="Online"><Wifi className="h-4 w-4 text-green-600" /></span>
          ) : (
            <span title="Offline"><WifiOff className="h-4 w-4 text-amber-600" /></span>
          )}
          <button
            onClick={() => logout.mutate()}
            className="flex h-10 w-10 items-center justify-center rounded-full text-primary hover:bg-surface-container-high"
            aria-label="Log out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-4 p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-outline" />
          <Input
            placeholder="Search by item name..."
            className="pl-10"
            value={nameQuery}
            onChange={(e) => setNameQuery(e.target.value)}
          />
          {nameQuery && (
            <button
              className="absolute right-3 top-1/2 -translate-y-1/2"
              onClick={() => { setNameQuery(""); setSearchResults([]); }}
            >
              <X className="h-4 w-4 text-outline" />
            </button>
          )}
          {searchResults.length > 0 && (
            <ul className="absolute z-20 mt-1 w-full rounded-lg border border-outline-variant bg-surface-container-lowest shadow-lg">
              {searchResults.map((r) => (
                <li key={r.id}>
                  <button
                    className="w-full px-4 py-3 text-left hover:bg-surface-container-low"
                    onClick={() => {
                      setItem(r);
                      setError(null);
                      setNameQuery("");
                      setSearchResults([]);
                      setPendingDelta(0);
                    }}
                  >
                    <p className="font-medium">{r.name}</p>
                    <p className="text-xs text-secondary">{r.barcode}</p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <BarcodeScanner onScan={lookup} />

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (manualBarcode.trim()) lookup(manualBarcode.trim());
          }}
        >
          <Input
            placeholder="Manual barcode entry"
            value={manualBarcode}
            onChange={(e) => setManualBarcode(e.target.value)}
          />
          <Button type="submit" variant="secondary">
            Look up
          </Button>
        </form>

        <ItemCard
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

        {lastSynced && (
          <p className="text-center text-xs text-secondary">
            Catalog synced {new Date(lastSynced).toLocaleString("en-PH")}
            {!online && " (offline mode)"}
          </p>
        )}
      </main>
    </div>
  );
}
