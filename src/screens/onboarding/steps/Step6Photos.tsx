// Step 6 — Photos: 2-6 photo grid (slot 1 = card), safety notice, and the
// community-rules agreement checkbox required to finish onboarding.
import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Image, ActivityIndicator, Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import Svg, { Circle, Path, Polyline } from 'react-native-svg';
import { colors, typography, radius } from '@/theme';
import { useOnboardingStore } from '@/store/onboardingStore';
import { useAuthStore } from '@/store/authStore';
import { uploadProfilePhoto, deleteProfilePhoto } from '@/services/imageUpload';
import { getProfilePhotoUrls } from '@/services/profilePhotoUrls';
import { ONBOARDING_PHOTO_MIN } from '@/utils/onboardingConstants';
import { PublicPageLinks } from '@/components/common/PublicPageLinks';

/** One filled slot. If the image can't load (e.g. its Storage file is gone), say so instead of showing a blank square. */
const PhotoTile: React.FC<{ url: string }> = ({ url }) => {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [url]);
  if (failed) {
    return (
      <View style={[styles.image, styles.failedTile]}>
        <Text style={styles.failedText}>Couldn't load this photo.{'\n'}Tap to replace it.</Text>
      </View>
    );
  }
  return <Image source={{ uri: url }} style={styles.image} onError={() => setFailed(true)} />;
};

