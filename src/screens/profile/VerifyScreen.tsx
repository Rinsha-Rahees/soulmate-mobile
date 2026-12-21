// VerifyScreen — matches SoulMate.dc.html's `isVerify` screen: pose
// instructions → a "checking the match" beat → a verified success state.
// Real mode uploads the selfie to the private verification-selfies bucket
// (never shown on-profile) then flips profiles.verified — see
// verification.api.ts for why there's no real biometric check behind the
// "checking" beat, same as the source design's own client-only prototype.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import Svg, { Polyline, Circle, Path } from 'react-native-svg';
import { colors } from '@/theme';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';
import { Button } from '@/components/common/Button';
import { useAuthStore } from '@/store/authStore';
import { useProfileStore } from '@/store/profileStore';
import { uploadVerificationSelfie, markVerified } from '@/api/verification.api';

type Step = 'pose' | 'checking' | 'verified';

const BackIcon = () => (
  <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
    <Polyline points="15 5 8 12 15 19" />
  </Svg>
);

const FaceOutlineIcon = () => (
  <Svg width={56} height={56} viewBox="0 0 24 24" fill="none" stroke={colors.green} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
    <Circle cx={12} cy={9} r={4} />
    <Path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
  </Svg>
);

const CheckIcon = () => (
  <Svg width={52} height={52} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
    <Polyline points="20 6 9 17 4 12" />
  </Svg>
);

export const VerifyScreen: React.FC = () => {
  const { isDesktop, isTablet } = useResponsiveLayout();
  const navigation = useNavigation<any>();
  const currentUserId = useAuthStore((s) => s.session?.user?.id);
  const updateCurrentProfile = useProfileStore((s) => s.updateCurrentProfile);

  const [step, setStep] = useState<Step>('pose');
  const [error, setError] = useState('');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  const handleTakeSelfie = useCallback(async () => {
    setError('');
    if (Platform.OS !== 'web') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        setError("We need camera access to take the verification selfie.");
        return;
      }
    }

    const result = await ImagePicker.launchCameraAsync({
      cameraType: ImagePicker.CameraType.front,
      allowsEditing: false,
      quality: 0.7,
    });
    if (result.canceled || !result.assets?.[0]) return;

    if (!currentUserId) {
      setError('Your session expired — please sign in again.');
      setStep('pose');
      return;
    }

    setStep('checking');

    try {
      await uploadVerificationSelfie(currentUserId, result.assets[0].uri);
    } catch {
      setStep('pose');
      setError('Could not upload the selfie. Please try again.');
      return;
    }

    timerRef.current = setTimeout(async () => {
      const res = await markVerified(currentUserId);
      if (!res.success) {
        setStep('pose');
        setError(res.error || 'Could not verify right now. Try again.');
        return;
      }
      updateCurrentProfile({ verified: true });
      setStep('verified');
    }, 1500);
  }, [currentUserId, updateCurrentProfile]);

  const handleDone = useCallback(() => navigation.goBack(), [navigation]);

  return (
    <View style={[styles.root, (isDesktop || isTablet) && styles.wideRoot]}>
      <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.85}>
        <BackIcon />
      </TouchableOpacity>

      {step === 'pose' && (
        <View style={styles.stepFill}>
          <Text style={styles.title}>Beta selfie check</Text>
          <Text style={styles.subtitle}>Submit a selfie to test the verification workflow. It is stored separately from your profile photos. Independent identity verification and automatic selfie deletion are still in development.</Text>
          <View style={styles.frame}>
            <View style={styles.faceCircle}>
              <FaceOutlineIcon />
            </View>
            <View style={styles.frameCaption}>
              <Text style={styles.frameCaptionText}>Look straight at the camera, good light helps</Text>
            </View>
          </View>
          {!!error && <Text style={styles.errorText}>{error}</Text>}
          <Button label="Take the selfie" onPress={handleTakeSelfie} variant="secondary" size="lg" fullWidth style={{ marginTop: 12 }} />
        </View>
      )}

      {step === 'checking' && (
        <View style={[styles.stepFill, styles.centered]}>
          <ActivityIndicator size="large" color={colors.yellow} />
          <Text style={[styles.title, styles.centeredText, { marginTop: 18 }]}>Completing the beta check</Text>
          <Text style={[styles.subtitle, styles.centeredText]}>Your selfie has been submitted. We are testing the badge workflow.</Text>
        </View>
      )}

      {step === 'verified' && (
        <View style={[styles.stepFill, styles.centered]}>
          <View style={styles.successBadge}>
            <CheckIcon />
          </View>
          <Text style={[styles.title, styles.centeredText, { marginTop: 18 }]}>Beta check completed</Text>
          <Text style={[styles.subtitle, styles.centeredText]}>Your test badge is visible on your profile. You can contact support to request selfie deletion.</Text>
          <Button label="Back to profile" onPress={handleDone} variant="secondary" size="lg" fullWidth style={{ marginTop: 20 }} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper, paddingHorizontal: 22, paddingTop: 8 },
  wideRoot: { width: '100%', maxWidth: 600, alignSelf: 'center', paddingTop: 24, paddingBottom: 24 },
  backBtn: {
    width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: colors.line,
    backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', marginBottom: 14,
  },
  stepFill: { flex: 1 },
  centered: { alignItems: 'center', justifyContent: 'center', paddingBottom: 60 },
  centeredText: { textAlign: 'center', maxWidth: 280 },
  title: { fontFamily: 'Nunito_900Black', fontSize: 27, letterSpacing: -0.6, lineHeight: 32, color: colors.ink, marginBottom: 8 },
  subtitle: { fontFamily: 'Nunito_600SemiBold', fontSize: 14.5, color: colors.muted, lineHeight: 21 },
  frame: {
    flex: 1, minHeight: 260, marginTop: 20, borderRadius: 24, borderWidth: 2, borderColor: colors.ink,
    backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  faceCircle: {
    width: 190, height: 240, borderRadius: 100, borderWidth: 3, borderColor: colors.green, borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center',
  },
  frameCaption: { position: 'absolute', bottom: 16, left: 16, right: 16, alignItems: 'center' },
  frameCaptionText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12.5, color: colors.deepGreen, textAlign: 'center' },
  errorText: { fontFamily: 'Nunito_600SemiBold', fontSize: 12.5, color: colors.error, marginTop: 12, textAlign: 'center' },
  successBadge: {
    width: 104, height: 104, borderRadius: 52, backgroundColor: colors.yellow, borderWidth: 3, borderColor: colors.ink,
    alignItems: 'center', justifyContent: 'center',
  },
});

export default VerifyScreen;
