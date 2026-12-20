'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  MapPin,
  Star,
  ShieldCheck,
  Share2,
  ArrowLeft,
  Phone,
  Mail,
  Globe,
  ExternalLink,
  CheckCircle2,
} from 'lucide-react';
import { getGenderBadgeClass, getGenderLabel, safeUrl } from '@/lib/format';
import PhotoGallery from './PhotoGallery';
import RoomPriceChart from './RoomPriceChart';
import InquiryForm from './InquiryForm';
import ReviewSection from './ReviewSection';
import MapView from './MapView';
import { useToast } from './ToastProvider';

export default function PgDetailClient({ pg }) {
  const { toast } = useToast();
  const [selectedRoom, setSelectedRoom] = useState(pg?.room_types?.[0]?.title || '');

  const handleSelectRoom = (title) => {
    setSelectedRoom(title);
    const el = document.getElementById('inquiry-card');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: pg.name, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast('Listing link copied to clipboard!', 'success');
      }
    } catch {
      // user cancelled share dialog
    }
  };

  const socialLinks = pg.social_links || {};
  const addressParts = [pg.address];
  if (pg.area && !String(pg.address || '').toLowerCase().includes(pg.area.toLowerCase())) {
    addressParts.push(pg.area);
  }
  if (pg.city && !String(pg.address || '').toLowerCase().includes(pg.city.toLowerCase())) {
    addressParts.push(pg.city);
  }
  const fullAddress = addressParts.filter(Boolean).join(', ');

  return (
    <div className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Top breadcrumb + share */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/search"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-[#0d9488] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Map Search
        </Link>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-slate-200 hover:border-[#0d9488] text-xs font-bold text-[#0f2942] cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
          Share Listing
        </button>
      </div>

      {/* Title Block */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold border ${getGenderBadgeClass(
              pg.gender_type
            )}`}
          >
            {getGenderLabel(pg.gender_type)}
          </span>
          {pg.listing_status === 'live' && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-[#0f2942] text-white">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-300" />
              OroHomes Verified
            </span>
          )}
        </div>

        <h1 className="text-2xl sm:text-4xl font-extrabold text-[#0f2942] tracking-tight">
          {pg.name}
        </h1>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#0d9488]" />
            {fullAddress}
          </span>
          {pg.review_count > 0 && (
            <span className="inline-flex items-center gap-1 font-semibold text-[#0f2942]">
              <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              {pg.avg_rating.toFixed(1)} ({pg.review_count} review{pg.review_count === 1 ? '' : 's'})
            </span>
          )}
        </div>
      </div>

      {/* Photo Gallery */}
      <PhotoGallery photos={pg.pg_photos} title={pg.name} />

      {/* Main Content + Sticky Inquiry Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.55fr_1fr] gap-8 lg:gap-10 items-start">
        <div className="space-y-10 min-w-0">
          {/* About */}
          <section className="space-y-3">
            <h2 className="text-xl font-extrabold text-[#0f2942]">About this PG</h2>
            <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed whitespace-pre-line">
              {pg.description ||
                'Well-maintained paying guest accommodation with transparent pricing and direct owner management.'}
            </p>
          </section>

          {/* Room-Wise Price Chart */}
          <section className="space-y-4">
            <div>
              <h2 className="text-xl font-extrabold text-[#0f2942]">
                Room-Wise Price Chart &amp; Availability
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Inspect real room photos, deposit amounts, and click any plan to pre-fill your inquiry.
              </p>
            </div>
            <RoomPriceChart
              rooms={pg.room_types}
              selectedRoomTitle={selectedRoom}
              onSelectRoom={handleSelectRoom}
            />
          </section>

          {/* Facilities Grid */}
          <section className="space-y-4">
            <h2 className="text-xl font-extrabold text-[#0f2942]">Facilities &amp; Amenities</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {(pg.facilities || []).map((fac) => (
                <div
                  key={fac}
                  className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3 text-sm font-medium text-[#0f2942]"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#0d9488] shrink-0" />
                  <span>{fac}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Location Map */}
          <section className="space-y-3">
            <h2 className="text-xl font-extrabold text-[#0f2942]">Exact Location</h2>
            <p className="text-sm text-slate-600">{fullAddress}</p>
            <div className="h-[320px] w-full rounded-2xl overflow-hidden border border-slate-200">
              <MapView
                pgs={[pg]}
                center={[pg.latitude, pg.longitude]}
                zoom={15}
                autoFit={false}
                singleMarker={true}
              />
            </div>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${pg.latitude},${pg.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0d9488] hover:underline"
            >
              Open directions in Google Maps <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </section>

          {/* Contact & Social Links */}
          {(pg.contact_phone || pg.contact_email || pg.website_url || socialLinks.instagram || socialLinks.facebook) && (
            <section className="space-y-3">
              <h2 className="text-xl font-extrabold text-[#0f2942]">Contact &amp; Official Links</h2>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                {pg.contact_phone && (
                  <a
                    href={`tel:${pg.contact_phone}`}
                    className="flex items-center gap-2.5 text-[#0f2942] hover:text-[#0d9488] font-medium"
                  >
                    <Phone className="w-4 h-4 text-[#0d9488]" />
                    {pg.contact_phone}
                  </a>
                )}
                {pg.contact_email && (
                  <a
                    href={`mailto:${pg.contact_email}`}
                    className="flex items-center gap-2.5 text-[#0f2942] hover:text-[#0d9488] font-medium truncate"
                  >
                    <Mail className="w-4 h-4 text-[#0d9488] shrink-0" />
                    <span className="truncate">{pg.contact_email}</span>
                  </a>
                )}
                {pg.website_url && (
                  <a
                    href={safeUrl(pg.website_url)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 text-[#0f2942] hover:text-[#0d9488] font-medium"
                  >
                    <Globe className="w-4 h-4 text-[#0d9488]" />
                    Visit Owner Website
                  </a>
                )}
                {socialLinks.instagram && (
                  <a
                    href={safeUrl(socialLinks.instagram)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 text-[#0f2942] hover:text-[#0d9488] font-medium"
                  >
                    <ExternalLink className="w-4 h-4 text-[#0d9488]" />
                    Instagram Page
                  </a>
                )}
                {socialLinks.facebook && (
                  <a
                    href={safeUrl(socialLinks.facebook)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 text-[#0f2942] hover:text-[#0d9488] font-medium"
                  >
                    <ExternalLink className="w-4 h-4 text-[#0d9488]" />
                    Facebook Page
                  </a>
                )}
              </div>
            </section>
          )}

          {/* Reviews */}
          <div className="pt-4 border-t border-slate-200">
            <ReviewSection pgId={pg.id} initialReviews={pg.reviews || []} />
          </div>
        </div>

        {/* Sticky Inquiry Card */}
        <aside id="inquiry-card" className="lg:sticky lg:top-24">
          <InquiryForm pg={pg} selectedRoomTitle={selectedRoom} />
        </aside>
      </div>
    </div>
  );
}
