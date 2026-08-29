import bcrypt from "bcryptjs";
import { hasSupabaseConfig } from "@/lib/supabase/env";
import type {
  CatalogItem,
  Item,
  Organization,
  Staff,
  Store,
  StoreItemOverride,
} from "@/types";

const ORG_ID = "demo-org-001";
const STORE_A_ID = "demo-store-001";
const STORE_B_ID = "demo-store-002";

const now = () => new Date().toISOString();

const organization: Organization = {
  id: ORG_ID,
  name: "Santos Sari-sari",
  createdAt: now(),
};

const stores: Store[] = [
  {
    id: STORE_A_ID,
    organizationId: ORG_ID,
    name: "Main Branch — Quezon City",
    address: "123 Commonwealth Ave, Quezon City",
    sellRestockEnabled: true,
    createdAt: now(),
  },
  {
    id: STORE_B_ID,
    organizationId: ORG_ID,
    name: "Makati Branch",
    address: "456 Ayala Ave, Makati",
    sellRestockEnabled: false,
    createdAt: now(),
  },
];

const items: Item[] = [
  {
    id: "item-001",
    organizationId: ORG_ID,
    barcode: "4800123456789",
    name: "San Miguel Pale Pilsen 330ml",
    basePrice: 65,
    photoUrl: null,
    createdAt: now(),
    updatedAt: now(),
  },
  {
    id: "item-002",
    organizationId: ORG_ID,
    barcode: "4800987654321",
    name: "Lucky Me! Pancit Canton Original",
    basePrice: 15,
    photoUrl: null,
    createdAt: now(),
    updatedAt: now(),
  },
  {
    id: "item-003",
    organizationId: ORG_ID,
    barcode: "4800555666777",
    name: "Bear Brand Powdered Milk 300g",
    basePrice: 189,
    photoUrl: null,
    createdAt: now(),
    updatedAt: now(),
  },
  {
    id: "item-004",
    organizationId: ORG_ID,
    barcode: "4800111222333",
    name: "Century Tuna Flakes in Oil 155g",
    basePrice: 42.5,
    photoUrl: null,
    createdAt: now(),
    updatedAt: now(),
  },
  {
    id: "item-005",
    organizationId: ORG_ID,
    barcode: "4800777888999",
    name: "Alaska Evaporated Milk 370ml",
    basePrice: 38,
    photoUrl: null,
    createdAt: now(),
    updatedAt: now(),
  },
];

const overrides: StoreItemOverride[] = [
  {
    id: "override-001",
    storeId: STORE_A_ID,
    itemId: "item-001",
    priceOverride: 68,
    quantity: 48,
    updatedAt: now(),
  },
  {
    id: "override-002",
    storeId: STORE_A_ID,
    itemId: "item-002",
    priceOverride: null,
    quantity: 120,
    updatedAt: now(),
  },
];

let adminEmail = "admin@demo.com";
let adminPassword = "demo1234";

const staffMembers: (Staff & { pinHash: string })[] = [];

async function seedStaff() {
  if (staffMembers.length > 0) return;
  const pinHash = await bcrypt.hash("1234", 10);
  staffMembers.push(
    {
      id: "staff-001",
      storeId: STORE_A_ID,
      name: "Maria",
      pinHash,
      createdAt: now(),
    },
    {
      id: "staff-002",
      storeId: STORE_B_ID,
      name: "Juan",
      pinHash,
      createdAt: now(),
    },
  );
}

export function isDemoMode(): boolean {
  return !hasSupabaseConfig();
}

