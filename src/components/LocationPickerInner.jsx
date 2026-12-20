'use client';

import { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { AHMEDABAD_LOCALITIES } from '@/lib/constants';

const pickerIcon = L.divIcon({
  className: 'oro-price-marker-wrapper',
  html: `<div style="width:28px;height:28px;border-radius:9999px;background:#0d9488;border:3px solid #ffffff;box-shadow:0 4px 14px rgba(15,41,66,0.35);display:flex;align-items:center;justify-content:center;">
    <div style="width:8px;height:8px;border-radius:9999px;background:#ffffff;"></div>
  </div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

function RecenterMap({ lat, lng }) {
  const map = useMap();
  useEffect(() => {
    if (map && map._loaded && map._container && Number.isFinite(lat) && Number.isFinite(lng)) {
      map.panTo([lat, lng], { animate: false });
    }
  }, [lat, lng, map]);
  return null;
}

function ClickHandler({ onChange }) {
  useMapEvents({
    click(e) {
      onChange({
        latitude: Number(e.latlng.lat.toFixed(6)),
        longitude: Number(e.latlng.lng.toFixed(6)),
      });
    },
  });
  return null;
}

export default function LocationPickerInner({ latitude = 23.0365, longitude = 72.5611, onChange }) {
  const lat = Number(latitude) || 23.0365;
  const lng = Number(longitude) || 72.5611;

  const eventHandlers = useMemo(
    () => ({
      dragend(e) {
        const marker = e.target;
        const pos = marker.getLatLng();
        onChange?.({
          latitude: Number(pos.lat.toFixed(6)),
          longitude: Number(pos.lng.toFixed(6)),
        });
      },
    }),
    [onChange]
  );

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-slate-500">Jump to area:</span>
        {AHMEDABAD_LOCALITIES.slice(0, 8).map((loc) => (
          <button
            key={loc.name}
            type="button"
            onClick={() => onChange?.({ latitude: loc.lat, longitude: loc.lng, area: loc.name, city: 'Ahmedabad' })}
            className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-teal-50 hover:text-[#0f766e] text-slate-700 text-xs font-medium transition cursor-pointer"
          >
            {loc.name}
          </button>
        ))}
      </div>

      <div className="h-64 w-full rounded-xl overflow-hidden border border-slate-200 relative">
        <MapContainer
          center={[lat, lng]}
          zoom={13}
          zoomAnimation={false}
          fadeAnimation={false}
          className="h-full w-full"
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
          <RecenterMap lat={lat} lng={lng} />
          <ClickHandler onChange={onChange} />
          <Marker position={[lat, lng]} draggable={true} icon={pickerIcon} eventHandlers={eventHandlers} />
        </MapContainer>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>Drag the teal pin or click anywhere on the map to set exact PG entrance.</span>
        <span className="font-mono bg-slate-100 px-2 py-0.5 rounded text-[#0f2942]">
          {lat.toFixed(5)}, {lng.toFixed(5)}
        </span>
      </div>
    </div>
  );
}
