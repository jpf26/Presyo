import Dexie, { type Table } from "dexie";
import type { CatalogItem } from "@/types";
import { barcodeDigits, barcodeVariants, barcodesMatch } from "@/lib/barcode";

export type CachedCatalog = {
  storeId: string;
  storeName: string;
  sellRestockEnabled: boolean;
  items: CatalogItem[];
  syncedAt: string;
};

class CatalogDatabase extends Dexie {
  catalogs!: Table<CachedCatalog, string>;
  items!: Table<CatalogItem & { storeId: string }, string>;

  constructor() {
    super("MerchantPriceCatalog");
    this.version(1).stores({
      catalogs: "storeId",
      items: "[storeId+barcode], storeId, name",
    });
  }
}

export const catalogDb = typeof window !== "undefined" ? new CatalogDatabase() : null;

export async function cacheCatalog(catalog: CachedCatalog) {
  if (!catalogDb) return;
  await catalogDb.catalogs.put(catalog);
  await catalogDb.items.where("storeId").equals(catalog.storeId).delete();
  await catalogDb.items.bulkPut(
    catalog.items.map((item) => ({
      ...item,
      storeId: catalog.storeId,
    })),
  );
}

export async function getCachedCatalog(storeId: string) {
  if (!catalogDb) return null;
  return catalogDb.catalogs.get(storeId);
}

export async function lookupCachedBarcode(storeId: string, barcode: string) {
  if (!catalogDb) return null;
  for (const code of barcodeVariants(barcode)) {
    const hit = await catalogDb.items.get([storeId, code]);
    if (hit) return hit;
  }
  const digits = barcodeDigits(barcode);
  if (!digits) return null;
  const items = await catalogDb.items.where("storeId").equals(storeId).toArray();
  return items.find((i) => barcodesMatch(i.barcode, barcode)) ?? null;
}

export async function searchCachedByName(storeId: string, query: string) {
  if (!catalogDb) return [];
  const q = query.toLowerCase();
  const items = await catalogDb.items.where("storeId").equals(storeId).toArray();
  return items.filter((i) => i.name.toLowerCase().includes(q)).slice(0, 10);
}

export async function updateCachedQuantity(
  storeId: string,
  itemId: string,
  quantity: number,
) {
  if (!catalogDb) return;
  const item = await catalogDb.items.where({ storeId, id: itemId }).first();
  if (item) {
    await catalogDb.items.put({ ...item, quantity });
  }
  const catalog = await catalogDb.catalogs.get(storeId);
  if (catalog) {
    catalog.items = catalog.items.map((i) =>
      i.id === itemId ? { ...i, quantity } : i,
    );
    await catalogDb.catalogs.put(catalog);
  }
}
