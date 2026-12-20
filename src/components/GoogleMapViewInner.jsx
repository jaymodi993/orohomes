'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  InfoWindow,
  useMap,
} from '@vis.gl/react-google-maps';
import Link from 'next/link';
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, FALLBACK_PG_IMAGE } from '@/lib/constants';
import { formatINR, getGenderLabel } from '@/lib/format';

const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
const GOOGLE_MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID';

function FitBoundsHelper({ pgs, autoFit }) {
  const map = useMap();
  const lastKeyRef = useRef('');

  useEffect(() => {
    if (!map || !autoFit || !Array.isArray(pgs) || pgs.length === 0) return;
    if (typeof window === 'undefined' || !window.google?.maps) return;

    const key = pgs.map((p) => p.id).sort().join(',');
    if (key === lastKeyRef.current) return;
    lastKeyRef.current = key;

    if (pgs.length === 1) {
      map.setCenter({ lat: Number(pgs[0].latitude), lng: Number(pgs[0].longitude) });
      map.setZoom(15);
      return;
    }

    const bounds = new window.google.maps.LatLngBounds();
    pgs.forEach((pg) => {
      bounds.extend({ lat: Number(pg.latitude), lng: Number(pg.longitude) });
    });
    map.fitBounds(bounds, 60);
  }, [map, pgs, autoFit]);

  return null;
}

export default function GoogleMapViewInner({
  pgs = [],
  center,
  zoom = DEFAULT_MAP_ZOOM,
  hoveredId = null,
  onMarkerHover,
  onMarkerLeave,
  onBoundsChange,
  autoFit = true,
  heightClass = 'h-full w-full',
  singleMarker = false,
}) {
  const [selectedPg, setSelectedPg] = useState(null);

  const initialCenter = useMemo(() => {
    if (center && Number.isFinite(center[0]) && Number.isFinite(center[1])) {
      return { lat: Number(center[0]), lng: Number(center[1]) };
    }
    if (pgs.length > 0) {
      return { lat: Number(pgs[0].latitude), lng: Number(pgs[0].longitude) };
    }
    return { lat: DEFAULT_MAP_CENTER[0], lng: DEFAULT_MAP_CENTER[1] };
  }, [center, pgs]);

  const handleIdle = useCallback(
    (e) => {
      if (!onBoundsChange || !e?.map) return;
      const b = e.map.getBounds();
      if (!b) return;
      const ne = b.getNorthEast();
      const sw = b.getSouthWest();
      onBoundsChange({
        north: Number(ne.lat().toFixed(5)),
        south: Number(sw.lat().toFixed(5)),
        east: Number(ne.lng().toFixed(5)),
        west: Number(sw.lng().toFixed(5)),
      });
    },
    [onBoundsChange]
  );

  return (
    <div className={`relative ${heightClass} overflow-hidden`}>
      <APIProvider apiKey={GOOGLE_MAPS_KEY}>
        <Map
          defaultCenter={initialCenter}
          defaultZoom={zoom}
          mapId={GOOGLE_MAP_ID}
          gestureHandling={singleMarker ? 'cooperative' : 'greedy'}
          disableDefaultUI={false}
          streetViewControl={false}
          mapTypeControl={false}
          fullscreenControl={true}
          onIdle={onBoundsChange ? handleIdle : undefined}
          onClick={() => setSelectedPg(null)}
          style={{ width: '100%', height: '100%' }}
        >
          <FitBoundsHelper pgs={pgs} autoFit={autoFit && !singleMarker} />

          {pgs.map((pg) => {
            const isActive = hoveredId === pg.id || selectedPg?.id === pg.id;
            return (
              <AdvancedMarker
                key={pg.id}
                position={{ lat: Number(pg.latitude), lng: Number(pg.longitude) }}
                zIndex={isActive ? 1000 : 1}
                onClick={() => setSelectedPg(pg)}
                onMouseEnter={() => onMarkerHover?.(pg.id)}
                onMouseLeave={() => onMarkerLeave?.()}
              >
                <div className={`oro-price-pin ${isActive ? 'active' : ''}`}>
                  {formatINR(pg.starting_rent)}
                </div>
              </AdvancedMarker>
            );
          })}

          {selectedPg && (
            <InfoWindow
              position={{
                lat: Number(selectedPg.latitude),
                lng: Number(selectedPg.longitude),
              }}
              onCloseClick={() => setSelectedPg(null)}
              pixelOffset={[0, -28]}
            >
              <Link
                href={`/pg/${selectedPg.slug}`}
                className="block w-[230px] group no-underline rounded-xl overflow-hidden bg-white"
              >
                <div className="relative h-28 w-full bg-slate-100 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={
                      selectedPg.cover_photo ||
                      selectedPg.pg_photos?.[0]?.url ||
                      FALLBACK_PG_IMAGE
                    }
                    alt={selectedPg.name}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/95 text-[#0f2942] text-[10px] font-bold shadow-sm">
                    {getGenderLabel(selectedPg.gender_type)}
                  </span>
                </div>
                <div className="p-2.5 bg-white">
                  <h4 className="font-bold text-sm text-[#0f2942] leading-tight line-clamp-1">
                    {selectedPg.name}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                    {selectedPg.area}, Ahmedabad
                  </p>
                  <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
                    <span className="text-sm font-extrabold text-[#0f2942]">
                      {formatINR(selectedPg.starting_rent)}
                      <span className="text-[11px] font-normal text-slate-500">/mo</span>
                    </span>
                    <span className="text-[11px] font-semibold text-[#0d9488]">
                      View Rooms →
                    </span>
                  </div>
                </div>
              </Link>
            </InfoWindow>
          )}
        </Map>
      </APIProvider>
    </div>
  );
}
