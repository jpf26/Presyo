import { z } from "zod";
import { TRPCError } from "@trpc/server";
import bcrypt from "bcryptjs";
import {
  adminProcedure,
  publicProcedure,
  router,
} from "../trpc";
import { demoStore, isDemoMode } from "@/server/db/demo-store";
import {
  setDemoAdminSession,
  setStaffSession,
  clearStaffSession,
  clearDemoAdminSession,
  demoAdminSession,
  loadAdminSession,
} from "@/server/auth/session";
import type { AdminSession } from "@/types";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { staffNameSchema, sameStaffName } from "@/lib/staff-name";

export const authRouter = router({
  isDemoMode: publicProcedure.query(() => isDemoMode()),

  adminLogin: publicProcedure
    .input(z.object({ email: z.string().email(), password: z.string() }))
    .mutation(async ({ input }): Promise<AdminSession> => {
      await clearStaffSession();

      if (isDemoMode()) {
        if (
          input.email === demoStore.adminEmail &&
          input.password === demoStore.adminPassword
        ) {
          await setDemoAdminSession();
          return demoAdminSession();
        }
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Wrong email or password" });
      }

      const supabase = await createClient();
      if (!supabase) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { data, error } = await supabase.auth.signInWithPassword({
        email: input.email,
        password: input.password,
      });
      if (error || !data.user) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: error?.message ?? "Wrong email or password" });
      }

      const session = await loadAdminSession(data.user.id, data.user.email ?? input.email);
      if (!session) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "No admin profile for this account" });
      }
      return session;
    }),

  adminSignup: publicProcedure
    .input(
      z.object({
        email: z.string().email(),
        password: z.string().min(6),
        organizationName: z.string().min(1),
      }),
    )
    .mutation(async ({ input }) => {
      if (isDemoMode()) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This is demo mode. Sign in instead.",
        });
      }

      const supabase = await createClient();
      if (!supabase) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const service = createServiceClient();
      if (!service) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { data: created, error: createError } = await service.auth.admin.createUser({
        email: input.email,
        password: input.password,
        email_confirm: true,
      });
      if (createError || !created.user) {
        const duplicate =
          createError?.message?.toLowerCase().includes("already") ||
          createError?.status === 422;
        throw new TRPCError({
          code: duplicate ? "CONFLICT" : "BAD_REQUEST",
          message: duplicate
            ? "That email already has an account"
            : (createError?.message ?? "Could not create the account"),
        });
      }

      const { data: org, error: orgError } = await service
        .from("organizations")
        .insert({ name: input.organizationName })
        .select()
        .single();
      if (orgError || !org) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: orgError?.message ?? "Could not create the account",
        });
      }

      const { error: profileError } = await service.from("admin_profiles").insert({
        id: created.user.id,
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
        name: input.organizationName,
      });
      if (storeError) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: storeError.message,
        });
      }

      const { data: signedIn, error: signInError } = await supabase.auth.signInWithPassword({
        email: input.email,
        password: input.password,
      });
      if (signInError || !signedIn.user) {
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: signInError?.message ?? "Account created but sign-in failed",
        });
      }

      await clearStaffSession();
      return {
        type: "admin" as const,
        userId: signedIn.user.id,
        organizationId: org.id,
        email: signedIn.user.email ?? input.email,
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
    .input(
      z.object({
        name: staffNameSchema,
        pin: z.string().length(4).regex(/^\d{4}$/),
      }),
    )
    .mutation(async ({ input }) => {
      await demoStore.ensureSeeded();
      await clearDemoAdminSession();

      if (isDemoMode()) {
        const staff = await demoStore.verifyStaffNamePin(input.name, input.pin);
        if (!staff) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Wrong name or PIN",
          });
        }
        const store = demoStore.getStore(staff.storeId);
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
        .select("*, stores(*)");

      for (const s of staffList ?? []) {
        if (!sameStaffName(s.name, input.name)) continue;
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
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Wrong name or PIN",
      });
    }),

  staffLogout: publicProcedure.mutation(async () => {
    await clearStaffSession();
    return { success: true };
  }),

  changeEmail: adminProcedure
    .input(
      z.object({
        email: z.string().email("Enter a valid email"),
        currentPassword: z.string().min(1, "Enter your current password"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (isDemoMode()) {
        if (input.currentPassword !== demoStore.adminPassword) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Wrong password",
          });
        }
        demoStore.updateAdminEmail(input.email);
        return { success: true as const, needsConfirm: false };
      }

      const supabase = await createClient();
      if (!supabase) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: ctx.session.email,
        password: input.currentPassword,
      });
      if (signInError) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Wrong password" });
      }

      const { error } = await supabase.auth.updateUser({ email: input.email });
      if (error) {
        throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      }
      return { success: true as const, needsConfirm: true };
    }),

  changePassword: adminProcedure
    .input(
      z.object({
        currentPassword: z.string().min(1, "Enter your current password"),
        newPassword: z.string().min(6, "New password must be at least 6 characters"),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (isDemoMode()) {
        if (input.currentPassword !== demoStore.adminPassword) {
          throw new TRPCError({
            code: "UNAUTHORIZED",
            message: "Wrong password",
          });
        }
        demoStore.updateAdminPassword(input.newPassword);
        return { success: true as const };
      }

      const supabase = await createClient();
      if (!supabase) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: ctx.session.email,
        password: input.currentPassword,
      });
      if (signInError) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Wrong password" });
      }

      const { error } = await supabase.auth.updateUser({
        password: input.newPassword,
      });
      if (error) {
        throw new TRPCError({ code: "BAD_REQUEST", message: error.message });
      }
      return { success: true as const };
    }),

  me: publicProcedure.query(({ ctx }) => ctx.session),
});
