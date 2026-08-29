import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, router } from "../trpc";
import { demoStore, isDemoMode } from "@/server/db/demo-store";

export const staffRouter = router({
  list: adminProcedure.query(async ({ ctx }) => {
    if (isDemoMode()) {
      return demoStore.getAllStaff(ctx.session.organizationId);
    }
    const { createServiceClient } = await import("@/lib/supabase/server");
    const service = createServiceClient();
    if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

    const { data: stores } = await service
      .from("stores")
      .select("id")
      .eq("organization_id", ctx.session.organizationId);

    const storeIds = (stores ?? []).map((s: { id: string }) => s.id);
    if (storeIds.length === 0) return [];

    const { data } = await service
      .from("staff")
      .select("id, store_id, name, created_at")
      .in("store_id", storeIds);

    return (data ?? []).map((s: { id: string; store_id: string; name: string; created_at: string }) => ({
      id: s.id,
      storeId: s.store_id,
      name: s.name,
      createdAt: s.created_at,
    }));
  }),

  create: adminProcedure
    .input(
      z.object({
        storeId: z.string(),
        name: z.string().min(1),
        pin: z.string().length(4),
      }),
    )
    .mutation(async ({ input }) => {
      if (isDemoMode()) {
        return demoStore.createStaff(input.storeId, input.name, input.pin);
      }

      const bcrypt = await import("bcryptjs");
      const { createServiceClient } = await import("@/lib/supabase/server");
      const service = createServiceClient();
      if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const pinHash = await bcrypt.hash(input.pin, 10);
      const { data, error } = await service
        .from("staff")
        .insert({
          store_id: input.storeId,
          name: input.name,
          pin_hash: pinHash,
        })
        .select("id, store_id, name, created_at")
        .single();
      if (error) throw new TRPCError({ code: "BAD_REQUEST", message: error.message });

      return {
        id: data.id,
        storeId: data.store_id,
        name: data.name,
        createdAt: data.created_at,
      };
    }),
});
