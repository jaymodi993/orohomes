import { NextResponse } from 'next/server';
import { updateInquiryStatus } from '@/lib/dataStore';
import { getRequestUser, isOwnerOrAdmin } from '@/lib/auth';

export async function PATCH(request, { params }) {
  try {
    const user = await getRequestUser(request);
    if (!isOwnerOrAdmin(user)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { status } = body || {};

    if (!['new', 'contacted', 'visit_scheduled', 'closed'].includes(status)) {
      return NextResponse.json({ error: 'Invalid inquiry status.' }, { status: 400 });
    }

    const inquiry = await updateInquiryStatus(id, status, user);
    if (!inquiry) {
      return NextResponse.json({ error: 'Inquiry not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, inquiry });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || 'Failed to update inquiry' },
      { status: err.statusCode || 500 }
    );
  }
}
