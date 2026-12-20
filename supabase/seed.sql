-- =====================================================================
-- OroHomes v2.0 — Optional Sample Seed Data
-- Run AFTER schema.sql if you want realistic demo PGs in Supabase immediately.
-- =====================================================================

INSERT INTO public.users (id, name, email, phone, role)
VALUES
  ('11111111-1111-4111-8111-111111111101', 'OroHomes Admin', 'admin@orohomes.in', '+91 98450 00001', 'admin'),
  ('11111111-1111-4111-8111-111111111102', 'Rajesh Nair', 'rajesh@orohomes.in', '+91 98451 23456', 'owner'),
  ('11111111-1111-4111-8111-111111111103', 'Ananya Reddy', 'ananya@orohomes.in', '+91 98800 54321', 'owner')
ON CONFLICT (email) DO NOTHING;

INSERT INTO public.pg_listings (
  id, owner_id, name, slug, description, gender_type, address, city, area,
  latitude, longitude, contact_phone, contact_email, website_url, social_links,
  facilities, listing_status, created_by_admin
)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111102',
    'Olive Grove Co-Living Koramangala',
    'olive-grove-co-living-koramangala',
    'Bright, professionally managed co-ed PG steps away from Sony World Signal, cafes, and startup offices. Features high-speed fiber Wi-Fi, chef-prepared South & North Indian meals, and rooftop lounge.',
    'co-ed',
    '4th Block, 80 Feet Road, Near Sony World Signal, Koramangala',
    'Bengaluru',
    'Koramangala',
    12.9352,
    77.6245,
    '+91 98451 23456',
    'stay@olivegrovepg.in',
    'https://olivegrovepg.in',
    '{"instagram":"https://instagram.com/olivegrovepg","facebook":"https://facebook.com/olivegrovepg"}'::jsonb,
    '["Wi-Fi","AC","Food","Laundry","Power Backup","CCTV","Housekeeping","Gym"]'::jsonb,
    'live',
    TRUE
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111103',
    'Saffron Nest Girls Residency',
    'saffron-nest-girls-residency-indiranagar',
    'Safe, sunlit residence for working women and students, 400m from Indiranagar Metro Station. Biometric entry, home-style meals, dedicated study desks, and serene balcony rooms.',
    'girls',
    '12th Main Road, HAL 2nd Stage, Indiranagar',
    'Bengaluru',
    'Indiranagar',
    12.9716,
    77.6412,
    '+91 98800 54321',
    'hello@saffronnest.in',
    'https://saffronnest.in',
    '{"instagram":"https://instagram.com/saffronnestpg"}'::jsonb,
    '["Wi-Fi","AC","Food","Laundry","CCTV","Biometric Access","Housekeeping","RO Water"]'::jsonb,
    'live',
    FALSE
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111102',
    'Bluebell Boys PG HSR Sector 2',
    'bluebell-boys-pg-hsr-sector-2',
    'Quiet, clean boys PG overlooking a tree-lined park in HSR Layout Sector 2. Walking distance to Agara Lake, tech parks, and gyms with reliable backup power and fiber internet.',
    'boys',
    '27th Main Road, Sector 2, HSR Layout',
    'Bengaluru',
    'HSR Layout',
    12.9121,
    77.6446,
    '+91 98451 23456',
    'bluebellhsr@gmail.com',
    NULL,
    '{}'::jsonb,
    '["Wi-Fi","Food","Laundry","Power Backup","Parking","CCTV","RO Water"]'::jsonb,
    'live',
    FALSE
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.pg_photos (pg_id, url, is_cover, sort_order) VALUES
  ('22222222-2222-4222-8222-222222222201', 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80', TRUE, 0),
  ('22222222-2222-4222-8222-222222222201', 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80', FALSE, 1),
  ('22222222-2222-4222-8222-222222222202', 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80', TRUE, 0),
  ('22222222-2222-4222-8222-222222222203', 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1200&q=80', TRUE, 0);

INSERT INTO public.room_types (pg_id, title, sharing_count, is_ac, monthly_rent, security_deposit, available_beds, photo_url) VALUES
  ('22222222-2222-4222-8222-222222222201', 'Single Private Studio AC', 1, TRUE, 18500, 30000, 2, 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80'),
  ('22222222-2222-4222-8222-222222222201', '2-Sharing Deluxe AC', 2, TRUE, 11500, 20000, 4, 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=900&q=80'),
  ('22222222-2222-4222-8222-222222222201', '3-Sharing Standard Non-AC', 3, FALSE, 8500, 15000, 5, 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=900&q=80'),
  ('22222222-2222-4222-8222-222222222202', 'Single Executive AC', 1, TRUE, 19500, 35000, 1, 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=900&q=80'),
  ('22222222-2222-4222-8222-222222222202', '2-Sharing Balcony AC', 2, TRUE, 12800, 22000, 3, 'https://images.unsplash.com/photo-1540518614846-7eded433c457?auto=format&fit=crop&w=900&q=80'),
  ('22222222-2222-4222-8222-222222222203', '2-Sharing Park View', 2, FALSE, 9200, 15000, 2, 'https://images.unsplash.com/photo-1598928506311-c55ded91a20c?auto=format&fit=crop&w=900&q=80'),
  ('22222222-2222-4222-8222-222222222203', '3-Sharing Economy', 3, FALSE, 7200, 12000, 6, 'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=900&q=80');

INSERT INTO public.reviews (pg_id, user_name, rating, comment, is_visible) VALUES
  ('22222222-2222-4222-8222-222222222201', 'Siddharth M.', 5, 'Cleanest co-living I have stayed at in Koramangala. Wi-Fi handles WFH calls effortlessly and food is genuinely good.', TRUE),
  ('22222222-2222-4222-8222-222222222202', 'Megha K.', 5, 'Super safe with biometric entry and walking distance to the metro. Rooms look exactly like the photos!', TRUE),
  ('22222222-2222-4222-8222-222222222203', 'Rohan S.', 4, 'Great value for HSR Sector 2. Peaceful lane and responsive caretaker.', TRUE);

INSERT INTO public.listing_payments (pg_id, owner_id, amount, payment_method, utr_reference, status, verified_at) VALUES
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111102', 750, 'upi_manual', 'WAIVED-PARTNER-01', 'waived', NOW()),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111103', 1000, 'upi_manual', '435289104215', 'verified', NOW()),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111102', 500, 'upi_manual', '435291003344', 'verified', NOW());
