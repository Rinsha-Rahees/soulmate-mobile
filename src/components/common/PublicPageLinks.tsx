import React, { useState } from 'react';
import { Linking, Modal, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '@/theme';
import content from '@/content/publicPages.json';

interface PublicSection {
  heading: string;
  paragraphs?: string[];
  items?: string[];
}

interface PublicPage {
  slug: string;
  label: string;
  title: string;
  intro: string;
  sections: PublicSection[];
  showBusinessDetails?: boolean;
  action?: { label: string; href: string };
}

const pages: PublicPage[] = content.pages;
const business = content.business;

const BusinessDetails = () => (
  <View style={styles.businessDetails}>
    <Text style={styles.sectionTitle}>Registered enterprise details</Text>
    {[
      ['Enterprise name', business.name],
      ['Udyam registration', business.registrationNumber],
      ['Classification', business.classification],
      ['Business location', business.location],
      ['Support email', business.supportEmail, `mailto:${business.supportEmail}`],
      ['Support phone', business.supportPhone, `tel:${business.supportPhone.replace(/\s/g, '')}`],
    ].map(([label, value, href]) => (
      <View key={label} style={styles.businessRow}>
        <Text style={styles.businessLabel}>{label}</Text>
        <Text
          style={[styles.businessValue, !!href && styles.link]}
          selectable
          accessibilityRole={href ? 'link' : undefined}
          onPress={href ? () => { void Linking.openURL(href).catch(() => {}); } : undefined}
        >{value}</Text>
      </View>
    ))}
  </View>
);

const PublicPageModal: React.FC<{ page: PublicPage; onClose: () => void }> = ({ page, onClose }) => {
  const [error, setError] = useState('');

  const openAction = async () => {
    if (!page.action) return;
    setError('');
    try {
      await Linking.openURL(page.action.href);
    } catch {
      setError(`Please email ${business.supportEmail} using your preferred email app.`);
    }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.modal}>
        <View style={styles.modalHeader}>
          <Text style={styles.modalHeaderTitle}>Help & legal</Text>
          <TouchableOpacity onPress={onClose} accessibilityRole="button" accessibilityLabel="Close information page" style={styles.closeButton}>
            <Text style={styles.closeText}>Close</Text>
          </TouchableOpacity>
        </View>
        <ScrollView style={styles.modalScroll} contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator>
          <Text accessibilityRole="header" style={styles.pageTitle}>{page.title}</Text>
          <Text style={styles.intro}>{page.intro}</Text>
          <Text style={styles.updated}>Last updated {content.lastUpdated}</Text>
          {page.sections.map((section) => (
            <View key={section.heading} style={styles.section}>
              <Text accessibilityRole="header" style={styles.sectionTitle}>{section.heading}</Text>
              {(section.paragraphs || []).map((paragraph, index) => (
                <Text key={index} style={styles.body}>{paragraph}</Text>
              ))}
              {(section.items || []).map((item, index) => (
                <View key={index} style={styles.bulletRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={[styles.body, styles.bulletText]}>{item}</Text>
                </View>
              ))}
            </View>
          ))}
          {page.showBusinessDetails && <BusinessDetails />}
          {page.action && (
            <TouchableOpacity onPress={openAction} style={styles.action} accessibilityRole="button">
              <Text style={styles.actionText}>{page.action.label}</Text>
            </TouchableOpacity>
          )}
          {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

/** The web uses public HTML URLs. Native users can read the same content in-app. */
export const PublicPageLinks: React.FC<{ slugs?: string[]; compact?: boolean }> = ({ slugs, compact = false }) => {
  const [selectedPage, setSelectedPage] = useState<PublicPage | null>(null);
  const visiblePages = slugs ? pages.filter((page) => slugs.includes(page.slug)) : pages;

  return (
    <>
      <View style={[styles.links, compact && styles.compactLinks]}>
        {visiblePages.map((page) => (
          <Text
            key={page.slug}
            accessibilityRole="link"
            style={[styles.link, compact && styles.compactLink]}
            {...(Platform.OS === 'web'
              ? { href: `/${page.slug}/`, hrefAttrs: { target: '_blank', rel: 'noopener noreferrer' } }
              : { onPress: () => setSelectedPage(page) })}
          >
            {page.label}
          </Text>
        ))}
      </View>
      {selectedPage && <PublicPageModal page={selectedPage} onClose={() => setSelectedPage(null)} />}
    </>
  );
};

const styles = StyleSheet.create({
  links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 10, alignItems: 'center' },
  compactLinks: { justifyContent: 'center', columnGap: 12, rowGap: 7 },
  link: { fontFamily: 'Nunito_700Bold', fontSize: 13.5, lineHeight: 20, color: colors.green, textDecorationLine: 'underline' },
  compactLink: { fontSize: 11.5, lineHeight: 17 },
  modal: { flex: 1, backgroundColor: colors.paper },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  modalHeaderTitle: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: colors.green },
  closeButton: { backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 14, paddingVertical: 7 },
  closeText: { fontFamily: 'Nunito_800ExtraBold', fontSize: 13, color: colors.ink },
  modalScroll: { flex: 1 },
  pageContent: { width: '100%', maxWidth: 720, alignSelf: 'center', paddingHorizontal: 22, paddingTop: 24, paddingBottom: 42 },
  pageTitle: { fontFamily: 'Nunito_900Black', fontSize: 30, letterSpacing: -0.6, color: colors.ink, marginBottom: 10 },
  intro: { fontFamily: 'Nunito_700Bold', fontSize: 17, lineHeight: 25, color: colors.green },
  updated: { fontFamily: 'Nunito_600SemiBold', fontSize: 12, color: colors.muted, marginTop: 8, marginBottom: 12 },
  section: { marginTop: 18, paddingTop: 18, borderTopWidth: 1, borderTopColor: colors.line, gap: 8 },
  sectionTitle: { fontFamily: 'Nunito_900Black', fontSize: 19, color: colors.ink },
  body: { fontFamily: 'Nunito_400Regular', fontSize: 15, lineHeight: 23, color: colors.ink },
  bulletRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  bullet: { fontFamily: 'Nunito_800ExtraBold', fontSize: 15, color: colors.green },
  bulletText: { flex: 1 },
  businessDetails: { backgroundColor: colors.sage, borderRadius: 16, borderWidth: 1, borderColor: colors.sageBorder, marginTop: 20, padding: 16 },
  businessRow: { gap: 3, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: colors.sageBorder },
  businessLabel: { fontFamily: 'Nunito_600SemiBold', fontSize: 12, color: colors.muted },
  businessValue: { fontFamily: 'Nunito_800ExtraBold', fontSize: 14, color: colors.ink },
  action: { backgroundColor: colors.yellow, borderWidth: 1.5, borderColor: colors.ink, borderRadius: 24, paddingHorizontal: 16, paddingVertical: 13, marginTop: 22, alignItems: 'center' },
  actionText: { fontFamily: 'Nunito_800ExtraBold', color: colors.ink, fontSize: 14, textAlign: 'center' },
  error: { fontFamily: 'Nunito_600SemiBold', color: colors.error, marginTop: 10 },
});
