import { router } from "./trpc";
import { authRouter } from "./routers/auth";
import { storesRouter } from "./routers/stores";
import { itemsRouter } from "./routers/items";
import { staffRouter } from "./routers/staff";
import { catalogRouter } from "./routers/catalog";

export const appRouter = router({
  auth: authRouter,
  stores: storesRouter,
  items: itemsRouter,
  staff: staffRouter,
  catalog: catalogRouter,
});

export type AppRouter = typeof appRouter;
