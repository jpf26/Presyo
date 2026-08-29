"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc/provider";
import { AdminShell } from "@/components/admin/AdminShell";
import { StoreProvider, useSelectedStore } from "@/components/admin/StoreContext";
import { Card } from "@/components/ui/Card";

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: session, isLoading } = trpc.auth.me.useQuery();
  const { data: stores = [] } = trpc.stores.list.useQuery(undefined, {
    enabled: session?.type === "admin",
  });
  const { storeId, setStoreId } = useSelectedStore();

  useEffect(() => {
    if (!isLoading && (!session || session.type !== "admin")) {
      router.replace("/admin/login");
    }
  }, [session, isLoading, router]);

  useEffect(() => {
    if (stores.length > 0 && !storeId) {
      setStoreId(stores[0].id);
    }
  }, [stores, storeId, setStoreId]);

  if (isLoading || !session || session.type !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-secondary">Loading...</p>
      </div>
    );
  }

  if (stores.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-4">
        <Card className="max-w-md text-center">
          <h1 className="font-headline text-xl font-semibold">Welcome to MerchantPrice</h1>
          <p className="mt-2 text-secondary">Create your first store to get started.</p>
          <a href="/admin/stores" className="mt-4 inline-block text-primary-container underline">
            Add a store
          </a>
        </Card>
      </div>
    );
  }

  return (
    <AdminShell storeId={storeId} onStoreChange={setStoreId} stores={stores}>
      {children}
    </AdminShell>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <StoreProvider>
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </StoreProvider>
  );
}
