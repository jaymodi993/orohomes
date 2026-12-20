import { listPgs } from '@/lib/dataStore';
import { POPULAR_CITIES } from '@/lib/constants';

export const dynamic = 'force-dynamic';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

export default async function sitemap() {
  let pgs = [];
  try {
    pgs = await listPgs({});
  } catch {
    pgs = [];
  }

  const staticRoutes = [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${SITE_URL}/search`,
      lastModified: new Date(),
      changeFrequency: 'hourly',
      priority: 0.9,
    },
  ];

  const cityRoutes = POPULAR_CITIES.map((city) => ({
    url: `${SITE_URL}/search?city=${encodeURIComponent(city.name)}`,
    lastModified: new Date(),
    changeFrequency: 'daily',
    priority: 0.8,
  }));

  const pgRoutes = pgs.map((pg) => ({
    url: `${SITE_URL}/pg/${pg.slug}`,
    lastModified: pg.updated_at ? new Date(pg.updated_at) : new Date(),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  return [...staticRoutes, ...cityRoutes, ...pgRoutes];
}
