"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { trpc } from "@/lib/trpc/provider";
import { AdminShell } from "@/components/admin/AdminShell";
import { StoreProvider, useSelectedStore } from "@/components/admin/StoreContext";

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const isPublicAuthRoute =
    pathname === "/admin/login" || pathname === "/admin/signup";

  const sessionQuery = trpc.auth.me.useQuery(undefined, {
    enabled: !isPublicAuthRoute,
    retry: 1,
  });
  const session = sessionQuery.data;
  const sessionPending =
    !isPublicAuthRoute &&
    (sessionQuery.isPending || (sessionQuery.isFetching && session == null));
  const { data: stores, isLoading: storesLoading } = trpc.stores.list.useQuery(undefined, {
    enabled: !isPublicAuthRoute && session?.type === "admin",
    retry: 1,
  });
  const { storeId, setStoreId } = useSelectedStore();

  useEffect(() => {
    if (isPublicAuthRoute || sessionPending) return;
    if (!session || session.type !== "admin") {
      router.replace("/admin/login");
    }
  }, [session, sessionPending, router, isPublicAuthRoute]);

  useEffect(() => {
    if (stores && stores.length > 0 && !storeId) {
      setStoreId(stores[0].id);
    }
  }, [stores, storeId, setStoreId]);

  if (isPublicAuthRoute) {
    return <>{children}</>;
  }

  if (sessionPending || storesLoading || !session || session.type !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-neutral">Loading...</p>
      </div>
    );
  }

  return (
    <AdminShell storeId={storeId} onStoreChange={setStoreId} stores={stores ?? []}>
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
