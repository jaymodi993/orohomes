import { NextResponse } from 'next/server';
import { getOwnerDashboardData } from '@/lib/dataStore';
import { getRequestUser, isOwnerOrAdmin } from '@/lib/auth';

export async function GET(request) {
  try {
    const user = await getRequestUser(request);
    if (!isOwnerOrAdmin(user)) {
      return NextResponse.json({ error: 'Owner or Admin sign-in required.' }, { status: 401 });
    }

    const data = await getOwnerDashboardData(user.id, user.role, {
      accessToken: user.accessToken || '',
    });
    return NextResponse.json({ success: true, ...data });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to load owner dashboard' }, { status: 500 });
  }
}
