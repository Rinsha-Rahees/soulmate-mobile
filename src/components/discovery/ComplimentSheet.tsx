// ComplimentSheet — pick one highlight (a photo or a prompt) + write a
// note, "Send with like". Counts as a like with an attached compliment.
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, typography, radius } from '@/theme';
import { BottomSheet } from '@/components/common/BottomSheet';
import { Button } from '@/components/common/Button';
import { UserProfile, ComplimentHighlightType } from '@/types';

interface Highlight {
  key: string;
  label: string;
  type: ComplimentHighlightType;
  ref: string;
}

interface ComplimentSheetProps {
  visible: boolean;
  profile: UserProfile | null;
  onClose: () => void;
  onSend: (note: string, highlightType: ComplimentHighlightType, highlightRef: string) => void;
}

export const ComplimentSheet: React.FC<ComplimentSheetProps> = ({ visible, profile, onClose, onSend }) => {
  const [selected, setSelected] = useState<Highlight | null>(null);
  const [note, setNote] = useState('');

  if (!profile) return null;

  const highlights: Highlight[] = [
    ...(profile.photos[0] ? [{ key: 'photo', label: 'Photo 1 — your first photo', type: 'photo' as const, ref: profile.photos[0].path || profile.photos[0].url }] : []),
    ...(profile.prompts || []).slice(0, 2).map((p, i) => ({ key: `q${i}`, label: `"${p.question}"`, type: 'prompt' as const, ref: p.question })),
  ];

  const handleSend = () => {
    if (!selected) return;
    onSend(note, selected.type, selected.ref);
    setSelected(null);
    setNote('');
  };

  const handleClose = () => {
    setSelected(null);
    setNote('');
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={handleClose}>
      <View style={styles.content}>
        <Text style={styles.title}>Send a compliment</Text>
        <Text style={styles.subtitle}>Point at one thing, then say why. It arrives with your like.</Text>

        <View style={styles.highlights}>
          {highlights.map((h) => {
            const isSelected = selected?.key === h.key;
            return (
              <TouchableOpacity
                key={h.key}
                style={[styles.highlightChip, isSelected && styles.highlightChipSelected]}
                onPress={() => setSelected(h)}
                activeOpacity={0.8}
              >
                <Text style={[styles.highlightText, isSelected && styles.highlightTextSelected]}>{h.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Because…"
          placeholderTextColor={colors.mutedLight}
          multiline
          numberOfLines={3}
          style={styles.noteInput}
        />

        <View style={styles.actions}>
          <Button label="Cancel" onPress={handleClose} variant="outline" size="lg" />
          <View style={{ flex: 1 }}>
            <Button label="Send with like" onPress={handleSend} variant="secondary" size="lg" fullWidth disabled={!selected} />
          </View>
        </View>
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 22 },
  title: { fontFamily: 'Nunito_900Black', fontSize: 21, letterSpacing: -0.3, marginBottom: 5 },
  subtitle: { ...typography.sizes.small, marginBottom: 15, lineHeight: 19 },
  highlights: { gap: 8, marginBottom: 15 },
  highlightChip: {
    borderRadius: radius.pill,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.white,
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  highlightChipSelected: { backgroundColor: colors.ink, borderColor: colors.ink },
  highlightText: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, color: colors.ink },
  highlightTextSelected: { color: colors.paper },
  noteInput: {
    borderRadius: 16,
    borderWidth: 2,
    borderColor: colors.line,
    backgroundColor: colors.white,
    padding: 12,
    minHeight: 80,
    textAlignVertical: 'top',
    fontFamily: 'Nunito_600SemiBold',
    fontSize: 14.5,
    color: colors.ink,
  },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
});

export default ComplimentSheet;
