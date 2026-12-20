import { NextResponse } from 'next/server';
import { createPgListing, getDataMode, listPgs } from '@/lib/dataStore';
import { getRequestUser, isOwnerOrAdmin } from '@/lib/auth';

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const filters = {
      q: searchParams.get('q') || '',
      city: searchParams.get('city') || '',
      area: searchParams.get('area') || '',
      gender: searchParams.get('gender') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      minPrice: searchParams.get('minPrice') || '',
      sharing: searchParams.get('sharing') || '',
      facilities: searchParams.get('facilities') || '',
      acOnly: searchParams.get('acOnly') || '',
      north: searchParams.get('north') || '',
      south: searchParams.get('south') || '',
      east: searchParams.get('east') || '',
      west: searchParams.get('west') || '',
      sort: searchParams.get('sort') || 'recommended',
    };

    const pgs = await listPgs(filters);
    return NextResponse.json(
      {
        success: true,
        mode: getDataMode(),
        count: pgs.length,
        pgs,
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
        },
      }
    );
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to fetch PGs' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const user = await getRequestUser(request);
    if (!isOwnerOrAdmin(user)) {
      return NextResponse.json(
        { error: 'Please sign in as a PG Owner or Admin to create a listing.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    if (!body?.name || !body?.address || !body?.city || !body?.area) {
      return NextResponse.json(
        { error: 'PG name, address, city, and area are required.' },
        { status: 400 }
      );
    }

    const pg = await createPgListing(body, user);
    return NextResponse.json({ success: true, pg }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || 'Failed to create PG' }, { status: 500 });
  }
}
