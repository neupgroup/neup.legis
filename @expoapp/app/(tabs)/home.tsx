import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Text } from '@neup/components/ui/text';
import { useAppTheme } from '@/components/theme/AppThemeProvider';
import { ActionPill, BrandMark, DocumentMark, Eyebrow, Surface } from '@/components/elements/legis-ui';
import { listDocuments, listTemplates, type LegisDocument, type LegisTemplate } from '@/services/legis';

// Keep generated document loading placeholders beside the dashboard they represent.
function HomeSkeleton() {
  const { colors } = useAppTheme();
  return <View style={styles.skeletonGroup}>{[96, 70, 70, 70].map((height, index) => <View key={index} style={{ height, borderRadius: 22, backgroundColor: colors['background--lvl1'] }} />)}</View>;
}

// Show Legis shortcuts, recent legal documents, and the template library preview.
export default function HomeScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const [documents, setDocuments] = useState<LegisDocument[]>([]);
  const [templates, setTemplates] = useState<LegisTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError('');
    try {
      const [nextDocuments, nextTemplates] = await Promise.all([listDocuments(), listTemplates()]);
      setDocuments(nextDocuments);
      setTemplates(nextTemplates);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Please try again in a moment.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { void loadDashboard(); }, [loadDashboard]));

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadDashboard(true)} tintColor={colors.accent} />}>
        <View style={styles.topbar}><View style={styles.brand}><BrandMark /><View><Text size={20} color={colors.text} style={styles.brandName}>Legis</Text><Text size={11} color={colors.muted}>LEGAL WORKSPACE</Text></View></View><View style={[styles.avatar, { backgroundColor: colors.subtle }]}><Text size={15} color={colors.text} style={styles.avatarText}>L</Text></View></View>
        <View style={styles.greeting}><Eyebrow>YOUR LEGAL WORKSPACE</Eyebrow><Text size={30} lineHeight={36} color={colors.text} style={styles.title}>Good to see you.</Text><Text size={15} lineHeight={22} color={colors.muted}>Keep your important documents close, and your next step clear.</Text></View>

        <Surface style={styles.hero}>
          <View style={styles.heroCopy}><View style={[styles.heroIcon, { backgroundColor: colors['background--lvl1'] }]}><Text size={22} color={colors.text}>✳</Text></View><Eyebrow>START SOMETHING NEW</Eyebrow><Text size={22} lineHeight={28} color={colors.text} style={styles.heroTitle}>Create a legal document</Text><Text size={14} lineHeight={21} color={colors.muted}>Choose a guided template and build a document that fits your needs.</Text><ActionPill label="Browse templates  →" onPress={() => router.push('/(tabs)/templates')} /></View>
          <View style={[styles.heroOrb, { backgroundColor: colors.subtle }]}><Text size={48} color={colors.accent}>§</Text></View>
        </Surface>

        <View style={styles.quickActions}><QuickAction icon="▤" title="My documents" subtitle={`${documents.length} saved`} onPress={() => router.push('/(tabs)/documents')} colors={colors} /><QuickAction icon="✧" title="Find a template" subtitle={`${templates.length} ready to use`} onPress={() => router.push('/(tabs)/templates')} colors={colors} /></View>

        <View style={styles.sectionHeader}><View><Eyebrow>KEEP YOUR WORK MOVING</Eyebrow><Text size={21} color={colors.text} style={styles.sectionTitle}>Recent documents</Text></View><Text onPress={() => router.push('/(tabs)/documents')} size={13} color={colors.accent} style={styles.seeAll}>See all  →</Text></View>
        {loading ? <HomeSkeleton /> : error ? <Surface><Text size={14} color={colors.muted}>{error}</Text><Text onPress={() => void loadDashboard()} size={14} color={colors.accent} style={styles.retry}>Try again</Text></Surface> : documents.length ? documents.slice(0, 3).map((document) => <DocumentRow key={document.id} document={document} onPress={() => router.push(`/documents/${documentRoute(document)}`)} colors={colors} />) : <Surface style={styles.empty}><DocumentMark /><Text size={16} color={colors.text} style={styles.cardTitle}>Your documents will live here</Text><Text size={13} lineHeight={19} color={colors.muted}>Start with a template or upload a document to build your library.</Text></Surface>}

        <View style={styles.sectionHeader}><View><Eyebrow>BUILT FOR EVERYDAY LEGAL NEEDS</Eyebrow><Text size={21} color={colors.text} style={styles.sectionTitle}>Popular templates</Text></View><Text onPress={() => router.push('/(tabs)/templates')} size={13} color={colors.accent} style={styles.seeAll}>Explore  →</Text></View>
        {loading ? <View style={styles.templateSkeleton}>{[0, 1].map((item) => <View key={item} style={[styles.templateSkeletonCard, { backgroundColor: colors['background--lvl1'] }]} />)}</View> : templates.slice(0, 4).map((template, index) => <TemplateRow key={template.id} template={template} tone={index % 3 === 1 ? 'amber' : index % 3 === 2 ? 'blue' : 'green'} onPress={() => router.push(`/templates/${templateRoute(template)}`)} colors={colors} />)}
      </ScrollView>
    </SafeAreaView>
  );
}

