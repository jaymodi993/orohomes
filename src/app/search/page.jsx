import { Suspense } from 'react';
import { listPgs } from '@/lib/dataStore';
import SearchClient from '@/components/SearchClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Search Verified PGs on Interactive Map',
  description:
    'Filter verified Boys, Girls, and Co-ed PGs by locality, budget, sharing type, AC/Non-AC, and amenities on an Airbnb-style split-screen map.',
  alternates: { canonical: '/search' },
  openGraph: {
    title: 'Search Verified PGs on Interactive Map | OroHomes',
    description:
      'Compare monthly rents on an interactive map and inquire directly with PG owners — zero brokerage.',
  },
};

export default async function SearchPage({ searchParams }) {
  const sp = await searchParams;
  const initialPgs = await listPgs({
    q: sp?.q || '',
    city: sp?.city || '',
    gender: sp?.gender || '',
    maxPrice: sp?.maxPrice || '',
    sharing: sp?.sharing || '',
    facilities: sp?.facilities || '',
    acOnly: sp?.acOnly || '',
    sort: sp?.sort || 'recommended',
  });

  return (
    <Suspense
      fallback={
        <div className="h-[calc(100vh-64px)] flex items-center justify-center text-sm text-slate-500">
          Loading map &amp; listings…
        </div>
      }
    >
      <SearchClient initialPgs={initialPgs} />
    </Suspense>
  );
}
