import { NextResponse } from 'next/server';
import { approveOrRejectPg } from '@/lib/dataStore';
import { getRequestUser, isAdminUser } from '@/lib/auth';

export async function PATCH(request, { params }) {
  try {
    const user = await getRequestUser(request);
    if (!isAdminUser(user)) {
      return NextResponse.json(
        { error: 'Admin access required to verify payments and approve listings.' },
        { status: 403 }
      );
    }

    const { id } = await params;
    const body = await request.json();
    const {
      payment_status = 'verified',
      listing_status,
      utr_reference,
    } = body || {};

    if (!['verified', 'waived', 'rejected', 'pending'].includes(payment_status)) {
      return NextResponse.json({ error: 'Invalid payment status.' }, { status: 400 });
    }

    const pg = await approveOrRejectPg(
      id,
      {
        payment_status,
        listing_status:
          listing_status || (payment_status === 'rejected' ? 'rejected' : 'live'),
        utr_reference,
      },
      { accessToken: user.accessToken || '' }
    );

    if (!pg) {
      return NextResponse.json({ error: 'PG listing not found.' }, { status: 404 });
    }

    return NextResponse.json({ success: true, pg });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to process approval' }, { status: 500 });
  }
}
