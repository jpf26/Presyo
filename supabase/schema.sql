-- Barcode Price Lookup App — Supabase Schema

create extension if not exists "pgcrypto";

-- Organizations
create table if not exists organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

-- Links Supabase Auth users to an organization (single admin per org)
create table if not exists admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  organization_id uuid not null references organizations(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Stores
create table if not exists stores (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  name text not null,
  address text,
  sell_restock_enabled boolean not null default false,
  created_at timestamptz not null default now()
);

-- Items (org-level catalog)
create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references organizations(id) on delete cascade,
  barcode text not null,
  name text not null,
  base_price numeric(12, 2) not null,
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id, barcode)
);

-- Per-store price/qty overrides
create table if not exists store_item_overrides (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  item_id uuid not null references items(id) on delete cascade,
  price_override numeric(12, 2),
  quantity integer not null default 0,
  updated_at timestamptz not null default now(),
  unique (store_id, item_id)
);

-- Staff (login is name + PIN; name is letters only)
create table if not exists staff (
  id uuid primary key default gen_random_uuid(),
  store_id uuid not null references stores(id) on delete cascade,
  name text not null,
  pin_hash text not null,
  created_at timestamptz not null default now(),
  constraint staff_name_letters check (name ~ '^[[:alpha:]]+$')
);

create index if not exists idx_items_org_barcode on items(organization_id, barcode);
create index if not exists idx_items_org_name on items(organization_id, name);
create index if not exists idx_store_overrides_store on store_item_overrides(store_id);
create index if not exists idx_staff_store on staff(store_id);

-- RLS (basic — service role used server-side; tighten for production)
alter table organizations enable row level security;
alter table admin_profiles enable row level security;
alter table stores enable row level security;
alter table items enable row level security;
alter table store_item_overrides enable row level security;
alter table staff enable row level security;
