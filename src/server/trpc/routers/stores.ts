import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, publicProcedure, router } from "../trpc";
import { demoStore, isDemoMode } from "@/server/db/demo-store";

export const storesRouter = router({
  list: adminProcedure.query(async ({ ctx }) => {
    if (isDemoMode()) {
      return demoStore.getStores(ctx.session.organizationId);
    }
    const { createServiceClient } = await import("@/lib/supabase/server");
    const service = createServiceClient();
    if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const { data } = await service
      .from("stores")
      .select("*")
      .eq("organization_id", ctx.session.organizationId)
      .order("created_at");

    return (data ?? []).map(mapStore);
  }),

  listPublic: publicProcedure.query(async () => {
    if (isDemoMode()) {
      return demoStore.getStores(demoStore.organization.id);
    }
    const { createServiceClient } = await import("@/lib/supabase/server");
    const service = createServiceClient();
    if (!service) return [];

    const { data } = await service.from("stores").select("*").order("name");
    return (data ?? []).map(mapStore);
  }),

  create: adminProcedure
    .input(
      z.object({
        name: z.string().min(1),
        address: z.string().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (isDemoMode()) {
        return demoStore.createStore(
          ctx.session.organizationId,
          input.name,
          input.address,
        );
      }
      const { createServiceClient } = await import("@/lib/supabase/server");
      const service = createServiceClient();
      if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { data, error } = await service
        .from("stores")
        .insert({
          organization_id: ctx.session.organizationId,
          name: input.name,
          address: input.address ?? null,
        })
        .select()
        .single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      return mapStore(data);
    }),

  updateSettings: adminProcedure
    .input(
      z.object({
        storeId: z.string(),
        sellRestockEnabled: z.boolean(),
      }),
    )
    .mutation(async ({ input }) => {
      if (isDemoMode()) {
        const store = demoStore.updateStoreSettings(
          input.storeId,
          input.sellRestockEnabled,
        );
        if (!store) throw new TRPCError({ code: "NOT_FOUND" });
        return store;
      }
      const { createServiceClient } = await import("@/lib/supabase/server");
      const service = createServiceClient();
      if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { data, error } = await service
        .from("stores")
        .update({ sell_restock_enabled: input.sellRestockEnabled })
        .eq("id", input.storeId)
        .select()
        .single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      return mapStore(data);
    }),

  copyPrices: adminProcedure
    .input(
      z.object({
        fromStoreId: z.string(),
        toStoreId: z.string(),
      }),
    )
    .mutation(async ({ input }) => {
      if (isDemoMode()) {
        return demoStore.copyPrices(input.fromStoreId, input.toStoreId);
      }
      const { createServiceClient } = await import("@/lib/supabase/server");
      const service = createServiceClient();
      if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { data: sourceItems } = await service
        .from("store_item_overrides")
        .select("*, items(base_price)")
        .eq("store_id", input.fromStoreId);

      let copied = 0;
      for (const src of sourceItems ?? []) {
        const price = src.price_override ?? src.items.base_price;
        await service.from("store_item_overrides").upsert({
          store_id: input.toStoreId,
          item_id: src.item_id,
          price_override: price,
        });
        copied++;
      }
      return { copied };
    }),
});

function mapStore(row: Record<string, unknown>) {
  return {
    id: row.id as string,
    organizationId: row.organization_id as string,
    name: row.name as string,
    address: (row.address as string | null) ?? null,
    sellRestockEnabled: row.sell_restock_enabled as boolean,
    createdAt: row.created_at as string,
  };
}
