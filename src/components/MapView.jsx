'use client';

import dynamic from 'next/dynamic';
import { Map } from 'lucide-react';

const hasGoogleMapsKey = (() => {
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
  return Boolean(key) && !key.includes('your_google_maps');
})();

const GoogleMapViewInner = dynamic(() => import('./GoogleMapViewInner'), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-slate-100 flex flex-col items-center justify-center gap-2 text-slate-400">
      <Map className="w-8 h-8 animate-pulse text-[#0d9488]" />
      <p className="text-xs font-medium">Loading Google Maps…</p>
    </div>
  ),
});

const MapViewInner = dynamic(() => import('./MapViewInner'), {
  ssr: false,
  loading: () => (
    <div className="h-full w-full bg-slate-100 flex flex-col items-center justify-center gap-2 text-slate-400">
      <Map className="w-8 h-8 animate-pulse text-[#0d9488]" />
      <p className="text-xs font-medium">Loading Ahmedabad map…</p>
    </div>
  ),
});

export default function MapView(props) {
  return hasGoogleMapsKey ? (
    <GoogleMapViewInner {...props} />
  ) : (
    <MapViewInner {...props} />
  );
}
