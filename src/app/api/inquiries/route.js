import { NextResponse } from 'next/server';
import { createInquiry, getOwnerDashboardData } from '@/lib/dataStore';
import { getRequestUser, isOwnerOrAdmin } from '@/lib/auth';
import { checkRateLimit, getClientIp, hashIdentifier } from '@/lib/security';

export async function GET(request) {
  try {
    const user = await getRequestUser(request);
    if (!isOwnerOrAdmin(user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const data = await getOwnerDashboardData(user.id, user.role, {
      accessToken: user.accessToken || '',
    });
    return NextResponse.json({ success: true, inquiries: data.inquiries });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to load inquiries' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const ipKey = `inq:${hashIdentifier(getClientIp(request))}`;
    const limit = checkRateLimit(ipKey, { maxRequests: 10, windowMs: 10 * 60 * 1000 });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Too many inquiries submitted. Please try again in ${limit.retryAfterSec}s.` },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const { pg_id, visitor_name, visitor_phone, visitor_email, preferred_room, move_in_date, message } = body || {};

    if (!pg_id || !visitor_name || !visitor_phone) {
      return NextResponse.json(
        { error: 'PG ID, name, and phone number are required.' },
        { status: 400 }
      );
    }

    const inquiry = await createInquiry({
      pg_id,
      visitor_name,
      visitor_phone,
      visitor_email,
      preferred_room,
      move_in_date,
      message,
    });

    return NextResponse.json({ success: true, inquiry }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to submit inquiry' },
      { status: err.statusCode || 500 }
    );
  }
}
