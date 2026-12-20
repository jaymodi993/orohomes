import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import {
  getSupabaseAdmin,
  getSupabaseForToken,
  getSupabasePublic,
  isSupabaseConfigured,
} from './supabaseAdmin';
import { createSeedState } from './seedData';
import { getAverageRating, getStartingRent, isValidImageUrl, safeUrl, slugify } from './format';

const DATA_DIR = path.join(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'orohomes-demo.json');

let memoryFallback = null;

function getClient(accessToken = '', { preferAdmin = false } = {}) {
  if (preferAdmin && getSupabaseAdmin()) return getSupabaseAdmin();
  if (accessToken) return getSupabaseForToken(accessToken);
  return getSupabaseAdmin() || getSupabasePublic();
}

function readDemoStore() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      return JSON.parse(raw);
    }
    const seed = createSeedState();
    writeDemoStore(seed);
    return seed;
  } catch {
    if (!memoryFallback) memoryFallback = createSeedState();
    return memoryFallback;
  }
}

function writeDemoStore(state) {
  memoryFallback = state;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Read-only filesystem fallback stays in memory
  }
}

function enrichPg(pg, { photos = [], rooms = [], reviews = [], payments = [], users = [] }) {
  const pgPhotos = photos
    .filter((p) => p.pg_id === pg.id)
    .sort((a, b) =>
      a.is_cover === b.is_cover
        ? (a.sort_order || 0) - (b.sort_order || 0)
        : a.is_cover
        ? -1
        : 1
    );
  const pgRooms = rooms
    .filter((r) => r.pg_id === pg.id)
    .sort((a, b) => (Number(a.monthly_rent) || 0) - (Number(b.monthly_rent) || 0));
  const pgReviews = reviews
    .filter((r) => r.pg_id === pg.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  const visibleReviews = pgReviews.filter((r) => r.is_visible !== false);
  const { avg, count } = getAverageRating(visibleReviews);
  const pgPayments = payments
    .filter((p) => p.pg_id === pg.id)
    .sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
  const owner = users.find((u) => u.id === pg.owner_id) || null;

  return {
    ...pg,
    facilities: Array.isArray(pg.facilities) ? pg.facilities : [],
    social_links: pg.social_links && typeof pg.social_links === 'object' ? pg.social_links : {},
    pg_photos: pgPhotos,
    cover_photo: pgPhotos[0]?.url || '',
    room_types: pgRooms,
    starting_rent: getStartingRent({ room_types: pgRooms }),
    reviews: visibleReviews,
    avg_rating: avg,
    review_count: count,
    listing_payment: pgPayments[0] || null,
    owner: owner
      ? { id: owner.id, name: owner.name, email: owner.email, phone: owner.phone, role: owner.role }
      : null,
  };
}

export function applyPgFilters(list, filters = {}) {
  const {
    q = '',
    city = '',
    area = '',
    gender = '',
    maxPrice = '',
    minPrice = '',
    sharing = '',
    facilities = '',
    acOnly = '',
    north = '',
    south = '',
    east = '',
    west = '',
    sort = 'recommended',
    includeAllStatuses = false,
  } = filters;

  let result = list.filter((pg) => includeAllStatuses || pg.listing_status === 'live');

  if (q && String(q).trim()) {
    const term = String(q).trim().toLowerCase();
    result = result.filter((pg) => {
      const hay = [pg.name, pg.city, pg.area, pg.address, pg.description, ...(pg.facilities || [])]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(term);
    });
  }

  if (city && city !== 'all') {
    const c = String(city).trim().toLowerCase();
    result = result.filter((pg) => (pg.city || '').toLowerCase().includes(c));
  }

  if (area && area !== 'all') {
    const a = String(area).trim().toLowerCase();
    result = result.filter((pg) => (pg.area || '').toLowerCase().includes(a));
  }

  if (gender && gender !== 'all') {
    result = result.filter((pg) => pg.gender_type === gender);
  }

  if (maxPrice !== '' && Number.isFinite(Number(maxPrice)) && Number(maxPrice) > 0) {
    const max = Number(maxPrice);
    result = result.filter((pg) => {
      if (!pg.room_types?.length) return pg.starting_rent <= max;
      return pg.room_types.some((r) => Number(r.monthly_rent) <= max);
    });
  }

  if (minPrice !== '' && Number.isFinite(Number(minPrice)) && Number(minPrice) > 0) {
    const min = Number(minPrice);
    result = result.filter((pg) => {
      if (!pg.room_types?.length) return pg.starting_rent >= min;
      return pg.room_types.some((r) => Number(r.monthly_rent) >= min);
    });
  }

  if (sharing && sharing !== 'all') {
    const count = Number(sharing);
    result = result.filter((pg) =>
      pg.room_types?.some((r) => (count >= 4 ? r.sharing_count >= 4 : r.sharing_count === count))
    );
  }

  if (acOnly === 'true' || acOnly === true) {
    result = result.filter((pg) => pg.room_types?.some((r) => r.is_ac));
  }

  if (facilities) {
    const reqList = (Array.isArray(facilities) ? facilities : String(facilities).split(','))
      .map((f) => f.trim().toLowerCase())
      .filter(Boolean);
    if (reqList.length > 0) {
      result = result.filter((pg) => {
        const pgFacs = (pg.facilities || []).map((f) => f.toLowerCase());
        return reqList.every((req) => pgFacs.includes(req));
      });
    }
  }

  const n = Number(north);
  const s = Number(south);
  const e = Number(east);
  const w = Number(west);
  if (
    north !== '' &&
    south !== '' &&
    east !== '' &&
    west !== '' &&
    [n, s, e, w].every(Number.isFinite)
  ) {
    result = result.filter(
      (pg) =>
        pg.latitude <= n &&
        pg.latitude >= s &&
        pg.longitude <= e &&
        pg.longitude >= w
    );
  }

  if (sort === 'price_asc') {
    result.sort((a, b) => (a.starting_rent || 0) - (b.starting_rent || 0));
  } else if (sort === 'price_desc') {
    result.sort((a, b) => (b.starting_rent || 0) - (a.starting_rent || 0));
  } else if (sort === 'rating_desc') {
    result.sort((a, b) => (b.avg_rating || 0) - (a.avg_rating || 0));
  } else if (sort === 'newest') {
    result.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  } else {
    result.sort((a, b) => {
      const scoreA = (a.avg_rating || 0) * 10 + (a.created_by_admin ? 2 : 0) + (a.review_count || 0);
      const scoreB = (b.avg_rating || 0) * 10 + (b.created_by_admin ? 2 : 0) + (b.review_count || 0);
      return scoreB - scoreA;
    });
  }

  return result;
}

export function getDataMode() {
  return isSupabaseConfigured() ? 'supabase' : 'demo';
}

export async function listPgs(filters = {}) {
  if (isSupabaseConfigured()) {
    const supabase = getClient(filters.accessToken);
    let query = supabase
      .from('pg_listings')
      .select(`
        *,
        pg_photos(*),
        room_types(*),
        reviews(*)
      `);

    if (!filters.includeAllStatuses) {
      query = query.eq('listing_status', 'live');
    }

    const { data, error } = await query;
    if (error) throw error;

    const enriched = (data || []).map((row) =>
      enrichPg(row, {
        photos: row.pg_photos || [],
        rooms: row.room_types || [],
        reviews: row.reviews || [],
      })
    );

    return applyPgFilters(enriched, filters);
  }

  const state = readDemoStore();
  const enriched = state.pg_listings.map((pg) =>
    enrichPg(pg, {
      photos: state.pg_photos,
      rooms: state.room_types,
      reviews: state.reviews,
      payments: state.listing_payments,
      users: state.users,
    })
  );
  return applyPgFilters(enriched, filters);
}

export async function getPgByIdOrSlug(idOrSlug, { includeUnpublished = false, accessToken = '' } = {}) {
  if (isSupabaseConfigured()) {
    const supabase = getClient(accessToken);
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);
    const selectCols = includeUnpublished
      ? `*, pg_photos(*), room_types(*), reviews(*), listing_payments(*)`
      : `*, pg_photos(*), room_types(*), reviews(*)`;

    const { data, error } = await supabase
      .from('pg_listings')
      .select(selectCols)
      .eq(isUuid ? 'id' : 'slug', idOrSlug)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    if (!includeUnpublished && data.listing_status !== 'live') return null;

    return enrichPg(data, {
      photos: data.pg_photos || [],
      rooms: data.room_types || [],
      reviews: data.reviews || [],
      payments: data.listing_payments || [],
    });
  }

  const state = readDemoStore();
  const pg = state.pg_listings.find((item) => item.id === idOrSlug || item.slug === idOrSlug);
  if (!pg) return null;
  if (!includeUnpublished && pg.listing_status !== 'live') return null;

  return enrichPg(pg, {
    photos: state.pg_photos,
    rooms: state.room_types,
    reviews: state.reviews,
    payments: state.listing_payments,
    users: state.users,
  });
}

