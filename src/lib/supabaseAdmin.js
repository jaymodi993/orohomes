import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export function isSupabaseConfigured() {
  return (
    Boolean(supabaseUrl) &&
    Boolean(supabaseAnonKey) &&
    !supabaseUrl.includes('your-project.supabase.co') &&
    !supabaseAnonKey.includes('your_anon_key')
  );
}

export function isSupabaseServerConfigured() {
  return (
    isSupabaseConfigured() &&
    Boolean(serviceRoleKey) &&
    !serviceRoleKey.includes('your_service_role_key')
  );
}

let cachedAnon = null;
let cachedAdmin = null;

/**
 * Public Supabase client (publishable/anon key). Strictly subject to Postgres RLS.
 */
export function getSupabasePublic() {
  if (!isSupabaseConfigured()) return null;
  if (!cachedAnon) {
    cachedAnon = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return cachedAnon;
}

/**
 * Privileged service-role client (optional; only when SUPABASE_SERVICE_ROLE_KEY is configured).
 */
export function getSupabaseAdmin() {
  if (!isSupabaseServerConfigured()) return null;
  if (!cachedAdmin) {
    cachedAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }
  return cachedAdmin;
}

/**
 * Creates a request-scoped Supabase client acting as the authenticated user (RLS enforced),
 * or falls back to service-role admin client if explicitly configured and requested.
 */
export function getSupabaseForToken(accessToken) {
  if (!isSupabaseConfigured()) return null;
  if (!accessToken) return getSupabasePublic();
  return createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
