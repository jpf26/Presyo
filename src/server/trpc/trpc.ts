import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import type { AdminSession, Session, StaffSession } from "@/types";
import { getSession } from "@/server/auth/session";

export type Context = {
  session: Session | null;
};

export async function createContext(): Promise<Context> {
  const session = await getSession();
  return { session };
}

const t = initTRPC.context<Context>().create({
  transformer: superjson,
});

export const router = t.router;
export const publicProcedure = t.procedure;

const isAuthed = t.middleware(({ ctx, next }) => {
  if (!ctx.session) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next({ ctx: { ...ctx, session: ctx.session } });
});

const isAdmin = t.middleware(({ ctx, next }) => {
  if (!ctx.session || ctx.session.type !== "admin") {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next({
    ctx: { ...ctx, session: ctx.session as AdminSession },
  });
});

const isStaff = t.middleware(({ ctx, next }) => {
  if (!ctx.session || ctx.session.type !== "staff") {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  return next({
    ctx: { ...ctx, session: ctx.session as StaffSession },
  });
});

export const protectedProcedure = t.procedure.use(isAuthed);
export const adminProcedure = t.procedure.use(isAdmin);
export const staffProcedure = t.procedure.use(isStaff);
