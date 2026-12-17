import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Text } from '@neup/components/ui/text';
import { useAppTheme } from '@/components/theme/AppThemeProvider';
import { ActionPill, DocumentMark, Eyebrow, Surface } from '@/components/elements/legis-ui';
import { getTemplate, type LegisTemplate } from '@/services/legis';

// Keep the template detail loading state in the same screen component.
function TemplateDetailSkeleton() {
  const { colors } = useAppTheme();
  return <View style={styles.skeletons}>{[34, 20, 170, 72].map((height, index) => <View key={index} style={{ height, borderRadius: 18, backgroundColor: colors['background--lvl1'] }} />)}</View>;
}

// Load a selected template and offer a direct link into its Legis generator.
export default function TemplateDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { colors } = useAppTheme();
  const [template, setTemplate] = useState<LegisTemplate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    let active = true;
    void getTemplate(slug).then((result) => { if (active) setTemplate(result); }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'This template is unavailable.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug]);

  // Continue in Legis' existing guided generator for the selected template.
  async function openGenerator() {
    const base = (process.env.EXPO_PUBLIC_API_BASE_URL || 'https://neupgroup.com/legis').replace(/\/$/, '');
    await WebBrowser.openBrowserAsync(`${base}/document-generator/${encodeURIComponent(slug || '')}/new`);
  }

  return <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}><ScrollView contentContainerStyle={styles.content}>
    {loading ? <TemplateDetailSkeleton /> : error || !template ? <Surface style={styles.message}><Text size={17} color={colors.text} style={styles.title}>Template unavailable</Text><Text size={14} color={colors.muted}>{error || 'This template could not be found.'}</Text></Surface> : <>
      <View style={styles.heading}><Eyebrow>LEGAL DOCUMENT TEMPLATE</Eyebrow><Text size={29} lineHeight={35} color={colors.text} style={styles.title}>{template.title}</Text><Text size={14} lineHeight={22} color={colors.muted}>{template.description || 'A guided template to help you prepare a legal document.'}</Text></View>
      <Surface style={styles.preview}><DocumentMark tone="green" /><Eyebrow>WHAT TO EXPECT</Eyebrow><Text size={19} lineHeight={25} color={colors.text} style={styles.previewTitle}>A guided document, step by step.</Text><Text size={14} lineHeight={21} color={colors.muted}>Add the information requested by the template, review the result, and keep your finished document in your Legis library.</Text></Surface>
      <Surface style={styles.note}><Text size={14} color={colors.text} style={styles.previewTitle}>Before you begin</Text><Text size={13} lineHeight={20} color={colors.muted}>Keep the names, dates, and supporting details you need nearby. Review each completed document carefully before signing or sharing it.</Text></Surface>
      <ActionPill label="Create document  →" onPress={() => void openGenerator()} />
    </>}
  </ScrollView></SafeAreaView>;
}

const styles = StyleSheet.create({ safeArea: { flex: 1 }, content: { padding: 20, paddingTop: 24, gap: 16 }, heading: { gap: 8 }, title: { fontFamily: 'outfit.semiBold.ttf' }, preview: { gap: 12, paddingVertical: 22 }, previewTitle: { fontFamily: 'outfit.semiBold.ttf' }, note: { gap: 7 }, message: { gap: 10, paddingVertical: 20 }, skeletons: { gap: 12 } });
