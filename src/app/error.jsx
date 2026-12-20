'use client';

import { useEffect } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error('OroHomes runtime error:', error);
  }, [error]);

  return (
    <div className="flex-1 flex items-center justify-center px-4 py-20 bg-slate-50">
      <div className="max-w-md w-full bg-white rounded-3xl border border-rose-200 p-8 text-center shadow-lg space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-extrabold text-[#0f2942]">Something went wrong</h2>
        <p className="text-sm text-slate-500">
          We encountered a temporary error loading this view. Please try again.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0f2942] hover:bg-[#0d9488] text-white text-sm font-bold transition cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          Try Again
        </button>
      </div>
    </div>
  );
}
