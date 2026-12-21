// CallOverlay — full-screen voice-call UI shown over the whole app (incoming
// ring, "Calling…", connecting, in-call controls, and the brief
// ended/declined/error message). Mounted once at the root; driven entirely by
// useCallStore. Styled to the SoulMate palette (green surface, yellow accents).
import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { colors } from '@/theme';
import { useCallStore } from '@/store/callStore';
import { acceptCall, declineCall, endCall, toggleMute, toggleSpeaker } from '@/services/callEngine';

const PhoneIcon = ({ size = 26, color = colors.white, rotate = 0 }: { size?: number; color?: string; rotate?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" style={{ transform: [{ rotate: `${rotate}deg` }] }}>
    <Path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z" />
  </Svg>
);

const MicIcon = ({ muted }: { muted: boolean }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={muted ? colors.ink : colors.white} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
    <Path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />
    {muted ? <Path d="M3 3l18 18" /> : null}
  </Svg>
);

const SpeakerIcon = ({ active }: { active: boolean }) => (
  <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={active ? colors.ink : colors.white} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
    <Path d="M11 5L6 9H2v6h4l5 4V5z" />
    <Path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" />
  </Svg>
);

function formatDuration(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function useElapsed(connectedAt: number | null): number {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!connectedAt) {
      setElapsed(0);
      return;
    }
    const tick = () => setElapsed(Math.max(0, Math.floor((Date.now() - connectedAt) / 1000)));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [connectedAt]);
  return elapsed;
}

interface RoundButtonProps {
  label: string;
  onPress: () => void;
  background: string;
  active?: boolean;
  children: React.ReactNode;
  size?: number;
}

const RoundButton: React.FC<RoundButtonProps> = ({ label, onPress, background, active, children, size = 64 }) => (
  <View style={styles.buttonWrap}>
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.roundBtn, { width: size, height: size, borderRadius: size / 2, backgroundColor: background }, active && styles.roundBtnActive]}
    >
      {children}
    </TouchableOpacity>
    <Text style={styles.buttonLabel}>{label}</Text>
  </View>
);

export const CallOverlay: React.FC = () => {
  const insets = useSafeAreaInsets();
  const phase = useCallStore((s) => s.phase);
  const peer = useCallStore((s) => s.peer);
  const muted = useCallStore((s) => s.muted);
  const speakerOn = useCallStore((s) => s.speakerOn);
  const connectedAt = useCallStore((s) => s.connectedAt);
  const endedMessage = useCallStore((s) => s.endedMessage);
  const endedIsError = useCallStore((s) => s.endedIsError);
  const elapsed = useElapsed(connectedAt);

  const visible = phase !== 'idle';

  let status = '';
  if (phase === 'outgoing') status = 'Calling…';
  else if (phase === 'incoming') status = 'Incoming voice call';
  else if (phase === 'connecting') status = 'Connecting…';
  else if (phase === 'active') status = formatDuration(elapsed);
  else if (phase === 'ended') status = endedMessage ?? 'Call ended';

  const name = peer?.name ?? '';
  const inCallControls = phase === 'outgoing' || phase === 'connecting' || phase === 'active';

  return (
    <Modal visible={visible} animationType="fade" transparent={false} statusBarTranslucent onRequestClose={() => { /* back button intentionally does not drop a call */ }}>
      <View style={[styles.root, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 32 }]}>
        <View style={styles.top}>
          <Text style={styles.kicker}>Godless Duo voice call</Text>
          <View style={styles.avatar}>
            {peer?.photoUrl ? (
              <Image source={{ uri: peer.photoUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <Text style={styles.avatarInitial}>{name.charAt(0).toUpperCase()}</Text>
            )}
          </View>
          <Text style={styles.name} numberOfLines={1}>{name}</Text>
          <Text style={[styles.status, phase === 'ended' && endedIsError && styles.statusError]} accessibilityLiveRegion="polite">
            {status}
          </Text>
        </View>

        <View style={styles.bottom}>
          {phase === 'incoming' ? (
            <View style={styles.row}>
              <RoundButton label="Decline" onPress={() => void declineCall()} background={colors.error} size={72}>
                <PhoneIcon rotate={135} />
              </RoundButton>
              <RoundButton label="Accept" onPress={() => void acceptCall()} background="#2E9E6B" size={72}>
                <PhoneIcon />
              </RoundButton>
            </View>
          ) : null}

          {inCallControls ? (
            <View style={styles.column}>
              <View style={styles.row}>
                <RoundButton label={muted ? 'Unmute' : 'Mute'} onPress={toggleMute} background={muted ? colors.yellow : 'rgba(255,255,255,0.18)'} active={muted}>
                  <MicIcon muted={muted} />
                </RoundButton>
                <RoundButton label="Speaker" onPress={toggleSpeaker} background={speakerOn ? colors.yellow : 'rgba(255,255,255,0.18)'} active={speakerOn}>
                  <SpeakerIcon active={speakerOn} />
                </RoundButton>
              </View>
              <RoundButton label="End call" onPress={() => void endCall()} background={colors.error} size={72}>
                <PhoneIcon rotate={135} />
              </RoundButton>
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.green, justifyContent: 'space-between', paddingHorizontal: 24 },
  top: { alignItems: 'center', gap: 12 },
  kicker: { fontFamily: 'Nunito_800ExtraBold', fontSize: 12, letterSpacing: 1.2, textTransform: 'uppercase', color: 'rgba(255,255,255,0.7)', marginBottom: 20 },
  avatar: {
    width: 148,
    height: 148,
    borderRadius: 74,
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.35)',
    backgroundColor: colors.deepGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: { fontFamily: 'Nunito_900Black', fontSize: 56, color: colors.paper },
  name: { fontFamily: 'Nunito_900Black', fontSize: 28, color: colors.paper, letterSpacing: -0.4, maxWidth: '90%' },
  status: { fontFamily: 'Nunito_700Bold', fontSize: 16, color: 'rgba(255,255,255,0.85)', textAlign: 'center', paddingHorizontal: 12, lineHeight: 22 },
  statusError: { color: colors.yellow },
  bottom: { alignItems: 'center', minHeight: 200, justifyContent: 'flex-end' },
  row: { flexDirection: 'row', gap: 44, alignItems: 'flex-start', justifyContent: 'center' },
  column: { alignItems: 'center', gap: 36 },
  buttonWrap: { alignItems: 'center', gap: 8 },
  roundBtn: { alignItems: 'center', justifyContent: 'center' },
  roundBtnActive: { borderWidth: 0 },
  buttonLabel: { fontFamily: 'Nunito_700Bold', fontSize: 12.5, color: 'rgba(255,255,255,0.85)' },
});

export default CallOverlay;
