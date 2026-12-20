# OroHomes v2.0 — Map-First PG Discovery, Listing & Inquiry Platform

Airbnb-style Paying Guest (PG) discovery, room-wise price chart, manual listing fee verification, and owner/admin dashboards built in **pure JavaScript** (Next.js App Router, zero TypeScript).

## Stack
- **Frontend & Backend:** Next.js 16 (App Router, `.js` / `.jsx`) + React 19 + Tailwind CSS v4
- **Database, Auth & Storage:** PostgreSQL (Supabase) + Row-Level Security + `pg-media` Storage bucket *(with persistent local demo store fallback until env vars are connected)*
- **Interactive Maps:** Leaflet + React-Leaflet + OpenStreetMap / CARTO Voyager tiles (free, no billing required)
- **Icons & QR:** Lucide React + `qrcode` (live scannable UPI QR code for manual ₹500–₹1,000 fees)

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Out of the box, OroHomes runs in **Local Demo Store mode** (persisted to `.data/orohomes-demo.json`) with realistic PGs across Bengaluru, Pune, Hyderabad, and Delhi NCR, plus 1-click demo login on `/auth` for **PG Owner**, **Platform Admin**, and **Tenant**.

## Connecting Supabase (Production)

1. Create a Supabase project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql).
   - Creates all 7 tables (`users`, `pg_listings`, `pg_photos`, `room_types`, `inquiries`, `reviews`, `listing_payments`)
   - Adds performance indexes, `updated_at` trigger, auth signup trigger, hardened RLS policies, and the `pg-media` Storage bucket
3. *(Optional)* Run [`supabase/seed.sql`](supabase/seed.sql) for sample listings.
4. Update `.env.local` (see `.env.example`) with your real project credentials:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_ANON_KEY
   SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   NEXT_PUBLIC_UPI_ID=your-upi@okaxis
   NEXT_PUBLIC_UPI_NAME=OroHomes Listings
   NEXT_PUBLIC_WHATSAPP_NUMBER=9198XXXXXXXX
   ```
5. Promote your admin account in Supabase SQL Editor after signing up:
   ```sql
   UPDATE public.users SET role = 'admin' WHERE email = 'admin@orohomes.in';
   ```

## Key Routes
- `/` — Home page with locality search bar, popular cities, and featured verified PGs
- `/search` — Airbnb-style split-screen List + Interactive Map with rent price pins, hover sync, filters, and mobile Map/List toggle
- `/pg/[slug]` — PG detail page with photo gallery lightbox, room-wise price chart with individual room photos, facilities, map pin, contact/social links, reviews, and direct inquiry form
- `/auth` — Sign In / Sign Up (Supabase Auth or instant Demo roles)
- `/owner/dashboard` — Submit & edit listings, draggable map pin picker, photo uploads, room-wise price chart editor, static UPI/QR manual fee + UTR submission, inquiry status workflow (`new` → `contacted` → `visit_scheduled` → `closed`), and reviews
- `/admin/dashboard` — Verify/waive/reject manual ₹500–₹1,000 listing fees, publish pending PGs live, manually create PGs (`created_by_admin = true`), moderate reviews, and view revenue/inquiry KPIs

## REST API Endpoints
- `GET /api/pgs` & `POST /api/pgs`
- `GET /api/pgs/[id]`, `PATCH /api/pgs/[id]`, `DELETE /api/pgs/[id]`
- `POST /api/pgs/[id]/rooms`, `PATCH /api/pgs/[id]/rooms`, `DELETE /api/pgs/[id]/rooms`
- `GET /api/inquiries` & `POST /api/inquiries`
- `PATCH /api/inquiries/[id]`
- `GET /api/reviews`, `POST /api/reviews`, `PATCH /api/reviews`
- `PATCH /api/admin/approve/[id]`
- `GET /api/admin/overview`
- `GET /api/owner/data`
- `POST /api/upload`

## Future Gateway Upgrade (Phase 2)
The `listing_payments` table already tracks `payment_method`, `amount`, `utr_reference`, `status`, and `verified_at`. Adding Razorpay or Cashfree later only requires inserting verified gateway webhook records with `payment_method = 'razorpay'` — zero schema redesign needed.
