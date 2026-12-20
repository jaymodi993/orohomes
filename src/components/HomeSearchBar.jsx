'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Users, IndianRupee } from 'lucide-react';

export default function HomeSearchBar() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [gender, setGender] = useState('all');
  const [maxPrice, setMaxPrice] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (gender && gender !== 'all') params.set('gender', gender);
    if (maxPrice) params.set('maxPrice', maxPrice);
    router.push(`/search${params.toString() ? `?${params.toString()}` : ''}`);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full max-w-4xl mx-auto bg-white rounded-3xl md:rounded-full p-2.5 shadow-2xl shadow-[#0f2942]/20 border border-slate-200/80 grid grid-cols-1 md:grid-cols-[1.6fr_0.9fr_0.9fr_auto] gap-2 items-center"
    >
      <div className="flex items-center gap-2.5 px-4 py-2">
        <Search className="w-5 h-5 text-[#0d9488] shrink-0" />
        <div className="w-full text-left">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Location
          </label>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Navrangpura, Vastrapur, SG Highway, college..."
            className="w-full text-sm font-semibold text-[#0f2942] placeholder:text-slate-400 placeholder:font-normal bg-transparent focus:outline-none"
          />
        </div>
      </div>

      <div className="flex items-center gap-2.5 px-4 py-2 md:border-l border-slate-200">
        <Users className="w-4 h-4 text-slate-400 shrink-0" />
        <div className="w-full text-left">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Who’s Staying
          </label>
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="w-full text-sm font-semibold text-[#0f2942] bg-transparent focus:outline-none cursor-pointer"
          >
            <option value="all">Any PG Type</option>
            <option value="boys">Boys PG</option>
            <option value="girls">Girls PG</option>
            <option value="co-ed">Co-ed / Unisex</option>
          </select>
        </div>
      </div>

      <div className="flex items-center gap-2.5 px-4 py-2 md:border-l border-slate-200">
        <IndianRupee className="w-4 h-4 text-slate-400 shrink-0" />
        <div className="w-full text-left">
          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Max Budget
          </label>
          <select
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
            className="w-full text-sm font-semibold text-[#0f2942] bg-transparent focus:outline-none cursor-pointer"
          >
            <option value="">Any Budget</option>
            <option value="8000">Up to ₹8,000</option>
            <option value="12000">Up to ₹12,000</option>
            <option value="16000">Up to ₹16,000</option>
            <option value="22000">Up to ₹22,000</option>
          </select>
        </div>
      </div>

      <button
        type="submit"
        className="w-full md:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl md:rounded-full bg-[#0d9488] hover:bg-[#0f766e] text-white text-sm font-bold shadow-md transition cursor-pointer"
      >
        <Search className="w-4 h-4" />
        Explore Map
      </button>
    </form>
  );
}
