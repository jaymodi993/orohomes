import { notFound } from 'next/navigation';
import { getPgByIdOrSlug } from '@/lib/dataStore';
import { formatINR, getGenderLabel } from '@/lib/format';
import PgDetailClient from '@/components/PgDetailClient';

export const dynamic = 'force-dynamic';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const pg = await getPgByIdOrSlug(slug);
  if (!pg) {
    return {
      title: 'PG Not Found',
      robots: { index: false, follow: false },
    };
  }

  const title = `${pg.name} in ${pg.area}, ${pg.city} — From ${formatINR(pg.starting_rent)}/mo`;
  const description =
    pg.description ||
    `Explore verified ${getGenderLabel(pg.gender_type)} rooms, monthly rent chart, security deposits, photos, and tenant reviews at ${pg.name}, ${pg.area}, ${pg.city}.`;
  const url = `${SITE_URL}/pg/${pg.slug}`;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      url,
      title,
      description,
      images: pg.cover_photo ? [{ url: pg.cover_photo, alt: pg.name }] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: pg.cover_photo ? [pg.cover_photo] : [],
    },
  };
}

export default async function PgDetailPage({ params }) {
  const { slug } = await params;
  const pg = await getPgByIdOrSlug(slug);
  if (!pg) notFound();

  const rents = (pg.room_types || []).map((r) => Number(r.monthly_rent)).filter((n) => n > 0);
  const minRent = rents.length ? Math.min(...rents) : pg.starting_rent || 0;
  const maxRent = rents.length ? Math.max(...rents) : minRent;
  const pageUrl = `${SITE_URL}/pg/${pg.slug}`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'LodgingBusiness',
      name: pg.name,
      description: pg.description,
      url: pageUrl,
      image: (pg.pg_photos || []).map((p) => p.url),
      telephone: pg.contact_phone || undefined,
      priceRange: minRent > 0 ? `₹${minRent} - ₹${maxRent}/month` : undefined,
      address: {
        '@type': 'PostalAddress',
        streetAddress: pg.address,
        addressLocality: pg.area,
        addressRegion: pg.city,
        addressCountry: 'IN',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: pg.latitude,
        longitude: pg.longitude,
      },
      amenityFeature: (pg.facilities || []).map((fac) => ({
        '@type': 'LocationFeatureSpecification',
        name: fac,
        value: true,
      })),
      ...(pg.review_count > 0
        ? {
            aggregateRating: {
              '@type': 'AggregateRating',
              ratingValue: pg.avg_rating,
              reviewCount: pg.review_count,
              bestRating: 5,
              worstRating: 1,
            },
          }
        : {}),
      ...(pg.room_types?.length
        ? {
            makesOffer: pg.room_types.map((room) => ({
              '@type': 'Offer',
              name: room.title,
              price: room.monthly_rent,
              priceCurrency: 'INR',
              availability:
                Number(room.available_beds) > 0
                  ? 'https://schema.org/InStock'
                  : 'https://schema.org/OutOfStock',
            })),
          }
        : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
        {
          '@type': 'ListItem',
          position: 2,
          name: `PGs in ${pg.area}, Ahmedabad`,
          item: `${SITE_URL}/search?area=${encodeURIComponent(pg.area)}`,
        },
        { '@type': 'ListItem', position: 3, name: pg.name, item: pageUrl },
      ],
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PgDetailClient pg={pg} />
    </>
  );
}
