import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text } from '@neup/components/ui/text';
import { useAppTheme } from '@/components/theme/AppThemeProvider';
import { ActionPill, CardGroup, Eyebrow, SegmentedCard, Surface } from '@/components/elements/legis-ui';
import { generateTemplateDocument, getTemplateDocumentForm, type TemplateDocumentForm, type TemplateQuestion } from '@/services/legis';

// Keep the form loading placeholder beside the remote template form.
function TemplateFormSkeleton() {
  const { colors } = useAppTheme();
  return <View style={styles.skeletons}>{[38, 78, 78, 118].map((height, index) => <View key={index} style={{ height, borderRadius: 22, backgroundColor: colors['background--lvl1'] }} />)}</View>;
}

// Ask the template's API-defined questions and generate its document in the app.
export default function TemplateDocumentCreateScreen() {
  const { slug: routeSlug } = useLocalSearchParams<{ slug: string }>();
  const slug = Array.isArray(routeSlug) ? routeSlug[0] : routeSlug;
  const router = useRouter();
  const { colors } = useAppTheme();
  const [template, setTemplate] = useState<TemplateDocumentForm | null>(null);
  const [title, setTitle] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    let active = true;
    void getTemplateDocumentForm(slug).then((data) => {
      if (!active) return;
      setTemplate(data);
      setTitle(data.title);
    }).catch((cause) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Could not load the template questions.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug]);

  // Validate required native inputs and create the generated document through the template API.
  async function handleGenerate() {
    if (!template || !slug) return;
    const missing = template.questions.find((question) => question.required && !answers[question.name]?.trim());
    if (missing) {
      setError(`Please complete “${missing.label}”.`);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const documentSlug = await generateTemplateDocument(slug, title, answers);
      router.replace(`/documents/${documentSlug}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not generate the document.');
    } finally {
      setSubmitting(false);
    }
  }

  return <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
    <KeyboardAvoidingView style={styles.safeArea} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {loading ? <TemplateFormSkeleton /> : !template ? <Surface style={styles.message}><Text size={17} color={colors.text} style={styles.title}>Template unavailable</Text><Text size={14} lineHeight={21} color={colors.muted}>{error || 'This template could not be loaded.'}</Text></Surface> : <>
          <View style={styles.heading}><Eyebrow>CREATE A DOCUMENT</Eyebrow><Text size={29} lineHeight={35} color={colors.text} style={styles.title}>{template.title}</Text><Text size={14} lineHeight={21} color={colors.muted}>{template.description || 'Answer the questions below to prepare your document.'}</Text></View>
          <CardGroup>
            <FormField label="Document title" value={title} onChangeText={setTitle} placeholder="Document title" colors={colors} />
            {template.questions.map((question) => <QuestionField key={question.name} question={question} value={answers[question.name] || ''} onChangeText={(value) => setAnswers((current) => ({ ...current, [question.name]: value }))} colors={colors} />)}
          </CardGroup>
          {error ? <Surface style={styles.message}><Text size={13} lineHeight={19} color="#b3423c">{error}</Text></Surface> : null}
          <ActionPill label={submitting ? 'Creating document…' : 'Create document  →'} muted={submitting} onPress={() => { if (!submitting) void handleGenerate(); }} />
          {submitting ? <ActivityIndicator color={colors.accent} /> : null}
        </>}
      </ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

// Render an editable value inside a stacked native form card.
function FormField({ label, value, onChangeText, placeholder, colors, multiline = false, keyboardType = 'default' }: { label: string; value: string; onChangeText: (value: string) => void; placeholder?: string; colors: ReturnType<typeof useAppTheme>['colors']; multiline?: boolean; keyboardType?: 'default' | 'email-address' | 'numeric' }) {
  return <SegmentedCard style={styles.fieldCard}>
    <Text size={13} color={colors.text} style={styles.label}>{label}</Text>
    <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder || `Enter ${label.toLowerCase()}`} placeholderTextColor={colors.muted} multiline={multiline} keyboardType={keyboardType} textAlignVertical={multiline ? 'top' : 'center'} style={[styles.input, multiline && styles.multiline, { backgroundColor: colors.background, color: colors.text }]} />
  </SegmentedCard>;
}

// Choose the appropriate native input for each server-provided template question.
function QuestionField({ question, value, onChangeText, colors }: { question: TemplateQuestion; value: string; onChangeText: (value: string) => void; colors: ReturnType<typeof useAppTheme>['colors'] }) {
  const type = question.type.toLowerCase();
  if (type === 'select') return <SegmentedCard style={styles.fieldCard}>
    <Text size={13} color={colors.text} style={styles.label}>{`${question.label}${question.required ? ' *' : ''}`}</Text>
    {question.options?.length ? <View style={styles.options}>{question.options.map((option) => <Pressable key={option} accessibilityRole="radio" accessibilityState={{ selected: value === option }} onPress={() => onChangeText(option)} style={[styles.option, { borderColor: value === option ? colors.accent : colors.border, backgroundColor: value === option ? colors.subtle : colors.background }]}><Text size={14} color={colors.text}>{option}</Text></Pressable>)}</View> : <Text size={13} color={colors.muted}>No options configured. Update this template’s form settings.</Text>}
  </SegmentedCard>;
  return <FormField label={`${question.label}${question.required ? ' *' : ''}`} value={value} onChangeText={onChangeText} placeholder={question.placeholder} colors={colors} multiline={type === 'multiline' || type === 'textarea'} keyboardType={type === 'email' ? 'email-address' : type === 'number' ? 'numeric' : 'default'} />;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 }, content: { padding: 20, paddingTop: 24, paddingBottom: 36, gap: 16 }, heading: { gap: 7 }, title: { fontFamily: 'outfit.semiBold.ttf' }, skeletons: { gap: 4 }, fieldCard: { gap: 10 }, label: { fontFamily: 'outfit.semiBold.ttf' }, input: { minHeight: 46, borderRadius: 14, paddingHorizontal: 13, paddingVertical: 11, fontFamily: 'outfit.regular.ttf', fontSize: 14 }, multiline: { minHeight: 112 }, options: { gap: 8 }, option: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, paddingVertical: 11 }, message: { gap: 8 },
});
