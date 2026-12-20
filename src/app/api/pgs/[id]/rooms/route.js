import { NextResponse } from 'next/server';
import { deleteRoom, getPgByIdOrSlug, upsertRoom } from '@/lib/dataStore';
import { getRequestUser, isOwnerOrAdmin } from '@/lib/auth';

async function authorize(request, id) {
  const user = await getRequestUser(request);
  if (!isOwnerOrAdmin(user)) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  const pg = await getPgByIdOrSlug(id, {
    includeUnpublished: true,
    accessToken: user.accessToken || '',
  });
  if (!pg) {
    return { error: NextResponse.json({ error: 'PG listing not found.' }, { status: 404 }) };
  }
  if (user.role !== 'admin' && pg.owner_id !== user.id) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) };
  }
  return { user, pg };
}

export async function POST(request, { params }) {
  try {
    const { id } = await params;
    const auth = await authorize(request, id);
    if (auth.error) return auth.error;

    const body = await request.json();
    if (!body?.title || !Number.isFinite(Number(body?.monthly_rent))) {
      return NextResponse.json({ error: 'Room title and monthly rent are required.' }, { status: 400 });
    }

    const room = await upsertRoom(id, body, { accessToken: auth.user.accessToken || '' });
    return NextResponse.json({ success: true, room }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to save room' }, { status: 500 });
  }
}

export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const auth = await authorize(request, id);
    if (auth.error) return auth.error;

    const body = await request.json();
    if (!body?.id) {
      return NextResponse.json({ error: 'Room ID is required for update.' }, { status: 400 });
    }

    const room = await upsertRoom(id, body, { accessToken: auth.user.accessToken || '' });
    return NextResponse.json({ success: true, room });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to update room' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const auth = await authorize(request, id);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const roomId = searchParams.get('roomId');
    if (!roomId) {
      return NextResponse.json({ error: 'roomId query param is required.' }, { status: 400 });
    }

    await deleteRoom(id, roomId, { accessToken: auth.user.accessToken || '' });
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to delete room' }, { status: 500 });
  }
}
