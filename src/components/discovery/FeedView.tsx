// FeedView — the "scroll feed" alternative to the swipe stack: current
// candidate's name/location header, then a vertical mix of photo cards and
// prompt cards (per SoulMate.dc.html's `feed` list: photo+caption tiles
// interleaved with question/answer tiles), each with its own compact
// compliment/like row, ending in a "Not for me — next profile" button.
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Image } from 'expo-image';
import Svg, { Path, Polyline } from 'react-native-svg';
import { colors, radius } from '@/theme';
import { UserProfile } from '@/types';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';

interface FeedTile {
  key: string;
  kind: 'photo' | 'prompt';
  photoUrl?: string;
  caption?: string;
  question?: string;
  answer?: string;
}

function buildFeedTiles(profile: UserProfile): FeedTile[] {
  const tiles: FeedTile[] = [];
  const photos = profile.photos;
  const prompts = profile.prompts || [];

  // Interleave: photo, prompt, photo, prompt… matching the design's mixed feed.
  const maxLen = Math.max(photos.length, prompts.length);
  for (let i = 0; i < maxLen; i++) {
    if (photos[i]?.url) {
      tiles.push({
        key: `photo-${i}`,
        kind: 'photo',
        photoUrl: photos[i].url,
        caption: i === 0 ? `${profile.name}, ${profile.age}` : `Photo ${i + 1}`,
      });
    }
    if (prompts[i]) {
      tiles.push({
        key: `prompt-${i}`,
        kind: 'prompt',
        question: prompts[i].question,
        answer: prompts[i].answer,
      });
    }
  }
  return tiles;
}

interface FeedViewProps {
  profile: UserProfile;
  onSeeFullProfile: () => void;
  onCompliment: () => void;
  onLike: () => void;
  onPass: () => void;
  /** Preview mode (Profile → "How others see you"): no like/compliment/pass controls. */
  readOnly?: boolean;
}

export const FeedView: React.FC<FeedViewProps> = ({ profile, onSeeFullProfile, onCompliment, onLike, onPass, readOnly = false }) => {
  const tiles = buildFeedTiles(profile);
  const { isDesktop, isTablet, contentWidth, width } = useResponsiveLayout();
  const availableWidth = readOnly ? width : contentWidth;
  const splitTiles = isDesktop && availableWidth >= 780;
  const tileWidth = Math.floor((Math.min(availableWidth, 1120) - 64 - 14) / 2);

  return (
    <ScrollView style={styles.root} contentContainerStyle={[styles.content, (isDesktop || isTablet) && styles.wideContent, splitTiles && styles.desktopContent]} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={styles.name}>{profile.name}, {profile.age}</Text>
          <Text style={styles.meta}>{profile.city}{typeof profile.distanceKm === 'number' ? ` · ${profile.distanceKm} km` : ''}</Text>
        </View>
        <TouchableOpacity style={styles.seeProfileBtn} onPress={onSeeFullProfile} activeOpacity={0.85}>
          <Text style={styles.seeProfileText}>See full profile</Text>
          <Svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
            <Polyline points="9 6 15 12 9 18" />
          </Svg>
        </TouchableOpacity>
      </View>

      <View style={[styles.tiles, splitTiles && styles.desktopTiles]}>
        {tiles.map((tile) => (
          <View key={tile.key} style={[styles.tile, splitTiles && { width: tileWidth }]}>
            {tile.kind === 'photo' ? (
              <View>
                <Image source={{ uri: tile.photoUrl }} style={styles.tilePhoto} contentFit="cover" />
                {!!tile.caption && (
                  <View style={styles.captionPill}>
                    <Text style={styles.captionText}>{tile.caption}</Text>
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.promptBlock}>
                <Text style={styles.promptQ}>{tile.question}</Text>
                <Text style={styles.promptA}>{tile.answer}</Text>
              </View>
            )}
            {!readOnly && (
            <View style={[styles.tileActions, splitTiles && { marginTop: 'auto' }]}>
              <TouchableOpacity style={styles.complimentBtn} onPress={onCompliment} activeOpacity={0.85}>
                <Svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke={colors.paper} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </Svg>
              </TouchableOpacity>
              <TouchableOpacity style={styles.likeBtn} onPress={onLike} activeOpacity={0.85}>
                <Svg width={18} height={18} viewBox="0 0 24 24" fill={colors.ink}>
                  <Path d="M12 21s-8-4.8-8-10.4A4.6 4.6 0 0 1 12 7.4 4.6 4.6 0 0 1 20 10.6C20 16.2 12 21 12 21z" />
                </Svg>
              </TouchableOpacity>
            </View>
            )}
          </View>
        ))}

        {!readOnly && (
          <TouchableOpacity style={[styles.nextBtn, splitTiles && { width: '100%' }]} onPress={onPass} activeOpacity={0.85}>
            <Text style={styles.nextText}>Not for me — next profile</Text>
          </TouchableOpacity>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { paddingHorizontal: 20, paddingBottom: 16 },
  wideContent: { width: '100%', maxWidth: 680, alignSelf: 'center', paddingTop: 12 },
  desktopContent: { maxWidth: 1120, paddingHorizontal: 32 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  name: { fontFamily: 'Nunito_900Black', fontSize: 24, letterSpacing: -0.5, color: colors.ink },
  meta: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: colors.muted, marginTop: 2 },
  seeProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.white,
    paddingHorizontal: 14,
  },
  seeProfileText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12.5, color: colors.ink },
  tiles: { gap: 14 },
  desktopTiles: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'stretch' },
  tile: {
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  tilePhoto: { width: '100%', height: 330, backgroundColor: '#DCD6C6' },
  captionPill: {
    position: 'absolute',
    left: 14,
    bottom: 58,
    backgroundColor: 'rgba(16,15,9,.72)',
    borderRadius: radius.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  captionText: { fontFamily: 'Nunito_700Bold', fontSize: 12, color: colors.paper },
  promptBlock: { padding: 18, paddingBottom: 10 },
  promptQ: { fontFamily: 'Nunito_800ExtraBold', fontSize: 11.5, letterSpacing: 0.6, textTransform: 'uppercase', color: colors.green },
  promptA: { fontFamily: 'Nunito_700Bold', fontSize: 17, lineHeight: 24, color: colors.ink, marginTop: 7 },
  tileActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 9,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1.5,
    borderTopColor: colors.lineLight,
  },
  complimentBtn: {
    width: 38, height: 38, borderRadius: 19,
    borderWidth: 1.5, borderColor: colors.ink,
    backgroundColor: colors.green,
    alignItems: 'center', justifyContent: 'center',
  },
  likeBtn: {
    width: 38, height: 38, borderRadius: 19,
    borderWidth: 1.5, borderColor: colors.ink,
    backgroundColor: colors.yellow,
    alignItems: 'center', justifyContent: 'center',
  },
  nextBtn: {
    height: 48, borderRadius: 24,
    borderWidth: 2, borderColor: colors.ink,
    alignItems: 'center', justifyContent: 'center',
  },
  nextText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 14, color: colors.ink },
});

export default FeedView;
