// ComingSoonScreen — reusable stand-in for Matches/Chat (Phase 2) and the
// rest of Profile/Settings (Phase 3), so the tab bar is fully navigable in
// Phase 1 without dead taps or crashes on the still-stale placeholder
// screens the old AppNavigator shipped.
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '@/theme';

interface ComingSoonScreenProps {
  title: string;
  subtitle: string;
}

export const ComingSoonScreen: React.FC<ComingSoonScreenProps> = ({ title, subtitle }) => (
  <View style={styles.root}>
    <Text style={styles.title}>{title}</Text>
    <Text style={styles.subtitle}>{subtitle}</Text>
  </View>
);

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40 },
  title: { fontFamily: 'Nunito_900Black', fontSize: 22, color: colors.ink, textAlign: 'center' },
  subtitle: { fontFamily: 'Nunito_600SemiBold', fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 8, lineHeight: 20 },
});

export default ComingSoonScreen;
