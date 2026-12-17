import { useCallback, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Text } from '@neup/components/ui/text';
import { useAppTheme } from '@/components/theme/AppThemeProvider';
import { ActionPill, DocumentMark, Eyebrow, Surface } from '@/components/elements/legis-ui';
import { listTemplates, type LegisTemplate } from '@/services/legis';

// Show template card placeholders while the catalog is loading.
function TemplatesSkeleton() {
  const { colors } = useAppTheme();
  return <View style={styles.skeletonList}>{[0, 1, 2, 3].map((item) => <View key={item} style={[styles.skeletonCard, { backgroundColor: colors['background--lvl1'] }]} />)}</View>;
}

// Present Legis templates as a browseable catalog with a live title search.
export default function TemplatesScreen() {
  const { colors } = useAppTheme();
  const router = useRouter();
  const [templates, setTemplates] = useState<LegisTemplate[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadTemplates = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError('');
    try { setTemplates(await listTemplates()); }
    catch (loadError) { setError(loadError instanceof Error ? loadError.message : 'Please try again in a moment.'); }
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { void loadTemplates(); }, [loadTemplates]));
  const filtered = useMemo(() => templates.filter((template) => `${template.title} ${template.description || ''}`.toLowerCase().includes(query.trim().toLowerCase())), [templates, query]);

  return (
    <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void loadTemplates(true)} tintColor={colors.accent} />}>
        <View style={styles.heading}><Eyebrow>A CLEARER WAY TO GET STARTED</Eyebrow><Text size={30} color={colors.text} style={styles.title}>Templates</Text><Text size={14} lineHeight={21} color={colors.muted}>Start with a guided legal document, made for your next step.</Text></View>
        <Surface style={styles.intro}><View style={[styles.introIcon, { backgroundColor: colors.subtle }]}><Text size={24} color={colors.accent}>§</Text></View><View style={styles.introCopy}><Text size={15} color={colors.text} style={styles.cardTitle}>A thoughtful place to begin</Text><Text size={12} lineHeight={18} color={colors.muted}>Choose a template, add your details, and review your document.</Text></View></Surface>
        <TextInput value={query} onChangeText={setQuery} placeholder="Search legal templates" placeholderTextColor={colors.muted} style={[styles.search, { backgroundColor: colors['background-card'], borderColor: colors.border, color: colors.text }]} />
        <Text size={13} color={colors.muted} style={styles.resultCount}>{loading ? 'Finding templates' : `${filtered.length} ${filtered.length === 1 ? 'template' : 'templates'}`}</Text>
        {loading ? <TemplatesSkeleton /> : error ? <Surface style={styles.message}><Text size={15} color={colors.text} style={styles.cardTitle}>Templates aren’t available right now</Text><Text size={13} color={colors.muted}>{error}</Text><ActionPill label="Try again" onPress={() => void loadTemplates()} /></Surface> : filtered.length ? filtered.map((template, index) => <TemplateCard key={template.id} template={template} tone={index % 3 === 1 ? 'amber' : index % 3 === 2 ? 'blue' : 'green'} onPress={() => router.push(`/templates/${templateRoute(template)}`)} colors={colors} />) : <Surface style={styles.message}><DocumentMark /><Text size={15} color={colors.text} style={styles.cardTitle}>{query ? 'No matching templates' : 'No templates published yet'}</Text><Text size={13} color={colors.muted}>{query ? 'Try a different search.' : 'Published legal templates will appear here.'}</Text></Surface>}
      </ScrollView>
    </SafeAreaView>
  );
}

// Preserve the lowercase template slug--uuid format expected by Legis routes.
function templateRoute(template: LegisTemplate) {
  return template.slug.includes('--') ? template.slug : `${template.slug}--${template.id}`;
}

// Render a template's purpose and open its detail view.
function TemplateCard({ template, tone, onPress, colors }: { template: LegisTemplate; tone: 'green' | 'amber' | 'blue'; onPress: () => void; colors: ReturnType<typeof useAppTheme>['colors'] }) {
  return <Surface style={styles.templateCard}><Pressable onPress={onPress}><DocumentMark tone={tone} /></Pressable><View style={styles.templateCopy}><Text onPress={onPress} size={16} color={colors.text} style={styles.cardTitle}>{template.title}</Text><Text onPress={onPress} size={13} lineHeight={19} color={colors.muted} numberOfLines={3}>{template.description || 'A guided template for creating a legal document.'}</Text><Text onPress={onPress} size={12} color={colors.accent} style={styles.cardAction}>View template  →</Text></View></Surface>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 }, content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 32, gap: 13 }, heading: { gap: 6, marginBottom: 2 }, title: { fontFamily: 'outfit.semiBold.ttf' }, intro: { flexDirection: 'row', gap: 13, alignItems: 'center', padding: 15 }, introIcon: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' }, introCopy: { flex: 1, gap: 4 }, cardTitle: { fontFamily: 'outfit.semiBold.ttf' }, search: { height: 50, borderWidth: 1, borderRadius: 16, paddingHorizontal: 16, fontFamily: 'outfit.regular.ttf', fontSize: 14 }, resultCount: { marginTop: 3 }, skeletonList: { gap: 10 }, skeletonCard: { height: 144, borderRadius: 22 }, message: { gap: 9, alignItems: 'flex-start', paddingVertical: 22 }, templateCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 13, padding: 15 }, templateCopy: { flex: 1, gap: 7 }, cardAction: { fontFamily: 'outfit.semiBold.ttf', marginTop: 2 },
});
