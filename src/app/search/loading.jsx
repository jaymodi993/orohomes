export default function Loading() {
  return (
    <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-pulse space-y-6">
      <div className="h-8 w-64 rounded-xl bg-slate-200" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
            <div className="aspect-[16/11] bg-slate-200" />
            <div className="p-4 space-y-3">
              <div className="h-4 w-3/4 rounded bg-slate-200" />
              <div className="h-3 w-1/2 rounded bg-slate-100" />
              <div className="h-6 w-1/3 rounded bg-slate-200 pt-2" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
