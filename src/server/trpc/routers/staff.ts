import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { adminProcedure, router } from "../trpc";
import { demoStore, isDemoMode } from "@/server/db/demo-store";
import { staffNameSchema, sameStaffName } from "@/lib/staff-name";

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
        name: staffNameSchema,
        pin: z.string().length(4).regex(/^\d{4}$/, "PIN must be 4 digits"),
      }),
    )
    .mutation(async ({ input }) => {
      if (isDemoMode()) {
        const result = await demoStore.createStaff(input.storeId, input.name, input.pin);
        if (result.error === "duplicate" || !result.staff) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "That name and PIN are already used",
          });
        }
        return result.staff;
      }

      const bcrypt = await import("bcryptjs");
      const { createServiceClient } = await import("@/lib/supabase/server");
      const service = createServiceClient();
      if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { data: existingStaff } = await service
        .from("staff")
        .select("id, name, pin_hash");

      for (const s of existingStaff ?? []) {
        if (sameStaffName(s.name, input.name) && (await bcrypt.compare(input.pin, s.pin_hash))) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "That name and PIN are already used",
          });
        }
      }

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

  update: adminProcedure
    .input(
      z.object({
        staffId: z.string(),
        storeId: z.string().optional(),
        name: staffNameSchema.optional(),
        pin: z.string().length(4).regex(/^\d{4}$/, "PIN must be 4 digits").optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (isDemoMode()) {
        const result = await demoStore.updateStaff(ctx.session.organizationId, input.staffId, {
          storeId: input.storeId,
          name: input.name,
          pin: input.pin,
        });
        if (result.error === "duplicate") {
          throw new TRPCError({
            code: "CONFLICT",
            message: "That name and PIN are already used",
          });
        }
        if (result.error === "not_found" || !result.staff) {
          throw new TRPCError({ code: "NOT_FOUND", message: "Staff not found" });
        }
        return result.staff;
      }

      const bcrypt = await import("bcryptjs");
      const { createServiceClient } = await import("@/lib/supabase/server");
      const service = createServiceClient();
      if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { data: current } = await service
        .from("staff")
        .select("id, store_id, name, pin_hash, created_at")
        .eq("id", input.staffId)
        .maybeSingle();
      if (!current) throw new TRPCError({ code: "NOT_FOUND", message: "Staff not found" });

      const { data: stores } = await service
        .from("stores")
        .select("id")
        .eq("organization_id", ctx.session.organizationId);
      const storeIds = new Set((stores ?? []).map((s: { id: string }) => s.id));
      if (!storeIds.has(current.store_id)) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Staff not found" });
      }
      if (input.storeId && !storeIds.has(input.storeId)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Pick a store" });
      }

      const nextName = input.name ?? current.name;
      if (input.pin) {
        const { data: existingStaff } = await service
          .from("staff")
          .select("id, name, pin_hash");
        for (const s of existingStaff ?? []) {
          if (s.id === input.staffId) continue;
          if (sameStaffName(s.name, nextName) && (await bcrypt.compare(input.pin, s.pin_hash))) {
            throw new TRPCError({
              code: "CONFLICT",
              message: "That name and PIN are already used",
            });
          }
        }
      }

      const updates: Record<string, unknown> = {};
      if (input.name) updates.name = input.name;
      if (input.storeId) updates.store_id = input.storeId;
      if (input.pin) updates.pin_hash = await bcrypt.hash(input.pin, 10);

      if (Object.keys(updates).length === 0) {
        return {
          id: current.id,
          storeId: current.store_id,
          name: current.name,
          createdAt: current.created_at,
        };
      }

      const { data, error } = await service
        .from("staff")
        .update(updates)
        .eq("id", input.staffId)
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
