// MatchCelebration — full-screen "It's mutual" takeover on a mutual like.
import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal } from 'react-native';
import { Image } from 'expo-image';
import { colors } from '@/theme';
import { UserProfile } from '@/types';

interface MatchCelebrationProps {
  profile: UserProfile | null;
  onSendMessage: () => void;
  onKeepSwiping: () => void;
}

export const MatchCelebration: React.FC<MatchCelebrationProps> = ({ profile, onSendMessage, onKeepSwiping }) => {
  if (!profile) return null;

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.root}>
        <Text style={styles.eyebrow}>It's mutual</Text>
        <Text style={styles.title}>You and{'\n'}{profile.name}</Text>
        <Text style={styles.subtitle}>
          Same page on belief, same page on what you want. Say something better than "hey".
        </Text>
        <View style={styles.photoFrame}>
          <Image source={{ uri: profile.photos[0]?.url }} style={styles.photo} contentFit="cover" />
        </View>
        <TouchableOpacity style={styles.sendBtn} onPress={onSendMessage} activeOpacity={0.85}>
          <Text style={styles.sendText}>Send a message</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.keepBtn} onPress={onKeepSwiping} activeOpacity={0.85}>
          <Text style={styles.keepText}>Keep swiping</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.green,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  eyebrow: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12, letterSpacing: 3, textTransform: 'uppercase', color: colors.yellow },
  title: { fontFamily: 'Nunito_900Black', fontSize: 42, letterSpacing: -1.5, lineHeight: 44, color: colors.paper, textAlign: 'center', marginTop: 10, marginBottom: 6 },
  subtitle: { fontFamily: 'Nunito_600SemiBold', fontSize: 14.5, color: 'rgba(251,248,240,.8)', textAlign: 'center', lineHeight: 21, maxWidth: 260, marginBottom: 24 },
  photoFrame: { width: 170, height: 210, borderRadius: 24, overflow: 'hidden', borderWidth: 3, borderColor: colors.yellow },
  photo: { width: '100%', height: '100%' },
  sendBtn: {
    marginTop: 26,
    width: '100%',
    maxWidth: 290,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: colors.ink,
    backgroundColor: colors.yellow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: { fontFamily: 'Nunito_900Black', fontSize: 15.5, color: colors.ink },
  keepBtn: { marginTop: 10, height: 46, alignItems: 'center', justifyContent: 'center' },
  keepText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 14, color: 'rgba(251,248,240,.8)' },
});

export default MatchCelebration;
