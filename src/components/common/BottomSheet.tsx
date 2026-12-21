// BottomSheet — the reusable bottom-drawer modal used for the compliment
// composer, country-code picker, filters, and (implicitly) any future sheet.
// Matches SoulMate.dc.html's rounded-top, dark-overlay, drag-handle pattern.
import React from 'react';
import { Modal, View, TouchableWithoutFeedback, StyleSheet, ScrollView } from 'react-native';
import { colors } from '@/theme';
import { useResponsiveLayout } from '@/hooks/useResponsiveLayout';

interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  scroll?: boolean;
  maxHeightPct?: number;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  visible,
  onClose,
  children,
  scroll = false,
  maxHeightPct = 0.82,
}) => {
  const Content = scroll ? ScrollView : View;
  const { isDesktop, isTablet } = useResponsiveLayout();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.root, isDesktop && styles.desktopRoot]}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>
        <View style={[styles.sheet, (isDesktop || isTablet) && styles.wideSheet, isDesktop && styles.desktopSheet, { maxHeight: `${maxHeightPct * 100}%` }]}>
          {!isDesktop && <View style={styles.handle} />}
          <Content
            style={scroll ? { flexGrow: 0 } : undefined}
            contentContainerStyle={scroll ? styles.scrollContent : undefined}
          >
            {children}
          </Content>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  desktopRoot: { alignItems: 'center', justifyContent: 'center', padding: 24 },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: colors.overlay,
  },
  sheet: {
    backgroundColor: colors.paper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 2,
    borderColor: colors.ink,
    paddingTop: 18,
    paddingBottom: 20,
  },
  wideSheet: { width: '100%', maxWidth: 580, alignSelf: 'center' },
  desktopSheet: { borderRadius: 22, borderWidth: 1.5, paddingTop: 24 },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#DDD7C7',
    alignSelf: 'center',
    marginBottom: 14,
  },
  scrollContent: {
    paddingHorizontal: 22,
    paddingBottom: 8,
  },
});

export default BottomSheet;
