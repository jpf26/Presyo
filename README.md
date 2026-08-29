# MerchantPrice

A SaaS web app for Philippine merchants to manage item pricing via barcode, with a staff scanning interface that works offline.

**Stack:** Next.js · TypeScript · tRPC · Supabase · PWA · IndexedDB

## Features

- **Admin portal** — email/password login, multi-store management, item catalog, per-store price overrides, staff PIN management, sell/restock settings
- **Staff scanner** — camera barcode scan, manual entry, name search, PHP currency display, optional quantity adjustments
- **Offline support** — PWA service worker + IndexedDB catalog cache for lookup without internet
- **Demo mode** — runs immediately without Supabase configuration

## Quick Start (Demo Mode)

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

| Role  | Credentials                          |
|-------|--------------------------------------|
| Admin | `admin@demo.com` / `demo1234`        |
| Staff | Select a store, PIN `1234`           |

Sample barcodes: `4800123456789`, `4800987654321`, `4800555666777`

## Production Setup (Supabase)

1. Create a Supabase project
2. Run `supabase/schema.sql` in the SQL editor
3. Copy `.env.example` to `.env.local` and fill in:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

4. Sign up via the admin portal (requires Supabase auth enabled)

## Deploy to Vercel

1. Push to GitHub
2. Import in Vercel
3. Add environment variables
4. Deploy

## Project Structure

```
src/
├── app/
│   ├── admin/          # Admin dashboard, items, stores, staff, settings
│   ├── staff/          # Staff PIN login + scan screen
│   └── api/trpc/       # tRPC API handler
├── components/         # UI components (Merchant Core design system)
├── lib/offline/        # IndexedDB catalog cache (Dexie)
└── server/             # tRPC routers, demo store, auth
```

## Design

UI follows the **Merchant Core** design system from the reference mocks:
- Trust Blue primary (`#2563EB`)
- Hanken Grotesk headlines + Inter body
- Mobile-first, 48px touch targets
- Tonal surface layers with subtle borders

## Offline Behavior

- **Tier 1 (implemented):** Catalog synced to IndexedDB when online; staff can scan/search offline using last sync
- **Tier 2 (deferred):** Offline quantity write queue with conflict resolution

## License

Private — all rights reserved.
