'use client';
import { create } from 'zustand';
import { authApi } from '@/lib/api';

interface User {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'SELLER' | 'CUSTOMER';
  isEmailVerified: boolean;
  isActive: boolean;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isInitialized: boolean;
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  initialize: () => void;
  refreshUser: () => Promise<void>;
}

// Use sessionStorage so each browser tab has its own independent session.
// This means Customer in Tab A, Seller in Tab B, Admin in Tab C — all isolated.
const SESSION_TOKEN_KEY = 'bazaar_access_token';
const SESSION_USER_KEY = 'bazaar_user';

function saveSession(token: string, user: User) {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(SESSION_TOKEN_KEY, token);
  sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(user));
}

function clearSession() {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(SESSION_TOKEN_KEY);
  sessionStorage.removeItem(SESSION_USER_KEY);
  // Also clear old localStorage keys from previous version
  localStorage.removeItem('accessToken');
  localStorage.removeItem('user');
}

function loadSession(): { token: string | null; user: User | null } {
  if (typeof window === 'undefined') return { token: null, user: null };
  try {
    const token = sessionStorage.getItem(SESSION_TOKEN_KEY);
    const userStr = sessionStorage.getItem(SESSION_USER_KEY);
    if (token && userStr) {
      return { token, user: JSON.parse(userStr) };
    }
  } catch {}
  return { token: null, user: null };
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: false,
  isInitialized: false,

  setUser: (user) => {
    set({ user });
    const { token } = get();
    if (user && token) saveSession(token, user);
  },
  setToken: (token) => set({ token }),

  initialize: () => {
    if (typeof window === 'undefined') return;
    const { token, user } = loadSession();
    if (token && user) {
      set({ user, token, isInitialized: true });
    } else {
      set({ isInitialized: true });
    }
  },

  refreshUser: async () => {
    const { token } = get();
    if (!token) return;
    try {
      const res = await authApi.me();
      const user = res.data.data?.user || res.data.data;
      if (user) {
        set({ user });
        saveSession(token, user);
      }
    } catch {}
  },

  login: async (email, password) => {
    set({ isLoading: true });
    try {
      const res = await authApi.login({ email, password });
      const { user, accessToken } = res.data.data;
      saveSession(accessToken, user);
      set({ user, token: accessToken, isLoading: false });
    } catch (err: any) {
      set({ isLoading: false });
      throw new Error(err.response?.data?.message || 'Login failed');
    }
  },

  register: async (data) => {
    set({ isLoading: true });
    try {
      const res = await authApi.register(data);
      const { user, accessToken } = res.data.data;
      saveSession(accessToken, user);
      set({ user, token: accessToken, isLoading: false });
    } catch (err: any) {
      set({ isLoading: false });
      throw new Error(err.response?.data?.message || 'Registration failed');
    }
  },

  logout: () => {
    clearSession();
    try { authApi.logout(); } catch {}
    set({ user: null, token: null });
  },
}));
