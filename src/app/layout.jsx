import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { AuthProvider } from '@/components/AuthContext';
import { ToastProvider } from '@/components/ToastProvider';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'OroHomes — Verified PGs in Ahmedabad | Map-First Room Prices & Zero Brokerage',
    template: '%s | OroHomes Ahmedabad',
  },
  description:
    'Discover verified Boys, Girls, and Co-ed PGs across Ahmedabad — Navrangpura, Vastrapur, Prahlad Nagar, Bodakdev, Satellite, SG Highway, Bopal & Gota. Compare room-wise rents on an interactive map and inquire directly with zero brokerage.',
  keywords: [
    'PG in Ahmedabad',
    'verified PG Ahmedabad',
    'PG in Navrangpura',
    'PG in Vastrapur',
    'PG in Prahlad Nagar',
    'PG in Bodakdev',
    'PG near IIM Ahmedabad',
    'PG near HL College',
    'PG on SG Highway Ahmedabad',
    'girls PG Ahmedabad',
    'boys PG Ahmedabad',
    'OroHomes',
  ],
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: 'OroHomes',
    title: 'OroHomes — Verified PGs in Ahmedabad on Interactive Map',
    description:
      'Compare verified Boys, Girls & Co-ed PGs across Ahmedabad with room-wise pricing, photos, deposits, and zero brokerage.',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'OroHomes — Map-First PG Discovery',
    description:
      'Find verified Boys, Girls, and Co-ed PGs by locality, map pin, and real room price.',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export const viewport = {
  themeColor: '#0f2942',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  const structuredData = [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'OroHomes',
      url: SITE_URL,
      description:
        'Map-first verified Paying Guest (PG) discovery and direct owner inquiry platform in India.',
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: '+91-98450-00001',
        contactType: 'customer support',
        areaServed: {
          '@type': 'City',
          name: 'Ahmedabad',
          addressRegion: 'Gujarat',
          addressCountry: 'IN',
        },
        availableLanguage: ['English', 'Hindi'],
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'OroHomes',
      url: SITE_URL,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SITE_URL}/search?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ];

  return (
    <html lang="en" className={plusJakarta.variable}>
      <body className="min-h-screen flex flex-col bg-white text-[#0f2942] antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
        <ToastProvider>
          <AuthProvider>
            <Navbar />
            <main className="flex-1 flex flex-col">{children}</main>
            <Footer />
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
