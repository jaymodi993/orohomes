'use client';

import { useEffect, useState } from 'react';
import { Send, CheckCircle2, Phone, MessageCircle } from 'lucide-react';
import { buildWhatsAppInquiryUrl, formatINR } from '@/lib/format';
import { useToast } from './ToastProvider';

export default function InquiryForm({ pg, selectedRoomTitle = '' }) {
  const { toast } = useToast();
  const [form, setForm] = useState({
    visitor_name: '',
    visitor_phone: '',
    visitor_email: '',
    preferred_room: selectedRoomTitle || pg?.room_types?.[0]?.title || '',
    move_in_date: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (selectedRoomTitle) {
      setForm((prev) => ({ ...prev, preferred_room: selectedRoomTitle }));
    }
  }, [selectedRoomTitle]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.visitor_name.trim() || !form.visitor_phone.trim()) {
      toast('Please enter your name and phone number.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pg_id: pg.id,
          ...form,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit inquiry');
      setSubmitted(true);
      toast('Inquiry sent directly to the PG owner!', 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center space-y-3">
        <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
        <h3 className="font-bold text-lg text-[#0f2942]">Inquiry Sent Successfully!</h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          Your request for <strong>{form.preferred_room || pg.name}</strong> has appeared in the
          PG owner’s dashboard. They will call or WhatsApp you shortly.
        </p>
        {pg.contact_phone && (
          <a
            href={buildWhatsAppInquiryUrl({ phone: pg.contact_phone, pgName: pg.name })}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition"
          >
            <MessageCircle className="w-4 h-4" />
            Also Chat on WhatsApp
          </a>
        )}
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setForm((prev) => ({ ...prev, message: '', move_in_date: '' }));
          }}
          className="text-xs font-semibold text-[#0d9488] hover:underline cursor-pointer"
        >
          Send another inquiry
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-lg shadow-slate-200/60">
      <div className="flex items-baseline justify-between gap-2 pb-4 mb-4 border-b border-slate-100">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 block">
            Starting rent
          </span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-2xl font-extrabold text-[#0f2942]">
              {formatINR(pg.starting_rent)}
            </span>
            <span className="text-sm text-slate-500">/ month</span>
          </div>
        </div>
        <span className="px-2.5 py-1 rounded-full bg-teal-50 text-[#0f766e] text-xs font-bold">
          Zero Brokerage
        </span>
      </div>

      <h3 className="font-bold text-base text-[#0f2942] mb-1">Request a Callback or Visit</h3>
      <p className="text-xs text-slate-500 mb-4">
        Sent directly to the PG owner. No spam or middlemen.
      </p>

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name *</label>
          <input
            type="text"
            required
            value={form.visitor_name}
            onChange={(e) => setForm({ ...form, visitor_name: e.target.value })}
            placeholder="e.g., Arjun Mehta"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0f2942] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number *</label>
          <input
            type="tel"
            required
            value={form.visitor_phone}
            onChange={(e) => setForm({ ...form, visitor_phone: e.target.value })}
            placeholder="+91 98765 43210"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0f2942] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Email (optional)</label>
          <input
            type="email"
            value={form.visitor_email}
            onChange={(e) => setForm({ ...form, visitor_email: e.target.value })}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0f2942] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Room</label>
            <select
              value={form.preferred_room}
              onChange={(e) => setForm({ ...form, preferred_room: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-[#0f2942] bg-white focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
            >
              {(pg.room_types || []).length > 0 ? (
                pg.room_types.map((r) => (
                  <option key={r.id || r.title} value={r.title}>
                    {r.title} ({formatINR(r.monthly_rent)})
                  </option>
                ))
              ) : (
                <option value="Any available room">Any available room</option>
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Move-in Date</label>
            <input
              type="date"
              value={form.move_in_date}
              onChange={(e) => setForm({ ...form, move_in_date: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
          <textarea
            rows={3}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            placeholder="Preferred visit timing, food preference, parking question..."
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-[#0f2942] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] disabled:opacity-60 text-white text-sm font-bold transition shadow-sm cursor-pointer"
        >
          <Send className="w-4 h-4" />
          {submitting ? 'Sending Inquiry…' : 'Send Direct Inquiry'}
        </button>
      </form>

      {pg.contact_phone && (
        <div className="grid grid-cols-2 gap-2.5 mt-4 pt-4 border-t border-slate-100">
          <a
            href={`tel:${pg.contact_phone}`}
            className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-[#0f2942] text-xs font-bold transition"
          >
            <Phone className="w-3.5 h-3.5 text-[#0d9488]" />
            Call Owner
          </a>
          <a
            href={buildWhatsAppInquiryUrl({ phone: pg.contact_phone, pgName: pg.name })}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            WhatsApp
          </a>
        </div>
      )}
    </div>
  );
}
