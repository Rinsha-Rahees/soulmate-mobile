// BlockReportSheet — the flow behind Detail's "Block or report {name}"
// button and Chat's shield icon. SoulMate.dc.html only specifies the
// trigger button, not a full flow, so this follows the app's existing
// bottom-sheet language (ComplimentSheet/FilterSheet): a menu of Block /
// Report, and a reason list for Report.
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors, radius } from '@/theme';
import { BottomSheet } from '@/components/common/BottomSheet';
import { Button } from '@/components/common/Button';
import { REPORT_REASONS, ReportReason } from '@/api/safety.api';

interface BlockReportSheetProps {
  visible: boolean;
  name: string;
  onClose: () => void;
  onBlock: () => void;
  onReport: (reason: ReportReason) => void;
}

type Mode = 'menu' | 'report' | 'blocked' | 'reported';

export const BlockReportSheet: React.FC<BlockReportSheetProps> = ({ visible, name, onClose, onBlock, onReport }) => {
  const [mode, setMode] = useState<Mode>('menu');

  const handleClose = () => {
    setMode('menu');
    onClose();
  };

  const handleBlock = () => {
    onBlock();
    setMode('blocked');
  };

  const handleReport = (reason: ReportReason) => {
    onReport(reason);
    setMode('reported');
  };

  return (
    <BottomSheet visible={visible} onClose={handleClose}>
      <View style={styles.content}>
        {mode === 'menu' && (
          <>
            <Text style={styles.title}>Block or report {name}</Text>
            <Text style={styles.subtitle}>Blocking removes {name} from your discovery and matches. Reporting is reviewed by our team.</Text>
            <TouchableOpacity style={styles.optionRow} onPress={() => setMode('report')} activeOpacity={0.85}>
              <Text style={styles.optionTitle}>Report {name}</Text>
              <Text style={styles.optionSubtitle}>Tell us what's wrong — this doesn't notify them.</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.optionRow, styles.optionRowDanger]} onPress={handleBlock} activeOpacity={0.85}>
              <Text style={[styles.optionTitle, styles.optionTitleDanger]}>Block {name}</Text>
              <Text style={styles.optionSubtitle}>They won't see your profile again, and you won't see theirs.</Text>
            </TouchableOpacity>
            <View style={{ marginTop: 6 }}>
              <Button label="Cancel" onPress={handleClose} variant="outline" size="lg" fullWidth />
            </View>
          </>
        )}

        {mode === 'report' && (
          <>
            <Text style={styles.title}>Why are you reporting {name}?</Text>
            <View style={{ gap: 8, marginTop: 4 }}>
              {REPORT_REASONS.map((reason) => (
                <TouchableOpacity key={reason} style={styles.reasonRow} onPress={() => handleReport(reason)} activeOpacity={0.85}>
                  <Text style={styles.reasonText}>{reason}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <View style={{ marginTop: 14 }}>
              <Button label="Cancel" onPress={handleClose} variant="outline" size="lg" fullWidth />
            </View>
          </>
        )}

        {mode === 'blocked' && (
          <>
            <Text style={styles.title}>{name} is blocked</Text>
            <Text style={styles.subtitle}>You won't see each other on Godless Duo anymore.</Text>
            <View style={{ marginTop: 14 }}>
              <Button label="Done" onPress={handleClose} variant="secondary" size="lg" fullWidth />
            </View>
          </>
        )}

        {mode === 'reported' && (
          <>
            <Text style={styles.title}>Report sent</Text>
            <Text style={styles.subtitle}>Thanks — our team will take a look. You can also block {name} if you'd rather not see them.</Text>
            <View style={{ marginTop: 14, gap: 8 }}>
              <Button label="Block them too" onPress={handleBlock} variant="outline" size="lg" fullWidth />
              <Button label="Done" onPress={handleClose} variant="secondary" size="lg" fullWidth />
            </View>
          </>
        )}
      </View>
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  content: { paddingHorizontal: 22 },
  title: { fontFamily: 'Nunito_900Black', fontSize: 20, letterSpacing: -0.3, color: colors.ink, marginBottom: 6 },
  subtitle: { fontFamily: 'Nunito_600SemiBold', fontSize: 13, color: colors.muted, lineHeight: 19, marginBottom: 16 },
  optionRow: {
    borderRadius: 16, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white,
    padding: 14, marginBottom: 10,
  },
  optionRowDanger: { borderColor: '#F0C9C0' },
  optionTitle: { fontFamily: 'Nunito_800ExtraBold', fontSize: 14.5, color: colors.ink },
  optionTitleDanger: { color: colors.error },
  optionSubtitle: { fontFamily: 'Nunito_600SemiBold', fontSize: 12, color: colors.muted, marginTop: 3, lineHeight: 17 },
  reasonRow: {
    borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white,
    paddingHorizontal: 16, paddingVertical: 13,
  },
  reasonText: { fontFamily: 'Nunito_700Bold', fontSize: 14, color: colors.ink },
});

export default BlockReportSheet;
