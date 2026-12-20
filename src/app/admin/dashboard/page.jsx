'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Plus,
  CheckCircle2,
  XCircle,
  Gift,
  Building2,
  Inbox,
  Star,
  IndianRupee,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Edit3,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import {
  FALLBACK_PG_IMAGE,
  LISTING_STATUS_META,
  PAYMENT_STATUS_META,
} from '@/lib/constants';
import { formatDate, formatINR, getGenderLabel } from '@/lib/format';
import { DEMO_ACCOUNTS, useAuth } from '@/components/AuthContext';
import { useToast } from '@/components/ToastProvider';
import ListingForm from '@/components/ListingForm';

export default function AdminDashboardPage() {
  const { user, loading: authLoading, isSupabaseMode, signInDemo, getAuthHeaders } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState('pending'); // 'pending' | 'all' | 'inquiries' | 'reviews'
  const [overview, setOverview] = useState({
    mode: 'demo',
    kpis: { liveCount: 0, pendingCount: 0, totalInquiries: 0, verifiedRevenue: 0, waivedCount: 0 },
    pgs: [],
    pendingPgs: [],
    inquiries: [],
    reviews: [],
  });
  const [loading, setLoading] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingPg, setEditingPg] = useState(null);
  const [processingId, setProcessingId] = useState(null);

  const loadOverview = useCallback(async () => {
    if (!user || user.role !== 'admin') return;
    setLoading(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch('/api/admin/overview', { headers });
      const data = await res.json();
      if (res.ok) {
        setOverview(data);
      }
    } catch {
      toast('Could not load admin overview', 'error');
    } finally {
      setLoading(false);
    }
  }, [user, getAuthHeaders, toast]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleApproval = async (pgId, paymentStatus, listingStatus) => {
    setProcessingId(pgId);
    try {
      const headers = {
        'Content-Type': 'application/json',
        ...(await getAuthHeaders()),
      };
      const res = await fetch(`/api/admin/approve/${pgId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          payment_status: paymentStatus,
          listing_status: listingStatus,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Action failed');
      toast(
        paymentStatus === 'rejected'
          ? 'Listing rejected.'
          : paymentStatus === 'waived'
          ? 'Fee waived & PG published live on map!'
          : 'Payment verified & PG published live on map!',
        'success'
      );
      loadOverview();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setProcessingId(null);
    }
  };

  const handleDeletePg = async (pgId, name) => {
    if (!window.confirm(`Permanently delete "${name}"?`)) return;
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`/api/pgs/${pgId}`, { method: 'DELETE', headers });
      if (!res.ok) throw new Error('Delete failed');
      toast('PG listing deleted.', 'success');
      loadOverview();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleToggleReview = async (reviewId, currentVisible) => {
    try {
      const headers = {
        'Content-Type': 'application/json',
        ...(await getAuthHeaders()),
      };
      const res = await fetch('/api/reviews', {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ id: reviewId, is_visible: !currentVisible }),
      });
      if (!res.ok) throw new Error('Failed to moderate review');
      toast(currentVisible ? 'Review hidden from public.' : 'Review restored to public.', 'success');
      loadOverview();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  if (authLoading) {
    return (
      <div className="flex-1 flex items-center justify-center py-24 text-slate-500 gap-2 text-sm">
        <Loader2 className="w-5 h-5 animate-spin text-[#0d9488]" />
        Loading Admin Panel…
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="flex-1 bg-slate-50 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 text-center shadow-lg space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#0f2942] text-teal-300 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-[#0f2942]">OroHomes Admin Panel</h1>
          <p className="text-sm text-slate-500">
            Verify manual ₹500–₹1,000 UPI/QR listing fees, approve or reject PGs, create
            listings directly after offline confirmation, and moderate reviews.
          </p>
          <div className="space-y-2 pt-2">
            <Link
              href="/auth"
              className="block w-full py-3 rounded-xl bg-[#0f2942] hover:bg-[#0d9488] text-white text-sm font-bold transition"
            >
              Sign In as Admin
            </Link>
            {!isSupabaseMode && (
              <button
                type="button"
                onClick={() => signInDemo(DEMO_ACCOUNTS[1])}
                className="block w-full py-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-[#0f766e] text-xs font-bold transition cursor-pointer"
              >
                Continue as Demo Admin
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0d9488]">
            <ShieldCheck className="w-4 h-4" />
            OroHomes Admin · {overview.mode === 'supabase' ? 'Supabase Live' : 'Local Demo Store'}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0f2942] tracking-tight mt-0.5">
            Verification &amp; Operations Console
          </h1>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingPg(null);
            setShowCreateForm(true);
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#0f2942] hover:bg-[#0d9488] text-white text-sm font-bold shadow-md transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Manually Create PG
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold text-slate-500">Live PGs on Map</span>
            <Building2 className="w-4 h-4 text-[#0d9488]" />
          </div>
          <p className="text-3xl font-extrabold text-[#0f2942] mt-1">{overview.kpis.liveCount}</p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-800">Pending Approvals</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-3xl font-extrabold text-amber-900 mt-1">{overview.kpis.pendingCount}</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Inquiries</span>
            <Inbox className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-3xl font-extrabold text-[#0f2942] mt-1">
            {overview.kpis.totalInquiries}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-800">Verified Fee Revenue</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-extrabold text-emerald-900 mt-1">
            {formatINR(overview.kpis.verifiedRevenue)}
          </p>
          <p className="text-[11px] text-emerald-700 mt-0.5">
            + {overview.kpis.waivedCount} partner waived
          </p>
        </div>
      </div>

      {/* Create / Edit Form */}
      {showCreateForm && (
        <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-xl">
          <ListingForm
            mode="admin"
            initialData={editingPg}
            onCancel={() => {
              setShowCreateForm(false);
              setEditingPg(null);
            }}
            onSuccess={() => {
              setShowCreateForm(false);
              setEditingPg(null);
              loadOverview();
            }}
          />
        </div>
      )}

      {/* Tabs */}
      {!showCreateForm && (
        <>
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            {[
              { id: 'pending', label: 'Pending Approvals', badge: overview.kpis.pendingCount },
              { id: 'all', label: 'All Listings', badge: overview.pgs.length },
              { id: 'inquiries', label: 'All Inquiries', badge: overview.inquiries.length },
              { id: 'reviews', label: 'Moderate Reviews', badge: overview.reviews.length },
            ].map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition cursor-pointer ${
                    active ? 'bg-[#0f2942] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t.label}
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                      active ? 'bg-teal-400 text-[#0f2942]' : 'bg-white text-[#0f2942]'
                    }`}
                  >
                    {t.badge}
                  </span>
                </button>
              );
            })}
          </div>

          {loading ? (
            <div className="py-12 flex justify-center text-slate-400 gap-2 text-sm">
              <Loader2 className="w-5 h-5 animate-spin text-[#0d9488]" />
              Loading records…
            </div>
          ) : tab === 'pending' ? (
            <div className="space-y-4">
              {overview.pendingPgs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                  <h3 className="font-bold text-lg text-[#0f2942]">All caught up!</h3>
                  <p className="text-sm text-slate-500">
                    No pending PG listings or manual UPI UTRs waiting for verification.
                  </p>
                </div>
              ) : (
                overview.pendingPgs.map((pg) => (
                  <div
                    key={pg.id}
                    className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm flex flex-col lg:flex-row gap-5"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={pg.cover_photo || FALLBACK_PG_IMAGE}
                      alt={pg.name}
                      className="w-full lg:w-52 h-36 rounded-xl object-cover bg-slate-100 shrink-0"
                    />
                    <div className="flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                          Pending Manual Verification
                        </span>
                        <span className="text-xs text-slate-400 font-medium">
                          {getGenderLabel(pg.gender_type)} · {pg.area}, {pg.city}
                        </span>
                      </div>
                      <h3 className="text-lg font-extrabold text-[#0f2942]">{pg.name}</h3>
                      <p className="text-xs text-slate-600">{pg.address}</p>

                      <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs">
                        <span>
                          Fee Amount:{' '}
                          <strong className="text-[#0f2942]">
                            {formatINR(pg.listing_payment?.amount || 750)}
                          </strong>
                        </span>
                        <span>
                          UTR / Ref ID:{' '}
                          <strong className="font-mono text-[#0f766e]">
                            {pg.listing_payment?.utr_reference || 'Not submitted yet'}
                          </strong>
                        </span>
                        <span>
                          Owner:{' '}
                          <strong className="text-[#0f2942]">
                            {pg.owner?.email || pg.contact_email || '—'}
                          </strong>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <button
                          type="button"
                          disabled={processingId === pg.id}
                          onClick={() => handleApproval(pg.id, 'verified', 'live')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          Verify Payment &amp; Publish Live
                        </button>
                        <button
                          type="button"
                          disabled={processingId === pg.id}
                          onClick={() => handleApproval(pg.id, 'waived', 'live')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                        >
                          <Gift className="w-4 h-4" />
                          Waive Fee &amp; Publish
                        </button>
                        <button
                          type="button"
                          disabled={processingId === pg.id}
                          onClick={() => handleApproval(pg.id, 'rejected', 'rejected')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                        >
                          <XCircle className="w-4 h-4" />
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : tab === 'all' ? (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Listing</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Payment / UTR</th>
                      <th className="px-4 py-3">Starting Rent</th>
                      <th className="px-4 py-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.pgs.map((pg) => {
                      const sm = LISTING_STATUS_META[pg.listing_status] || LISTING_STATUS_META.draft;
                      const pm = pg.listing_payment
                        ? PAYMENT_STATUS_META[pg.listing_payment.status]
                        : null;
                      return (
                        <tr key={pg.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3">
                            <p className="font-bold text-[#0f2942]">{pg.name}</p>
                            <p className="text-xs text-slate-500">
                              {pg.area}, {pg.city}
                              {pg.created_by_admin && (
                                <span className="ml-2 px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-bold text-slate-600">
                                  Admin Created
                                </span>
                              )}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${sm.color}`}>
                              {sm.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            {pm ? (
                              <div>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${pm.color}`}>
                                  {formatINR(pg.listing_payment.amount)} · {pm.label}
                                </span>
                                {pg.listing_payment.utr_reference && (
                                  <p className="font-mono text-[11px] text-slate-500 mt-1">
                                    {pg.listing_payment.utr_reference}
                                  </p>
                                )}
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-4 py-3 font-bold text-[#0f2942]">
                            {formatINR(pg.starting_rent)}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingPg(pg);
                                  setShowCreateForm(true);
                                }}
                                className="p-1.5 rounded-lg border border-slate-200 hover:border-[#0d9488] text-slate-600 hover:text-[#0d9488] cursor-pointer"
                                title="Edit"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              {pg.listing_status === 'live' && (
                                <Link
                                  href={`/pg/${pg.slug}`}
                                  className="p-1.5 rounded-lg bg-teal-50 text-[#0f766e]"
                                  title="View Live"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </Link>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeletePg(pg.id, pg.name)}
                                className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : tab === 'inquiries' ? (
            <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Tenant</th>
                      <th className="px-4 py-3">Listing</th>
                      <th className="px-4 py-3">Preferred Room</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {overview.inquiries.map((inq) => (
                      <tr key={inq.id}>
                        <td className="px-4 py-3">
                          <p className="font-bold text-[#0f2942]">{inq.visitor_name}</p>
                          <p className="text-xs text-slate-500">{inq.visitor_phone}</p>
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold text-[#0f2942]">
                          {inq.pg_name}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {inq.preferred_room || 'Any room'}
                        </td>
                        <td className="px-4 py-3 text-xs font-bold uppercase text-teal-700">
                          {inq.status.replace('_', ' ')}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {formatDate(inq.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {overview.reviews.map((rev) => (
                <div
                  key={rev.id}
                  className={`rounded-2xl border p-4 space-y-2 ${
                    rev.is_visible === false
                      ? 'bg-slate-50 border-slate-200 opacity-70'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm text-[#0f2942]">{rev.user_name}</p>
                      <p className="text-[11px] font-semibold text-teal-700">{rev.pg_name}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-xs font-bold">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {rev.rating}.0
                      </span>
                      <button
                        type="button"
                        onClick={() => handleToggleReview(rev.id, rev.is_visible !== false)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer"
                      >
                        {rev.is_visible === false ? (
                          <>
                            <Eye className="w-3 h-3" /> Show
                          </>
                        ) : (
                          <>
                            <EyeOff className="w-3 h-3" /> Hide
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <p className="text-sm text-slate-600">{rev.comment}</p>
                  <p className="text-[11px] text-slate-400">{formatDate(rev.created_at)}</p>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
