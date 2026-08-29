import type { inferRouterOutputs } from "@trpc/server";
import type { AppRouter } from "@/server/trpc/root";

export type RouterOutputs = inferRouterOutputs<AppRouter>;

export type StoreRow = RouterOutputs["stores"]["list"][number];
export type ItemRow = RouterOutputs["items"]["list"][number];
export type StaffRow = RouterOutputs["staff"]["list"][number];
