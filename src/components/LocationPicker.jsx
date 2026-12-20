'use client';

import dynamic from 'next/dynamic';
import { MapPin } from 'lucide-react';

const hasGoogleMapsKey = (() => {
  const key = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || '';
  return Boolean(key) && !key.includes('your_google_maps');
})();

const GoogleLocationPickerInner = dynamic(() => import('./GoogleLocationPickerInner'), {
  ssr: false,
  loading: () => (
    <div className="h-64 w-full rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center gap-2 text-slate-400 text-xs">
      <MapPin className="w-4 h-4 text-[#0d9488] animate-pulse" />
      Loading Google Maps pin picker…
    </div>
  ),
});

const LocationPickerInner = dynamic(() => import('./LocationPickerInner'), {
  ssr: false,
  loading: () => (
    <div className="h-64 w-full rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center gap-2 text-slate-400 text-xs">
      <MapPin className="w-4 h-4 text-[#0d9488] animate-pulse" />
      Loading map pin picker…
    </div>
  ),
});

export default function LocationPicker(props) {
  return hasGoogleMapsKey ? (
    <GoogleLocationPickerInner {...props} />
  ) : (
    <LocationPickerInner {...props} />
  );
}
