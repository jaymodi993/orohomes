'use client';

import { useEffect } from 'react';
import { APIProvider, Map, AdvancedMarker, useMap } from '@vis.gl/react-google-maps';
import { AHMEDABAD_LOCALITIES } from '@/lib/constants';

const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
const GOOGLE_MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID';

function PanHelper({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (map && Number.isFinite(lat) && Number.isFinite(lng)) {
      map.panTo({ lat, lng });
    }
  }, [map, lat, lng]);
  return null;
}

export default function GoogleLocationPickerInner({
  latitude = 23.0365,
  longitude = 72.5611,
  onChange,
}) {
  const lat = Number(latitude) || 23.0365;
  const lng = Number(longitude) || 72.5611;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-slate-500">Jump to area:</span>
        {AHMEDABAD_LOCALITIES.slice(0, 8).map((loc) => (
          <button
            key={loc.name}
            type="button"
            onClick={() =>
              onChange?.({
                latitude: loc.lat,
                longitude: loc.lng,
                area: loc.name,
                city: 'Ahmedabad',
              })
            }
            className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-teal-50 hover:text-[#0f766e] text-slate-700 text-xs font-medium transition cursor-pointer"
          >
            {loc.name}
          </button>
        ))}
      </div>

      <div className="h-64 w-full rounded-xl overflow-hidden border border-slate-200 relative">
        <APIProvider apiKey={GOOGLE_MAPS_KEY}>
          <Map
            defaultCenter={{ lat, lng }}
            defaultZoom={14}
            mapId={GOOGLE_MAP_ID}
            gestureHandling="greedy"
            streetViewControl={false}
            mapTypeControl={false}
            onClick={(e) => {
              const ll = e.detail?.latLng;
              if (ll) {
                onChange?.({
                  latitude: Number(ll.lat.toFixed(6)),
                  longitude: Number(ll.lng.toFixed(6)),
                });
              }
            }}
            style={{ width: '100%', height: '100%' }}
          >
            <PanHelper lat={lat} lng={lng} />
            <AdvancedMarker
              position={{ lat, lng }}
              draggable={true}
              onDragEnd={(e) => {
                const pos = e.latLng;
                if (pos) {
                  onChange?.({
                    latitude: Number(pos.lat().toFixed(6)),
                    longitude: Number(pos.lng().toFixed(6)),
                  });
                }
              }}
            >
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 9999,
                  background: '#0d9488',
                  border: '3px solid #ffffff',
                  boxShadow: '0 4px 14px rgba(15,41,66,0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <div
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 9999,
                    background: '#ffffff',
                  }}
                />
              </div>
            </AdvancedMarker>
          </Map>
        </APIProvider>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>Drag the teal pin or click anywhere on Google Maps to set your exact PG entrance.</span>
        <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-[#0f2942]">
          {lat.toFixed(5)}, {lng.toFixed(5)}
        </span>
      </div>
    </div>
  );
}
