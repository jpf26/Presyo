import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, router, staffProcedure } from "../trpc";
import { demoStore, isDemoMode } from "@/server/db/demo-store";

export const itemsRouter = router({
  list: adminProcedure
    .input(z.object({ storeId: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      if (isDemoMode()) {
        const items = demoStore.getItems(ctx.session.organizationId);
        if (input.storeId) {
          return items.map((item) => ({
            ...item,
            catalog: demoStore.resolveCatalogItem(input.storeId!, item),
          }));
        }
        return items.map((item) => ({ ...item, catalog: null }));
      }

      const { createServiceClient } = await import("@/lib/supabase/server");
      const service = createServiceClient();
      if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { data: items } = await service
        .from("items")
        .select("*")
        .eq("organization_id", ctx.session.organizationId)
        .order("name");

      if (!input.storeId) {
        return (items ?? []).map((i: Record<string, unknown>) => ({ ...mapItem(i), catalog: null }));
      }

      const { data: overrides } = await service
        .from("store_item_overrides")
        .select("*")
        .eq("store_id", input.storeId);

      const overrideMap = new Map<string, Record<string, unknown>>(
        (overrides ?? []).map((o: Record<string, unknown>) => [o.item_id as string, o]),
      );

      return (items ?? []).map((i: Record<string, unknown>) => {
        const override = overrideMap.get(i.id as string);
        return {
          ...mapItem(i),
          catalog: {
            id: i.id,
            barcode: i.barcode,
            name: i.name,
            price: (override?.price_override as number | null) ?? (i.base_price as number),
            quantity: (override?.quantity as number | null) ?? null,
            photoUrl: i.photo_url,
            hasOverride: override?.price_override != null,
          },
        };
      });
    }),

  getByBarcode: adminProcedure
    .input(z.object({ barcode: z.string() }))
    .query(async ({ ctx, input }) => {
      if (isDemoMode()) {
        return demoStore.getItemByBarcode(ctx.session.organizationId, input.barcode) ?? null;
      }
      const { createServiceClient } = await import("@/lib/supabase/server");
      const service = createServiceClient();
      if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { data } = await service
        .from("items")
        .select("*")
        .eq("organization_id", ctx.session.organizationId)
        .eq("barcode", input.barcode)
        .maybeSingle();
      return data ? mapItem(data) : null;
    }),

  create: adminProcedure
    .input(
      z.object({
        barcode: z.string().min(1),
        name: z.string().min(1),
        basePrice: z.number().positive(),
        photoUrl: z.string().optional(),
        storeId: z.string().optional(),
        storePrice: z.number().positive().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (isDemoMode()) {
        const result = demoStore.createItem(ctx.session.organizationId, {
          barcode: input.barcode,
          name: input.name,
          basePrice: input.basePrice,
          photoUrl: input.photoUrl,
        });
        if (result.error === "duplicate") {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Naka-lista na ang barcode na 'to",
            cause: result.item,
          });
        }
        if (input.storeId && input.storePrice) {
          demoStore.setStorePriceOverride(
            input.storeId,
            result.item.id,
            input.storePrice,
          );
        }
        return result.item;
      }

      const { createServiceClient } = await import("@/lib/supabase/server");
      const service = createServiceClient();
      if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { data: existing } = await service
        .from("items")
        .select("*")
        .eq("organization_id", ctx.session.organizationId)
        .eq("barcode", input.barcode)
        .maybeSingle();

      if (existing) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "Naka-lista na ang barcode na 'to",
        });
      }

      const { data, error } = await service
        .from("items")
        .insert({
          organization_id: ctx.session.organizationId,
          barcode: input.barcode,
          name: input.name,
          base_price: input.basePrice,
          photo_url: input.photoUrl ?? null,
        })
        .select()
        .single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });

      if (input.storeId && input.storePrice) {
        await service.from("store_item_overrides").insert({
          store_id: input.storeId,
          item_id: data.id,
          price_override: input.storePrice,
        });
      }
      return mapItem(data);
    }),

  update: adminProcedure
    .input(
      z.object({
        itemId: z.string(),
        name: z.string().min(1).optional(),
        basePrice: z.number().positive().optional(),
        photoUrl: z.string().nullable().optional(),
        storeId: z.string().optional(),
        storePrice: z.number().positive().nullable().optional(),
        resetToDefault: z.boolean().optional(),
      }),
    )
    .mutation(async ({ input }) => {
      if (isDemoMode()) {
        if (input.resetToDefault && input.storeId) {
          demoStore.resetStorePriceOverride(input.storeId, input.itemId);
        } else if (input.storeId && input.storePrice !== undefined) {
          demoStore.setStorePriceOverride(
            input.storeId,
            input.itemId,
            input.storePrice,
          );
        } else {
          demoStore.updateItem(input.itemId, {
            name: input.name,
            basePrice: input.basePrice,
            photoUrl: input.photoUrl,
          });
        }
        return demoStore.getItemById(input.itemId);
      }

      const { createServiceClient } = await import("@/lib/supabase/server");
      const service = createServiceClient();
      if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      if (input.resetToDefault && input.storeId) {
        await service
          .from("store_item_overrides")
          .update({ price_override: null })
          .eq("store_id", input.storeId)
          .eq("item_id", input.itemId);
      } else if (input.storeId && input.storePrice !== undefined) {
        await service.from("store_item_overrides").upsert({
          store_id: input.storeId,
          item_id: input.itemId,
          price_override: input.storePrice,
        });
      } else {
        const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
        if (input.name) updates.name = input.name;
        if (input.basePrice) updates.base_price = input.basePrice;
        if (input.photoUrl !== undefined) updates.photo_url = input.photoUrl;
        await service.from("items").update(updates).eq("id", input.itemId);
      }

      const { data } = await service
        .from("items")
        .select("*")
        .eq("id", input.itemId)
        .single();
      return data ? mapItem(data) : null;
    }),

  lookup: staffProcedure
    .input(z.object({ barcode: z.string() }))
    .query(({ ctx, input }) => {
      if (isDemoMode()) {
        return demoStore.lookup(ctx.session.storeId, input.barcode);
      }
      throw new TRPCError({ code: "NOT_IMPLEMENTED" });
    }),

  search: staffProcedure
    .input(z.object({ query: z.string().min(1) }))
    .query(({ ctx, input }) => {
      if (isDemoMode()) {
        return demoStore.searchByName(ctx.session.storeId, input.query);
      }
      throw new TRPCError({ code: "NOT_IMPLEMENTED" });
    }),

  updateQuantity: staffProcedure
    .input(z.object({ itemId: z.string(), delta: z.number() }))
    .mutation(({ ctx, input }) => {
      if (isDemoMode()) {
        const result = demoStore.updateQuantity(
          ctx.session.storeId,
          input.itemId,
          input.delta,
        );
        if (!result) throw new TRPCError({ code: "BAD_REQUEST" });
        return result;
      }
      throw new TRPCError({ code: "NOT_IMPLEMENTED" });
    }),
});

function mapItem(row: Record<string, unknown>) {
  return {
    id: row.id as string,
    organizationId: row.organization_id as string,
    barcode: row.barcode as string,
    name: row.name as string,
    basePrice: Number(row.base_price),
    photoUrl: (row.photo_url as string | null) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}
