'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Building2,
  Inbox,
  Star,
  QrCode,
  Edit3,
  ExternalLink,
  Phone,
  MessageCircle,
  Loader2,
  Lock,
  MapPin,
} from 'lucide-react';
import {
  INQUIRY_STATUSES,
  LISTING_STATUS_META,
  PAYMENT_STATUS_META,
  FALLBACK_PG_IMAGE,
} from '@/lib/constants';
import { buildWhatsAppInquiryUrl, formatDate, formatINR, getGenderLabel } from '@/lib/format';
import { DEMO_ACCOUNTS, useAuth } from '@/components/AuthContext';
import { useToast } from '@/components/ToastProvider';
import ListingForm from '@/components/ListingForm';
import PaymentInstructionsCard from '@/components/PaymentInstructionsCard';

export default function OwnerDashboardPage() {
  const { user, loading: authLoading, isSupabaseMode, signInDemo, getAuthHeaders } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState('listings'); // 'listings' | 'inquiries' | 'reviews' | 'fees'
  const [data, setData] = useState({ pgs: [], inquiries: [], reviews: [], mode: 'demo' });
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingPg, setEditingPg] = useState(null);

  const loadData = useCallback(async () => {
    if (!user || (user.role !== 'owner' && user.role !== 'admin')) return;
    setLoading(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/owner/data', { headers });
      const json = await res.json();
      if (res.ok) {
        setData({
          pgs: json.pgs || [],
          inquiries: json.inquiries || [],
          reviews: json.reviews || [],
          mode: json.mode || 'demo',
        });
      }
    } catch {
      toast('Could not load dashboard data', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, getAuthHeaders, toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleInquiryStatus = async (inquiryId, status) => {
    try {
      const headers = {
        'Content-Type': 'application/json',
        ...(await getAuthHeaders()),
      };
      const res = await fetch(`/api/inquiries/${inquiryId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      setData((prev) => ({
        ...prev,
        inquiries: prev.inquiries.map((inq) =>
          inq.id === inquiryId ? { ...inq, status } : inq
        ),
      }));
      toast(`Inquiry marked as ${status.replace('_', ' ')}`, 'success');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  if (authLoading) {
    return (
      <div className="flex-1 flex items-center justify-center py-24 text-slate-500 gap-2 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-[#0d9488]" />
        Loading Owner Dashboard…
      </div>
    );
  }

  if (!user || (user.role !== 'owner' && user.role !== 'admin')) {
    return (
      <div className="flex-1 bg-slate-50 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-lg space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-50 text-[#0d9488] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#0f2942]">PG Owner Dashboard</h1>
          <p className="text-sm text-slate-500">
            Sign in as a PG Owner to list properties, manage room price charts, upload photos,
            submit manual UPI fees, and respond to tenant inquiries.
          </p>
          <div className="space-y-2 pt-2">
            <Link
              href="/auth"
              className="block w-full py-3 rounded-xl bg-[#0f2942] hover:bg-[#0d9488] text-white text-sm font-bold transition"
            >
              Sign In / Register as PG Owner
            </Link>
            {!isSupabaseMode && (
              <button
                type="button"
                onClick={() => signInDemo(DEMO_ACCOUNTS[0])}
                className="block w-full py-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#0f766e] text-xs font-bold transition cursor-pointer"
              >
                Continue as Demo Owner (Rajesh Nair)
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const newInquiriesCount = data.inquiries.filter((i) => i.status === 'new').length;
  const liveCount = data.pgs.filter((p) => p.listing_status === 'live').length;

  return (
    <div className="max-w-[1320px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#0d9488]">
            Owner Portal · {data.mode === 'supabase' ? 'Supabase Live' : 'Local Demo Store'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0f2942] tracking-tight mt-0.5">
            Welcome, {user.name}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage listings, room-wise rent charts, manual UPI verification, and direct leads.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingPg(null);
            setShowForm(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0d9488] hover:bg-[#0f766e] text-white text-sm font-bold shadow-md transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Submit New PG
        </button>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Listings', value: data.pgs.length, sub: `${liveCount} live on map` },
          {
            label: 'Pending Approval',
            value: data.pgs.filter((p) => p.listing_status === 'pending_approval').length,
            sub: 'Awaiting fee verification',
          },
          { label: 'Total Inquiries', value: data.inquiries.length, sub: `${newInquiriesCount} new unread` },
          { label: 'Tenant Reviews', value: data.reviews.length, sub: 'Across your PGs' },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <span className="text-xs font-semibold text-slate-500">{kpi.label}</span>
            <p className="text-2xl sm:text-3xl font-extrabold text-[#0f2942] mt-1">{kpi.value}</p>
            <p className="text-[11px] text-teal-700 font-medium mt-0.5">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Form Modal / Panel */}
      {showForm && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xl">
          <ListingForm
            mode="owner"
            initialData={editingPg}
            onCancel={() => {
              setShowForm(false);
              setEditingPg(null);
            }}
            onSuccess={() => {
              setShowForm(false);
              setEditingPg(null);
              loadData();
            }}
          />
        </div>
      )}

      {/* Tabs */}
      {!showForm && (
        <>
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            {[
              { id: 'listings', label: 'My Listings', icon: Building2, badge: data.pgs.length },
              { id: 'inquiries', label: 'Inquiries & Leads', icon: Inbox, badge: newInquiriesCount || null },
              { id: 'reviews', label: 'Reviews', icon: Star, badge: data.reviews.length || null },
              { id: 'fees', label: 'UPI / Fee Instructions', icon: QrCode },
            ].map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition cursor-pointer ${
                    active
                      ? 'bg-[#0f2942] text-white shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {t.label}
                  {t.badge ? (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        active ? 'bg-teal-400 text-[#0f2942]' : 'bg-white text-[#0f2942]'
                      }`}
                    >
                      {t.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="py-12 flex justify-center text-slate-400 gap-2 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-[#0d9488]" />
              Refreshing…
            </div>
          ) : tab === 'listings' ? (
            <div className="grid grid-cols-1 gap-4">
              {data.pgs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
                  <Building2 className="w-10 h-10 text-slate-300 mx-auto" />
                  <h3 className="font-bold text-lg text-[#0f2942]">No listings yet</h3>
                  <p className="text-sm text-slate-500">
                    Submit your first PG with photos, map pin, and room-wise price chart.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowForm(true)}
                    className="px-5 py-2.5 rounded-full bg-[#0d9488] text-white text-sm font-bold cursor-pointer"
                  >
                    + Submit New PG
                  </button>
                </div>
              ) : (
                data.pgs.map((pg) => {
                  const statusMeta =
                    LISTING_STATUS_META[pg.listing_status] || LISTING_STATUS_META.draft;
                  const payMeta = pg.listing_payment
                    ? PAYMENT_STATUS_META[pg.listing_payment.status]
                    : null;

                  return (
                    <div
                      key={pg.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-col md:flex-row gap-4 hover:shadow-md transition"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={pg.cover_photo || FALLBACK_PG_IMAGE}
                        alt={pg.name}
                        className="w-full md:w-48 h-36 rounded-xl object-cover bg-slate-100 shrink-0"
                      />

                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1.5">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusMeta.color}`}
                            >
                              {statusMeta.label}
                            </span>
                            {payMeta && (
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${payMeta.color}`}
                              >
                                Fee {formatINR(pg.listing_payment.amount)}: {payMeta.label}
                              </span>
                            )}
                            <span className="text-xs text-slate-400 font-medium">
                              {getGenderLabel(pg.gender_type)}
                            </span>
                          </div>
                          <h3 className="text-lg font-extrabold text-[#0f2942] truncate">
                            {pg.name}
                          </h3>
                          <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3.5 h-3.5 text-[#0d9488]" />
                            {pg.area}, {pg.city}
                          </p>
                          {pg.listing_payment?.utr_reference && (
                            <p className="text-xs font-mono text-slate-500 mt-1">
                              UTR: {pg.listing_payment.utr_reference}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                          <span className="text-sm font-bold text-[#0f2942]">
                            From {formatINR(pg.starting_rent)}/mo ·{' '}
                            <span className="text-slate-500 font-medium">
                              {pg.room_types?.length || 0} room plans
                            </span>
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPg(pg);
                                setShowForm(true);
                              }}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 hover:border-[#0d9488] text-xs font-bold text-[#0f2942] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Edit Details &amp; Rooms
                            </button>
                            {pg.listing_status === 'live' && (
                              <Link
                                href={`/pg/${pg.slug}`}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#0f766e] text-xs font-bold"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                View Live Page
                              </Link>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          ) : tab === 'inquiries' ? (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              {data.inquiries.length === 0 ? (
                <div className="p-12 text-center text-sm text-slate-500">
                  No tenant inquiries yet. Live listings receive inquiries directly here.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Visitor</th>
                        <th className="px-4 py-3">PG / Room</th>
                        <th className="px-4 py-3">Move-in &amp; Message</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Quick Contact</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.inquiries.map((inq) => (
                        <tr key={inq.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3.5">
                            <p className="font-bold text-[#0f2942]">{inq.visitor_name}</p>
                            <p className="text-xs text-slate-500">{inq.visitor_phone}</p>
                            {inq.visitor_email && (
                              <p className="text-[11px] text-slate-400">{inq.visitor_email}</p>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="font-semibold text-[#0f2942] text-xs">{inq.pg_name}</p>
                            <p className="text-xs text-teal-700 font-medium mt-0.5">
                              {inq.preferred_room || 'Any room'}
                            </p>
                          </td>
                          <td className="px-4 py-3.5 max-w-xs">
                            <p className="text-xs font-semibold text-slate-600">
                              {inq.move_in_date ? `Move-in: ${inq.move_in_date}` : 'Flexible'}
                            </p>
                            {inq.message && (
                              <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                                {inq.message}
                              </p>
                            )}
                            <p className="text-[10px] text-slate-400 mt-1">
                              {formatDate(inq.created_at)}
                            </p>
                          </td>
                          <td className="px-4 py-3.5">
                            <select
                              value={inq.status}
                              onChange={(e) => handleInquiryStatus(inq.id, e.target.value)}
                              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0f2942] cursor-pointer"
                            >
                              {INQUIRY_STATUSES.map((st) => (
                                <option key={st.value} value={st.value}>
                                  {st.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-1.5">
                              <a
                                href={`tel:${inq.visitor_phone}`}
                                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0f2942]"
                                title="Call visitor"
                              >
                                <Phone className="w-3.5 h-3.5" />
                              </a>
                              <a
                                href={buildWhatsAppInquiryUrl({
                                  phone: inq.visitor_phone,
                                  pgName: inq.pg_name,
                                })}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700"
                                title="WhatsApp visitor"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : tab === 'reviews' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {data.reviews.length === 0 ? (
                <div className="md:col-span-2 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
                  No tenant reviews yet.
                </div>
              ) : (
                data.reviews.map((rev) => (
                  <div key={rev.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-sm text-[#0f2942]">{rev.user_name}</p>
                        <p className="text-[11px] text-teal-700 font-semibold">{rev.pg_name}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-xs font-bold">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {rev.rating}.0
                      </span>
                    </div>
                    <p className="text-sm text-slate-600">{rev.comment}</p>
                    <p className="text-[11px] text-slate-400">{formatDate(rev.created_at)}</p>
                  </div>
                ))
              )}
            </div>
          ) : (
            <PaymentInstructionsCard pgName="My OroHomes Listing" />
          )}
        </>
      )}
    </div>
  );
}
