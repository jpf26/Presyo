import { trpc } from "@/lib/trpc/provider";

type Utils = ReturnType<typeof trpc.useUtils>;

export async function invalidateAdminLists(utils: Utils, storeId?: string) {
  await Promise.all([
    utils.items.list.invalidate(),
    storeId ? utils.items.list.invalidate({ storeId }) : Promise.resolve(),
    utils.stores.list.invalidate(),
    utils.staff.list.invalidate(),
  ]);
}
