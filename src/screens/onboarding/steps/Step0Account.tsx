// Step 0 — Account: phone number + country-code picker + OTP verification.
// This IS the auth screen in the design — there's no separate phone/OTP
// screen outside onboarding.
//
// TESTING NOTE: phone-OTP is commented out below (needs a configured Twilio
// Messaging Service SID). Email-OTP is the active stand-in for now — same
// screen position in the flow, same 6-digit-code UX, just collecting an
// email address instead of a phone number. See auth.api.ts for the API side.
import React, { useState } from 'react';
// import Svg, { Polyline } from 'react-native-svg'; // only needed by the commented-out dial-code button below
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, typography, radius } from '@/theme';
import { TextInput } from '@/components/common/TextInput';
import { BrandMark } from '@/components/common/BrandMark';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
// import { DialCodeSheet } from '@/components/onboarding/DialCodeSheet'; // phone-OTP only
import { useOnboardingStore } from '@/store/onboardingStore';
// import { DIALS } from '@/data/referenceData'; // phone-OTP only
import { authApi } from '@/api/auth.api';
import { useAuthStore } from '@/store/authStore';

export const Step0Account: React.FC<{ busy?: boolean; onGoogleBusy?: (busy: boolean) => void }> = ({ busy, onGoogleBusy }) => {
  const draft = useOnboardingStore();
  const { isDesktop } = useResponsiveLayout();
  // const [showDial, setShowDial] = useState(false); // phone-OTP only
  const [sending, setSending] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const authError = useAuthStore((state) => state.error);
  const setErrorState = useAuthStore((state) => state.setError);

  // const [, code, flag] = DIALS[draft.dialIndex]; // phone-OTP only

  /* ----------------------------------------------------------------------
   * PHONE OTP — commented out for testing (see note at top of this file).
   * ----------------------------------------------------------------------

  const handleSendCode = async () => {
    if (!draft.phone.trim()) return;
    setSending(true);
    setError('');
    const fullPhone = `${code}${draft.phone.replace(/\s/g, '')}`;
    const res = await authApi.sendOTP(fullPhone);
    setSending(false);
    if (!res.success) {
      setError(res.error || 'Could not send the code. Try again.');
      return;
    }
    draft.set('otpSent', true);
  };

   * ---------------------------------------------------------------------- */

  // TESTING: email-OTP stand-in for the phone-OTP flow above.
  const handleSendCode = async () => {
    if (!draft.email.trim() || sending || googleLoading || busy) return;
    setSending(true);
    setError('');
    setErrorState(null);
    const res = await authApi.sendEmailOTP(draft.email.trim());
    setSending(false);
    if (!res.success) {
      setError(res.error || 'Could not send the code. Try again.');
      return;
    }
    draft.set('otpSent', true);
  };

  const handleGoogleSignIn = async () => {
    if (sending || googleLoading || busy) return;
    setGoogleLoading(true);
    onGoogleBusy?.(true);
    setError('');
    setErrorState(null);
    const result = await authApi.signInWithGoogle();
    if (!result.success) setError(result.error || 'Could not sign in with Google. Try again.');
    setGoogleLoading(false);
    onGoogleBusy?.(false);
  };

  return (
    <View>
      {!isDesktop && (
        <View style={styles.brandHeader}>
          <BrandMark size={36} />
          <Text style={styles.brandName}>Godless Duo</Text>
        </View>
      )}
      <Text style={typography.sizes.eyebrow}>Account</Text>
      <Text style={[typography.sizes.h1, styles.title]}>Let's get you started</Text>
      <Text style={[typography.sizes.bodyMedium, styles.subtitle]}>
        Log in or create an account with Google or your email.
      </Text>

      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Continue with Google"
        style={[styles.googleBtn, (sending || busy || googleLoading) && styles.disabled]}
        activeOpacity={0.8}
        onPress={handleGoogleSignIn}
        disabled={sending || busy || googleLoading}
      >
        {googleLoading ? <ActivityIndicator color={colors.ink} /> : (
          <Svg width={20} height={20} viewBox="0 0 48 48">
            <Path fill="#4285F4" d="M43.61 24.46c0-1.36-.12-2.66-.35-3.92H24v7.43h11a9.4 9.4 0 0 1-4.08 6.18v5.14h6.62c3.86-3.56 6.07-8.8 6.07-14.83Z" />
            <Path fill="#34A853" d="M24 44c5.51 0 10.13-1.83 13.51-4.71l-6.62-5.14c-1.83 1.23-4.18 1.96-6.89 1.96-5.33 0-9.85-3.6-11.47-8.44H5.7v5.3A20 20 0 0 0 24 44Z" />
            <Path fill="#FBBC05" d="M12.53 27.67a12.04 12.04 0 0 1 0-7.34v-5.3H5.7a20 20 0 0 0 0 17.94l6.83-5.3Z" />
            <Path fill="#EA4335" d="M24 11.89c3 0 5.69 1.03 7.8 3.05l5.85-5.85A19.22 19.22 0 0 0 24 4 20 20 0 0 0 5.7 15.03l6.83 5.3C14.15 15.49 18.67 11.89 24 11.89Z" />
          </Svg>
        )}
        <Text style={styles.googleText}>{googleLoading ? 'Connecting…' : 'Continue with Google'}</Text>
      </TouchableOpacity>
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={typography.sizes.small}>or use email</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* PHONE OTP UI — commented out for testing, see note at top of file.
      <Text style={typography.sizes.label}>Phone Number</Text>
      <View style={styles.phoneRow}>
        <TouchableOpacity style={styles.dialBtn} activeOpacity={0.8} onPress={() => setShowDial(true)}>
          <Text style={styles.dialFlag}>{flag}</Text>
          <Text style={styles.dialCode}>{code}</Text>
          <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={colors.muted} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="6 9 12 15 18 9" />
          </Svg>
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <TextInput
            value={draft.phone}
            onChangeText={(v) => draft.set('phone', v.replace(/[^\d ]/g, '').slice(0, 12))}
            placeholder="98765 43210"
            keyboardType="phone-pad"
          />
        </View>
      </View>
      <Text style={styles.helper}>Your number is never shown on your profile.</Text>
      */}

      {/* TESTING: email input stand-in for the phone input above. */}
      <Text style={typography.sizes.label}>Email Address</Text>
      <TextInput
        value={draft.email}
        onChangeText={(v) => {
          if (draft.otpSent && v.trim() !== draft.email) {
            draft.set('otpSent', false);
            draft.set('otp', '');
          }
          draft.set('email', v.trim());
        }}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
      />
      <Text style={styles.helper}>Your email is never shown on your profile.</Text>

      {draft.otpSent && (
        <View style={{ marginTop: 22 }}>
          <TextInput
            label="6-digit code"
            value={draft.otp}
            onChangeText={(v) => draft.set('otp', v.replace(/\D/g, '').slice(0, 6))}
            placeholder="––––––"
            keyboardType="number-pad"
            style={styles.otpInput}
          />
          <Text style={styles.helper}>
            {/* Sent to {code} {draft.phone} by SMS. Didn't arrive?{' '} */}
            Sent to {draft.email} by email. Didn't arrive?{' '}
            <Text style={styles.link} onPress={handleSendCode}>Resend</Text>
          </Text>
        </View>
      )}

      {!!(error || authError) && <Text style={styles.error}>{error || authError}</Text>}

      <TouchableOpacity style={styles.sendBtn} activeOpacity={0.8} onPress={handleSendCode} disabled={sending || busy || googleLoading}>
        <Text style={styles.sendBtnText}>{sending ? 'Sending…' : draft.otpSent ? 'Resend the code' : 'Send me the code'}</Text>
      </TouchableOpacity>

      {/* <DialCodeSheet
        visible={showDial}
        onClose={() => setShowDial(false)}
        selectedIndex={draft.dialIndex}
        onSelect={(i) => draft.set('dialIndex', i)}
      /> */}
    </View>
  );
};

