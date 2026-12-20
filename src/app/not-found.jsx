import Link from 'next/link';
import { MapPinOff, ArrowLeft, Search } from 'lucide-react';

export const metadata = {
  title: 'Page Not Found | OroHomes',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="flex-1 flex items-center justify-center px-4 py-20 bg-slate-50">
      <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-lg space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
          <MapPinOff className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-[#0f2942]">We couldn’t find that PG</h1>
        <p className="text-sm text-slate-500 leading-relaxed">
          The listing may have been removed, is still pending approval, or the link may be mistyped.
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5 pt-2 justify-center">
          <Link
            href="/search"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#0d9488] hover:bg-[#0f766e] text-white text-sm font-bold transition"
          >
            <Search className="w-4 h-4" />
            Explore Map
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full border border-slate-200 hover:bg-slate-50 text-[#0f2942] text-sm font-bold transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back Home
          </Link>
        </div>
      </div>
    </div>
  );
}
