import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Text } from '@neup/components/ui/text';
import { useAppTheme } from '@/components/theme/AppThemeProvider';
import { ActionPill, DocumentMark, Eyebrow, Surface } from '@/components/elements/legis-ui';
import { listDocuments, type LegisDocument } from '@/services/legis';

// Keep detail screen loading placeholders next to the document view.
function DocumentDetailSkeleton() {
  const { colors } = useAppTheme();
  return <View style={styles.skeletons}>{[42, 24, 128, 90].map((height, index) => <View key={index} style={{ height, borderRadius: 18, backgroundColor: colors['background--lvl1'] }} />)}</View>;
}

// Resolve the selected composite slug against the real Legis document collection.
export default function DocumentDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { colors } = useAppTheme();
  const [document, setDocument] = useState<LegisDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    let active = true;
    void listDocuments().then((documents) => {
      const [nameSlug, id] = slug.split('--');
      const found = documents.find((item) => item.id === id && slugify(item.name) === nameSlug);
      if (active) setDocument(found || null);
      if (active && !found) setError('This document is no longer in your library.');
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'This document is unavailable.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug]);

  // Continue in Legis' existing document viewer for the selected file.
  async function openDocument() {
    const base = (process.env.EXPO_PUBLIC_API_BASE_URL || 'https://neupgroup.com/legis').replace(/\/$/, '');
    await WebBrowser.openBrowserAsync(`${base}/documents/${encodeURIComponent(slug || '')}`);
  }

  return <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}><ScrollView contentContainerStyle={styles.content}>
    {loading ? <DocumentDetailSkeleton /> : !document ? <Surface style={styles.message}><Text size={17} color={colors.text} style={styles.title}>Document unavailable</Text><Text size={14} lineHeight={21} color={colors.muted}>{error}</Text></Surface> : <>
      <View style={styles.heading}><Eyebrow>{document.creationMethod === 'uploaded' ? 'UPLOADED DOCUMENT' : 'GENERATED DOCUMENT'}</Eyebrow><Text size={29} lineHeight={35} color={colors.text} style={styles.title}>{document.name}</Text><Text size={13} color={colors.muted}>{document.createdOn ? new Date(document.createdOn).toLocaleDateString(undefined, { dateStyle: 'long' }) : 'In your Legis library'}</Text></View>
      <Surface style={styles.preview}><DocumentMark tone={document.creationMethod === 'uploaded' ? 'blue' : 'green'} /><Eyebrow>DOCUMENT DETAILS</Eyebrow><Text size={18} color={colors.text} style={styles.title}>{document.name}</Text><Text size={14} lineHeight={21} color={colors.muted}>Open the document to review its contents, make updates, or continue working in Legis.</Text><ActionPill label="Open document  →" onPress={() => void openDocument()} /></Surface>
    </>}
  </ScrollView></SafeAreaView>;
}

// Match the lowercase slug convention used when Legis creates a document URL.
function slugify(value: string) { return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document'; }

const styles = StyleSheet.create({ safeArea: { flex: 1 }, content: { padding: 20, paddingTop: 24, gap: 16 }, heading: { gap: 8 }, title: { fontFamily: 'outfit.semiBold.ttf' }, preview: { gap: 12, paddingVertical: 22 }, message: { gap: 9 }, skeletons: { gap: 12 } });
