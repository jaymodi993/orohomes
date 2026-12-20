-- =====================================================================
-- OroHomes v2.0 — Production PostgreSQL Schema for Supabase (Postgres 17)
-- Includes:
--   • All 7 core tables from OroHomes v2.0 Specification
--   • Performance indexes (FKs, partial map indexes, GIN on facilities)
--   • Recursion-free SECURITY DEFINER helpers in non-exposed 'private' schema
--   • Immutability triggers protecting users.role & pg_listings privileged fields
--   • Auth trigger syncing new signups to public.users (never trusts metadata for admin)
--   • Strict RLS policies on every table (zero auth.role(), zero infinite recursion)
--   • Storage bucket ('pg-media') with public read & authenticated upsert
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ---------------------------------------------------------------------
-- 1. Users (Tenants, PG Owners, Admin)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  role TEXT NOT NULL CHECK (role IN ('user', 'owner', 'admin')) DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 2. PG Listings
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pg_listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  description TEXT,
  gender_type TEXT NOT NULL CHECK (gender_type IN ('boys', 'girls', 'co-ed')),
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  area TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  contact_phone TEXT,
  contact_email TEXT,
  website_url TEXT,
  social_links JSONB NOT NULL DEFAULT '{}'::jsonb,
  facilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  listing_status TEXT NOT NULL CHECK (
    listing_status IN ('draft', 'pending_approval', 'live', 'rejected')
  ) DEFAULT 'draft',
  created_by_admin BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 3. PG General Photos
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pg_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pg_id UUID NOT NULL REFERENCES public.pg_listings(id) ON DELETE CASCADE,
  url TEXT NOT NULL,
  is_cover BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0
);

-- ---------------------------------------------------------------------
-- 4. Room-Wise Price Chart (with dedicated room photo)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.room_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pg_id UUID NOT NULL REFERENCES public.pg_listings(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  sharing_count INT NOT NULL CHECK (sharing_count >= 1 AND sharing_count <= 10),
  is_ac BOOLEAN NOT NULL DEFAULT FALSE,
  monthly_rent INT NOT NULL CHECK (monthly_rent >= 0),
  security_deposit INT NOT NULL DEFAULT 0 CHECK (security_deposit >= 0),
  available_beds INT NOT NULL DEFAULT 0 CHECK (available_beds >= 0),
  photo_url TEXT
);

-- ---------------------------------------------------------------------
-- 5. Inquiries (Managed by PG Owner)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inquiries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pg_id UUID NOT NULL REFERENCES public.pg_listings(id) ON DELETE CASCADE,
  visitor_name TEXT NOT NULL,
  visitor_phone TEXT NOT NULL,
  visitor_email TEXT,
  preferred_room TEXT,
  move_in_date DATE,
  message TEXT,
  status TEXT NOT NULL CHECK (
    status IN ('new', 'contacted', 'visit_scheduled', 'closed')
  ) DEFAULT 'new',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 6. Reviews
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pg_id UUID NOT NULL REFERENCES public.pg_listings(id) ON DELETE CASCADE,
  user_name TEXT NOT NULL,
  rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- 7. Manual Listing Fee Records (₹500 - ₹1,000, Gateway-Ready)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.listing_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pg_id UUID NOT NULL REFERENCES public.pg_listings(id) ON DELETE CASCADE,
  owner_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  amount INT NOT NULL CHECK (amount >= 0),
  payment_method TEXT NOT NULL DEFAULT 'upi_manual',
  utr_reference TEXT,
  status TEXT NOT NULL CHECK (
    status IN ('pending', 'verified', 'waived', 'rejected')
  ) DEFAULT 'pending',
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------
-- Indexes for fast map discovery, filtering, and joins
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS pg_listings_owner_id_idx ON public.pg_listings (owner_id);
CREATE INDEX IF NOT EXISTS pg_listings_status_idx ON public.pg_listings (listing_status);
CREATE INDEX IF NOT EXISTS pg_listings_city_area_idx ON public.pg_listings (city, area);
CREATE INDEX IF NOT EXISTS pg_listings_geo_idx ON public.pg_listings (latitude, longitude) WHERE listing_status = 'live';
CREATE INDEX IF NOT EXISTS pg_listings_gender_idx ON public.pg_listings (gender_type) WHERE listing_status = 'live';
CREATE INDEX IF NOT EXISTS pg_listings_facilities_gin_idx ON public.pg_listings USING GIN (facilities);

