import type { CatalogItem } from "@/types";

export type CatalogSourceItem = {
  id: string;
  barcode: string;
  name: string;
  basePrice: number;
  photoUrl: string | null;
};

export type CatalogOverride = {
  priceOverride: number | null;
  quantity: number | null;
};

export function toCatalogItem(
  item: CatalogSourceItem,
  override: CatalogOverride | undefined,
  sellRestockEnabled: boolean,
): CatalogItem {
  const priceOverride = override?.priceOverride ?? null;
  return {
    id: item.id,
    barcode: item.barcode,
    name: item.name,
    price: priceOverride ?? item.basePrice,
    quantity: sellRestockEnabled ? (override?.quantity ?? 0) : null,
    photoUrl: item.photoUrl,
    hasOverride: priceOverride != null,
  };
}

export function mapItemRow(row: Record<string, unknown>): CatalogSourceItem & {
  organizationId: string;
  createdAt: string;
  updatedAt: string;
} {
  return {
    id: row.id as string,
    organizationId: row.organization_id as string,
    barcode: row.barcode as string,
    name: row.name as string,
    basePrice: Number(row.base_price),
    photoUrl: (row.photo_url as string | null) ?? null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

export function overrideFromRow(row: Record<string, unknown> | undefined): CatalogOverride | undefined {
  if (!row) return undefined;
  return {
    priceOverride: (row.price_override as number | null) ?? null,
    quantity: (row.quantity as number | null) ?? null,
  };
}
