// SwipeCard — the draggable Stack-view card: pan gesture drives translateX
// + rotation, LIKE/NOPE stamp opacity ramps with drag distance, releases
// past the threshold trigger onSwiped. Matches SoulMate.dc.html's onDown/
// onMove/onUp drag mechanics, reimplemented with Reanimated worklets.
import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import Svg, { Polyline } from 'react-native-svg';
import { colors, radius } from '@/theme';
import { UserProfile } from '@/types';
import { cmToFt } from '@/data/referenceData';
import { BeliefBadge, MatchBadge } from './CardBadges';

const SWIPE_THRESHOLD = 110;

interface SwipeCardProps {
  profile: UserProfile;
  onSwiped: (direction: 'like' | 'pass') => void;
  onSeeFullProfile: () => void;
}

export const SwipeCard: React.FC<SwipeCardProps> = ({ profile, onSwiped, onSeeFullProfile }) => {
  const translateX = useSharedValue(0);

  const triggerSwipe = (direction: 'like' | 'pass') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    onSwiped(direction);
    translateX.value = 0;
  };

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      translateX.value = e.translationX;
    })
    .onEnd((e) => {
      if (e.translationX > SWIPE_THRESHOLD) {
        translateX.value = withSpring(500, { velocity: e.velocityX });
        runOnJS(triggerSwipe)('like');
      } else if (e.translationX < -SWIPE_THRESHOLD) {
        translateX.value = withSpring(-500, { velocity: e.velocityX });
        runOnJS(triggerSwipe)('pass');
      } else {
        translateX.value = withSpring(0);
      }
    });

  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { rotate: `${translateX.value / 22}deg` },
    ],
  }));

  const likeStampStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, SWIPE_THRESHOLD], [0, 1], Extrapolation.CLAMP),
  }));
  const nopeStampStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, -SWIPE_THRESHOLD], [0, 1], Extrapolation.CLAMP),
  }));

  const photo = profile.photos[0]?.url;

  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[styles.card, cardStyle]}>
        <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" />
        <LinearGradient
          colors={['rgba(16,15,9,0)', 'rgba(16,15,9,.3)', 'rgba(16,15,9,.88)']}
          locations={[0, 0.4, 1]}
          style={StyleSheet.absoluteFill}
        />

        <View style={styles.topRow} pointerEvents="none">
          <BeliefBadge belief={profile.belief} />
          {typeof profile.matchPercent === 'number' && <MatchBadge percent={profile.matchPercent} />}
        </View>

        <Animated.Text style={[styles.stamp, styles.likeStamp, likeStampStyle]}>LIKE</Animated.Text>
        <Animated.Text style={[styles.stamp, styles.nopeStamp, nopeStampStyle]}>NOPE</Animated.Text>

        <View style={styles.bottom} pointerEvents="box-none">
          <View style={styles.nameRow}>
            <Text style={styles.name}>{profile.name}, {profile.age}</Text>
            {profile.verified && (
              <Svg width={17} height={17} viewBox="0 0 24 24" fill={colors.yellow}>
                <Polyline points="17 9 10.5 15.5 7 12" stroke={colors.ink} strokeWidth={2.6} strokeLinecap="round" fill="none" />
              </Svg>
            )}
          </View>
          <Text style={styles.meta}>
            {[profile.city, typeof profile.distanceKm === 'number' ? `${profile.distanceKm} km away` : '', cmToFt(profile.heightCm)].filter(Boolean).join(' · ')}
          </Text>
          {profile.interests.slice(0, 3).length > 0 && (
            <View style={styles.tagsRow}>
              {profile.interests.slice(0, 3).map((tag) => (
                <View key={tag} style={styles.tag}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
            </View>
          )}
          <TouchableOpacity style={styles.fullProfileBtn} activeOpacity={0.8} onPress={onSeeFullProfile}>
            <Text style={styles.fullProfileText}>See full profile</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
    </GestureDetector>
  );
};

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: 26,
    overflow: 'hidden',
    backgroundColor: '#DCD6C6',
  },
  topRow: {
    position: 'absolute',
    top: 14, left: 14, right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stamp: {
    position: 'absolute',
    top: 64,
    fontFamily: 'Nunito_900Black',
    fontSize: 20,
    letterSpacing: 1.2,
    borderWidth: 3,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: 'rgba(251,248,240,.92)',
  },
  likeStamp: { left: 16, color: colors.green, borderColor: colors.green, transform: [{ rotate: '-11deg' }] },
  nopeStamp: { right: 16, color: colors.error, borderColor: colors.error, transform: [{ rotate: '11deg' }] },
  bottom: { position: 'absolute', left: 16, right: 16, bottom: 14 },
  nameRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  name: { fontFamily: 'Nunito_900Black', fontSize: 28, letterSpacing: -0.5, color: colors.paper },
  meta: { fontFamily: 'Nunito_600SemiBold', fontSize: 13, color: colors.paper, opacity: 0.88, marginTop: 4 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  tag: {
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: 'rgba(251,248,240,.16)',
    borderWidth: 1,
    borderColor: 'rgba(251,248,240,.32)',
  },
  tagText: { fontFamily: 'Nunito_700Bold', fontSize: 11, color: colors.paper },
  fullProfileBtn: {
    marginTop: 12,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(251,248,240,.14)',
    borderWidth: 1,
    borderColor: 'rgba(251,248,240,.34)',
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  fullProfileText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12, color: colors.paper },
});

export default SwipeCard;
