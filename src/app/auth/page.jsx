'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { MapPin, ShieldCheck, Building2, User, ArrowRight, Sparkles } from 'lucide-react';
import { DEMO_ACCOUNTS, useAuth } from '@/components/AuthContext';
import { useToast } from '@/components/ToastProvider';

export default function AuthPage() {
  const router = useRouter();
  const { signIn, signUp, signInDemo, isSupabaseMode } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState('signin'); // 'signin' | 'signup'
  const [roleChoice, setRoleChoice] = useState('owner');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [submitting, setSubmitting] = useState(false);

  const redirectForRole = (role) => {
    if (role === 'admin') router.push('/admin/dashboard');
    else if (role === 'owner') router.push('/owner/dashboard');
    else router.push('/search');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (tab === 'signin') {
        const user = await signIn(form.email, form.password);
        toast('Welcome back to OroHomes!', 'success');
        redirectForRole(user?.role || 'owner');
      } else {
        await signUp({
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          role: roleChoice,
        });
        toast('Account created successfully!', 'success');
        redirectForRole(roleChoice);
      }
    } catch (err) {
      toast(err.message || 'Authentication failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = (account) => {
    signInDemo(account);
    toast(`Signed in as ${account.label}`, 'success');
    redirectForRole(account.role);
  };

  return (
    <div className="flex-1 bg-slate-50 py-12 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-flex items-center gap-2 mb-1">
            <div className="w-10 h-10 rounded-xl bg-[#0f2942] text-white flex items-center justify-center shadow-sm">
              <MapPin className="w-5 h-5" />
            </div>
            <span className="text-2xl font-extrabold text-[#0f2942] tracking-tight">
              Oro<span className="text-[#0d9488]">Homes</span>
            </span>
          </Link>
          <h1 className="text-2xl font-extrabold text-[#0f2942]">
            {tab === 'signin' ? 'Sign in to your account' : 'Create your OroHomes account'}
          </h1>
          <p className="text-sm text-slate-500">
            Manage PG listings, track tenant inquiries, or verify manual listing fees.
          </p>
        </div>

        {/* Instant Demo Access (when Supabase env vars are not yet connected) */}
        {!isSupabaseMode && (
          <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e]">
              <Sparkles className="w-3.5 h-3.5" />
              Instant Demo Access (Local Store Active)
            </div>
            <p className="text-xs text-slate-600">
              Supabase keys aren’t connected yet. Pick a role to explore every dashboard live:
            </p>
            <div className="grid grid-cols-1 gap-2">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon =
                  acc.role === 'admin' ? ShieldCheck : acc.role === 'owner' ? Building2 : User;
                return (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => handleDemoLogin(acc)}
                    className="flex items-center justify-between gap-3 w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:border-[#0d9488] hover:shadow-sm transition text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 text-[#0f2942] flex items-center justify-center">
                        <Icon className="w-4 h-4 text-[#0d9488]" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#0f2942] leading-tight">{acc.label}</p>
                        <p className="text-[11px] text-slate-400">{acc.email}</p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Standard Email/Password Card */}
        <div className="rounded-3xl bg-white border border-slate-200 shadow-xl shadow-slate-200/60 p-6 space-y-5">
          <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setTab('signin')}
              className={`py-2 rounded-lg text-sm font-bold transition cursor-pointer ${
                tab === 'signin' ? 'bg-white text-[#0f2942] shadow-sm' : 'text-slate-500'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setTab('signup')}
              className={`py-2 rounded-lg text-sm font-bold transition cursor-pointer ${
                tab === 'signup' ? 'bg-white text-[#0f2942] shadow-sm' : 'text-slate-500'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {tab === 'signup' && (
              <>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { value: 'owner', label: 'PG Owner' },
                    { value: 'user', label: 'Tenant' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setRoleChoice(opt.value)}
                      className={`py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                        roleChoice === opt.value
                          ? 'bg-[#0f2942] text-white border-[#0f2942]'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      I am a {opt.label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Full Name"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30"
                />
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="Phone Number (+91 ...)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30"
                />
              </>
            )}

            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="Email address"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30"
            />
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Password"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30"
            />

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition cursor-pointer"
            >
              {submitting
                ? 'Please wait…'
                : tab === 'signin'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
