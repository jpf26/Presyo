import { TRPCError } from "@trpc/server";
import { router, staffProcedure } from "../trpc";
import { demoStore, isDemoMode } from "@/server/db/demo-store";

export const catalogRouter = router({
  sync: staffProcedure.query(({ ctx }) => {
    if (isDemoMode()) {
      return {
        storeId: ctx.session.storeId,
        storeName: ctx.session.storeName,
        sellRestockEnabled: ctx.session.sellRestockEnabled,
        items: demoStore.getCatalog(ctx.session.storeId),
        syncedAt: new Date().toISOString(),
      };
    }
    throw new TRPCError({ code: "NOT_IMPLEMENTED" });
  }),
});
