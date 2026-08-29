export type Organization = {
  id: string;
  name: string;
  createdAt: string;
};

export type Store = {
  id: string;
  organizationId: string;
  name: string;
  address: string | null;
  sellRestockEnabled: boolean;
  createdAt: string;
};

export type Item = {
  id: string;
  organizationId: string;
  barcode: string;
  name: string;
  basePrice: number;
  photoUrl: string | null;
  createdAt: string;
  updatedAt: string;
};

export type StoreItemOverride = {
  id: string;
  storeId: string;
  itemId: string;
  priceOverride: number | null;
  quantity: number;
  updatedAt: string;
};

export type Staff = {
  id: string;
  storeId: string;
  name: string;
  createdAt: string;
};

export type CatalogItem = {
  id: string;
  barcode: string;
  name: string;
  price: number;
  quantity: number | null;
  photoUrl: string | null;
  hasOverride: boolean;
};

export type AdminSession = {
  type: "admin";
  userId: string;
  organizationId: string;
  email: string;
};

export type StaffSession = {
  type: "staff";
  staffId: string;
  staffName: string;
  storeId: string;
  storeName: string;
  organizationId: string;
  sellRestockEnabled: boolean;
};

export type Session = AdminSession | StaffSession;
