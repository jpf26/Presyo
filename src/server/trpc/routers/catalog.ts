import { TRPCError } from "@trpc/server";
import { router, staffProcedure } from "../trpc";
import { demoStore, isDemoMode } from "@/server/db/demo-store";
import { mapItemRow, overrideFromRow, toCatalogItem } from "@/server/db/catalog";

export const catalogRouter = router({
  sync: staffProcedure.query(async ({ ctx }) => {
    if (isDemoMode()) {
      return {
        storeId: ctx.session.storeId,
        storeName: ctx.session.storeName,
        sellRestockEnabled: ctx.session.sellRestockEnabled,
        items: demoStore.getCatalog(ctx.session.storeId),
        syncedAt: new Date().toISOString(),
      };
    }

    const { createServiceClient } = await import("@/lib/supabase/server");
    const service = createServiceClient();
    if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const { data: items } = await service
      .from("items")
      .select("*")
      .eq("organization_id", ctx.session.organizationId)
      .order("name");

    const { data: overrides } = await service
      .from("store_item_overrides")
      .select("*")
      .eq("store_id", ctx.session.storeId);

    const overrideMap = new Map<string, Record<string, unknown>>(
      (overrides ?? []).map((o: Record<string, unknown>) => [o.item_id as string, o]),
    );

    return {
      storeId: ctx.session.storeId,
      storeName: ctx.session.storeName,
      sellRestockEnabled: ctx.session.sellRestockEnabled,
      items: (items ?? []).map((row: Record<string, unknown>) =>
        toCatalogItem(
          mapItemRow(row),
          overrideFromRow(overrideMap.get(row.id as string)),
          ctx.session.sellRestockEnabled,
        ),
      ),
      syncedAt: new Date().toISOString(),
    };
  }),
});
