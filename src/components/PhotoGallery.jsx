'use client';

import { useState } from 'react';
import { X, ChevronLeft, ChevronRight, Grid } from 'lucide-react';
import { FALLBACK_PG_IMAGE } from '@/lib/constants';

export default function PhotoGallery({ photos = [], title = 'PG Photos' }) {
  const list =
    photos.length > 0
      ? photos.map((p) => (typeof p === 'string' ? p : p.url)).filter(Boolean)
      : [FALLBACK_PG_IMAGE];
  const [lightboxIdx, setLightboxIdx] = useState(null);

  const openLightbox = (idx) => setLightboxIdx(idx);
  const closeLightbox = () => setLightboxIdx(null);
  const prev = () => setLightboxIdx((i) => (i - 1 + list.length) % list.length);
  const next = () => setLightboxIdx((i) => (i + 1) % list.length);

  return (
    <>
      <div className="relative rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-4 md:grid-rows-2 gap-2 h-[320px] sm:h-[420px]">
        {/* Hero cover photo */}
        <button
          type="button"
          onClick={() => openLightbox(0)}
          className={`${
            list.length === 1 ? 'md:col-span-4 md:row-span-2' : 'md:col-span-2 md:row-span-2'
          } relative h-full w-full overflow-hidden bg-slate-100 group cursor-pointer`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={list[0]}
            alt={`${title} photo 1`}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        </button>

        {/* Secondary grid photos */}
        {list.slice(1, 5).map((url, i) => {
          const isOnlySecond = list.length === 2;
          return (
            <button
              key={`${url}-${i}`}
              type="button"
              onClick={() => openLightbox(i + 1)}
              className={`hidden md:block relative overflow-hidden bg-slate-100 group cursor-pointer ${
                isOnlySecond ? 'md:col-span-2 md:row-span-2' : ''
              } ${list.length === 3 ? 'md:col-span-2' : ''}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`${title} photo ${i + 2}`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            </button>
          );
        })}

        {list.length > 1 && (
          <button
            type="button"
            onClick={() => openLightbox(0)}
            className="absolute bottom-4 right-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/95 hover:bg-white text-[#0f2942] text-xs font-bold shadow-md border border-slate-200 cursor-pointer transition"
          >
            <Grid className="w-3.5 h-3.5" />
            Show all {list.length} photos
          </button>
        )}
      </div>

      {/* Lightbox modal */}
      {lightboxIdx !== null && (
        <div
          className="fixed inset-0 z-[120] bg-slate-950/95 flex flex-col items-center justify-center p-4"
          onClick={closeLightbox}
        >
          <div className="w-full max-w-5xl flex items-center justify-between text-white mb-4">
            <span className="text-sm font-medium text-slate-300">
              {lightboxIdx + 1} / {list.length} — {title}
            </span>
            <button
              type="button"
              onClick={closeLightbox}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 cursor-pointer"
              aria-label="Close gallery"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className="relative w-full max-w-5xl flex items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            {list.length > 1 && (
              <button
                type="button"
                onClick={prev}
                className="absolute left-2 sm:left-4 p-2.5 rounded-full bg-white/90 text-[#0f2942] hover:bg-white shadow-lg cursor-pointer"
                aria-label="Previous"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
            )}

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={list[lightboxIdx]}
              alt={`${title} photo ${lightboxIdx + 1}`}
              className="max-h-[75vh] w-auto rounded-xl object-contain shadow-2xl"
            />

            {list.length > 1 && (
              <button
                type="button"
                onClick={next}
                className="absolute right-2 sm:right-4 p-2.5 rounded-full bg-white/90 text-[#0f2942] hover:bg-white shadow-lg cursor-pointer"
                aria-label="Next"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
