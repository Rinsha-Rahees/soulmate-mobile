// Authentication API — session management, plus OTP verification.
// Supabase's built-in auth; no separate backend needed for Phase 1.
//
// TESTING NOTE: phone-OTP (via Twilio) is commented out below rather than
// removed — it needs a paid/configured Twilio Messaging Service SID, which
// isn't available for local testing right now. Email-OTP (sendEmailOTP /
// verifyEmailOTP) is the active stand-in: Supabase sends the OTP through its
// own built-in email service, so no third-party provider or subscription is
// needed. To actually restore phone-OTP later: uncomment sendOTP/verifyOTP
// below, switch Step0Account.tsx and OnboardingFlow.tsx back to calling them,
// and configure a real Twilio Messaging Service SID in the Supabase dashboard.

import { supabase } from './supabase';
import { Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import type { ApiResponse, User, AuthSession } from '@/types';

const toUser = (u: { id: string; phone?: string | null; email?: string | null; created_at?: string }): User => ({
  id: u.id,
  phone: u.phone || '',
  email: u.email || undefined,
  created_at: u.created_at || new Date().toISOString(),
});

export const toAuthSession = (
  user: { id: string; phone?: string | null; email?: string | null; created_at?: string },
  session: {
    access_token: string;
    refresh_token?: string | null;
    expires_at?: number;
  }
): AuthSession => ({
  user: toUser(user),
  session: {
    access_token: session.access_token,
    refresh_token: session.refresh_token || '',
    expires_at: Math.floor((session.expires_at || 0) * 1000),
  },
  isLoading: false,
  error: null,
});

/* ----------------------------------------------------------------------
 * PHONE OTP — commented out for testing (needs a configured Twilio
 * Messaging Service SID; see the note at the top of this file). Uncomment
 * to restore.
 * ----------------------------------------------------------------------

// Send OTP to phone number (e.g. "+91 98765 43210" -> normalized before calling)
export const sendOTP = async (phone: string): Promise<ApiResponse<{ phone: string }>> => {
  try {
    const { error } = await supabase.auth.signInWithOtp({ phone });
    if (error) return { data: null, error: error.message, success: false };
    return { data: { phone }, error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Failed to send OTP', success: false };
  }
};

// Verify the OTP and create a session
export const verifyOTP = async (phone: string, otp: string): Promise<ApiResponse<AuthSession>> => {
  try {
    const { data, error } = await supabase.auth.verifyOtp({ phone, token: otp, type: 'sms' });
    if (error || !data.session || !data.user) {
      return { data: null, error: error?.message || 'OTP verification failed', success: false };
    }
    return {
      data: toAuthSession(data.user, data.session),
      error: null,
      success: true,
    };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'OTP verification failed', success: false };
  }
};

 * ---------------------------------------------------------------------- */

/**
 * TESTING: email-OTP stand-in for phone-OTP. Sends a 6-digit code to an
 * email address via Supabase's built-in email sending — no Twilio/SMS
 * provider needed. NOTE: for verifyOtp(... type: 'email') to receive a
 * 6-digit code (not a magic link), the "Confirm signup" / "Magic Link"
 * email template in the Supabase dashboard (Authentication > Email
 * Templates) must include `{{ .Token }}`.
 */
export const sendEmailOTP = async (email: string): Promise<ApiResponse<{ email: string }>> => {
  try {
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
    if (error) return { data: null, error: error.message, success: false };
    return { data: { email }, error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Failed to send OTP', success: false };
  }
};

/** Verify the email OTP and create a session */
export const verifyEmailOTP = async (email: string, otp: string): Promise<ApiResponse<AuthSession>> => {
  try {
    const { data, error } = await supabase.auth.verifyOtp({ email, token: otp, type: 'email' });
    if (error || !data.session || !data.user) {
      return { data: null, error: error?.message || 'OTP verification failed', success: false };
    }
    return {
      data: toAuthSession(data.user, data.session),
      error: null,
      success: true,
    };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'OTP verification failed', success: false };
  }
};

/** Both clients use the same Supabase Google provider and PKCE session exchange. */
export const signInWithGoogle = async (): Promise<ApiResponse<AuthSession | null>> => {
  try {
    const isWeb = Platform.OS === 'web';
    const redirectTo = isWeb ? `${window.location.origin}/auth/callback` : 'soulmate://auth/callback';
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        skipBrowserRedirect: !isWeb,
        queryParams: { prompt: 'select_account' },
      },
    });
    if (error || !data.url) throw new Error(error?.message || 'Could not start Google sign-in');

    // On web Supabase redirects the browser and exchanges the code when the
    // app loads again. Native uses the OS authentication browser.
    if (isWeb) return { data: null, error: null, success: true };

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    if (result.type !== 'success') {
      return { data: null, error: null, success: true };
    }

    const callbackUrl = new URL(result.url);
    if (!result.url.startsWith(redirectTo + '?') && !result.url.startsWith(redirectTo + '#')) {
      throw new Error('Unexpected sign-in callback');
    }
    const params = callbackUrl.searchParams;
    const code = params.get('code');
    if (!code) throw new Error(params.get('error_description') || 'Google sign-in was not completed');

    const { data: sessionData, error: sessionError } = await supabase.auth.exchangeCodeForSession(
      code,
      data.flowId ? { flowId: data.flowId } : undefined
    );
    if (sessionError || !sessionData.session || !sessionData.user) {
      throw new Error(sessionError?.message || 'Could not restore your Google session');
    }
    return { data: toAuthSession(sessionData.user, sessionData.session), error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Google sign-in failed', success: false };
  }
};

/** Get current session (used to restore state on app launch) */
export const getSession = async (): Promise<ApiResponse<AuthSession | null>> => {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session) return { data: null, error: null, success: true };
    return { data: toAuthSession(data.session.user, data.session), error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Failed to get session', success: false };
  }
};

/** Refresh an expired access token */
export const refreshToken = async (refreshTokenValue: string): Promise<ApiResponse<AuthSession>> => {
  try {
    const { data, error } = await supabase.auth.refreshSession({ refresh_token: refreshTokenValue });
    if (error || !data.session || !data.user) {
      return { data: null, error: error?.message || 'Token refresh failed', success: false };
    }
    return { data: toAuthSession(data.user, data.session), error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Failed to refresh token', success: false };
  }
};

/** Sign out — clears the Supabase session; caller clears local stores */
export const signOut = async (): Promise<ApiResponse<{ success: true }>> => {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) return { data: null, error: error.message, success: false };
    return { data: { success: true }, error: null, success: true };
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Sign out failed', success: false };
  }
};

/** Subscribe to auth state changes (token refresh, sign-out from elsewhere, etc.) */
export const onAuthStateChange = (callback: (session: AuthSession | null) => void) => {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    if (!session) {
      callback(null);
      return;
    }
    callback(toAuthSession(session.user, session));
  });
  return data?.subscription;
};

export const authApi = {
  // sendOTP, verifyOTP, // phone-OTP — commented out for testing, see note above
  sendEmailOTP,
  verifyEmailOTP,
  signInWithGoogle,
  getSession,
  refreshToken,
  signOut,
  onAuthStateChange,
};

export default authApi;
