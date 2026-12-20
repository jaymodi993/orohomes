'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  MapPin,
  Building2,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  User,
  Search,
} from 'lucide-react';
import { useAuth } from './AuthContext';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');

  const isSearchPage = pathname === '/search';
  const isHomePage = pathname === '/';

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const q = quickQuery.trim();
    router.push(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
  };

  const handleSignOut = async () => {
    await signOut();
    setMenuOpen(false);
    router.push('/');
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-white/95 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-9 h-9 rounded-xl bg-[#0f2942] text-white flex items-center justify-center shadow-sm group-hover:bg-[#0d9488] transition-colors">
            <MapPin className="w-5 h-5" />
          </div>
          <div className="flex flex-col leading-none">
            <span className="text-lg font-extrabold tracking-tight text-[#0f2942]">
              Oro<span className="text-[#0d9488]">Homes</span>
            </span>
            <span className="text-[10px] font-medium text-slate-400 tracking-wide uppercase">
              Verified PG Discovery
            </span>
          </div>
        </Link>

        {/* Compact quick search on inner pages (non-home, non-search) */}
        {!isHomePage && !isSearchPage && (
          <form
            onSubmit={handleQuickSearch}
            className="hidden md:flex items-center flex-1 max-w-md bg-slate-50 border border-slate-200 rounded-full px-3.5 py-1.5 focus-within:ring-2 focus-within:ring-[#0d9488]/30 focus-within:border-[#0d9488] transition"
          >
            <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
            <input
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Search city, area, college, or landmark..."
              className="w-full bg-transparent text-sm text-[#0f2942] placeholder:text-slate-400 focus:outline-none"
            />
          </form>
        )}

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-2">
          <Link
            href="/search"
            className={`px-3.5 py-2 rounded-full text-sm font-medium transition ${
              pathname === '/search'
                ? 'bg-slate-100 text-[#0f2942]'
                : 'text-slate-600 hover:bg-slate-50 hover:text-[#0f2942]'
            }`}
          >
            Explore Map
          </Link>

          <Link
            href="/owner/dashboard"
            className={`px-3.5 py-2 rounded-full text-sm font-medium transition flex items-center gap-1.5 ${
              pathname?.startsWith('/owner')
                ? 'bg-teal-50 text-[#0f766e]'
                : 'text-slate-600 hover:bg-slate-50 hover:text-[#0f2942]'
            }`}
          >
            <Building2 className="w-4 h-4" />
            {user?.role === 'owner' ? 'Owner Dashboard' : 'List Your PG'}
          </Link>

          <Link
            href="/admin/dashboard"
            className={`px-3.5 py-2 rounded-full text-sm font-medium transition flex items-center gap-1.5 ${
              pathname?.startsWith('/admin')
                ? 'bg-[#0f2942] text-white'
                : 'text-slate-600 hover:bg-slate-50 hover:text-[#0f2942]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            Admin
          </Link>

          {user ? (
            <div className="flex items-center gap-2 ml-2 pl-3 border-l border-slate-200">
              <div className="flex items-center gap-2 text-sm">
                <div className="w-8 h-8 rounded-full bg-teal-100 text-[#0f766e] font-bold flex items-center justify-center text-xs uppercase">
                  {(user.name || user.email || 'U').slice(0, 1)}
                </div>
                <div className="hidden lg:flex flex-col leading-tight">
                  <span className="font-semibold text-[#0f2942] text-xs">{user.name}</span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                    {user.role}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                title="Sign out"
                className="p-2 rounded-full text-slate-500 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/auth"
              className="ml-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0f2942] text-white text-sm font-semibold hover:bg-[#0d9488] transition shadow-sm"
            >
              <User className="w-4 h-4" />
              Sign In
            </Link>
          )}
        </nav>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
          aria-label="Toggle menu"
        >
          {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {menuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
          <Link
            href="/search"
            onClick={() => setMenuOpen(false)}
            className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-[#0f2942] hover:bg-slate-50"
          >
            Explore Map & PGs
          </Link>
          <Link
            href="/owner/dashboard"
            onClick={() => setMenuOpen(false)}
            className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-[#0f2942] hover:bg-slate-50"
          >
            Owner Dashboard / List Your PG
          </Link>
          <Link
            href="/admin/dashboard"
            onClick={() => setMenuOpen(false)}
            className="block px-3 py-2.5 rounded-xl text-sm font-semibold text-[#0f2942] hover:bg-slate-50"
          >
            Admin Panel
          </Link>
          <div className="pt-2 border-t border-slate-100">
            {user ? (
              <div className="flex items-center justify-between px-3 py-2">
                <div>
                  <p className="text-sm font-semibold text-[#0f2942]">{user.name}</p>
                  <p className="text-xs text-slate-500 uppercase">{user.role}</p>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 text-xs font-semibold"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                href="/auth"
                onClick={() => setMenuOpen(false)}
                className="block text-center w-full py-2.5 rounded-xl bg-[#0f2942] text-white text-sm font-semibold"
              >
                Sign In / Create Account
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
