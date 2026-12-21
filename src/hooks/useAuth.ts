// Auth Hook
// Custom hook for authentication operations
//
// TESTING NOTE: this hook's sendOTP/verifyOTP aren't actually called from
// the UI today (Step0Account.tsx / OnboardingFlow.tsx call authApi directly),
// but they're kept in sync with auth.api.ts anyway: the phone-OTP bodies are
// commented out below and email-OTP (via authApi.sendEmailOTP/verifyEmailOTP)
// is the active stand-in, same reasoning as auth.api.ts.

import { useCallback, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/store/authStore';
import { useProfileStore } from '@/store/profileStore';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useUIStore } from '@/store/uiStore';
import * as authApi from '@/api/auth.api';
import { supabase } from '@/api/supabase';
import type { AuthSession, User } from '@/types';

interface UseAuthReturn {
  // State
  user: User | null;
  session: AuthSession | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isHydrating: boolean;
  error: string | null;
  phone: string;

  // Actions
  sendOTP: (emailOrPhone: string) => Promise<boolean>;
  verifyOTP: (otp: string) => Promise<boolean>;
  signOut: () => Promise<boolean>;
  clearError: () => void;
}

export const useAuth = (): UseAuthReturn => {
  const queryClient = useQueryClient();
  const [, setIsOtpSent] = useState(false);
  // const [otpPhone, setOtpPhone] = useState(''); // phone-OTP — commented out for testing
  const [otpEmail, setOtpEmail] = useState('');

  // Get store state and actions
  const session = useAuthStore((state) => state.session);
  const phone = useAuthStore((state) => state.phone);
  const isLoading = useAuthStore((state) => state.isLoading);
  const isHydrating = useAuthStore((state) => state.isHydrating);
  const error = useAuthStore((state) => state.error);

  const setSession = useAuthStore((state) => state.setSession);
  // const setPhone = useAuthStore((state) => state.setPhone); // phone-OTP — commented out for testing
  const setIsLoading = useAuthStore((state) => state.setIsLoading);
  const setError = useAuthStore((state) => state.setError);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  // Initialize auth once the persisted app session has loaded — the check
  // below compares it with Supabase's own session, so it must not run early.
  useEffect(() => {
    if (!isHydrating) initializeAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isHydrating]);

  const initializeAuth = useCallback(async () => {
    try {
      const response = await authApi.getSession();
      if (response.success && response.data) {
        setSession(response.data);
      } else if (response.success && !response.data && useAuthStore.getState().session) {
        // The app remembers a login but Supabase doesn't (expired, revoked, or
        // the account was deleted). Carrying on would send every request as
        // anonymous and fail silently under RLS — so sign out locally and let
        // the user log in again.
        clearAuth();
      }
    } catch (err) {
      console.error('Failed to initialize auth:', err);
    }
  }, [setSession, clearAuth]);

  const clearLocalAccount = useCallback(() => {
    clearAuth();
    useProfileStore.getState().clearProfile();
    useOnboardingStore.getState().reset();
    useUIStore.setState({ swipedUserIds: {}, matchCelebrationFor: null, isFilterSheetOpen: false, isComplimentSheetOpen: false });
    queryClient.clear();
  }, [clearAuth, queryClient]);

  // If Supabase ends the session (sign-out elsewhere, refresh token rejected),
  // mirror that in the app instead of staying "signed in" on a dead session.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT' && useAuthStore.getState().session) clearLocalAccount();
    });
    return () => data.subscription.unsubscribe();
  }, [clearLocalAccount]);

  /**
   * TESTING: sends an email OTP (phone-OTP body commented out below).
   *
   * const sendOTP = useCallback(
   *   async (phoneNumber: string): Promise<boolean> => {
   *     setIsLoading(true);
   *     setError(null);
   *     try {
   *       // Validate phone
   *       if (!phoneNumber || phoneNumber.length < 10) {
   *         setError('Please enter a valid phone number');
   *         setIsLoading(false);
   *         return false;
   *       }
   *       const response = await authApi.sendOTP(phoneNumber);
   *       if (!response.success || response.error) {
   *         setError(response.error || 'Failed to send OTP');
   *         setIsLoading(false);
   *         return false;
   *       }
   *       setPhone(phoneNumber);
   *       setOtpPhone(phoneNumber);
   *       setIsOtpSent(true);
   *       setIsLoading(false);
   *       return true;
   *     } catch (err) {
   *       const errorMsg = err instanceof Error ? err.message : 'Failed to send OTP';
   *       setError(errorMsg);
   *       setIsLoading(false);
   *       return false;
   *     }
   *   },
   *   [setIsLoading, setError, setPhone]
   * );
   */
  const sendOTP = useCallback(
    async (email: string): Promise<boolean> => {
      setIsLoading(true);
      setError(null);

      try {
        // Validate email
        if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          setError('Please enter a valid email address');
          setIsLoading(false);
          return false;
        }

        const response = await authApi.sendEmailOTP(email);

        if (!response.success || response.error) {
          setError(response.error || 'Failed to send OTP');
          setIsLoading(false);
          return false;
        }

        setOtpEmail(email);
        setIsOtpSent(true);
        setIsLoading(false);

        return true;
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Failed to send OTP';
        setError(errorMsg);
        setIsLoading(false);
        return false;
      }
    },
    [setIsLoading, setError]
  );

  /**
   * TESTING: verifies an email OTP (phone-OTP body commented out below).
   *
   * const verifyOTP = useCallback(
   *   async (otp: string): Promise<boolean> => {
   *     setIsLoading(true);
   *     setError(null);
   *     try {
   *       if (!otp || otp.length !== 6 || !/^\d+$/.test(otp)) {
   *         setError('Please enter a valid 6-digit OTP');
   *         setIsLoading(false);
   *         return false;
   *       }
   *       if (!otpPhone) {
   *         setError('Phone number not found. Please try again.');
   *         setIsLoading(false);
   *         return false;
   *       }
   *       const response = await authApi.verifyOTP(otpPhone, otp);
   *       if (!response.success || response.error || !response.data) {
   *         setError(response.error || 'Failed to verify OTP');
   *         setIsLoading(false);
   *         return false;
   *       }
   *       setSession(response.data);
   *       setIsOtpSent(false);
   *       setIsLoading(false);
   *       return true;
   *     } catch (err) {
   *       const errorMsg = err instanceof Error ? err.message : 'Failed to verify OTP';
   *       setError(errorMsg);
   *       setIsLoading(false);
   *       return false;
   *     }
   *   },
   *   [otpPhone, setIsLoading, setError, setSession]
   * );
   */
  const verifyOTP = useCallback(
    async (otp: string): Promise<boolean> => {
      setIsLoading(true);
      setError(null);

      try {
        // Validate OTP
        if (!otp || otp.length !== 6 || !/^\d+$/.test(otp)) {
          setError('Please enter a valid 6-digit OTP');
          setIsLoading(false);
          return false;
        }

        if (!otpEmail) {
          setError('Email not found. Please try again.');
          setIsLoading(false);
          return false;
        }

        const response = await authApi.verifyEmailOTP(otpEmail, otp);

        if (!response.success || response.error || !response.data) {
          setError(response.error || 'Failed to verify OTP');
          setIsLoading(false);
          return false;
        }

        // Set auth session
        setSession(response.data);
        setIsOtpSent(false);
        setIsLoading(false);

        return true;
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Failed to verify OTP';
        setError(errorMsg);
        setIsLoading(false);
        return false;
      }
    },
    [otpEmail, setIsLoading, setError, setSession]
  );

  /**
   * Sign out user
   */
  const signOut = useCallback(async (): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await authApi.signOut();

      if (!response.success || response.error) {
        setError(response.error || 'Failed to sign out');
        setIsLoading(false);
        return false;
      }

      if (useAuthStore.getState().session) clearLocalAccount();
      setIsOtpSent(false);
      setOtpEmail('');
      setIsLoading(false);

      return true;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to sign out';
      setError(errorMsg);
      setIsLoading(false);
      return false;
    }
  }, [setIsLoading, setError, clearLocalAccount]);

  /**
   * Clear error message
   */
  const clearError = useCallback(() => {
    setError(null);
  }, [setError]);

  return {
    // State
    user: session?.user || null,
    session,
    isAuthenticated: !!session?.user,
    isLoading,
    isHydrating,
    error,
    phone,

    // Actions
    sendOTP,
    verifyOTP,
    signOut,
    clearError,
  };
};
