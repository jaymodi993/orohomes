import { NextResponse } from 'next/server';
import { getPgByIdOrSlug, updatePgListing, deletePgListing } from '@/lib/dataStore';
import { getRequestUser, isOwnerOrAdmin } from '@/lib/auth';

export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const user = await getRequestUser(request);
    const pg = await getPgByIdOrSlug(id, {
      includeUnpublished: isOwnerOrAdmin(user),
      accessToken: user?.accessToken || '',
    });
    if (!pg) {
      return NextResponse.json({ error: 'PG listing not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, pg });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to fetch PG' }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  try {
    const user = await getRequestUser(request);
    if (!isOwnerOrAdmin(user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const existing = await getPgByIdOrSlug(id, {
      includeUnpublished: true,
      accessToken: user.accessToken || '',
    });
    if (!existing) {
      return NextResponse.json({ error: 'PG listing not found.' }, { status: 404 });
    }

    if (user.role !== 'admin' && existing.owner_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden: you do not own this listing.' }, { status: 403 });
    }

    const body = await request.json();
    if (user.role !== 'admin' && body.listing_status === 'live') {
      delete body.listing_status;
    }

    const pg = await updatePgListing(id, body, { accessToken: user.accessToken || '' });
    return NextResponse.json({ success: true, pg });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to update PG' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const user = await getRequestUser(request);
    if (!isOwnerOrAdmin(user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const existing = await getPgByIdOrSlug(id, {
      includeUnpublished: true,
      accessToken: user.accessToken || '',
    });
    if (!existing) {
      return NextResponse.json({ error: 'PG listing not found.' }, { status: 404 });
    }

    if (user.role !== 'admin' && existing.owner_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden: you do not own this listing.' }, { status: 403 });
    }

    await deletePgListing(id, { accessToken: user.accessToken || '' });
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to delete PG' }, { status: 500 });
  }
}
