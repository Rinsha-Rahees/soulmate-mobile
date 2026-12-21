// Supabase owns persistent sessions and token refresh on every platform.
// The app keeps the current session in memory for rendering.
import { create } from 'zustand';
import type { AuthSession } from '@/types';

interface AuthStore {
  session: AuthSession | null;
  phone: string;
  isLoading: boolean;
  isHydrating: boolean;
  error: string | null;
  setSession: (session: AuthSession | null) => void;
  setPhone: (phone: string) => void;
  setIsLoading: (loading: boolean) => void;
  setIsHydrating: (hydrating: boolean) => void;
  setError: (error: string | null) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthStore>((set) => ({
  session: null,
  phone: '',
  isLoading: false,
  isHydrating: true,
  error: null,
  setSession: (session) => set({ session, error: null }),
  setPhone: (phone) => set({ phone }),
  setIsLoading: (loading) => set({ isLoading: loading }),
  setIsHydrating: (hydrating) => set({ isHydrating: hydrating }),
  setError: (error) => set({ error }),
  clearAuth: () => set({ session: null, phone: '', error: null }),
}));

export const selectIsAuthenticated = (state: AuthStore) => !!state.session?.user;
export const selectUser = (state: AuthStore) => state.session?.user;
export const selectSession = (state: AuthStore) => state.session;
export const selectIsLoading = (state: AuthStore) => state.isLoading;
export const selectError = (state: AuthStore) => state.error;
