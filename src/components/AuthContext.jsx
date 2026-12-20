'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getSupabaseClient, isSupabaseClientConfigured } from '@/lib/supabase';
import { evaluatePasswordStrength } from '@/lib/passwordPolicy';

const DEMO_STORAGE_KEY = 'orohomes_demo_user';

export const DEMO_ACCOUNTS = [
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'Rajesh Nair',
    email: 'rajesh@orohomes.in',
    phone: '+91 98451 23456',
    role: 'owner',
    label: 'PG Owner (Rajesh)',
  },
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'OroHomes Admin',
    email: 'admin@orohomes.in',
    phone: '+91 98450 00001',
    role: 'admin',
    label: 'Platform Admin',
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    name: 'Priya Sharma',
    email: 'priya.tenant@gmail.com',
    phone: '+91 99001 77889',
    role: 'user',
    label: 'Tenant (Priya)',
  },
];

const AuthContext = createContext({
  user: null,
  loading: true,
  isSupabaseMode: false,
  passwordRecoveryActive: false,
  clearPasswordRecovery: () => {},
  signIn: async () => {},
  signUp: async () => {},
  signInDemo: () => {},
  signOut: async () => {},
  sendPasswordResetOtp: async () => {},
  verifyPasswordResetOtp: async () => {},
  updatePassword: async () => {},
  getAuthHeaders: async () => ({}),
});

