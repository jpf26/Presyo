import { z } from "zod";
import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import {
  adminProcedure,
  publicProcedure,
  router,
  staffProcedure,
} from "../trpc";
import { demoStore, isDemoMode } from "@/server/db/demo-store";
import {
  setDemoAdminSession,
  setStaffSession,
  clearStaffSession,
  clearDemoAdminSession,
} from "@/server/auth/session";
import { createClient } from "@/lib/supabase/server";

export const authRouter = router({
  isDemoMode: publicProcedure.query(() => isDemoMode()),

  adminLogin: publicProcedure
    .input(z.object({ email: z.string().email(), password: z.string() }))
    .mutation(async ({ input }) => {
      if (isDemoMode()) {
        if (
          input.email === demoStore.adminEmail &&
          input.password === demoStore.adminPassword
        ) {
          await setDemoAdminSession();
          return {
            organizationId: demoStore.organization.id,
            email: demoStore.adminEmail,
          };
        }
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid credentials" });
      }

      const supabase = await createClient();
      if (!supabase) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { error } = await supabase.auth.signInWithPassword({
        email: input.email,
        password: input.password,
      });
      if (error) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: error.message });
      }
      return { success: true };
    }),

  adminSignup: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string().min(6),
        organizationName: z.string().min(1),
        storeName: z.string().min(1).optional(),
      }),
    )
    .mutation(async ({ input }) => {
      if (isDemoMode()) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Sign up requires Supabase configuration. Use the demo login instead.",
        });
      }

      const supabase = await createClient();
      if (!supabase) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
      const { data, error } = await supabase.auth.signUp({
        email: input.email,
        password: input.password,
        options: { emailRedirectTo: `${appUrl}/admin/login` },
      });
      if (error || !data.user) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: error?.message ?? "Could not create account",
        });
      }

      if (data.user.identities && data.user.identities.length === 0) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "An account with this email already exists",
        });
      }

      const { createServiceClient } = await import("@/lib/supabase/server");
      const service = createServiceClient();
      if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { data: org, error: orgError } = await service
        .from("organizations")
        .insert({ name: input.organizationName })
        .select()
        .single();
      if (orgError || !org) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: orgError?.message ?? "Could not create organization",
        });
      }

      const { error: profileError } = await service.from("admin_profiles").insert({
        id: data.user.id,
        organization_id: org.id,
      });
      if (profileError) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: profileError.message,
        });
      }

      const { error: storeError } = await service.from("stores").insert({
        organization_id: org.id,
        name: input.storeName?.trim() || input.organizationName,
      });
      if (storeError) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: storeError.message,
        });
      }

      return {
        success: true as const,
        needsEmailConfirmation: !data.session,
      };
    }),

  adminLogout: publicProcedure.mutation(async () => {
    if (isDemoMode()) {
      await clearDemoAdminSession();
      return { success: true };
    }
    const supabase = await createClient();
    if (supabase) await supabase.auth.signOut();
    return { success: true };
  }),

  staffLogin: publicProcedure
    .input(z.object({ storeId: z.string(), pin: z.string().length(4) }))
    .mutation(async ({ input }) => {
      await demoStore.ensureSeeded();

      if (isDemoMode()) {
        const staff = await demoStore.verifyStaffPin(input.storeId, input.pin);
        if (!staff) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid PIN" });
        }
        const store = demoStore.getStore(input.storeId);
        if (!store) throw new TRPCError({ code: "NOT_FOUND" });

        const session = {
          type: "staff" as const,
          staffId: staff.id,
          staffName: staff.name,
          storeId: store.id,
          storeName: store.name,
          organizationId: store.organizationId,
          sellRestockEnabled: store.sellRestockEnabled,
        };
        await setStaffSession(session);
        return session;
      }

      const { createServiceClient } = await import("@/lib/supabase/server");
      const service = createServiceClient();
      if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { data: staffList } = await service
        .from("staff")
        .select("*, stores(*)")
        .eq("store_id", input.storeId);

      for (const s of staffList ?? []) {
        if (await bcrypt.compare(input.pin, s.pin_hash)) {
          const session = {
            type: "staff" as const,
            staffId: s.id,
            staffName: s.name,
            storeId: s.store_id,
            storeName: s.stores.name,
            organizationId: s.stores.organization_id,
            sellRestockEnabled: s.stores.sell_restock_enabled,
          };
          await setStaffSession(session);
          return session;
        }
      }
      throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid PIN" });
    }),

  staffLogout: publicProcedure.mutation(async () => {
    await clearStaffSession();
    return { success: true };
  }),

  me: publicProcedure.query(({ ctx }) => ctx.session),
});