export const demoStore = {
  organization,
  get adminEmail() {
    return adminEmail;
  },
  get adminPassword() {
    return adminPassword;
  },

  updateAdminEmail(email: string) {
    adminEmail = email;
  },

  updateAdminPassword(password: string) {
    adminPassword = password;
  },

  async ensureSeeded() {
    await seedStaff();
  },

  getOrganization() {
    return organization;
  },

  getStores(orgId: string) {
    return stores.filter((s) => s.organizationId === orgId);
  },

  getStore(id: string) {
    return stores.find((s) => s.id === id) ?? null;
  },

  createStore(orgId: string, name: string, address?: string) {
    const store: Store = {
      id: `store-${crypto.randomUUID().slice(0, 8)}`,
      organizationId: orgId,
      name,
      address: address ?? null,
      sellRestockEnabled: false,
      createdAt: now(),
    };
    stores.push(store);
    return store;
  },

  updateStoreSettings(storeId: string, sellRestockEnabled: boolean) {
    const store = stores.find((s) => s.id === storeId);
    if (!store) return null;
    store.sellRestockEnabled = sellRestockEnabled;
    return store;
  },

  getItems(orgId: string) {
    return items.filter((i) => i.organizationId === orgId);
  },

  getItemByBarcode(orgId: string, barcode: string) {
    return items.find(
      (i) => i.organizationId === orgId && i.barcode === barcode,
    );
  },

  getItemById(id: string) {
    return items.find((i) => i.id === id) ?? null;
  },

  createItem(
    orgId: string,
    data: { barcode: string; name: string; basePrice: number; photoUrl?: string },
  ) {
    const existing = this.getItemByBarcode(orgId, data.barcode);
    if (existing) return { error: "duplicate" as const, item: existing };

    const item: Item = {
      id: `item-${crypto.randomUUID().slice(0, 8)}`,
      organizationId: orgId,
      barcode: data.barcode,
      name: data.name,
      basePrice: data.basePrice,
      photoUrl: data.photoUrl ?? null,
      createdAt: now(),
      updatedAt: now(),
    };
    items.push(item);
    return { error: null, item };
  },

  updateItem(
    itemId: string,
    data: Partial<{ name: string; basePrice: number; photoUrl: string | null }>,
  ) {
    const item = items.find((i) => i.id === itemId);
    if (!item) return null;
    Object.assign(item, data, { updatedAt: now() });
    return item;
  },

  getOverride(storeId: string, itemId: string) {
    return overrides.find(
      (o) => o.storeId === storeId && o.itemId === itemId,
    );
  },

  getOverridesForStore(storeId: string) {
    return overrides.filter((o) => o.storeId === storeId);
  },

  setStorePriceOverride(
    storeId: string,
    itemId: string,
    priceOverride: number | null,
  ) {
    let override = this.getOverride(storeId, itemId);
    if (!override) {
      override = {
        id: `override-${crypto.randomUUID().slice(0, 8)}`,
        storeId,
        itemId,
        priceOverride,
        quantity: 0,
        updatedAt: now(),
      };
      overrides.push(override);
    } else {
      override.priceOverride = priceOverride;
      override.updatedAt = now();
    }
    return override;
  },

  resetStorePriceOverride(storeId: string, itemId: string) {
    const idx = overrides.findIndex(
      (o) => o.storeId === storeId && o.itemId === itemId,
    );
    if (idx >= 0) {
      const override = overrides[idx];
      override.priceOverride = null;
      override.updatedAt = now();
      return override;
    }
    return null;
  },

  copyPrices(fromStoreId: string, toStoreId: string) {
    const sourceOverrides = this.getOverridesForStore(fromStoreId);
    for (const src of sourceOverrides) {
      const item = this.getItemById(src.itemId);
      if (!item) continue;
      const effectivePrice = src.priceOverride ?? item.basePrice;
      this.setStorePriceOverride(toStoreId, src.itemId, effectivePrice);
    }
    return { copied: sourceOverrides.length };
  },

  resolveCatalogItem(storeId: string, item: Item): CatalogItem {
    const override = this.getOverride(storeId, item.id);
    const store = this.getStore(storeId);
    const price = override?.priceOverride ?? item.basePrice;
    return {
      id: item.id,
      barcode: item.barcode,
      name: item.name,
      price,
      quantity: store?.sellRestockEnabled
        ? (override?.quantity ?? 0)
        : null,
      photoUrl: item.photoUrl,
      hasOverride: override?.priceOverride != null,
    };
  },

  getCatalog(storeId: string): CatalogItem[] {
    const store = this.getStore(storeId);
    if (!store) return [];
    return this.getItems(store.organizationId).map((item) =>
      this.resolveCatalogItem(storeId, item),
    );
  },

  lookup(storeId: string, barcode: string) {
    const store = this.getStore(storeId);
    if (!store) return null;
    const item = this.getItemByBarcode(store.organizationId, barcode);
    if (!item) return null;
    return this.resolveCatalogItem(storeId, item);
  },

  searchByName(storeId: string, query: string) {
    const store = this.getStore(storeId);
    if (!store) return [];
    const q = query.toLowerCase();
    return this.getItems(store.organizationId)
      .filter((i) => i.name.toLowerCase().includes(q))
      .slice(0, 10)
      .map((item) => this.resolveCatalogItem(storeId, item));
  },

  async getStaffForStore(storeId: string) {
    await seedStaff();
    return staffMembers
      .filter((s) => s.storeId === storeId)
      .map(({ pinHash: _, ...rest }) => rest);
  },

  async getAllStaff(orgId: string) {
    await seedStaff();
    const orgStores = this.getStores(orgId);
    const storeIds = new Set(orgStores.map((s) => s.id));
    return staffMembers
      .filter((s) => storeIds.has(s.storeId))
      .map(({ pinHash: _, ...rest }) => rest);
  },

  async isNamePinTaken(name: string, pin: string, excludeId?: string) {
    await seedStaff();
    const key = name.toLowerCase();
    for (const s of staffMembers) {
      if (excludeId && s.id === excludeId) continue;
      if (s.name.toLowerCase() === key && (await bcrypt.compare(pin, s.pinHash))) {
        return true;
      }
    }
    return false;
  },

  async createStaff(storeId: string, name: string, pin: string) {
    await seedStaff();
    if (await this.isNamePinTaken(name, pin)) {
      return { error: "duplicate" as const, staff: null };
    }
    const pinHash = await bcrypt.hash(pin, 10);
    const staff: Staff & { pinHash: string } = {
      id: `staff-${crypto.randomUUID().slice(0, 8)}`,
      storeId,
      name,
      pinHash,
      createdAt: now(),
    };
    staffMembers.push(staff);
    const { pinHash: _, ...rest } = staff;
    return { error: null, staff: rest };
  },

  async updateStaff(
    orgId: string,
    staffId: string,
    data: { storeId?: string; name?: string; pin?: string },
  ) {
    await seedStaff();
    const staff = staffMembers.find((s) => s.id === staffId);
    if (!staff) return { error: "not_found" as const, staff: null };

    const orgStoreIds = new Set(this.getStores(orgId).map((s) => s.id));
    if (!orgStoreIds.has(staff.storeId)) {
      return { error: "not_found" as const, staff: null };
    }
    if (data.storeId && !orgStoreIds.has(data.storeId)) {
      return { error: "not_found" as const, staff: null };
    }

    const nextName = data.name ?? staff.name;
    if (data.pin && (await this.isNamePinTaken(nextName, data.pin, staffId))) {
      return { error: "duplicate" as const, staff: null };
    }

    if (data.name) staff.name = data.name;
    if (data.storeId) staff.storeId = data.storeId;
    if (data.pin) staff.pinHash = await bcrypt.hash(data.pin, 10);

    const { pinHash: _, ...rest } = staff;
    return { error: null, staff: rest };
  },

  async verifyStaffPin(storeId: string, pin: string) {
    await seedStaff();
    for (const s of staffMembers.filter((m) => m.storeId === storeId)) {
      if (await bcrypt.compare(pin, s.pinHash)) {
        const { pinHash: _, ...rest } = s;
        return rest;
      }
    }
    return null;
  },

  async verifyStaffNamePin(name: string, pin: string) {
    await seedStaff();
    const key = name.toLowerCase();
    for (const s of staffMembers) {
      if (s.name.toLowerCase() === key && (await bcrypt.compare(pin, s.pinHash))) {
        const { pinHash: _, ...rest } = s;
        return rest;
      }
    }
    return null;
  },

  updateQuantity(storeId: string, itemId: string, delta: number) {
    const store = this.getStore(storeId);
    if (!store?.sellRestockEnabled) return null;

    let override = this.getOverride(storeId, itemId);
    if (!override) {
      override = {
        id: `override-${crypto.randomUUID().slice(0, 8)}`,
        storeId,
        itemId,
        priceOverride: null,
        quantity: 0,
        updatedAt: now(),
      };
      overrides.push(override);
    }
    override.quantity = Math.max(0, override.quantity + delta);
    override.updatedAt = now();
    return this.resolveCatalogItem(
      storeId,
      this.getItemById(itemId)!,
    );
  },
};