export const Step6Photos: React.FC = () => {
  const draft = useOnboardingStore();
  const savedPaths = useOnboardingStore((st) => st.savedPhotoPaths) ?? [];
  const userId = useAuthStore((s) => s.session?.user?.id);
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null);
  const [error, setError] = useState('');

  // A resumed draft can contain expired links. Renew the URLs of its saved
  // files when this step opens, without replacing any newly uploaded photos.
  useEffect(() => {
    if (!userId) return;
    const paths = useOnboardingStore.getState().photos.map((photo) => photo.path);
    let cancelled = false;
    void getProfilePhotoUrls(paths).then((urls) => {
      if (cancelled || useAuthStore.getState().session?.user?.id !== userId) return;
      const state = useOnboardingStore.getState();
      state.set('photos', state.photos.map((photo) =>
        urls.has(photo.path) ? { ...photo, url: urls.get(photo.path)! } : photo));
    }).catch(() => {});
    return () => { cancelled = true; };
  }, [userId]);

  const photoAt = (position: number) => draft.photos.find((p) => p.position === position);

  // A photo that's already saved to the profile must stay in Storage until
  // "Save changes" succeeds — deleting it now would leave the saved profile
  // pointing at a missing file if the user backs out. Only photos uploaded
  // during this session (not yet saved anywhere) are removed immediately.
  const discardIfUnsaved = async (path: string) => {
    if (!savedPaths.includes(path)) await deleteProfilePhoto(path).catch(() => {});
  };

  const pickPhoto = async (position: number) => {
    if (!userId) return;
    setError('');
    if (Platform.OS !== 'web') {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        setError('Photo library access was denied — enable it in your device settings to add photos.');
        return;
      }
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    if (result.canceled || !result.assets[0]) return;

    setUploadingSlot(position);
    try {
      const existing = photoAt(position);
      if (existing) await discardIfUnsaved(existing.path);
      const uploaded = await uploadProfilePhoto(userId, result.assets[0].uri, position);
      const next = draft.photos.filter((p) => p.position !== position).concat(uploaded);
      draft.set('photos', next);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not upload that photo. Try again.');
    } finally {
      setUploadingSlot(null);
    }
  };

  const removePhoto = async (position: number) => {
    const existing = photoAt(position);
    if (!existing) return;
    await discardIfUnsaved(existing.path);
    draft.set('photos', draft.photos.filter((p) => p.position !== position));
  };

  return (
    <View>
      <Text style={typography.sizes.eyebrow}>Photos</Text>
      <Text style={[typography.sizes.h1, { marginTop: 8, marginBottom: 6 }]}>Add your photos</Text>
      <Text style={[typography.sizes.bodyMedium, { marginBottom: 18 }]}>
        Two minimum, six maximum. Square, 1080 × 1080 or larger. The first one is your card.
      </Text>

      <View style={styles.grid}>
        {[1, 2, 3, 4, 5, 6].map((position) => {
          const photo = photoAt(position);
          const isMain = position === 1;
          const isUploading = uploadingSlot === position;
          return (
            <View key={position} style={[styles.slot, { borderColor: isMain ? colors.ink : '#D8D2C2', borderStyle: isMain ? 'solid' : 'dashed' }]}>
              <TouchableOpacity
                style={styles.slotTouchable}
                activeOpacity={0.85}
                onPress={() => pickPhoto(position)}
                disabled={isUploading}
              >
                {photo ? (
                  <PhotoTile url={photo.url} />
                ) : isUploading ? (
                  <ActivityIndicator color={colors.green} />
                ) : (
                  <Text style={styles.addLabel}>{isMain ? 'Main photo' : 'Add'}</Text>
                )}
              </TouchableOpacity>
              {isMain && (
                <View style={styles.badge} pointerEvents="none">
                  <Text style={styles.badgeText}>Your card</Text>
                </View>
              )}
              {photo && (
                <TouchableOpacity style={styles.removeBtn} onPress={() => removePhoto(position)} activeOpacity={0.8}>
                  <Text style={styles.removeText}>×</Text>
                </TouchableOpacity>
              )}
            </View>
          );
        })}
      </View>

      <View style={styles.notice}>
        <Svg width={19} height={19} viewBox="0 0 24 24" fill="none" stroke={colors.green} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round">
          <Circle cx={12} cy={12} r={9} />
          <Path d="M12 8h.01M11 12h1v5h1" />
        </Svg>
        <Text style={styles.noticeText}>
          No group shots as your first photo, and no photos of anyone who hasn't agreed to be here.
        </Text>
      </View>

      {!draft.editing && (
      <View>
      <TouchableOpacity style={styles.agreeRow} activeOpacity={0.8} onPress={() => draft.set('agreedRules', !draft.agreedRules)}>
        <View style={[styles.checkbox, { backgroundColor: draft.agreedRules ? colors.yellow : colors.white }]}>
          {draft.agreedRules && (
            <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={3.4} strokeLinecap="round" strokeLinejoin="round">
              <Polyline points="19 7 10 16 5 11.5" />
            </Svg>
          )}
        </View>
        <Text style={styles.agreeText}>
          I confirm I am 18 or older and agree to the Terms and Conditions and Community Guidelines.
        </Text>
      </TouchableOpacity>
      <View style={{ marginTop: 10 }}>
        <PublicPageLinks slugs={['terms', 'privacy', 'community-guidelines']} />
      </View>
      </View>
      )}

      {!!error && <Text style={styles.errorText}>{error}</Text>}

      <Text style={styles.counter}>
        {draft.photos.length} / {ONBOARDING_PHOTO_MIN} minimum photos
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 11 },
  slot: {
    width: '47%',
    aspectRatio: 1,
    borderRadius: 18,
    borderWidth: 2,
    backgroundColor: colors.white,
    overflow: 'hidden',
    position: 'relative',
  },
  slotTouchable: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: '100%' },
  failedTile: { alignItems: 'center', justifyContent: 'center', backgroundColor: '#F4F1E7', padding: 8 },
  failedText: { fontFamily: 'Nunito_700Bold', fontSize: 11.5, lineHeight: 16, color: colors.error, textAlign: 'center' },
  addLabel: { fontFamily: 'Nunito_700Bold', fontSize: 12.5, color: colors.mutedLight },
  badge: {
    position: 'absolute',
    top: 9,
    left: 9,
    backgroundColor: colors.yellow,
    borderWidth: 1.5,
    borderColor: colors.ink,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeText: { fontFamily: 'Nunito_900Black', fontSize: 10.5, color: colors.ink },
  removeBtn: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: { color: colors.white, fontSize: 14, lineHeight: 16, fontFamily: 'Nunito_800ExtraBold' },
  notice: {
    flexDirection: 'row',
    gap: 11,
    alignItems: 'flex-start',
    marginTop: 18,
    padding: 15,
    borderRadius: 16,
    backgroundColor: colors.sage,
    borderWidth: 2,
    borderColor: colors.sageBorder,
  },
  noticeText: { flex: 1, fontFamily: 'Nunito_600SemiBold', fontSize: 12.5, lineHeight: 18, color: colors.deepGreen },
  agreeRow: {
    flexDirection: 'row',
    gap: 11,
    alignItems: 'flex-start',
    marginTop: 12,
    padding: 15,
    borderRadius: 16,
    backgroundColor: colors.white,
    borderWidth: 2,
    borderColor: colors.line,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agreeText: { flex: 1, fontFamily: 'Nunito_600SemiBold', fontSize: 12.5, lineHeight: 18, color: colors.ink },
  link: { fontFamily: 'Nunito_800ExtraBold' },
  counter: { ...typography.sizes.tiny, marginTop: 12 },
  errorText: { fontFamily: 'Nunito_600SemiBold', fontSize: 12.5, color: colors.error, marginTop: 12 },
});

export default Step6Photos;
