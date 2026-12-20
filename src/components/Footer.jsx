import Link from 'next/link';
import { MapPin, Mail, Phone } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#0f2942] text-slate-300 mt-auto">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg bg-[#0d9488] text-white flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </div>
              <span className="text-xl font-extrabold text-white tracking-tight">
                Oro<span className="text-teal-400">Homes</span>
              </span>
            </Link>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              Ahmedabad’s map-first Paying Guest (PG) discovery platform. Compare room-wise
              rents across Navrangpura, Vastrapur, Prahlad Nagar, Bodakdev, Satellite &amp;
              SG Highway — zero brokerage.
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-5 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-teal-400" />
                orohomesamd@gmail.com
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-teal-400" />
                +91 98450 00001
              </span>
            </div>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm mb-3">Ahmedabad Localities</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <Link href="/search?area=Navrangpura" className="hover:text-teal-300 transition">
                  PGs in Navrangpura
                </Link>
              </li>
              <li>
                <Link href="/search?area=Vastrapur" className="hover:text-teal-300 transition">
                  PGs in Vastrapur
                </Link>
              </li>
              <li>
                <Link href="/search?area=Prahlad+Nagar" className="hover:text-teal-300 transition">
                  PGs in Prahlad Nagar
                </Link>
              </li>
              <li>
                <Link href="/search?area=Bodakdev" className="hover:text-teal-300 transition">
                  PGs in Bodakdev &amp; SBR
                </Link>
              </li>
              <li>
                <Link href="/search?area=SG+Highway" className="hover:text-teal-300 transition">
                  PGs on SG Highway
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white font-semibold text-sm mb-3">For Owners & Admin</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li>
                <Link href="/owner/dashboard" className="hover:text-teal-300 transition">
                  List Your PG (₹500–₹1,000)
                </Link>
              </li>
              <li>
                <Link href="/owner/dashboard" className="hover:text-teal-300 transition">
                  Owner Dashboard
                </Link>
              </li>
              <li>
                <Link href="/admin/dashboard" className="hover:text-teal-300 transition">
                  Admin Verification Panel
                </Link>
              </li>
              <li>
                <Link href="/auth" className="hover:text-teal-300 transition">
                  Sign In / Register
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-slate-700/60 mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} OroHomes. All rights reserved.</p>
          <p>Powered by Next.js (Pure JS), OpenStreetMap &amp; Supabase.</p>
        </div>
      </div>
    </footer>
  );
}