export function AuthProvider({ children }) {
  const isSupabaseMode = isSupabaseClientConfigured();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [passwordRecoveryActive, setPasswordRecoveryActive] = useState(false);

  const loadSupabaseProfile = useCallback(async (authUser) => {
    const supabase = getSupabaseClient();
    if (!supabase || !authUser) {
      setUser(null);
      return null;
    }
    const { data: profile } = await supabase
      .from('users')
      .select('id, name, email, phone, role')
      .eq('id', authUser.id)
      .maybeSingle();

    const resolved = profile || {
      id: authUser.id,
      email: authUser.email,
      name: authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'User',
      phone: authUser.user_metadata?.phone || '',
      role: authUser.user_metadata?.requested_role === 'owner' ? 'owner' : 'user',
    };
    setUser(resolved);
    return resolved;
  }, []);

  useEffect(() => {
    if (isSupabaseMode) {
      const supabase = getSupabaseClient();
      supabase.auth.getSession().then(async ({ data }) => {
        if (data?.session?.user) {
          await loadSupabaseProfile(data.session.user);
        }
        setLoading(false);
      });
      const { data: sub } = supabase.auth.onAuthStateChange(async (event, session) => {
        if (event === 'PASSWORD_RECOVERY') {
          setPasswordRecoveryActive(true);
        }
        if (session?.user) {
          await loadSupabaseProfile(session.user);
        } else {
          setUser(null);
        }
      });
      return () => sub?.subscription?.unsubscribe();
    }

    try {
      const stored = window.localStorage.getItem(DEMO_STORAGE_KEY);
      if (stored) {
        setUser(JSON.parse(stored));
      }
    } catch {
      // ignore storage error
    }
    setLoading(false);
  }, [isSupabaseMode, loadSupabaseProfile]);

  const signIn = useCallback(
    async (email, password) => {
      if (isSupabaseMode) {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase.auth.signInWithPassword({
          email: email.trim().toLowerCase(),
          password,
        });
        if (error) throw new Error('Invalid email or password.');
        return await loadSupabaseProfile(data.user);
      }

      const match =
        DEMO_ACCOUNTS.find((a) => a.email.toLowerCase() === email.trim().toLowerCase()) || {
          id: `demo-${Date.now()}`,
          name: email.split('@')[0],
          email: email.trim(),
          phone: '',
          role: 'owner',
        };
      setUser(match);
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(match));
      return match;
    },
    [isSupabaseMode, loadSupabaseProfile]
  );

  const signUp = useCallback(
    async ({ name, email, phone, password, role = 'owner' }) => {
      const strength = evaluatePasswordStrength(password, email);
      if (!strength.isValid) {
        throw new Error(strength.error || 'Please choose a stronger password.');
      }

      const safeRole = role === 'owner' ? 'owner' : 'user';
      if (isSupabaseMode) {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            data: { name: name.trim(), phone: phone.trim(), requested_role: safeRole },
          },
        });
        if (error) throw error;
        if (data?.user && data?.session) {
          await loadSupabaseProfile(data.user);
        }
        return data;
      }

      const newUser = {
        id: `demo-${safeRole}-${Date.now()}`,
        name: name || email.split('@')[0],
        email: email.trim(),
        phone: phone || '',
        role: safeRole,
      };
      setUser(newUser);
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(newUser));
      return newUser;
    },
    [isSupabaseMode, loadSupabaseProfile]
  );

  // Server-guarded OTP request (rate-limited + anti-enumeration)
  const sendPasswordResetOtp = useCallback(async (email) => {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const res = await fetch('/api/auth/reset-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || 'Unable to send OTP.');
      err.status = res.status;
      err.retryAfter = data.retryAfter || 0;
      throw err;
    }
    return data;
  }, []);

  // Server-guarded OTP verification (brute-force lockout after 5 invalid guesses)
  const verifyPasswordResetOtp = useCallback(
    async (email, token) => {
      const cleanEmail = String(email || '').trim().toLowerCase();
      const cleanToken = String(token || '').replace(/\D/g, '').trim();
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, token: cleanToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const err = new Error(data.error || 'Invalid or expired OTP.');
        err.status = res.status;
        err.locked = Boolean(data.locked);
        err.attemptsLeft = data.attemptsLeft;
        err.retryAfter = data.retryAfter || 0;
        throw err;
      }

      if (isSupabaseMode && data?.session?.access_token) {
        const supabase = getSupabaseClient();
        const { data: sessionData, error } = await supabase.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });
        if (error) throw error;
        setPasswordRecoveryActive(true);
        if (sessionData?.user) {
          await loadSupabaseProfile(sessionData.user);
        }
      }
      return data;
    },
    [isSupabaseMode, loadSupabaseProfile]
  );

  // Strong password update + revoke all other active sessions
  const updatePassword = useCallback(
    async (newPassword, email = '') => {
      const strength = evaluatePasswordStrength(newPassword, email || user?.email || '');
      if (!strength.isValid) {
        throw new Error(strength.error || 'Please choose a stronger password.');
      }
      if (!isSupabaseMode) {
        throw new Error('Password update requires Supabase Auth to be connected.');
      }
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword,
      });
      if (error) throw error;

      // Revoke all other active sessions on password reset to kick out any attacker
      try {
        await supabase.auth.signOut({ scope: 'others' });
      } catch {
        // non-blocking
      }

      setPasswordRecoveryActive(false);
      if (data?.user) {
        return await loadSupabaseProfile(data.user);
      }
      return null;
    },
    [isSupabaseMode, loadSupabaseProfile, user?.email]
  );

  const clearPasswordRecovery = useCallback(() => {
    setPasswordRecoveryActive(false);
  }, []);

  const signInDemo = useCallback((account) => {
    const clean = {
      id: account.id,
      name: account.name,
      email: account.email,
      phone: account.phone || '',
      role: account.role,
    };
    setUser(clean);
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(clean));
    return clean;
  }, []);

  const signOut = useCallback(async () => {
    setPasswordRecoveryActive(false);
    if (isSupabaseMode) {
      const supabase = getSupabaseClient();
      await supabase.auth.signOut();
    } else {
      window.localStorage.removeItem(DEMO_STORAGE_KEY);
    }
    setUser(null);
  }, [isSupabaseMode]);

  const getAuthHeaders = useCallback(async () => {
    if (isSupabaseMode) {
      const supabase = getSupabaseClient();
      const { data } = await supabase.auth.getSession();
      const token = data?.session?.access_token;
      return token ? { Authorization: `Bearer ${token}` } : {};
    }
    if (user) {
      return { 'x-orohomes-demo-user': JSON.stringify(user) };
    }
    return {};
  }, [isSupabaseMode, user]);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isSupabaseMode,
        passwordRecoveryActive,
        clearPasswordRecovery,
        signIn,
        signUp,
        signInDemo,
        signOut,
        sendPasswordResetOtp,
        verifyPasswordResetOtp,
        updatePassword,
        getAuthHeaders,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
