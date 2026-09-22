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
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, typography, radius } from '@/theme';
import { TextInput } from '@/components/common/TextInput';
// import { DialCodeSheet } from '@/components/onboarding/DialCodeSheet'; // phone-OTP only
import { useOnboardingStore } from '@/store/onboardingStore';
// import { DIALS } from '@/data/referenceData'; // phone-OTP only
import { authApi } from '@/api/auth.api';

export const Step0Account: React.FC = () => {
  const draft = useOnboardingStore();
  // const [showDial, setShowDial] = useState(false); // phone-OTP only
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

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
    if (!draft.email.trim()) return;
    setSending(true);
    setError('');
    const res = await authApi.sendEmailOTP(draft.email.trim());
    setSending(false);
    if (!res.success) {
      setError(res.error || 'Could not send the code. Try again.');
      return;
    }
    draft.set('otpSent', true);
  };

  return (
    <View>
      <Text style={typography.sizes.eyebrow}>Account</Text>
      <Text style={[typography.sizes.h1, styles.title]}>Let's get your email</Text>
      <Text style={[typography.sizes.bodyMedium, styles.subtitle]}>
        No name, no photo, no belief question yet. Just a way to reach you.
      </Text>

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
        onChangeText={(v) => draft.set('email', v.trim())}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="off"
        textContentType="none"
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

      {!!error && <Text style={styles.error}>{error}</Text>}

      <TouchableOpacity style={styles.sendBtn} activeOpacity={0.8} onPress={handleSendCode} disabled={sending}>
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
  title: { marginTop: 8, marginBottom: 6 },
  subtitle: { marginBottom: 20 },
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
