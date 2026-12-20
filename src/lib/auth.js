import { getSupabaseAdmin, getSupabaseForToken, getSupabasePublic, isSupabaseConfigured } from './supabaseAdmin';

export function getBearerToken(request) {
  const authHeader = request.headers.get('authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return '';
  return authHeader.slice(7).trim();
}

export async function getRequestUser(request) {
  if (isSupabaseConfigured()) {
    const token = getBearerToken(request);
    if (!token) return null;

    const verifier = getSupabaseAdmin() || getSupabasePublic();
    const { data, error } = await verifier.auth.getUser(token);
    if (error || !data?.user) return null;

    const scoped = getSupabaseAdmin() || getSupabaseForToken(token);
    const { data: profile } = await scoped
      .from('users')
      .select('id, name, email, phone, role')
      .eq('id', data.user.id)
      .maybeSingle();

    return {
      ...(profile || {
        id: data.user.id,
        email: data.user.email,
        name: data.user.email?.split('@')[0] || 'User',
        role: 'user',
      }),
      accessToken: token,
    };
  }

  // Local demo fallback mode only (when Supabase env vars are not set)
  const demoHeader = request.headers.get('x-orohomes-demo-user');
  if (demoHeader) {
    try {
      const parsed = JSON.parse(demoHeader);
      if (parsed && parsed.id && parsed.role) return parsed;
    } catch {
      return null;
    }
  }
  return null;
}

export function isOwnerOrAdmin(user) {
  return Boolean(user && (user.role === 'owner' || user.role === 'admin'));
}

export function isAdminUser(user) {
  return Boolean(user && user.role === 'admin');
}
