'use client';

import { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import Link from 'next/link';
import { formatINR, getGenderLabel } from '@/lib/format';
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, FALLBACK_PG_IMAGE } from '@/lib/constants';

function isMapAlive(map) {
  return Boolean(map && map._loaded && map._container && map._mapPane);
}

function FitBoundsController({ pgs, shouldFit }) {
  const map = useMap();
  const lastFitKey = useRef('');

  useEffect(() => {
    if (!shouldFit || !Array.isArray(pgs) || pgs.length === 0) return;
    if (!isMapAlive(map)) return;
    const key = pgs.map((p) => p.id).sort().join(',');
    if (key === lastFitKey.current) return;
    lastFitKey.current = key;

    try {
      if (pgs.length === 1) {
        map.setView([pgs[0].latitude, pgs[0].longitude], 14, { animate: false });
        return;
      }
      const bounds = L.latLngBounds(pgs.map((p) => [p.latitude, p.longitude]));
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [55, 55], maxZoom: 14, animate: false });
      }
    } catch {
      // ignore if unmounted mid-transition
    }

    return () => {
      try {
        if (map && typeof map.stop === 'function') map.stop();
      } catch {
        // safe unmount cleanup
      }
    };
  }, [map, pgs, shouldFit]);

  return null;
}

function CenterUpdater({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (!isMapAlive(map)) return;
    if (center && Number.isFinite(center[0]) && Number.isFinite(center[1])) {
      try {
        map.setView(center, zoom || map.getZoom(), { animate: false });
      } catch {
        // ignore if unmounted
      }
    }
    return () => {
      try {
        if (map && typeof map.stop === 'function') map.stop();
      } catch {
        // safe unmount cleanup
      }
    };
  }, [center, zoom, map]);
  return null;
}

function BoundsListener({ onBoundsChange }) {
  const timerRef = useRef(null);
  useMapEvents({
    moveend: (e) => {
      if (!onBoundsChange || !isMapAlive(e.target)) return;
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        if (!isMapAlive(e.target)) return;
        const b = e.target.getBounds();
        onBoundsChange({
          north: Number(b.getNorth().toFixed(5)),
          south: Number(b.getSouth().toFixed(5)),
          east: Number(b.getEast().toFixed(5)),
          west: Number(b.getWest().toFixed(5)),
        });
      }, 280);
    },
  });
  useEffect(() => () => clearTimeout(timerRef.current), []);
  return null;
}

function createPricePinIcon(rent, isActive) {
  const label = formatINR(rent);
  return L.divIcon({
    className: 'oro-price-marker-wrapper',
    html: `<div class="oro-price-pin ${isActive ? 'active' : ''}">${label}</div>`,
    iconSize: [74, 30],
    iconAnchor: [37, 15],
    popupAnchor: [0, -16],
  });
}

export default function MapViewInner({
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
  const mapCenter = useMemo(() => {
    if (center && Number.isFinite(center[0]) && Number.isFinite(center[1])) return center;
    if (pgs.length > 0) return [pgs[0].latitude, pgs[0].longitude];
    return DEFAULT_MAP_CENTER;
  }, [center, pgs]);

  return (
    <div className={`relative ${heightClass} overflow-hidden`}>
      <MapContainer
        center={mapCenter}
        zoom={zoom}
        scrollWheelZoom={!singleMarker}
        zoomAnimation={false}
        fadeAnimation={false}
        markerZoomAnimation={false}
        className="h-full w-full"
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        {autoFit && !singleMarker && <FitBoundsController pgs={pgs} shouldFit={autoFit} />}
        {singleMarker && <CenterUpdater center={mapCenter} zoom={zoom} />}
        {onBoundsChange && <BoundsListener onBoundsChange={onBoundsChange} />}

        {pgs.map((pg) => {
          const isActive = hoveredId === pg.id;
          const icon = createPricePinIcon(pg.starting_rent, isActive);
          return (
            <Marker
              key={pg.id}
              position={[pg.latitude, pg.longitude]}
              icon={icon}
              zIndexOffset={isActive ? 1000 : 1}
              eventHandlers={{
                mouseover: () => onMarkerHover?.(pg.id),
                mouseout: () => onMarkerLeave?.(),
              }}
            >
              <Popup>
                <Link href={`/pg/${pg.slug}`} className="block group no-underline">
                  <div className="relative h-32 w-full bg-slate-100 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={pg.cover_photo || pg.pg_photos?.[0]?.url || FALLBACK_PG_IMAGE}
                      alt={pg.name}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/95 text-[#0f2942] text-[10px] font-bold shadow-sm">
                      {getGenderLabel(pg.gender_type)}
                    </span>
                  </div>
                  <div className="p-3 bg-white">
                    <h4 className="font-bold text-sm text-[#0f2942] leading-tight line-clamp-1">
                      {pg.name}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                      {pg.area}, {pg.city}
                    </p>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
                      <span className="text-sm font-extrabold text-[#0f2942]">
                        {formatINR(pg.starting_rent)}
                        <span className="text-[11px] font-normal text-slate-500">/mo</span>
                      </span>
                      <span className="text-[11px] font-semibold text-[#0d9488]">
                        View Rooms →
                      </span>
                    </div>
                  </div>
                </Link>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
