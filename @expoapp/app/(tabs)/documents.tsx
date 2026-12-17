import { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Text } from '@neup/components/ui/text';
import { useAppTheme } from '@/components/theme/AppThemeProvider';
import { ActionPill, DocumentMark, Eyebrow, Surface } from '@/components/elements/legis-ui';
import { listDocuments, type LegisDocument } from '@/services/legis';

// Show document row placeholders while the Legis library is loading.
function DocumentsSkeleton() {
  const { colors } = useAppTheme();
  return <View style={styles.skeletonList}>{[0, 1, 2, 3].map((item) => <View key={item} style={[styles.skeletonRow, { backgroundColor: colors['background--lvl1'] }]} />)}</View>;
}

// Display the searchable collection of uploaded and generated legal documents.
export default function DocumentsScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const [documents, setDocuments] = useState<LegisDocument[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDocuments = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError('');
    try { setDocuments(await listDocuments()); }
    catch (loadError) { setError(loadError instanceof Error ? loadError.message : 'Please try again in a moment.'); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { void loadDocuments(); }, [loadDocuments]));
  const filtered = useMemo(() => documents.filter((document) => document.name.toLowerCase().includes(query.trim().toLowerCase())), [documents, query]);

  // Open the existing Legis upload flow for file selection and document metadata.
  async function openUpload() {
    const base = (process.env.EXPO_PUBLIC_API_BASE_URL || 'https://neupgroup.com/legis').replace(/\/$/, '');
    await WebBrowser.openBrowserAsync(`${base}/documents/uploads`);
  }

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadDocuments(true)} tintColor={colors.accent} />}>
        <View style={styles.heading}><Eyebrow>YOUR PERSONAL LIBRARY</Eyebrow><Text size={30} color={colors.text} style={styles.title}>Documents</Text><Text size={14} lineHeight={21} color={colors.muted}>Generated files and documents you’ve added to Legis.</Text><ActionPill label="Upload a document  +" onPress={() => void openUpload()} /></View>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search your documents" placeholderTextColor={colors.muted} style={[styles.search, { backgroundColor: colors['background-card'], borderColor: colors.border, color: colors.text }]} />
        <View style={styles.countRow}><Text size={13} color={colors.muted}>{loading ? 'Loading your library' : `${filtered.length} ${filtered.length === 1 ? 'document' : 'documents'}`}</Text><ActionPill muted label="↻ Refresh" onPress={() => void loadDocuments(true)} /></View>
        {loading ? <DocumentsSkeleton /> : error ? <Surface style={styles.message}><Text size={15} color={colors.text} style={styles.cardTitle}>Couldn’t load documents</Text><Text size={13} lineHeight={19} color={colors.muted}>{error}</Text><ActionPill label="Try again" onPress={() => void loadDocuments()} /></Surface> : filtered.length ? filtered.map((document) => <DocumentCard key={document.id} document={document} onPress={() => router.push(`/documents/${documentRoute(document)}`)} colors={colors} />) : <Surface style={styles.message}><DocumentMark /><Text size={16} color={colors.text} style={styles.cardTitle}>{query ? 'No matching documents' : 'Your library is ready'}</Text><Text size={13} lineHeight={19} color={colors.muted}>{query ? 'Try a different search.' : 'Documents you create or upload will appear here.'}</Text><ActionPill label="Browse templates" onPress={() => router.push('/(tabs)/templates')} /></Surface>}
      </ScrollView>
    </SafeAreaView>
  );
}

// Create the composite document slug used by the Legis web and API routes.
function documentRoute(document: LegisDocument) {
  if (document.slug?.includes('--')) return document.slug;
  const name = document.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
  return `${name}--${document.id}`;
}

// Render one library record with its source, date, and document type treatment.
function DocumentCard({ document, onPress, colors }: { document: LegisDocument; onPress: () => void; colors: ReturnType<typeof useAppTheme>['colors'] }) {
  const dateValue = document.createdOn || document.date;
  const date = dateValue ? new Date(dateValue).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Date not set';
  return <Surface style={styles.documentCard}><Pressable onPress={onPress}><DocumentMark tone={document.creationMethod === 'uploaded' ? 'blue' : 'green'} /></Pressable><View style={styles.documentCopy}><Text onPress={onPress} size={15} color={colors.text} style={styles.cardTitle} numberOfLines={2}>{document.name}</Text><Text onPress={onPress} size={12} color={colors.muted}>{document.creationMethod === 'uploaded' ? 'Uploaded' : 'Generated'}  ·  {date}</Text></View><Text onPress={onPress} size={22} color={colors.muted}>›</Text></Surface>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 }, content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32, gap: 13 }, heading: { gap: 6, marginBottom: 8 }, title: { fontFamily: 'outfit.semiBold.ttf' }, search: { height: 50, borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, fontFamily: 'outfit.regular.ttf', fontSize: 14 }, countRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 2 }, skeletonList: { gap: 10 }, skeletonRow: { height: 86, borderRadius: 21 }, message: { alignItems: 'flex-start', gap: 9, paddingVertical: 22 }, cardTitle: { fontFamily: 'outfit.semiBold.ttf' }, documentCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 }, documentCopy: { flex: 1, gap: 5 },
});