function sanitizeSocialLinks(raw) {
  if (!raw || typeof raw !== 'object') return {};
  const cleaned = {};
  for (const key of ['instagram', 'facebook', 'whatsapp', 'youtube']) {
    if (raw[key]) {
      const safe = safeUrl(raw[key]);
      if (safe) cleaned[key] = safe;
    }
  }
  return cleaned;
}

function validateLatLng(lat, lng) {
  const la = Number(lat);
  const ln = Number(lng);
  const validLat = Number.isFinite(la) && la >= -90 && la <= 90 ? la : 12.9352;
  const validLng = Number.isFinite(ln) && ln >= -180 && ln <= 180 ? ln : 77.6245;
  return { latitude: validLat, longitude: validLng };
}

async function resolveOwnerIdByEmail(email, fallbackId, accessToken = '') {
  if (!email) return fallbackId || null;
  const cleanEmail = String(email).trim().toLowerCase();

  if (isSupabaseConfigured()) {
    const supabase = getClient(accessToken, { preferAdmin: true });
    const { data } = await supabase
      .from('users')
      .select('id')
      .ilike('email', cleanEmail)
      .maybeSingle();
    if (data?.id) return data.id;
    return fallbackId || null;
  }

  const state = readDemoStore();
  const existing = state.users.find((u) => u.email.toLowerCase() === cleanEmail);
  if (existing) return existing.id;

  const newUser = {
    id: crypto.randomUUID(),
    name: cleanEmail.split('@')[0].replace(/[._-]/g, ' '),
    email: cleanEmail,
    phone: '',
    role: 'owner',
    created_at: new Date().toISOString(),
  };
  state.users.push(newUser);
  writeDemoStore(state);
  return newUser.id;
}