CREATE INDEX IF NOT EXISTS pg_photos_pg_id_idx ON public.pg_photos (pg_id, sort_order);
CREATE INDEX IF NOT EXISTS room_types_pg_id_idx ON public.room_types (pg_id);
CREATE INDEX IF NOT EXISTS room_types_rent_idx ON public.room_types (monthly_rent);
CREATE INDEX IF NOT EXISTS inquiries_pg_id_idx ON public.inquiries (pg_id, created_at DESC);
CREATE INDEX IF NOT EXISTS inquiries_status_idx ON public.inquiries (status);
CREATE INDEX IF NOT EXISTS reviews_pg_id_idx ON public.reviews (pg_id, created_at DESC);
CREATE INDEX IF NOT EXISTS listing_payments_pg_id_idx ON public.listing_payments (pg_id);
CREATE INDEX IF NOT EXISTS listing_payments_owner_id_idx ON public.listing_payments (owner_id);
CREATE INDEX IF NOT EXISTS listing_payments_status_idx ON public.listing_payments (status);

-- ---------------------------------------------------------------------
-- Private Helper Schema (never exposed via PostgREST Data API)
-- ---------------------------------------------------------------------
CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION private.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users u
    WHERE u.id = (SELECT auth.uid())
      AND u.role = 'admin'
  );
$$;

REVOKE EXECUTE ON FUNCTION private.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_admin() TO authenticated;

-- ---------------------------------------------------------------------
-- Triggers: updated_at + privilege-escalation guards (recursion-free!)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_pg_listings_updated_at ON public.pg_listings;
CREATE TRIGGER trg_pg_listings_updated_at
  BEFORE UPDATE ON public.pg_listings
  FOR EACH ROW
  EXECUTE FUNCTION private.set_updated_at();

-- Prevent authenticated non-admins from escalating their own role
CREATE OR REPLACE FUNCTION private.protect_user_role()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF current_setting('role', true) = 'authenticated'
     AND NEW.role IS DISTINCT FROM OLD.role
     AND NOT private.is_admin() THEN
    RAISE EXCEPTION 'Only administrators can change user roles.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_user_role ON public.users;
CREATE TRIGGER trg_protect_user_role
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION private.protect_user_role();

-- Prevent authenticated non-admins from self-publishing live or spoofing created_by_admin
CREATE OR REPLACE FUNCTION private.protect_pg_privileged_fields()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF current_setting('role', true) = 'authenticated' AND NOT private.is_admin() THEN
    IF NEW.created_by_admin IS DISTINCT FROM OLD.created_by_admin THEN
      RAISE EXCEPTION 'Only administrators can modify created_by_admin.';
    END IF;
    IF NEW.listing_status = 'live' AND OLD.listing_status IS DISTINCT FROM 'live' THEN
      RAISE EXCEPTION 'Only administrators can publish a listing live.';
    END IF;
    IF NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
      RAISE EXCEPTION 'Only administrators can reassign listing ownership.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_pg_privileged_fields ON public.pg_listings;
CREATE TRIGGER trg_protect_pg_privileged_fields
  BEFORE UPDATE ON public.pg_listings
  FOR EACH ROW
  EXECUTE FUNCTION private.protect_pg_privileged_fields();

-- Sync new Supabase Auth signups to public.users safely (never grants 'admin')
CREATE OR REPLACE FUNCTION private.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_requested_role TEXT := COALESCE(NEW.raw_user_meta_data->>'requested_role', 'user');
  v_safe_role TEXT := CASE WHEN v_requested_role = 'owner' THEN 'owner' ELSE 'user' END;
  v_name TEXT := COALESCE(NULLIF(TRIM(NEW.raw_user_meta_data->>'name'), ''), SPLIT_PART(NEW.email, '@', 1));
  v_phone TEXT := NULLIF(TRIM(NEW.raw_user_meta_data->>'phone'), '');
BEGIN
  INSERT INTO public.users (id, name, email, phone, role)
  VALUES (NEW.id, v_name, NEW.email, v_phone, v_safe_role)
  ON CONFLICT (email) DO UPDATE
    SET name = EXCLUDED.name,
        phone = COALESCE(EXCLUDED.phone, public.users.phone);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION private.handle_new_auth_user();

