import { NextResponse } from 'next/server';
import { createReview, listReviews, toggleReviewVisibility } from '@/lib/dataStore';
import { getRequestUser, isAdminUser } from '@/lib/auth';
import { checkRateLimit, getClientIp, hashIdentifier } from '@/lib/security';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const pgId = searchParams.get('pg_id') || '';
    const user = await getRequestUser(request);
    const includeHidden = searchParams.get('all') === 'true' && isAdminUser(user);

    const reviews = await listReviews(pgId, {
      includeHidden,
      accessToken: user?.accessToken || '',
    });
    return NextResponse.json({ success: true, reviews });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to fetch reviews' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const ipKey = `rev:${hashIdentifier(getClientIp(request))}`;
    const limit = checkRateLimit(ipKey, { maxRequests: 5, windowMs: 10 * 60 * 1000 });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: `Too many reviews submitted. Please try again in ${limit.retryAfterSec}s.` },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSec) } }
      );
    }

    const body = await request.json();
    const { pg_id, user_name, rating, comment } = body || {};

    if (!pg_id || !user_name || !rating) {
      return NextResponse.json(
        { error: 'PG ID, your name, and rating are required.' },
        { status: 400 }
      );
    }

    const review = await createReview({ pg_id, user_name, rating, comment });
    return NextResponse.json({ success: true, review }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to submit review' },
      { status: err.statusCode || 500 }
    );
  }
}

export async function PATCH(request) {
  try {
    const user = await getRequestUser(request);
    if (!isAdminUser(user)) {
      return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
    }

    const body = await request.json();
    const { id, is_visible } = body || {};
    if (!id) {
      return NextResponse.json({ error: 'Review ID is required.' }, { status: 400 });
    }

    const review = await toggleReviewVisibility(id, is_visible, {
      accessToken: user.accessToken || '',
    });
    if (!review) {
      return NextResponse.json({ error: 'Review not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, review });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to moderate review' }, { status: 500 });
  }
}
