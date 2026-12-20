'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  SlidersHorizontal,
  Map as MapIcon,
  List,
  X,
  RotateCcw,
  Loader2,
  MapPinOff,
} from 'lucide-react';
import { AHMEDABAD_LOCALITIES, FACILITIES, GENDER_OPTIONS, SHARING_OPTIONS } from '@/lib/constants';
import PgCard from './PgCard';
import MapView from './MapView';

export default function SearchClient({ initialPgs = [] }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [pgs, setPgs] = useState(initialPgs);
  const [loading, setLoading] = useState(false);
  const [hoveredId, setHoveredId] = useState(null);
  const [mobileView, setMobileView] = useState('list'); // 'list' | 'map'
  const [showFiltersModal, setShowFiltersModal] = useState(false);
  const [searchByMapBounds, setSearchByMapBounds] = useState(false);
  const [mapBounds, setMapBounds] = useState(null);

  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    area: searchParams.get('area') || 'all',
    gender: searchParams.get('gender') || 'all',
    maxPrice: searchParams.get('maxPrice') || '',
    sharing: searchParams.get('sharing') || 'all',
    acOnly: searchParams.get('acOnly') === 'true',
    facilities: searchParams.get('facilities')
      ? searchParams.get('facilities').split(',').filter(Boolean)
      : [],
    sort: searchParams.get('sort') || 'recommended',
  });

  const fetchPgs = useCallback(async (activeFilters, bounds = null, useBounds = false) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (activeFilters.q?.trim()) params.set('q', activeFilters.q.trim());
      if (activeFilters.area && activeFilters.area !== 'all') params.set('area', activeFilters.area);
      if (activeFilters.gender && activeFilters.gender !== 'all') params.set('gender', activeFilters.gender);
      if (activeFilters.maxPrice) params.set('maxPrice', activeFilters.maxPrice);
      if (activeFilters.sharing && activeFilters.sharing !== 'all') params.set('sharing', activeFilters.sharing);
      if (activeFilters.acOnly) params.set('acOnly', 'true');
      if (activeFilters.facilities?.length) params.set('facilities', activeFilters.facilities.join(','));
      if (activeFilters.sort && activeFilters.sort !== 'recommended') params.set('sort', activeFilters.sort);

      if (useBounds && bounds) {
        params.set('north', bounds.north);
        params.set('south', bounds.south);
        params.set('east', bounds.east);
        params.set('west', bounds.west);
      }

      const res = await fetch(`/api/pgs?${params.toString()}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.pgs)) {
        setPgs(data.pgs);
      }
    } catch {
      // keep existing results on transient error
    } finally {
      setLoading(false);
    }
  }, []);

  // Re-fetch when filters change
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPgs(filters, mapBounds, searchByMapBounds);

      const urlParams = new URLSearchParams();
      if (filters.q?.trim()) urlParams.set('q', filters.q.trim());
      if (filters.area && filters.area !== 'all') urlParams.set('area', filters.area);
      if (filters.gender && filters.gender !== 'all') urlParams.set('gender', filters.gender);
      if (filters.maxPrice) urlParams.set('maxPrice', filters.maxPrice);
      if (filters.sharing && filters.sharing !== 'all') urlParams.set('sharing', filters.sharing);
      if (filters.acOnly) urlParams.set('acOnly', 'true');
      if (filters.facilities?.length) urlParams.set('facilities', filters.facilities.join(','));
      if (filters.sort && filters.sort !== 'recommended') urlParams.set('sort', filters.sort);
      const qs = urlParams.toString();
      router.replace(`/search${qs ? `?${qs}` : ''}`, { scroll: false });
    }, 220);

    return () => clearTimeout(timer);
  }, [filters, searchByMapBounds, mapBounds, fetchPgs, router]);

  const handleBoundsChange = useCallback(
    (bounds) => {
      if (searchByMapBounds) {
        setMapBounds(bounds);
      }
    },
    [searchByMapBounds]
  );

  const toggleFacility = (fac) => {
    setFilters((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(fac)
        ? prev.facilities.filter((f) => f !== fac)
        : [...prev.facilities, fac],
    }));
  };

  const resetAllFilters = () => {
    setSearchByMapBounds(false);
    setMapBounds(null);
    setFilters({
      q: '',
      area: 'all',
      gender: 'all',
      maxPrice: '',
      sharing: 'all',
      acOnly: false,
      facilities: [],
      sort: 'recommended',
    });
  };

  const activeFilterCount =
    (filters.gender !== 'all' ? 1 : 0) +
    (filters.maxPrice ? 1 : 0) +
    (filters.sharing !== 'all' ? 1 : 0) +
    (filters.acOnly ? 1 : 0) +
    filters.facilities.length +
    (filters.area !== 'all' ? 1 : 0);

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] overflow-hidden">
      {/* Top Filter Bar */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 shrink-0 z-20">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search input */}
          <div className="flex items-center flex-1 min-w-[200px] max-w-sm bg-slate-50 border border-slate-200 rounded-full px-3.5 py-2 focus-within:ring-2 focus-within:ring-[#0d9488]/30 focus-within:border-[#0d9488]">
            <Search className="w-4 h-4 text-[#0d9488] mr-2 shrink-0" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => setFilters((p) => ({ ...p, q: e.target.value }))}
              placeholder="Search area, college, landmark..."
              className="w-full bg-transparent text-sm text-[#0f2942] placeholder:text-slate-400 focus:outline-none"
            />
            {filters.q && (
              <button
                type="button"
                onClick={() => setFilters((p) => ({ ...p, q: '' }))}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Ahmedabad Area select */}
          <select
            value={filters.area}
            onChange={(e) => {
              setSearchByMapBounds(false);
              setMapBounds(null);
              setFilters((p) => ({ ...p, area: e.target.value }));
            }}
            className="h-9 shrink-0 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#0f2942] focus:outline-none focus:border-[#0d9488] cursor-pointer"
          >
            <option value="all">All Ahmedabad Areas</option>
            {AHMEDABAD_LOCALITIES.map((loc) => (
              <option key={loc.name} value={loc.name}>
                {loc.name}
              </option>
            ))}
          </select>

          {/* Gender quick pills */}
          <div className="hidden lg:flex items-center gap-1 bg-slate-100 p-1 rounded-full">
            {GENDER_OPTIONS.map((g) => (
              <button
                key={g.value}
                type="button"
                onClick={() => setFilters((p) => ({ ...p, gender: g.value }))}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                  filters.gender === g.value
                    ? 'bg-[#0f2942] text-white shadow-sm'
                    : 'text-slate-600 hover:text-[#0f2942]'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          {/* Budget */}
          <div className="hidden sm:inline-flex shrink-0">
            <select
              value={filters.maxPrice}
              onChange={(e) => setFilters((p) => ({ ...p, maxPrice: e.target.value }))}
              className="h-9 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#0f2942] focus:outline-none focus:border-[#0d9488] cursor-pointer"
            >
              <option value="">Any Budget</option>
              <option value="8000">≤ ₹8,000/mo</option>
              <option value="10000">≤ ₹10,000/mo</option>
              <option value="12000">≤ ₹12,000/mo</option>
              <option value="15000">≤ ₹15,000/mo</option>
              <option value="20000">≤ ₹20,000/mo</option>
            </select>
          </div>

          {/* Filters button */}
          <button
            type="button"
            onClick={() => setShowFiltersModal(true)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-bold transition cursor-pointer ${
              activeFilterCount > 0
                ? 'border-[#0f2942] bg-[#0f2942] text-white'
                : 'border-slate-200 bg-white text-[#0f2942] hover:border-[#0d9488]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Filters
            {activeFilterCount > 0 && (
              <span className="ml-0.5 w-4 h-4 rounded-full bg-teal-400 text-[#0f2942] text-[10px] font-extrabold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Sort */}
          <div className="hidden xl:inline-flex shrink-0 ml-auto">
            <select
              value={filters.sort}
              onChange={(e) => setFilters((p) => ({ ...p, sort: e.target.value }))}
              className="h-9 whitespace-nowrap rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-[#0f2942] focus:outline-none focus:border-[#0d9488] cursor-pointer"
            >
              <option value="recommended">Recommended</option>
              <option value="price_asc">Rent: Low to High</option>
              <option value="price_desc">Rent: High to Low</option>
              <option value="rating_desc">Highest Rated</option>
              <option value="newest">Newest Added</option>
            </select>
          </div>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Main Split-Screen Body */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1.08fr_0.92fr] overflow-hidden relative">
        {/* Left List Pane */}
        <div
          className={`overflow-y-auto oro-scroll bg-slate-50/50 px-4 sm:px-6 py-5 ${
            mobileView === 'map' ? 'hidden lg:block' : 'block'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-4">
            <p className="text-sm font-bold text-[#0f2942] flex items-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin text-[#0d9488]" />}
              <span>
                {pgs.length} verified PG{pgs.length === 1 ? '' : 's'}
                {filters.area !== 'all' ? ` in ${filters.area}` : ' in Ahmedabad'}
                {searchByMapBounds ? ' in map area' : ''}
              </span>
            </p>
            <span className="hidden sm:inline text-xs text-slate-400">
              Hover a card to highlight its map pin
            </span>
          </div>

          {pgs.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center my-8">
              <MapPinOff className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="font-bold text-lg text-[#0f2942]">No PGs match these filters</h3>
              <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
                Try increasing your max budget, clearing facilities, or zooming out on the map.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="mt-4 px-5 py-2 rounded-full bg-[#0d9488] text-white text-xs font-bold hover:bg-[#0f766e] cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-20 lg:pb-8">
              {pgs.map((pg) => (
                <PgCard
                  key={pg.id}
                  pg={pg}
                  isActive={hoveredId === pg.id}
                  onHover={setHoveredId}
                  onLeave={() => setHoveredId(null)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Right Interactive Map Pane */}
        <div
          className={`relative h-full w-full border-l border-slate-200 ${
            mobileView === 'list' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* Floating "Search as I move map" toggle */}
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[400] bg-white/95 backdrop-blur-sm border border-slate-200 rounded-full px-3.5 py-1.5 shadow-md flex items-center gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#0f2942] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={searchByMapBounds}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setSearchByMapBounds(checked);
                  if (!checked) setMapBounds(null);
                }}
                className="rounded border-slate-300 text-[#0d9488]"
              />
              Search as I move the map
            </label>
          </div>

          <MapView
            pgs={pgs}
            hoveredId={hoveredId}
            onMarkerHover={setHoveredId}
            onMarkerLeave={() => setHoveredId(null)}
            onBoundsChange={handleBoundsChange}
            autoFit={!searchByMapBounds}
          />
        </div>

        {/* Mobile Floating List / Map Toggle */}
        <button
          type="button"
          onClick={() => setMobileView((v) => (v === 'list' ? 'map' : 'list'))}
          className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-[450] inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#0f2942] text-white text-sm font-bold shadow-2xl hover:bg-[#0d9488] transition cursor-pointer"
        >
          {mobileView === 'list' ? (
            <>
              <MapIcon className="w-4 h-4" />
              Show Map
            </>
          ) : (
            <>
              <List className="w-4 h-4" />
              Show List ({pgs.length})
            </>
          )}
        </button>
      </div>

      {/* Advanced Filters Modal */}
      {showFiltersModal && (
        <div
          className="fixed inset-0 z-[500] bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowFiltersModal(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-lg font-extrabold text-[#0f2942]">Filter PGs</h3>
              <button
                type="button"
                onClick={() => setShowFiltersModal(false)}
                className="p-1.5 rounded-full hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Gender */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Gender Type
              </h4>
              <div className="flex flex-wrap gap-2">
                {GENDER_OPTIONS.map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => setFilters((p) => ({ ...p, gender: g.value }))}
                    className={`px-4 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                      filters.gender === g.value
                        ? 'bg-[#0f2942] text-white border-[#0f2942]'
                        : 'border-slate-200 text-slate-700 hover:border-[#0d9488]'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Budget */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Max Monthly Rent
              </h4>
              <select
                value={filters.maxPrice}
                onChange={(e) => setFilters((p) => ({ ...p, maxPrice: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold"
              >
                <option value="">Any Budget</option>
                <option value="7500">Up to ₹7,500 / month</option>
                <option value="10000">Up to ₹10,000 / month</option>
                <option value="12500">Up to ₹12,500 / month</option>
                <option value="15000">Up to ₹15,000 / month</option>
                <option value="20000">Up to ₹20,000 / month</option>
              </select>
            </div>

            {/* Sharing & AC */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Room Sharing Type
              </h4>
              <div className="flex flex-wrap gap-2">
                {SHARING_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFilters((p) => ({ ...p, sharing: opt.value }))}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition cursor-pointer ${
                      filters.sharing === opt.value
                        ? 'bg-[#0d9488] text-white border-[#0d9488]'
                        : 'border-slate-200 text-slate-700 hover:border-[#0d9488]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-[#0f2942] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={filters.acOnly}
                  onChange={(e) => setFilters((p) => ({ ...p, acOnly: e.target.checked }))}
                  className="rounded border-slate-300 text-[#0d9488]"
                />
                Show AC rooms only
              </label>
            </div>

            {/* Facilities */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                Facilities
              </h4>
              <div className="flex flex-wrap gap-2">
                {FACILITIES.map((fac) => {
                  const active = filters.facilities.includes(fac);
                  return (
                    <button
                      key={fac}
                      type="button"
                      onClick={() => toggleFacility(fac)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                        active
                          ? 'bg-[#0f2942] text-white border-[#0f2942]'
                          : 'border-slate-200 text-slate-600 hover:border-[#0d9488]'
                      }`}
                    >
                      {fac}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-bold text-slate-500 hover:text-rose-600 cursor-pointer"
              >
                Clear all filters
              </button>
              <button
                type="button"
                onClick={() => setShowFiltersModal(false)}
                className="px-6 py-2.5 rounded-full bg-[#0d9488] hover:bg-[#0f766e] text-white text-sm font-bold cursor-pointer"
              >
                Show {pgs.length} PGs
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
