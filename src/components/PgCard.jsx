'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Star, MapPin, ShieldCheck, ChevronLeft, ChevronRight, BedDouble } from 'lucide-react';
import { FALLBACK_PG_IMAGE } from '@/lib/constants';
import { formatINR, getGenderBadgeClass, getGenderLabel } from '@/lib/format';

export default function PgCard({ pg, isActive = false, onHover, onLeave }) {
  const photos =
    pg?.pg_photos?.length > 0
      ? pg.pg_photos.map((p) => p.url)
      : [pg?.cover_photo || FALLBACK_PG_IMAGE];
  const [photoIdx, setPhotoIdx] = useState(0);

  const prevPhoto = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setPhotoIdx((i) => (i - 1 + photos.length) % photos.length);
  };

  const nextPhoto = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setPhotoIdx((i) => (i + 1) % photos.length);
  };

  const roomCount = pg?.room_types?.length || 0;
  const availableBeds = (pg?.room_types || []).reduce(
    (sum, r) => sum + (Number(r.available_beds) || 0),
    0
  );

  return (
    <Link
      href={`/pg/${pg.slug}`}
      onMouseEnter={() => onHover?.(pg.id)}
      onMouseLeave={() => onLeave?.()}
      className={`group block rounded-2xl bg-white border transition-all duration-200 overflow-hidden ${
        isActive
          ? 'border-[#0d9488] ring-2 ring-[#0d9488]/20 shadow-lg -translate-y-0.5'
          : 'border-slate-200/80 hover:shadow-lg hover:border-slate-300'
      }`}
    >
      {/* Photo carousel */}
      <div className="relative aspect-[16/11] w-full overflow-hidden bg-slate-100">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photos[photoIdx] || FALLBACK_PG_IMAGE}
          alt={`${pg.name} — ${getGenderLabel(pg.gender_type)} in ${pg.area}, ${pg.city}`}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        {/* Top badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-bold border backdrop-blur-sm bg-white/95 shadow-sm ${getGenderBadgeClass(
              pg.gender_type
            )}`}
          >
            {getGenderLabel(pg.gender_type)}
          </span>
          {pg.listing_status === 'live' && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#0f2942]/90 text-white backdrop-blur-sm shadow-sm">
              <ShieldCheck className="w-3 h-3 text-teal-300" />
              Verified
            </span>
          )}
        </div>

        {/* Carousel buttons */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevPhoto}
              aria-label="Previous photo"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 text-[#0f2942] shadow flex items-center justify-center opacity-0 group-hover:opacity-100 transition hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={nextPhoto}
              aria-label="Next photo"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-white/90 text-[#0f2942] shadow flex items-center justify-center opacity-0 group-hover:opacity-100 transition hover:bg-white cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 flex gap-1">
              {photos.slice(0, 5).map((_, idx) => (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === photoIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/60'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-bold text-[15px] text-[#0f2942] leading-snug line-clamp-1 group-hover:text-[#0d9488] transition-colors">
            {pg.name}
          </h3>
          {pg.review_count > 0 && (
            <div className="flex items-center gap-1 shrink-0 text-xs font-semibold text-[#0f2942]">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span>{pg.avg_rating.toFixed(1)}</span>
              <span className="text-slate-400 font-normal">({pg.review_count})</span>
            </div>
          )}
        </div>

        <p className="flex items-center gap-1 text-xs text-slate-500 mt-1 line-clamp-1">
          <MapPin className="w-3.5 h-3.5 text-[#0d9488] shrink-0" />
          <span>
            {pg.area}, {pg.city}
          </span>
        </p>

        {/* Facilities pills */}
        <div className="flex flex-wrap gap-1.5 mt-3">
          {(pg.facilities || []).slice(0, 4).map((fac) => (
            <span
              key={fac}
              className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium"
            >
              {fac}
            </span>
          ))}
          {(pg.facilities || []).length > 4 && (
            <span className="px-2 py-0.5 rounded-md bg-slate-50 text-slate-400 text-[11px] font-medium">
              +{pg.facilities.length - 4}
            </span>
          )}
        </div>

        {/* Footer price row */}
        <div className="flex items-end justify-between gap-2 mt-4 pt-3 border-t border-slate-100">
          <div>
            <span className="text-[11px] uppercase tracking-wide text-slate-400 font-semibold block leading-none">
              Starting from
            </span>
            <div className="flex items-baseline gap-1 mt-1">
              <span className="text-lg font-extrabold text-[#0f2942]">
                {formatINR(pg.starting_rent)}
              </span>
              <span className="text-xs text-slate-500 font-medium">/ month</span>
            </div>
          </div>

          <div className="text-right">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 bg-teal-50 px-2 py-1 rounded-lg">
              <BedDouble className="w-3.5 h-3.5" />
              {availableBeds > 0 ? `${availableBeds} beds` : `${roomCount} plans`}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