export async function createPgListing(payload, actor) {
  const isAdmin = actor?.role === 'admin' && Boolean(payload.created_by_admin);
  const accessToken = actor?.accessToken || '';
  const ownerId = isAdmin
    ? await resolveOwnerIdByEmail(payload.owner_email, actor?.id, accessToken)
    : actor?.id || payload.owner_id || '11111111-1111-4111-8111-111111111102';

  const baseSlug = slugify(payload.name) || 'pg-listing';
  const uniqueSuffix = Math.floor(100 + Math.random() * 900);
  const listingStatus =
    isAdmin && payload.publish_immediately !== false
      ? 'live'
      : payload.listing_status === 'draft'
      ? 'draft'
      : 'pending_approval';

  const feeAmount = Math.max(0, Math.round(Number(payload.fee_amount) || 750));
  const paymentStatus = isAdmin ? payload.payment_status || 'waived' : 'pending';
  const { latitude, longitude } = validateLatLng(payload.latitude, payload.longitude);

  const pgRecord = {
    owner_id: ownerId,
    name: String(payload.name).trim(),
    slug: `${baseSlug}-${uniqueSuffix}`,
    description: String(payload.description || '').trim(),
    gender_type: ['boys', 'girls', 'co-ed'].includes(payload.gender_type) ? payload.gender_type : 'co-ed',
    address: String(payload.address || '').trim(),
    city: String(payload.city || '').trim(),
    area: String(payload.area || '').trim(),
    latitude,
    longitude,
    contact_phone: String(payload.contact_phone || '').trim() || null,
    contact_email: String(payload.contact_email || '').trim() || null,
    website_url: safeUrl(payload.website_url) || null,
    social_links: sanitizeSocialLinks(payload.social_links),
    facilities: Array.isArray(payload.facilities) ? payload.facilities.map((f) => String(f).trim()).filter(Boolean) : [],
    listing_status: listingStatus,
    created_by_admin: isAdmin,
  };

  const photosInput = Array.isArray(payload.photos)
    ? payload.photos
        .map((p) => (typeof p === 'string' ? p.trim() : String(p?.url || '').trim()))
        .filter((url) => isValidImageUrl(url))
    : [];
  const roomsInput = Array.isArray(payload.rooms)
    ? payload.rooms.filter((r) => r && String(r.title || '').trim())
    : [];

  if (isSupabaseConfigured()) {
    const supabase = getClient(accessToken, { preferAdmin: true });
    const { data: createdPg, error } = await supabase
      .from('pg_listings')
      .insert([pgRecord])
      .select()
      .single();
    if (error) throw error;

    if (photosInput.length > 0) {
      await supabase.from('pg_photos').insert(
        photosInput.map((url, idx) => ({
          pg_id: createdPg.id,
          url,
          is_cover: idx === 0,
          sort_order: idx,
        }))
      );
    }

    if (roomsInput.length > 0) {
      await supabase.from('room_types').insert(
        roomsInput.map((r) => ({
          pg_id: createdPg.id,
          title: String(r.title).trim(),
          sharing_count: Math.min(10, Math.max(1, Math.round(Number(r.sharing_count) || 2))),
          is_ac: Boolean(r.is_ac),
          monthly_rent: Math.max(0, Math.round(Number(r.monthly_rent) || 0)),
          security_deposit: Math.max(0, Math.round(Number(r.security_deposit) || 0)),
          available_beds: Math.max(0, Math.round(Number(r.available_beds) || 0)),
          photo_url: isValidImageUrl(r.photo_url) ? String(r.photo_url).trim() : null,
        }))
      );
    }

    await supabase.from('listing_payments').insert([
      {
        pg_id: createdPg.id,
        owner_id: ownerId,
        amount: feeAmount,
        payment_method: 'upi_manual',
        utr_reference: payload.utr_reference ? String(payload.utr_reference).trim() : null,
        status: paymentStatus,
        verified_at: isAdmin ? new Date().toISOString() : null,
      },
    ]);

    return getPgByIdOrSlug(createdPg.id, { includeUnpublished: true, accessToken });
  }

  const state = readDemoStore();
  const id = `pg-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  const newPg = { id, ...pgRecord, created_at: now, updated_at: now };
  state.pg_listings.unshift(newPg);

  photosInput.forEach((url, idx) => {
    state.pg_photos.push({
      id: `ph-${crypto.randomUUID().slice(0, 8)}`,
      pg_id: id,
      url,
      is_cover: idx === 0,
      sort_order: idx,
    });
  });

  roomsInput.forEach((r) => {
    state.room_types.push({
      id: `rm-${crypto.randomUUID().slice(0, 8)}`,
      pg_id: id,
      title: String(r.title).trim(),
      sharing_count: Math.min(10, Math.max(1, Math.round(Number(r.sharing_count) || 2))),
      is_ac: Boolean(r.is_ac),
      monthly_rent: Math.max(0, Math.round(Number(r.monthly_rent) || 0)),
      security_deposit: Math.max(0, Math.round(Number(r.security_deposit) || 0)),
      available_beds: Math.max(0, Math.round(Number(r.available_beds) || 0)),
      photo_url: isValidImageUrl(r.photo_url) ? String(r.photo_url).trim() : null,
    });
  });

  state.listing_payments.unshift({
    id: `pay-${crypto.randomUUID().slice(0, 8)}`,
    pg_id: id,
    owner_id: ownerId,
    amount: feeAmount,
    payment_method: 'upi_manual',
    utr_reference: payload.utr_reference ? String(payload.utr_reference).trim() : null,
    status: paymentStatus,
    verified_at: isAdmin ? now : null,
    created_at: now,
  });

  writeDemoStore(state);
  return enrichPg(newPg, {
    photos: state.pg_photos,
    rooms: state.room_types,
    reviews: state.reviews,
    payments: state.listing_payments,
    users: state.users,
  });
}

export async function updatePgListing(id, payload, { accessToken = '' } = {}) {
  const allowedFields = [
    'name',
    'description',
    'gender_type',
    'address',
    'city',
    'area',
    'latitude',
    'longitude',
    'contact_phone',
    'contact_email',
    'website_url',
    'social_links',
    'facilities',
    'listing_status',
  ];

  const updates = {};
  for (const field of allowedFields) {
    if (payload[field] !== undefined) {
      if (field === 'latitude' || field === 'longitude') {
        const val = Number(payload[field]);
        if (Number.isFinite(val)) updates[field] = val;
      } else if (field === 'website_url') {
        updates[field] = safeUrl(payload[field]) || null;
      } else if (field === 'social_links') {
        updates[field] = sanitizeSocialLinks(payload[field]);
      } else {
        updates[field] = payload[field];
      }
    }
  }
  updates.updated_at = new Date().toISOString();

  if (isSupabaseConfigured()) {
    const supabase = getClient(accessToken, { preferAdmin: true });
    if (Object.keys(updates).length > 0) {
      const { error } = await supabase.from('pg_listings').update(updates).eq('id', id);
      if (error) throw error;
    }

    if (Array.isArray(payload.photos)) {
      await supabase.from('pg_photos').delete().eq('pg_id', id);
      const valid = payload.photos
        .map((p) => (typeof p === 'string' ? p.trim() : String(p?.url || '').trim()))
        .filter((url) => isValidImageUrl(url));
      if (valid.length > 0) {
        await supabase.from('pg_photos').insert(
          valid.map((url, idx) => ({
            pg_id: id,
            url,
            is_cover: idx === 0,
            sort_order: idx,
          }))
        );
      }
    }

    if (payload.utr_reference !== undefined) {
      await supabase
        .from('listing_payments')
        .update({
          utr_reference: String(payload.utr_reference).trim(),
          ...(payload.fee_amount ? { amount: Math.max(0, Math.round(Number(payload.fee_amount))) } : {}),
        })
        .eq('pg_id', id);
    }

    return getPgByIdOrSlug(id, { includeUnpublished: true, accessToken });
  }

  const state = readDemoStore();
  const idx = state.pg_listings.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  state.pg_listings[idx] = { ...state.pg_listings[idx], ...updates };

  if (Array.isArray(payload.photos)) {
    state.pg_photos = state.pg_photos.filter((p) => p.pg_id !== id);
    payload.photos
      .map((p) => (typeof p === 'string' ? p.trim() : String(p?.url || '').trim()))
      .filter((url) => isValidImageUrl(url))
      .forEach((url, sortIdx) => {
        state.pg_photos.push({
          id: `ph-${crypto.randomUUID().slice(0, 8)}`,
          pg_id: id,
          url,
          is_cover: sortIdx === 0,
          sort_order: sortIdx,
        });
      });
  }

  if (payload.utr_reference !== undefined) {
    const payIdx = state.listing_payments.findIndex((p) => p.pg_id === id);
    if (payIdx !== -1) {
      state.listing_payments[payIdx] = {
        ...state.listing_payments[payIdx],
        utr_reference: String(payload.utr_reference).trim(),
        ...(payload.fee_amount ? { amount: Math.max(0, Math.round(Number(payload.fee_amount))) } : {}),
      };
    }
  }

  writeDemoStore(state);
  return enrichPg(state.pg_listings[idx], {
    photos: state.pg_photos,
    rooms: state.room_types,
    reviews: state.reviews,
    payments: state.listing_payments,
    users: state.users,
  });
}

export async function deletePgListing(id, { accessToken = '' } = {}) {
  if (isSupabaseConfigured()) {
    const supabase = getClient(accessToken, { preferAdmin: true });
    const { error } = await supabase.from('pg_listings').delete().eq('id', id);
    if (error) throw error;
    return true;
  }

  const state = readDemoStore();
  state.pg_listings = state.pg_listings.filter((p) => p.id !== id);
  state.pg_photos = state.pg_photos.filter((p) => p.pg_id !== id);
  state.room_types = state.room_types.filter((r) => r.pg_id !== id);
  state.inquiries = state.inquiries.filter((i) => i.pg_id !== id);
  state.reviews = state.reviews.filter((r) => r.pg_id !== id);
  state.listing_payments = state.listing_payments.filter((p) => p.pg_id !== id);
  writeDemoStore(state);
  return true;
}

export async function upsertRoom(pgId, roomPayload, { accessToken = '' } = {}) {
  const clean = {
    pg_id: pgId,
    title: String(roomPayload.title || '').trim(),
    sharing_count: Math.min(10, Math.max(1, Math.round(Number(roomPayload.sharing_count) || 2))),
    is_ac: Boolean(roomPayload.is_ac),
    monthly_rent: Math.max(0, Math.round(Number(roomPayload.monthly_rent) || 0)),
    security_deposit: Math.max(0, Math.round(Number(roomPayload.security_deposit) || 0)),
    available_beds: Math.max(0, Math.round(Number(roomPayload.available_beds) || 0)),
    photo_url: isValidImageUrl(roomPayload.photo_url) ? String(roomPayload.photo_url).trim() : null,
  };

  if (isSupabaseConfigured()) {
    const supabase = getClient(accessToken, { preferAdmin: true });
    if (roomPayload.id) {
      const { data, error } = await supabase
        .from('room_types')
        .update(clean)
        .eq('id', roomPayload.id)
        .eq('pg_id', pgId)
        .select()
        .single();
      if (error) throw error;
      return data;
    }
    const { data, error } = await supabase.from('room_types').insert([clean]).select().single();
    if (error) throw error;
    return data;
  }

  const state = readDemoStore();
  if (roomPayload.id) {
    const idx = state.room_types.findIndex((r) => r.id === roomPayload.id && r.pg_id === pgId);
    if (idx !== -1) {
      state.room_types[idx] = { ...state.room_types[idx], ...clean };
      writeDemoStore(state);
      return state.room_types[idx];
    }
  }
  const newRoom = { id: `rm-${crypto.randomUUID().slice(0, 8)}`, ...clean };
  state.room_types.push(newRoom);
  writeDemoStore(state);
  return newRoom;
}

export async function deleteRoom(pgId, roomId, { accessToken = '' } = {}) {
  if (isSupabaseConfigured()) {
    const supabase = getClient(accessToken, { preferAdmin: true });
    const { error } = await supabase.from('room_types').delete().eq('id', roomId).eq('pg_id', pgId);
    if (error) throw error;
    return true;
  }
  const state = readDemoStore();
  state.room_types = state.room_types.filter((r) => !(r.id === roomId && r.pg_id === pgId));
  writeDemoStore(state);
  return true;
}

export async function createInquiry(payload) {
  const cleanPhone = String(payload.visitor_phone || '').trim();
  const cleanName = String(payload.visitor_name || '').trim();
  if (cleanName.length < 1 || cleanPhone.replace(/\D/g, '').length < 6) {
    const err = new Error('Please provide a valid name and phone number (at least 6 digits).');
    err.statusCode = 400;
    throw err;
  }

  const record = {
    pg_id: payload.pg_id,
    visitor_name: cleanName.slice(0, 120),
    visitor_phone: cleanPhone.slice(0, 30),
    visitor_email: payload.visitor_email ? String(payload.visitor_email).trim().slice(0, 160) : null,
    preferred_room: payload.preferred_room ? String(payload.preferred_room).trim().slice(0, 120) : null,
    move_in_date: payload.move_in_date || null,
    message: payload.message ? String(payload.message).trim().slice(0, 1000) : null,
    status: 'new',
  };

  if (isSupabaseConfigured()) {
    const supabase = getClient('', { preferAdmin: true });
    // Note: without service_role, anon role cannot SELECT back from inquiries (RLS protects PII).
    // So insert cleanly and return the submitted record!
    const { error } = await supabase.from('inquiries').insert([record]);
    if (error) throw error;
    return { ...record, created_at: new Date().toISOString() };
  }

  const state = readDemoStore();
  const pgExists = state.pg_listings.some((p) => p.id === payload.pg_id && p.listing_status === 'live');
  if (!pgExists) {
    const err = new Error('PG listing not found or not currently live.');
    err.statusCode = 404;
    throw err;
  }
  const inquiry = {
    id: `inq-${crypto.randomUUID().slice(0, 8)}`,
    ...record,
    created_at: new Date().toISOString(),
  };
  state.inquiries.unshift(inquiry);
  writeDemoStore(state);
  return inquiry;
}

export async function updateInquiryStatus(id, status, actor) {
  const valid = ['new', 'contacted', 'visit_scheduled', 'closed'];
  if (!valid.includes(status)) throw new Error('Invalid inquiry status');

  if (isSupabaseConfigured()) {
    const supabase = getClient(actor?.accessToken || '', { preferAdmin: true });
    const { data, error } = await supabase
      .from('inquiries')
      .update({ status })
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  const state = readDemoStore();
  const idx = state.inquiries.findIndex((i) => i.id === id);
  if (idx === -1) return null;

  const pg = state.pg_listings.find((p) => p.id === state.inquiries[idx].pg_id);
  if (actor && actor.role !== 'admin' && pg && pg.owner_id !== actor.id) {
    const err = new Error('Forbidden: you do not own this inquiry’s listing.');
    err.statusCode = 403;
    throw err;
  }

  state.inquiries[idx].status = status;
  writeDemoStore(state);
  return state.inquiries[idx];
}

export async function listReviews(pgId, { includeHidden = false, accessToken = '' } = {}) {
  if (isSupabaseConfigured()) {
    const supabase = getClient(accessToken);
    let query = supabase
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false });
    if (pgId) query = query.eq('pg_id', pgId);
    if (!includeHidden) query = query.eq('is_visible', true);
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  const state = readDemoStore();
  return state.reviews
    .filter((r) => (!pgId || r.pg_id === pgId) && (includeHidden || r.is_visible !== false))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export async function createReview(payload) {
  const cleanName = String(payload.user_name || '').trim();
  const rating = Math.round(Number(payload.rating));
  if (!cleanName || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    const err = new Error('Please provide your name and a rating between 1 and 5.');
    err.statusCode = 400;
    throw err;
  }

  const record = {
    pg_id: payload.pg_id,
    user_name: cleanName.slice(0, 100),
    rating,
    comment: String(payload.comment || '').trim().slice(0, 1000),
    is_visible: true,
  };

  if (isSupabaseConfigured()) {
    const supabase = getClient('', { preferAdmin: true });
    const { data, error } = await supabase.from('reviews').insert([record]).select().single();
    if (error) throw error;
    return data;
  }

  const state = readDemoStore();
  const pgExists = state.pg_listings.some((p) => p.id === payload.pg_id && p.listing_status === 'live');
  if (!pgExists) {
    const err = new Error('PG listing not found or not live.');
    err.statusCode = 404;
    throw err;
  }
  const review = {
    id: `rv-${crypto.randomUUID().slice(0, 8)}`,
    ...record,
    created_at: new Date().toISOString(),
  };
  state.reviews.unshift(review);
  writeDemoStore(state);
  return review;
}

export async function toggleReviewVisibility(id, isVisible, { accessToken = '' } = {}) {
  if (isSupabaseConfigured()) {
    const supabase = getClient(accessToken, { preferAdmin: true });
    const { data, error } = await supabase
      .from('reviews')
      .update({ is_visible: Boolean(isVisible) })
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  const state = readDemoStore();
  const idx = state.reviews.findIndex((r) => r.id === id);
  if (idx === -1) return null;
  state.reviews[idx].is_visible = Boolean(isVisible);
  writeDemoStore(state);
  return state.reviews[idx];
}

export async function approveOrRejectPg(
  id,
  { payment_status = 'verified', listing_status = 'live', utr_reference } = {},
  { accessToken = '' } = {}
) {
  const now = new Date().toISOString();
  const targetListingStatus =
    listing_status || (payment_status === 'rejected' ? 'rejected' : 'live');

  if (isSupabaseConfigured()) {
    const supabase = getClient(accessToken, { preferAdmin: true });
    const paymentUpdate = {
      status: payment_status,
      verified_at: payment_status === 'pending' ? null : now,
    };
    if (utr_reference !== undefined) {
      paymentUpdate.utr_reference = String(utr_reference).trim();
    }

    await supabase.from('listing_payments').update(paymentUpdate).eq('pg_id', id);

    const { data, error } = await supabase
      .from('pg_listings')
      .update({ listing_status: targetListingStatus, updated_at: now })
      .eq('id', id)
      .select()
      .maybeSingle();
    if (error) throw error;
    return data;
  }

  const state = readDemoStore();
  const pgIdx = state.pg_listings.findIndex((p) => p.id === id);
  if (pgIdx === -1) return null;

  state.pg_listings[pgIdx] = {
    ...state.pg_listings[pgIdx],
    listing_status: targetListingStatus,
    updated_at: now,
  };

  const payIdx = state.listing_payments.findIndex((p) => p.pg_id === id);
  if (payIdx !== -1) {
    state.listing_payments[payIdx] = {
      ...state.listing_payments[payIdx],
      status: payment_status,
      verified_at: payment_status === 'pending' ? null : now,
      ...(utr_reference !== undefined ? { utr_reference: String(utr_reference).trim() } : {}),
    };
  }

  writeDemoStore(state);
  return enrichPg(state.pg_listings[pgIdx], {
    photos: state.pg_photos,
    rooms: state.room_types,
    reviews: state.reviews,
    payments: state.listing_payments,
    users: state.users,
  });
}

export async function getOwnerDashboardData(ownerId, role = 'owner', { accessToken = '' } = {}) {
  if (isSupabaseConfigured()) {
    const supabase = getClient(accessToken, { preferAdmin: true });
    let pgQuery = supabase
      .from('pg_listings')
      .select(`*, pg_photos(*), room_types(*), reviews(*), listing_payments(*)`)
      .order('created_at', { ascending: false });
    if (role !== 'admin') pgQuery = pgQuery.eq('owner_id', ownerId);

    const { data: pgs, error } = await pgQuery;
    if (error) throw error;

    const enrichedPgs = (pgs || []).map((row) =>
      enrichPg(row, {
        photos: row.pg_photos || [],
        rooms: row.room_types || [],
        reviews: row.reviews || [],
        payments: row.listing_payments || [],
      })
    );
    const pgIds = enrichedPgs.map((p) => p.id);

    let inquiries = [];
    if (pgIds.length > 0) {
      const { data: inqData } = await supabase
        .from('inquiries')
        .select('*')
        .in('pg_id', pgIds)
        .order('created_at', { ascending: false });
      inquiries = (inqData || []).map((inq) => ({
        ...inq,
        pg_name: enrichedPgs.find((p) => p.id === inq.pg_id)?.name || 'PG Listing',
      }));
    }

    const reviews = enrichedPgs.flatMap((p) =>
      (p.reviews || []).map((r) => ({ ...r, pg_name: p.name }))
    );

    return { pgs: enrichedPgs, inquiries, reviews, mode: 'supabase' };
  }

  const state = readDemoStore();
  const ownerPgs = state.pg_listings
    .filter((p) => role === 'admin' || p.owner_id === ownerId)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((p) =>
      enrichPg(p, {
        photos: state.pg_photos,
        rooms: state.room_types,
        reviews: state.reviews,
        payments: state.listing_payments,
        users: state.users,
      })
    );

  const pgIds = new Set(ownerPgs.map((p) => p.id));
  const inquiries = state.inquiries
    .filter((i) => pgIds.has(i.pg_id))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((i) => ({ ...i, pg_name: ownerPgs.find((p) => p.id === i.pg_id)?.name || 'PG Listing' }));

  const reviews = state.reviews
    .filter((r) => pgIds.has(r.pg_id))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((r) => ({ ...r, pg_name: ownerPgs.find((p) => p.id === r.pg_id)?.name || 'PG Listing' }));

  return { pgs: ownerPgs, inquiries, reviews, mode: 'demo' };
}

export async function getAdminOverview({ accessToken = '' } = {}) {
  if (isSupabaseConfigured()) {
    const supabase = getClient(accessToken, { preferAdmin: true });
    const [{ data: pgs, error: pgErr }, { data: inquiries }, { data: reviews }, { data: payments }, { data: users }] =
      await Promise.all([
        supabase
          .from('pg_listings')
          .select(`*, pg_photos(*), room_types(*), reviews(*), listing_payments(*)`)
          .order('created_at', { ascending: false }),
        supabase.from('inquiries').select('*').order('created_at', { ascending: false }),
        supabase.from('reviews').select('*').order('created_at', { ascending: false }),
        supabase.from('listing_payments').select('*').order('created_at', { ascending: false }),
        supabase.from('users').select('id, name, email, phone, role, created_at').order('created_at', { ascending: false }),
      ]);

    if (pgErr) throw pgErr;

    const enrichedPgs = (pgs || []).map((row) =>
      enrichPg(row, {
        photos: row.pg_photos || [],
        rooms: row.room_types || [],
        reviews: row.reviews || [],
        payments: row.listing_payments || [],
        users: users || [],
      })
    );

    const revenue = (payments || [])
      .filter((p) => p.status === 'verified')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    return {
      mode: 'supabase',
      kpis: {
        liveCount: enrichedPgs.filter((p) => p.listing_status === 'live').length,
        pendingCount: enrichedPgs.filter((p) => p.listing_status === 'pending_approval').length,
        totalInquiries: (inquiries || []).length,
        verifiedRevenue: revenue,
        waivedCount: (payments || []).filter((p) => p.status === 'waived').length,
      },
      pgs: enrichedPgs,
      pendingPgs: enrichedPgs.filter((p) => p.listing_status === 'pending_approval'),
      inquiries: (inquiries || []).map((i) => ({
        ...i,
        pg_name: enrichedPgs.find((p) => p.id === i.pg_id)?.name || 'PG Listing',
      })),
      reviews: (reviews || []).map((r) => ({
        ...r,
        pg_name: enrichedPgs.find((p) => p.id === r.pg_id)?.name || 'PG Listing',
      })),
      payments: payments || [],
      users: users || [],
    };
  }

  const state = readDemoStore();
  const enrichedPgs = state.pg_listings
    .slice()
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((p) =>
      enrichPg(p, {
        photos: state.pg_photos,
        rooms: state.room_types,
        reviews: state.reviews,
        payments: state.listing_payments,
        users: state.users,
      })
    );

  const revenue = state.listing_payments
    .filter((p) => p.status === 'verified')
    .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  return {
    mode: 'demo',
    kpis: {
      liveCount: enrichedPgs.filter((p) => p.listing_status === 'live').length,
      pendingCount: enrichedPgs.filter((p) => p.listing_status === 'pending_approval').length,
      totalInquiries: state.inquiries.length,
      verifiedRevenue: revenue,
      waivedCount: state.listing_payments.filter((p) => p.status === 'waived').length,
    },
    pgs: enrichedPgs,
    pendingPgs: enrichedPgs.filter((p) => p.listing_status === 'pending_approval'),
    inquiries: state.inquiries.map((i) => ({
      ...i,
      pg_name: enrichedPgs.find((p) => p.id === i.pg_id)?.name || 'PG Listing',
    })),
    reviews: state.reviews
      .slice()
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
      .map((r) => ({
        ...r,
        pg_name: enrichedPgs.find((p) => p.id === r.pg_id)?.name || 'PG Listing',
      })),
    payments: state.listing_payments,
    users: state.users,
  };
}
