import { NextResponse } from 'next/server';
import crypto from 'crypto';
import {
  getSupabaseAdmin,
  getSupabaseForToken,
  isSupabaseConfigured,
} from '@/lib/supabaseAdmin';
import { getRequestUser, isOwnerOrAdmin } from '@/lib/auth';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']);

export async function POST(request) {
  try {
    const user = await getRequestUser(request);
    if (!isOwnerOrAdmin(user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'Image file is required.' }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has((file.type || '').toLowerCase())) {
      return NextResponse.json(
        { error: 'Only JPEG, PNG, WebP, and GIF images are allowed.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Image must be smaller than 5 MB.' }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (isSupabaseConfigured()) {
      const supabase = getSupabaseAdmin() || getSupabaseForToken(user.accessToken || '');
      const ext = (file.name?.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
      const filePath = `listings/${user.id}/${crypto.randomUUID()}.${ext || 'jpg'}`;

      const { error } = await supabase.storage.from('pg-media').upload(filePath, buffer, {
        contentType: file.type,
        upsert: true,
      });
      if (error) throw error;

      const { data: publicUrlData } = supabase.storage.from('pg-media').getPublicUrl(filePath);
      return NextResponse.json({ success: true, url: publicUrlData.publicUrl, storage: 'supabase' });
    }

    const base64 = buffer.toString('base64');
    const url = `data:${file.type};base64,${base64}`;
    return NextResponse.json({ success: true, url, storage: 'demo-inline' });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Upload failed' }, { status: 500 });
  }
}
