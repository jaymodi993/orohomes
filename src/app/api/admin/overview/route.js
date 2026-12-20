import { NextResponse } from 'next/server';
import { getAdminOverview } from '@/lib/dataStore';
import { getRequestUser, isAdminUser } from '@/lib/auth';

export async function GET(request) {
  try {
    const user = await getRequestUser(request);
    if (!isAdminUser(user)) {
      return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
    }

    const data = await getAdminOverview({ accessToken: user.accessToken || '' });
    return NextResponse.json({ success: true, ...data });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to load admin overview' }, { status: 500 });
  }
}
