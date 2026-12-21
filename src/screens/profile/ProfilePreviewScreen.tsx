// ProfilePreviewScreen — "How others see you". Shows your saved profile
// exactly as other people meet it in Discover: the swipe Card, the scroll
// Feed, and the Full profile page — all read-only (nothing can be liked,
// passed or sent from here).
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Svg, { Polyline } from 'react-native-svg';
import { colors, radius } from '@/theme';
import { useProfileStore } from '@/store/profileStore';
import { SwipeCard } from '@/components/discovery/SwipeCard';
import { SwipeActionBar } from '@/components/discovery/SwipeActionBar';
import { FeedView } from '@/components/discovery/FeedView';
import DetailScreen from '@/screens/discovery/DetailScreen';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';

type Mode = 'card' | 'feed' | 'full';

const MODES: { key: Mode; label: string }[] = [
  { key: 'card', label: 'Card' },
  { key: 'feed', label: 'Feed' },
  { key: 'full', label: 'Full profile' },
];

const noop = () => {};

export const ProfilePreviewScreen: React.FC = () => {
  const { isDesktop, isTablet } = useResponsiveLayout();
  const navigation = useNavigation<any>();
  const profile = useProfileStore((s) => s.currentProfile);
  const [mode, setMode] = useState<Mode>('card');

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaView style={styles.root} edges={['top', 'bottom']}>
        <View style={[styles.header, (isDesktop || isTablet) && styles.wideHeader]}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()} activeOpacity={0.8}>
            <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
              <Polyline points="15 5 8 12 15 19" />
            </Svg>
          </TouchableOpacity>
          <Text style={styles.title}>How others see you</Text>
          <View style={{ width: 36 }} />
        </View>

        <View style={styles.segment}>
          {MODES.map((m) => (
            <TouchableOpacity
              key={m.key}
              style={[styles.segmentBtn, mode === m.key && styles.segmentBtnActive]}
              onPress={() => setMode(m.key)}
              activeOpacity={0.85}
            >
              <Text style={[styles.segmentText, mode === m.key && styles.segmentTextActive]}>{m.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={[styles.note, (isDesktop || isTablet) && styles.wideNote]}>
          <Text style={styles.noteText}>Preview only — this is your saved profile. Nobody is notified and nothing here can be liked.</Text>
        </View>

        {!profile ? (
          <View style={styles.center}>
            <Text style={styles.noteText}>No profile to preview yet.</Text>
          </View>
        ) : mode === 'card' ? (
          <View style={[styles.stackWrap, (isDesktop || isTablet) && styles.wideStack]}>
            <View style={styles.cardArea}>
              <View style={styles.cardShadow} />
              <SwipeCard profile={profile} onSwiped={noop} onSeeFullProfile={() => setMode('full')} />
            </View>
            <View style={styles.actionBarWrap} pointerEvents="none">
              <View style={{ opacity: 0.45 }}>
                <SwipeActionBar onPass={noop} onCompliment={noop} onLike={noop} />
              </View>
            </View>
          </View>
        ) : mode === 'feed' ? (
          <FeedView profile={profile} onSeeFullProfile={() => setMode('full')} onCompliment={noop} onLike={noop} onPass={noop} readOnly />
        ) : (
          <View style={{ flex: 1 }}>
            <DetailScreen profile={profile} preview onBack={() => setMode('card')} />
          </View>
        )}
      </SafeAreaView>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 8, paddingBottom: 10 },
  wideHeader: { width: '100%', maxWidth: 1120, alignSelf: 'center', paddingTop: 18 },
  backBtn: { width: 36, height: 36, borderRadius: 18, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: 'Nunito_900Black', fontSize: 18, letterSpacing: -0.3, color: colors.ink },
  segment: { flexDirection: 'row', alignSelf: 'center', backgroundColor: '#EFEBE0', borderRadius: radius.pill, padding: 3, gap: 2, marginBottom: 10 },
  segmentBtn: { paddingHorizontal: 16, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  segmentBtnActive: { backgroundColor: colors.ink },
  segmentText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: colors.ink },
  segmentTextActive: { color: colors.paper },
  note: { marginHorizontal: 20, marginBottom: 8, padding: 10, borderRadius: 12, backgroundColor: colors.sage, borderWidth: 1.5, borderColor: colors.sageBorder },
  wideNote: { width: '90%', maxWidth: 620, alignSelf: 'center' },
  noteText: { fontFamily: 'Nunito_600SemiBold', fontSize: 12, lineHeight: 17, color: colors.deepGreen, textAlign: 'center' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  stackWrap: { flex: 1, paddingHorizontal: 20 },
  wideStack: { width: '100%', maxWidth: 510, alignSelf: 'center' },
  cardArea: { flex: 1, position: 'relative' },
  cardShadow: { position: 'absolute', left: 10, right: 10, top: 14, bottom: -6, borderRadius: 26, backgroundColor: '#EFEBE0', borderWidth: 1.5, borderColor: colors.line },
  actionBarWrap: { paddingVertical: 16 },
});

export default ProfilePreviewScreen;
