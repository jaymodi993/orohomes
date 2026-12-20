import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export function isSupabaseServerConfigured() {
  return (
    Boolean(supabaseUrl) &&
    Boolean(serviceRoleKey) &&
    !supabaseUrl.includes('your-project.supabase.co') &&
    !serviceRoleKey.includes('your_service_role_key')
  );
}

let cachedAdmin = null;

export function getSupabaseAdmin() {
  if (!isSupabaseServerConfigured()) return null;
  if (!cachedAdmin) {
    cachedAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
  }
  return cachedAdmin;
}
