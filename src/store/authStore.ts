// Auth Store
// Zustand store for auth state management

import { create } from 'zustand';
import { persist, PersistStorage, StorageValue } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import type { AuthSession } from '@/types';

interface AuthStore {
  // State
  session: AuthSession | null;
  phone: string;
  isLoading: boolean;
  isHydrating: boolean;
  error: string | null;

  // Actions
  setSession: (session: AuthSession | null) => void;
  setPhone: (phone: string) => void;
  setIsLoading: (loading: boolean) => void;
  setIsHydrating: (hydrating: boolean) => void;
  setError: (error: string | null) => void;
  clearAuth: () => void;
}

/**
 * Secure storage for sensitive tokens
 */
const secureStore = {
  setItem: async (key: string, value: string) => {
    try {
      await SecureStore.setItemAsync(key, value);
    } catch (error) {
      console.error(`Failed to secure store ${key}:`, error);
    }
  },
  getItem: async (key: string) => {
    try {
      return await SecureStore.getItemAsync(key);
    } catch (error) {
      console.error(`Failed to get secure store ${key}:`, error);
      return null;
    }
  },
  removeItem: async (key: string) => {
    try {
      await SecureStore.deleteItemAsync(key);
    } catch (error) {
      console.error(`Failed to delete secure store ${key}:`, error);
    }
  },
};

/**
 * Custom storage using SecureStore for tokens. Implements PersistStorage
 * directly (not wrapped in createJSONStorage) because it needs to read/
 * write the parsed { state, version } shape itself — it splices tokens in
 * and out of the JSON payload rather than storing a plain string blob.
 */
const authStorage: PersistStorage<AuthStore> = {
  getItem: async (name) => {
    try {
      // Get basic auth data from AsyncStorage
      const item = await AsyncStorage.getItem(name);
      if (!item) return null;

      const parsed = JSON.parse(item) as StorageValue<AuthStore>;

      // Get tokens from SecureStore
      if (parsed.state.session) {
        const accessToken = await secureStore.getItem('access_token');
        const refreshToken = await secureStore.getItem('refresh_token');

        if (accessToken && refreshToken) {
          parsed.state.session.session = {
            access_token: accessToken,
            refresh_token: refreshToken,
            expires_at: parsed.state.session.session?.expires_at || Date.now(),
          };
        }
      }

      return parsed;
    } catch (error) {
      console.error('Failed to parse stored auth:', error);
      return null;
    }
  },

  setItem: async (name, value) => {
    try {
      // Store tokens securely
      if (value.state.session?.session) {
        await secureStore.setItem('access_token', value.state.session.session.access_token);
        await secureStore.setItem('refresh_token', value.state.session.session.refresh_token);
      }

      // Store non-sensitive data
      await AsyncStorage.setItem(name, JSON.stringify(value));
    } catch (error) {
      console.error('Failed to store auth:', error);
    }
  },

  removeItem: async (name) => {
    try {
      await secureStore.removeItem('access_token');
      await secureStore.removeItem('refresh_token');
      await AsyncStorage.removeItem(name);
    } catch (error) {
      console.error('Failed to remove stored auth:', error);
    }
  },
};

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      // Initial state
      session: null,
      phone: '',
      isLoading: false,
      isHydrating: true,
      error: null,

      // Actions
      setSession: (session) => set({ session, error: null }),
      setPhone: (phone) => set({ phone }),
      setIsLoading: (loading) => set({ isLoading: loading }),
      setIsHydrating: (hydrating) => set({ isHydrating: hydrating }),
      setError: (error) => set({ error }),
      clearAuth: () => set({
        session: null,
        phone: '',
        error: null,
      }),
    }),
    {
      name: 'auth-store',
      storage: authStorage,
      version: 1,
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.isHydrating = false;
        }
      },
    }
  )
);

// Selectors for better performance
export const selectIsAuthenticated = (state: AuthStore) => !!state.session?.user;
export const selectUser = (state: AuthStore) => state.session?.user;
export const selectSession = (state: AuthStore) => state.session;
export const selectIsLoading = (state: AuthStore) => state.isLoading;
export const selectError = (state: AuthStore) => state.error;
