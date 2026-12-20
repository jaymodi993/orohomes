'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getSupabaseClient, isSupabaseClientConfigured } from '@/lib/supabase';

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
  signIn: async () => {},
  signUp: async () => {},
  signInDemo: () => {},
  signOut: async () => {},
  getAuthHeaders: async () => ({}),
});

export function AuthProvider({ children }) {
  const isSupabaseMode = isSupabaseClientConfigured();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSupabaseProfile = useCallback(async (authUser) => {
    const supabase = getSupabaseClient();
    if (!supabase || !authUser) {
      setUser(null);
      return;
    }
    const { data: profile } = await supabase
      .from('users')
      .select('id, name, email, phone, role')
      .eq('id', authUser.id)
      .maybeSingle();

    setUser(
      profile || {
        id: authUser.id,
        email: authUser.email,
        name: authUser.user_metadata?.name || authUser.email?.split('@')[0] || 'User',
        phone: authUser.user_metadata?.phone || '',
        role: authUser.user_metadata?.requested_role === 'owner' ? 'owner' : 'user',
      }
    );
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
      const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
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
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await loadSupabaseProfile(data.user);
        return data.user;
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
      const safeRole = role === 'owner' ? 'owner' : 'user';
      if (isSupabaseMode) {
        const supabase = getSupabaseClient();
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { name, phone, requested_role: safeRole },
          },
        });
        if (error) throw error;
        if (data?.user) {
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
        signIn,
        signUp,
        signInDemo,
        signOut,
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
