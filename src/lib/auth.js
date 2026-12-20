import { getSupabaseAdmin, isSupabaseServerConfigured } from './supabaseAdmin';

export async function getRequestUser(request) {
  const authHeader = request.headers.get('authorization') || '';

  if (isSupabaseServerConfigured()) {
    if (!authHeader.startsWith('Bearer ')) return null;
    const token = authHeader.slice(7).trim();
    if (!token) return null;

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) return null;

    const { data: profile } = await supabase
      .from('users')
      .select('id, name, email, phone, role')
      .eq('id', data.user.id)
      .maybeSingle();

    return profile || {
      id: data.user.id,
      email: data.user.email,
      name: data.user.email?.split('@')[0] || 'User',
      role: 'user',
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
