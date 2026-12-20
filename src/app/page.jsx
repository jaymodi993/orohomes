import Link from 'next/link';
import {
  Map,
  ShieldCheck,
  BedDouble,
  MessageSquare,
  ArrowRight,
  Building2,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import { listPgs } from '@/lib/dataStore';
import { POPULAR_CITIES } from '@/lib/constants';
import HomeSearchBar from '@/components/HomeSearchBar';
import PgCard from '@/components/PgCard';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const pgs = await listPgs({});
  const featuredPgs = pgs.slice(0, 6);

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0f2942] via-[#123656] to-[#0f766e] text-white">
        {/* Decorative subtle grid */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.6) 1px, transparent 0)',
            backgroundSize: '28px 28px',
          }}
        />
        <div className="relative max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 lg:pt-24 lg:pb-28 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-xs font-semibold text-teal-200 mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            Ahmedabad’s Map-First PG Discovery · Zero Brokerage · Direct Owner Contact
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.1] max-w-4xl mx-auto">
            Find your next PG in <span className="text-teal-300">Ahmedabad</span> by map &amp; real room price
          </h1>

          <p className="mt-5 text-base sm:text-lg text-slate-200 max-w-2xl mx-auto leading-relaxed">
            Explore verified Boys, Girls, and Co-ed PGs across Navrangpura, Vastrapur, Prahlad Nagar,
            Bodakdev, Satellite &amp; SG Highway on an interactive map. Inspect room-wise photos,
            deposits, and reviews — zero brokerage.
          </p>

          {/* Search Bar */}
          <div className="mt-10">
            <HomeSearchBar />
          </div>

          {/* Quick Locality Pills */}
          <div className="flex flex-wrap items-center justify-center gap-2 mt-6 text-xs">
            <span className="text-slate-300 font-medium mr-1">Popular areas:</span>
            {['Navrangpura', 'Vastrapur', 'Prahlad Nagar', 'Bodakdev', 'Satellite', 'SG Highway', 'Bopal', 'Gota'].map(
              (hub) => (
                <Link
                  key={hub}
                  href={`/search?area=${encodeURIComponent(hub)}`}
                  className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white font-medium transition"
                >
                  {hub}
                </Link>
              )
            )}
          </div>
        </div>
      </section>

      {/* Popular Ahmedabad Localities */}
      <section className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f2942] tracking-tight">
              Explore Top Ahmedabad Localities
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Jump straight into the split-screen map for student &amp; corporate hubs across Ahmedabad.
            </p>
          </div>
          <Link
            href="/search"
            className="hidden sm:inline-flex items-center gap-1.5 text-sm font-bold text-[#0d9488] hover:text-[#0f766e]"
          >
            View full map <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {POPULAR_CITIES.map((area) => (
            <Link
              key={area.name}
              href={`/search?area=${encodeURIComponent(area.name)}`}
              className="group relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-200 shadow-sm hover:shadow-xl transition"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={area.image}
                alt={`PGs in ${area.name}, Ahmedabad`}
                loading="lazy"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0f2942]/90 via-[#0f2942]/25 to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <h3 className="text-xl font-extrabold">{area.name}</h3>
                <p className="text-xs text-slate-200 mt-0.5 line-clamp-1">{area.subtitle}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Verified PGs */}
      <section className="bg-slate-50/80 border-y border-slate-200/70 py-14">
        <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-7">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">
                Handpicked &amp; Verified
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f2942] tracking-tight mt-0.5">
                Featured PGs Near You
              </h2>
            </div>
            <Link
              href="/search"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-slate-200 hover:border-[#0d9488] text-sm font-bold text-[#0f2942] hover:text-[#0d9488] transition"
            >
              Open Map Search <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredPgs.map((pg) => (
              <PgCard key={pg.id} pg={pg} />
            ))}
          </div>
        </div>
      </section>

      {/* Why OroHomes / How It Works */}
      <section className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0f2942] tracking-tight">
            Built for transparent PG hunting
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            No blurry photos, no surprise rent markups, and no broker calls.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            {
              icon: Map,
              title: 'Interactive Rent Pins',
              desc: 'Pan and zoom like Airbnb to compare exact monthly starting rents street by street.',
            },
            {
              icon: BedDouble,
              title: 'Room-Wise Price Chart',
              desc: 'Inspect real photos, sharing count, AC/Non-AC, security deposit, and open beds for every room.',
            },
            {
              icon: ShieldCheck,
              title: 'Admin-Verified Listings',
              desc: 'Every PG goes through manual verification before going live on the public map.',
            },
            {
              icon: MessageSquare,
              title: 'Direct Owner Inquiries',
              desc: 'Send visit requests straight into the PG owner’s dashboard — or call & WhatsApp directly.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 hover:shadow-md transition"
              >
                <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#0d9488] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-base text-[#0f2942]">{item.title}</h3>
                <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Owner CTA */}
      <section className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="rounded-3xl bg-gradient-to-r from-[#0f2942] to-[#0f766e] p-8 sm:p-12 text-white grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-8 items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold text-teal-200 mb-4">
              <Building2 className="w-3.5 h-3.5" />
              For PG &amp; Co-Living Owners
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              List your PG for a flat ₹500–₹1,000 fee — keep 100% of your leads
            </h2>
            <p className="text-slate-200 text-sm sm:text-base mt-3 max-w-xl">
              Upload room-wise photos, pin your exact entrance on the map, pay via direct
              UPI/QR with zero gateway commissions, and manage tenant inquiries effortlessly.
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <Link
                href="/owner/dashboard"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#0f2942] hover:bg-teal-50 text-sm font-bold shadow-lg transition"
              >
                List Your PG Now <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/search"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-white/30 hover:bg-white/10 text-white text-sm font-bold transition"
              >
                Browse Live Listings
              </Link>
            </div>
          </div>

          <div className="bg-white/10 backdrop-blur-sm border border-white/20 rounded-2xl p-6 space-y-3 text-sm">
            {[
              'Interactive map pin & locality visibility',
              'Dedicated room-wise rent chart with photos',
              'Instant inquiry dashboard (new → closed)',
              'Manual UPI / QR verification (no hidden cuts)',
              'Verified badge & tenant reviews section',
            ].map((point) => (
              <div key={point} className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-teal-300 shrink-0 mt-0.5" />
                <span className="text-slate-100">{point}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