// Keep route values in the required lowercase slug--uuid format.
function documentRoute(document: LegisDocument) {
  if (document.slug?.includes('--')) return document.slug;
  const name = document.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
  return `${name}--${document.id}`;
}

// Keep route values in the required lowercase slug--uuid format.
function templateRoute(template: LegisTemplate) {
  return template.slug.includes('--') ? template.slug : `${template.slug}--${template.id}`;
}

// Present a small shortcut tile with the reference app's soft rounded surfaces.
function QuickAction({ icon, title, subtitle, onPress, colors }: { icon: string; title: string; subtitle: string; onPress: () => void; colors: ReturnType<typeof useAppTheme>['colors'] }) {
  return <Surface style={styles.quickCard}><Text onPress={onPress} size={19} color={colors.accent} style={styles.quickIcon}>{icon}</Text><Text onPress={onPress} size={14} color={colors.text} style={styles.quickTitle}>{title}</Text><Text onPress={onPress} size={12} color={colors.muted}>{subtitle}</Text></Surface>;
}

// Render a single recent document row for dashboard and library previews.
function DocumentRow({ document, onPress, colors }: { document: LegisDocument; onPress: () => void; colors: ReturnType<typeof useAppTheme>['colors'] }) {
  const date = document.createdOn ? new Date(document.createdOn).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : 'Saved document';
  return <Surface style={styles.documentRow}><Pressable onPress={onPress}><DocumentMark tone={document.creationMethod === 'uploaded' ? 'blue' : 'green'} /></Pressable><View style={styles.rowText}><Text onPress={onPress} size={15} color={colors.text} style={styles.cardTitle} numberOfLines={1}>{document.name}</Text><Text onPress={onPress} size={12} color={colors.muted}>{document.creationMethod === 'uploaded' ? 'Uploaded' : 'Created'} · {date}</Text></View><Text onPress={onPress} size={21} color={colors.muted}>›</Text></Surface>;
}

// Render a template preview row with a category color and concise description.
function TemplateRow({ template, tone, onPress, colors }: { template: LegisTemplate; tone: 'green' | 'amber' | 'blue'; onPress: () => void; colors: ReturnType<typeof useAppTheme>['colors'] }) {
  return <Surface style={styles.templateRow}><Pressable onPress={onPress}><DocumentMark tone={tone} /></Pressable><View style={styles.rowText}><Text onPress={onPress} size={15} color={colors.text} style={styles.cardTitle} numberOfLines={1}>{template.title}</Text><Text onPress={onPress} size={12} color={colors.muted} numberOfLines={2}>{template.description || 'A guided legal document template'}</Text></View><Text onPress={onPress} size={21} color={colors.muted}>›</Text></Surface>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 }, content: { paddingHorizontal: 20, paddingBottom: 32, gap: 14 },
  topbar: { height: 58, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }, brand: { flexDirection: 'row', alignItems: 'center', gap: 10 }, brandName: { fontFamily: 'outfit.bold.ttf' }, avatar: { width: 38, height: 38, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, avatarText: { fontFamily: 'outfit.semiBold.ttf' },
  greeting: { gap: 7, marginTop: 4, marginBottom: 6 }, title: { fontFamily: 'outfit.semiBold.ttf' }, hero: { minHeight: 228, overflow: 'hidden', position: 'relative', padding: 20, justifyContent: 'center' }, heroCopy: { gap: 10, maxWidth: '76%' }, heroIcon: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 4 }, heroTitle: { fontFamily: 'outfit.semiBold.ttf' }, heroOrb: { position: 'absolute', right: -24, bottom: -28, width: 148, height: 148, borderRadius: 80, opacity: 0.85, alignItems: 'center', justifyContent: 'center' },
  quickActions: { flexDirection: 'row', gap: 12, marginTop: 2 }, quickCard: { flex: 1, minHeight: 112, justifyContent: 'center', gap: 6 }, quickIcon: { marginBottom: 2 }, quickTitle: { fontFamily: 'outfit.semiBold.ttf' }, sectionHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 16, marginBottom: 2 }, sectionTitle: { fontFamily: 'outfit.semiBold.ttf', marginTop: 5 }, seeAll: { fontFamily: 'outfit.semiBold.ttf', paddingBottom: 3 }, skeletonGroup: { gap: 10 }, retry: { marginTop: 12, fontFamily: 'outfit.semiBold.ttf' }, empty: { alignItems: 'flex-start', gap: 8 }, cardTitle: { fontFamily: 'outfit.semiBold.ttf' }, documentRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 }, rowText: { flex: 1, gap: 4 }, templateRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 }, templateSkeleton: { flexDirection: 'row', gap: 10 }, templateSkeletonCard: { height: 94, flex: 1, borderRadius: 20 },
});