const styles = StyleSheet.create({
  brandHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 },
  brandName: { fontFamily: 'Nunito_900Black', fontSize: 23, color: colors.green, letterSpacing: -0.6 },
  title: { marginTop: 8, marginBottom: 6 },
  subtitle: { marginBottom: 20 },
  googleBtn: {
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.white,
    flexDirection: 'row',
    gap: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: colors.ink },
  disabled: { opacity: 0.6 },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 18 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.line },
  phoneRow: { flexDirection: 'row', gap: 9, alignItems: 'stretch' },
  dialBtn: {
    height: 52,
    minWidth: 112,
    borderRadius: radius.input,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: 12,
  },
  dialFlag: { fontSize: 17 },
  dialCode: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: colors.ink },
  helper: { ...typography.sizes.small, marginTop: 9 },
  link: { fontFamily: 'Nunito_800ExtraBold', color: colors.green },
  error: { ...typography.sizes.small, color: colors.error, marginTop: 9 },
  otpInput: {
    fontFamily: 'Nunito_900Black',
    fontSize: 24,
    letterSpacing: 8,
    textAlign: 'left',
  },
  sendBtn: {
    marginTop: 18,
    height: 46,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
    alignSelf: 'flex-start',
  },
  sendBtnText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13.5, color: colors.ink },
});

export default Step0Account;