-- ---------------------------------------------------------------------
-- Explicit Grants for Data API roles
-- ---------------------------------------------------------------------
GRANT SELECT ON public.pg_listings, public.pg_photos, public.room_types, public.reviews TO anon, authenticated;
GRANT INSERT ON public.inquiries, public.reviews TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.users, public.pg_listings, public.pg_photos, public.room_types, public.inquiries, public.reviews, public.listing_payments TO authenticated;

-- ---------------------------------------------------------------------
-- Enable Row-Level Security (RLS) on ALL tables
-- ---------------------------------------------------------------------
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pg_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pg_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.room_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listing_payments ENABLE ROW LEVEL SECURITY;

-- users policies (single combined policies to avoid redundant permissive checks)
CREATE POLICY "users_select_own_or_admin"
  ON public.users FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = id OR private.is_admin());

CREATE POLICY "users_update_own_or_admin"
  ON public.users FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id OR private.is_admin())
  WITH CHECK ((SELECT auth.uid()) = id OR private.is_admin());

CREATE POLICY "users_insert_admin"
  ON public.users FOR INSERT TO authenticated
  WITH CHECK (private.is_admin());

CREATE POLICY "users_delete_admin"
  ON public.users FOR DELETE TO authenticated
  USING (private.is_admin());

-- pg_listings policies
CREATE POLICY "pg_listings_select_live_anon"
  ON public.pg_listings FOR SELECT TO anon
  USING (listing_status = 'live');

CREATE POLICY "pg_listings_select_auth"
  ON public.pg_listings FOR SELECT TO authenticated
  USING (listing_status = 'live' OR (SELECT auth.uid()) = owner_id OR private.is_admin());

CREATE POLICY "pg_listings_insert"
  ON public.pg_listings FOR INSERT TO authenticated
  WITH CHECK (
    ((SELECT auth.uid()) = owner_id AND listing_status IN ('draft', 'pending_approval') AND created_by_admin = FALSE)
    OR private.is_admin()
  );

CREATE POLICY "pg_listings_update"
  ON public.pg_listings FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = owner_id OR private.is_admin())
  WITH CHECK ((SELECT auth.uid()) = owner_id OR private.is_admin());

CREATE POLICY "pg_listings_delete"
  ON public.pg_listings FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = owner_id OR private.is_admin());

-- pg_photos policies
CREATE POLICY "pg_photos_select_anon"
  ON public.pg_photos FOR SELECT TO anon
  USING (
    EXISTS (SELECT 1 FROM public.pg_listings p WHERE p.id = pg_id AND p.listing_status = 'live')
  );

CREATE POLICY "pg_photos_select_auth"
  ON public.pg_photos FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id
        AND (p.listing_status = 'live' OR p.owner_id = (SELECT auth.uid()) OR private.is_admin())
    )
  );

CREATE POLICY "pg_photos_insert"
  ON public.pg_photos FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id AND (p.owner_id = (SELECT auth.uid()) OR private.is_admin())
    )
  );

CREATE POLICY "pg_photos_update"
  ON public.pg_photos FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id AND (p.owner_id = (SELECT auth.uid()) OR private.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id AND (p.owner_id = (SELECT auth.uid()) OR private.is_admin())
    )
  );

CREATE POLICY "pg_photos_delete"
  ON public.pg_photos FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id AND (p.owner_id = (SELECT auth.uid()) OR private.is_admin())
    )
  );

-- room_types policies
CREATE POLICY "room_types_select_anon"
  ON public.room_types FOR SELECT TO anon
  USING (
    EXISTS (SELECT 1 FROM public.pg_listings p WHERE p.id = pg_id AND p.listing_status = 'live')
  );

CREATE POLICY "room_types_select_auth"
  ON public.room_types FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id
        AND (p.listing_status = 'live' OR p.owner_id = (SELECT auth.uid()) OR private.is_admin())
    )
  );

CREATE POLICY "room_types_insert"
  ON public.room_types FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id AND (p.owner_id = (SELECT auth.uid()) OR private.is_admin())
    )
  );

CREATE POLICY "room_types_update"
  ON public.room_types FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id AND (p.owner_id = (SELECT auth.uid()) OR private.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id AND (p.owner_id = (SELECT auth.uid()) OR private.is_admin())
    )
  );

