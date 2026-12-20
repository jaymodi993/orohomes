'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  MapPin,
  ShieldCheck,
  Building2,
  User,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Mail,
  KeyRound,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  RefreshCw,
  ShieldAlert,
  Check,
  X,
} from 'lucide-react';
import { DEMO_ACCOUNTS, useAuth } from '@/components/AuthContext';
import { useToast } from '@/components/ToastProvider';
import { evaluatePasswordStrength } from '@/lib/passwordPolicy';

function PasswordStrengthMeter({ password, email }) {
  const analysis = useMemo(
    () => evaluatePasswordStrength(password, email),
    [password, email]
  );

  if (!password) return null;

  const barColors = [
    'bg-rose-500',
    'bg-rose-500',
    'bg-amber-500',
    'bg-yellow-500',
    'bg-emerald-500',
    'bg-teal-600',
  ];

  const rules = [
    { ok: analysis.checks.minLength, text: '8+ chars' },
    { ok: analysis.checks.hasUpper, text: 'Uppercase' },
    { ok: analysis.checks.hasLower, text: 'Lowercase' },
    { ok: analysis.checks.hasNumber, text: 'Number' },
    { ok: analysis.checks.hasSpecial, text: 'Symbol (!@#)' },
  ];

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="text-slate-500">Password strength</span>
        <span
          className={
            analysis.isValid
              ? 'text-emerald-700'
              : analysis.score <= 2
              ? 'text-rose-600'
              : 'text-amber-700'
          }
        >
          {analysis.label}
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1">
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-colors ${
              i <= analysis.score ? barColors[analysis.score] : 'bg-slate-200'
            }`}
          />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-3 gap-y-1 pt-0.5">
        {rules.map((r) => (
          <span
            key={r.text}
            className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
              r.ok ? 'text-emerald-700' : 'text-slate-400'
            }`}
          >
            {r.ok ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
            {r.text}
          </span>
        ))}
      </div>
    </div>
  );
}

function AuthPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    signIn,
    signUp,
    signInDemo,
    sendPasswordResetOtp,
    verifyPasswordResetOtp,
    updatePassword,
    passwordRecoveryActive,
    clearPasswordRecovery,
    isSupabaseMode,
  } = useAuth();
  const { toast } = useToast();

  // 'signin' | 'signup' | 'forgot_email' | 'forgot_otp' | 'forgot_new_password'
  const [view, setView] = useState('signin');
  const [roleChoice, setRoleChoice] = useState('owner');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);

  // Forgot password OTP state
  const [resetEmail, setResetEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resendTimer, setResendTimer] = useState(0);
  const [securityAlert, setSecurityAlert] = useState('');
  const [lockoutTimer, setLockoutTimer] = useState(0);

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const mode = searchParams.get('mode');
    if (passwordRecoveryActive || mode === 'reset') {
      setView('forgot_new_password');
    }
  }, [passwordRecoveryActive, searchParams]);

  useEffect(() => {
    if (resendTimer <= 0) return undefined;
    const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  useEffect(() => {
    if (lockoutTimer <= 0) return undefined;
    const t = setTimeout(() => setLockoutTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [lockoutTimer]);

  const redirectForRole = (role) => {
    if (role === 'admin') router.push('/admin/dashboard');
    else if (role === 'owner') router.push('/owner/dashboard');
    else router.push('/search');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSecurityAlert('');
    setSubmitting(true);
    try {
      if (view === 'signin') {
        const user = await signIn(form.email, form.password);
        toast('Welcome back to OroHomes!', 'success');
        redirectForRole(user?.role || 'user');
      } else {
        if (form.password !== form.confirmPassword) {
          throw new Error('Passwords do not match.');
        }
        const strength = evaluatePasswordStrength(form.password, form.email);
        if (!strength.isValid) {
          throw new Error(strength.error);
        }
        const data = await signUp({
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          role: roleChoice,
        });
        if (isSupabaseMode && !data?.session) {
          toast('Account created! Please check your Gmail to confirm your email address.', 'success');
          setView('signin');
        } else {
          toast('Account created successfully!', 'success');
          redirectForRole(roleChoice);
        }
      }
    } catch (err) {
      setSecurityAlert(err.message || 'Authentication failed.');
      toast(err.message || 'Authentication failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setSecurityAlert('');
    const target = resetEmail.trim();
    if (!target) {
      toast('Please enter your Gmail / email address.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await sendPasswordResetOtp(target);
      toast(res.message || 'If registered, a 6-digit OTP has been sent to your Gmail.', 'success');
      setResendTimer(60);
      setOtpCode('');
      setView('forgot_otp');
    } catch (err) {
      if (err.retryAfter) setLockoutTimer(err.retryAfter);
      setSecurityAlert(err.message || 'Could not send OTP.');
      toast(err.message || 'Could not send OTP.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setSecurityAlert('');
    setSubmitting(true);
    try {
      await verifyPasswordResetOtp(resetEmail, otpCode);
      toast('OTP verified! Now set your strong new password.', 'success');
      setView('forgot_new_password');
    } catch (err) {
      if (err.locked && err.retryAfter) {
        setLockoutTimer(err.retryAfter);
      }
      setOtpCode('');
      setSecurityAlert(err.message || 'Invalid or expired OTP code.');
      toast(err.message || 'Invalid or expired OTP code.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setSecurityAlert('');
    const strength = evaluatePasswordStrength(newPassword, resetEmail);
    if (!strength.isValid) {
      setSecurityAlert(strength.error);
      toast(strength.error, 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      setSecurityAlert('Passwords do not match.');
      toast('Passwords do not match.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const updatedUser = await updatePassword(newPassword, resetEmail);
      toast('Password updated! Other active sessions were signed out for safety.', 'success');
      setNewPassword('');
      setConfirmPassword('');
      setOtpCode('');
      redirectForRole(updatedUser?.role || 'user');
    } catch (err) {
      setSecurityAlert(err.message || 'Could not update password.');
      toast(err.message || 'Could not update password.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBackToSignIn = () => {
    clearPasswordRecovery();
    setView('signin');
    setSecurityAlert('');
    setOtpCode('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleDemoLogin = (account) => {
    signInDemo(account);
    toast(`Signed in as ${account.label}`, 'success');
    redirectForRole(account.role);
  };

  const isForgotFlow = view.startsWith('forgot_');

  return (
    <div className="flex-1 bg-slate-50 py-12 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-md space-y-5">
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
            {view === 'signin'
              ? 'Sign in to your account'
              : view === 'signup'
              ? 'Create your OroHomes account'
              : view === 'forgot_email'
              ? 'Forgot your password?'
              : view === 'forgot_otp'
              ? 'Enter Gmail OTP code'
              : 'Set a strong new password'}
          </h1>
          <p className="text-sm text-slate-500">
            {view === 'forgot_email'
              ? 'Enter your registered Gmail address to receive a single-use 6-digit OTP.'
              : view === 'forgot_otp'
              ? `Enter the 6-digit encrypted OTP sent to ${resetEmail || 'your email'}.`
              : view === 'forgot_new_password'
              ? 'All other active sessions will be signed out once updated.'
              : 'Protected with bcrypt encryption, hashed OTPs, and brute-force lockout.'}
          </p>
        </div>

        {/* Instant Demo Access (only when Supabase env vars are absent) */}
        {!isSupabaseMode && !isForgotFlow && (
          <div className="rounded-2xl border border-teal-200 bg-teal-50/70 p-4 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0f766e]">
              <Sparkles className="w-3.5 h-3.5" />
              Instant Demo Access (Local Store Active)
            </div>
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

        {/* Main Card */}
        <div className="rounded-3xl bg-white border border-slate-200 shadow-xl shadow-slate-200/60 p-6 space-y-5">
          {securityAlert && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {securityAlert}
                {lockoutTimer > 0 && ` (${Math.floor(lockoutTimer / 60)}m ${lockoutTimer % 60}s)`}
              </span>
            </div>
          )}

          {!isForgotFlow ? (
            <>
              <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setSecurityAlert('');
                    setView('signin');
                  }}
                  className={`py-2 rounded-lg text-sm font-bold transition cursor-pointer ${
                    view === 'signin' ? 'bg-white text-[#0f2942] shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSecurityAlert('');
                    setView('signup');
                  }}
                  className={`py-2 rounded-lg text-sm font-bold transition cursor-pointer ${
                    view === 'signup' ? 'bg-white text-[#0f2942] shadow-sm' : 'text-slate-500'
                  }`}
                >
                  Create Account
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {view === 'signup' && (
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
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
                    />
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="Phone Number (+91 ...)"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
                    />
                  </>
                )}

                <input
                  type="email"
                  required
                  autoComplete="email"
                  spellCheck={false}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="Email address (e.g., name@gmail.com)"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
                />

                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    spellCheck={false}
                    autoComplete={view === 'signin' ? 'current-password' : 'new-password'}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Password"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {view === 'signup' && (
                  <>
                    <PasswordStrengthMeter password={form.password} email={form.email} />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      spellCheck={false}
                      autoComplete="new-password"
                      value={form.confirmPassword}
                      onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                      placeholder="Confirm Password"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
                    />
                  </>
                )}

                {view === 'signin' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setSecurityAlert('');
                        setResetEmail(form.email || '');
                        setView('forgot_email');
                      }}
                      className="text-xs font-semibold text-[#0d9488] hover:text-[#0f766e] hover:underline cursor-pointer"
                    >
                      Forgot password? (Send OTP to Gmail)
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition cursor-pointer"
                >
                  {submitting
                    ? 'Please wait…'
                    : view === 'signin'
                    ? 'Sign In'
                    : 'Create Account'}
                </button>
              </form>
            </>
          ) : (
            <div className="space-y-5">
              {/* Step Indicator */}
              <div className="flex items-center justify-between text-[11px] font-bold">
                {[
                  { id: 'forgot_email', label: '1. Gmail' },
                  { id: 'forgot_otp', label: '2. OTP Code' },
                  { id: 'forgot_new_password', label: '3. New Password' },
                ].map((step, i) => {
                  const currentIdx = ['forgot_email', 'forgot_otp', 'forgot_new_password'].indexOf(view);
                  const active = i === currentIdx;
                  const done = i < currentIdx;
                  return (
                    <div
                      key={step.id}
                      className={`flex items-center gap-1 ${
                        active ? 'text-[#0d9488]' : done ? 'text-emerald-600' : 'text-slate-400'
                      }`}
                    >
                      {done && <CheckCircle2 className="w-3.5 h-3.5" />}
                      <span>{step.label}</span>
                    </div>
                  );
                })}
              </div>

              {view === 'forgot_email' && (
                <form onSubmit={handleSendOtp} className="space-y-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Registered Gmail / Email Address
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        spellCheck={false}
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="you@gmail.com"
                        className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || lockoutTimer > 0}
                    className="w-full py-3 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition cursor-pointer"
                  >
                    {submitting ? 'Sending OTP…' : 'Send 6-Digit OTP to Gmail'}
                  </button>
                </form>
              )}

              {view === 'forgot_otp' && (
                <form onSubmit={handleVerifyOtp} className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      6-Digit Verification OTP
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        spellCheck={false}
                        maxLength={8}
                        required
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 8))}
                        placeholder="• • • • • •"
                        className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-3 text-center text-lg font-mono font-bold tracking-[0.4em] text-[#0f2942] focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
                      />
                    </div>
                    <p className="text-[11px] text-slate-500">
                      Single-use encrypted code. Locked for 15 min after 5 invalid attempts.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting || otpCode.length < 6 || lockoutTimer > 0}
                    className="w-full py-3 rounded-xl bg-[#0d9488] hover:bg-[#0f766e] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition cursor-pointer"
                  >
                    {submitting ? 'Verifying OTP…' : 'Verify OTP'}
                  </button>

                  <div className="flex items-center justify-between text-xs pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSecurityAlert('');
                        setView('forgot_email');
                      }}
                      className="text-slate-500 hover:text-[#0f2942] font-semibold cursor-pointer"
                    >
                      Change email
                    </button>
                    <button
                      type="button"
                      disabled={resendTimer > 0 || submitting || lockoutTimer > 0}
                      onClick={() => handleSendOtp()}
                      className="inline-flex items-center gap-1 font-semibold text-[#0d9488] hover:underline disabled:text-slate-400 disabled:no-underline cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend OTP'}
                    </button>
                  </div>
                </form>
              )}

              {view === 'forgot_new_password' && (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      New Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        spellCheck={false}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Min 8 chars, upper, lower, number, symbol"
                        className="w-full rounded-xl border border-slate-200 pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <PasswordStrengthMeter password={newPassword} email={resetEmail} />

                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        spellCheck={false}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className="w-full rounded-xl border border-slate-200 pl-10 pr-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0d9488]/30 focus:border-[#0d9488]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-[#0f2942] hover:bg-[#0d9488] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition cursor-pointer"
                  >
                    {submitting ? 'Updating Password…' : 'Update Password & Sign Out Other Devices'}
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={handleBackToSignIn}
                className="w-full inline-flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0f2942] pt-2 border-t border-slate-100 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Sign In
              </button>
            </div>
          )}

          {/* Security badge footer */}
          <div className="flex items-center justify-center gap-1.5 pt-2 border-t border-slate-100 text-[11px] text-slate-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0d9488]" />
            <span>bcrypt Password Hashing · Single-Use Hashed OTP · Brute-Force Lockout</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 flex items-center justify-center py-20 text-sm text-slate-500">
          Loading sign in…
        </div>
      }
    >
      <AuthPageInner />
    </Suspense>
  );
}