CREATE POLICY "room_types_delete"
  ON public.room_types FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id AND (p.owner_id = (SELECT auth.uid()) OR private.is_admin())
    )
  );

-- inquiries policies (public insert on live PGs, private read/update by owner/admin)
CREATE POLICY "inquiries_public_insert"
  ON public.inquiries FOR INSERT TO anon, authenticated
  WITH CHECK (
    status = 'new'
    AND LENGTH(TRIM(visitor_name)) >= 1
    AND LENGTH(TRIM(visitor_phone)) >= 6
    AND EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id AND p.listing_status = 'live'
    )
  );

CREATE POLICY "inquiries_select_owner_or_admin"
  ON public.inquiries FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id AND (p.owner_id = (SELECT auth.uid()) OR private.is_admin())
    )
  );

CREATE POLICY "inquiries_update_owner_or_admin"
  ON public.inquiries FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id AND (p.owner_id = (SELECT auth.uid()) OR private.is_admin())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id AND (p.owner_id = (SELECT auth.uid()) OR private.is_admin())
    )
  );

CREATE POLICY "inquiries_delete_admin"
  ON public.inquiries FOR DELETE TO authenticated
  USING (private.is_admin());

-- reviews policies
CREATE POLICY "reviews_select_anon"
  ON public.reviews FOR SELECT TO anon
  USING (is_visible = TRUE);

CREATE POLICY "reviews_select_auth"
  ON public.reviews FOR SELECT TO authenticated
  USING (
    is_visible = TRUE
    OR EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id AND (p.owner_id = (SELECT auth.uid()) OR private.is_admin())
    )
  );

CREATE POLICY "reviews_public_insert_live"
  ON public.reviews FOR INSERT TO anon, authenticated
  WITH CHECK (
    is_visible = TRUE
    AND LENGTH(TRIM(user_name)) >= 1
    AND rating BETWEEN 1 AND 5
    AND EXISTS (
      SELECT 1 FROM public.pg_listings p
      WHERE p.id = pg_id AND p.listing_status = 'live'
    )
  );

CREATE POLICY "reviews_update_admin"
  ON public.reviews FOR UPDATE TO authenticated
  USING (private.is_admin())
  WITH CHECK (private.is_admin());

CREATE POLICY "reviews_delete_admin"
  ON public.reviews FOR DELETE TO authenticated
  USING (private.is_admin());

-- listing_payments policies
CREATE POLICY "listing_payments_select"
  ON public.listing_payments FOR SELECT TO authenticated
  USING (owner_id = (SELECT auth.uid()) OR private.is_admin());

CREATE POLICY "listing_payments_insert"
  ON public.listing_payments FOR INSERT TO authenticated
  WITH CHECK (
    (owner_id = (SELECT auth.uid()) AND status = 'pending')
    OR private.is_admin()
  );

CREATE POLICY "listing_payments_update"
  ON public.listing_payments FOR UPDATE TO authenticated
  USING ((owner_id = (SELECT auth.uid()) AND status = 'pending') OR private.is_admin())
  WITH CHECK ((owner_id = (SELECT auth.uid()) AND status = 'pending') OR private.is_admin());

CREATE POLICY "listing_payments_delete"
  ON public.listing_payments FOR DELETE TO authenticated
  USING (private.is_admin());

-- ---------------------------------------------------------------------
-- Storage Bucket ('pg-media')
-- ---------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('pg-media', 'pg-media', TRUE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "pg_media_public_read" ON storage.objects;
DROP POLICY IF EXISTS "pg_media_auth_insert" ON storage.objects;
DROP POLICY IF EXISTS "pg_media_auth_update" ON storage.objects;
DROP POLICY IF EXISTS "pg_media_auth_delete" ON storage.objects;

CREATE POLICY "pg_media_public_read"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'pg-media');

CREATE POLICY "pg_media_auth_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'pg-media');

CREATE POLICY "pg_media_auth_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'pg-media' AND (owner_id::text = (SELECT auth.uid())::text OR private.is_admin()))
  WITH CHECK (bucket_id = 'pg-media' AND (owner_id::text = (SELECT auth.uid())::text OR private.is_admin()));

CREATE POLICY "pg_media_auth_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'pg-media' AND (owner_id::text = (SELECT auth.uid())::text OR private.is_admin()));
