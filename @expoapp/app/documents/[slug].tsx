import { useEffect, useState, type ComponentType } from 'react';
import { Image, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import Constants from 'expo-constants';
import { Text } from '@neup/components/ui/text';
import { useAuthSession } from '@neup/auth/AuthSessionProvider';
import { useAppTheme } from '@/components/theme/AppThemeProvider';
import { DocumentMark, Eyebrow, Surface } from '@/components/elements/legis-ui';
import { getDocumentViewerUrl, listDocuments, type LegisDocument } from '@/services/legis';

// Keep document metadata and embedded viewer placeholders in the screen file.
function DocumentDetailSkeleton() {
  const { colors } = useAppTheme();
  return <View style={styles.skeletons}>{[42, 24, 128, 420].map((height, index) => <View key={index} style={{ height, borderRadius: 24, backgroundColor: colors['background--lvl1'] }} />)}</View>;
}

// Show document metadata and its API-backed preview on the same screen.
export default function DocumentDetailScreen() {
  const { slug: routeSlug } = useLocalSearchParams<{ slug: string }>();
  const slug = Array.isArray(routeSlug) ? routeSlug[0] : routeSlug;
  const { colors } = useAppTheme();
  const { token } = useAuthSession();
  const [document, setDocument] = useState<LegisDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewerError, setViewerError] = useState('');

  useEffect(() => {
    if (!slug) return;
    let active = true;
    void listDocuments().then((documents) => {
      const separatorIndex = slug.lastIndexOf('--');
      const nameSlug = separatorIndex < 0 ? '' : slug.slice(0, separatorIndex);
      const id = separatorIndex < 0 ? '' : slug.slice(separatorIndex + 2);
      const found = documents.find((item) => item.id === id && slugify(item.name) === nameSlug);
      if (active) setDocument(found || null);
      if (active && !found) setError('This document is no longer in your library.');
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'This document is unavailable.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug]);

  let viewerUrl = '';
  let sourceError = '';
  if (document && slug) {
    try { viewerUrl = getDocumentViewerUrl(document, slug); }
    catch (cause) { sourceError = cause instanceof Error ? cause.message : 'The document preview is unavailable.'; }
  }

  return <SafeAreaView edges={['top']} style={[styles.safeArea, { backgroundColor: colors.background }]}><ScrollView contentContainerStyle={styles.content}>
    {loading ? <DocumentDetailSkeleton /> : !document ? <Surface style={styles.message}><Text size={17} color={colors.text} style={styles.title}>Document unavailable</Text><Text size={14} lineHeight={21} color={colors.muted}>{error}</Text></Surface> : <>
      <View style={styles.heading}><Eyebrow>{document.creationMethod === 'uploaded' ? 'UPLOADED DOCUMENT' : 'GENERATED DOCUMENT'}</Eyebrow><Text size={29} lineHeight={35} color={colors.text} style={styles.title}>{document.name}</Text></View>
      <Surface style={styles.information}>
        <View style={styles.infoHeading}><DocumentMark tone={document.creationMethod === 'uploaded' ? 'blue' : 'green'} /><View style={styles.infoHeadingCopy}><Eyebrow>DOCUMENT INFORMATION</Eyebrow><Text size={17} color={colors.text} style={styles.title}>{document.name}</Text></View></View>
        <InfoRow label="Type" value={document.creationMethod === 'uploaded' ? 'Uploaded document' : 'Generated document'} />
        <InfoRow label="Added" value={formatDate(document.createdOn)} />
        {document.date && <InfoRow label="Document date" value={formatDate(document.date)} />}
        {document.time && <InfoRow label="Time" value={document.time} />}
        {document.status && <InfoRow label="Status" value={document.status} />}
      </Surface>
      <View style={styles.viewerHeading}><Eyebrow>DOCUMENT</Eyebrow><Text size={21} color={colors.text} style={styles.title}>Preview</Text></View>
      {viewerError || sourceError ? <Surface style={styles.message}><Text size={14} lineHeight={21} color={colors.muted}>{viewerError || sourceError}</Text></Surface> : viewerUrl ? <Surface style={styles.viewerSurface}>{isImageDocument(document) ? <Image source={{ uri: viewerUrl, headers: getAuthHeaders(token) }} resizeMode="contain" style={styles.imageViewer} onError={(event) => setViewerError(`The document image could not be loaded${event.nativeEvent.error ? `: ${event.nativeEvent.error}` : '.'}`)} /> : <PdfPreview uri={viewerUrl} token={token} onError={(cause) => setViewerError(formatPdfError(cause))} colors={colors} />}</Surface> : <Surface style={styles.message}><Text size={14} lineHeight={21} color={colors.muted}>A preview is not available for this document.</Text></Surface>}
    </>}
  </ScrollView></SafeAreaView>;
}

// Render a consistent label and value row for document metadata.
function InfoRow({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();
  return <View style={styles.infoRow}><Text size={13} color={colors.muted}>{label}</Text><Text size={13} color={colors.text} style={styles.infoValue}>{value}</Text></View>;
}

// Format known API dates for the user's device locale.
function formatDate(value?: string | null) {
  if (!value) return 'Not provided';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(undefined, { dateStyle: 'long' });
}

// Match the lowercase slug used by the composite document route.
function slugify(value: string) { return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document'; }

// Use the native image renderer for image uploads and the native PDF renderer otherwise.
function isImageDocument(document: LegisDocument) {
  const mimeType = document.details?.mimeType?.toLowerCase();
  const fileName = document.details?.originalName || document.url || '';
  return Boolean(mimeType?.startsWith('image/') || /\.(png|jpe?g|gif|webp|heic)(?:[?#]|$)/i.test(fileName));
}

// Load the native PDF module only in a development or production build, never in Expo Go.
function PdfPreview({ uri, token, onError, colors }: { uri: string; token: string | null; onError: (error: unknown) => void; colors: ReturnType<typeof useAppTheme>['colors'] }) {
  if (Platform.OS === 'web' || Constants.appOwnership === 'expo' || Constants.executionEnvironment === 'storeClient') {
    return <PdfUnavailableBox colors={colors} />;
  }

  try {
    const pdfModule = require('react-native-pdf') as { default?: ComponentType<any> } | ComponentType<any> | undefined;
    const Pdf = pdfModule && 'default' in pdfModule ? pdfModule.default : pdfModule;
    if (!Pdf) return <PdfUnavailableBox colors={colors} />;
    return <Pdf source={{ uri, headers: getAuthHeaders(token), cache: true }} style={styles.pdfViewer} trustAllCerts={false} enableAntialiasing onError={(error) => { logPdfPreviewError(uri, error); onError(error); }} />;
  } catch {
    return <PdfUnavailableBox colors={colors} />;
  }
}

// Attach the signed-in account token to protected document downloads and previews.
function getAuthHeaders(token: string | null) {
  return token ? { 'x-auth': token } : {};
}

// Preserve the native viewer's error details to distinguish a bad URL, HTTP response, or PDF decode failure.
function formatPdfError(error: unknown) {
  const details = error instanceof Error ? error.message : typeof error === 'string' ? error : JSON.stringify(error);
  return details ? `The PDF preview could not be loaded. ${details}` : 'The PDF preview could not be loaded.';
}

// Log native PDF loading failures, including response metadata, without exposing the auth token.
function logPdfPreviewError(uri: string, error: unknown) {
  const details = error && typeof error === 'object'
    ? Object.fromEntries(Object.getOwnPropertyNames(error).map((key) => [key, (error as Record<string, unknown>)[key]]))
    : error;
  const response = error && typeof error === 'object' ? (error as { response?: unknown }).response : undefined;
  console.error('[document-pdf-preview] Viewer request failed', { uri, error: details, response });
}

// Identify builds that do not contain the native PDF viewer.
function PdfUnavailableBox({ colors }: { colors: ReturnType<typeof useAppTheme>['colors'] }) {
  return <View style={[styles.pdfUnavailable, { backgroundColor: colors['background--lvl1'] }]}><Text size={14} lineHeight={21} color={colors.muted}>Something went wrong. Error code: build_lacks_pdf_viewer</Text></View>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 }, content: { padding: 20, paddingTop: 24, paddingBottom: 32, gap: 16 }, heading: { gap: 8 }, title: { fontFamily: 'outfit.semiBold.ttf' }, information: { gap: 12 }, infoHeading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 }, infoHeadingCopy: { flex: 1, gap: 5 }, infoRow: { minHeight: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, infoValue: { fontFamily: 'outfit.medium.ttf', textAlign: 'right', flexShrink: 1 }, viewerHeading: { gap: 5, marginTop: 4 }, viewerSurface: { height: 680, overflow: 'hidden', padding: 0 }, pdfViewer: { flex: 1, width: '100%', backgroundColor: 'transparent' }, imageViewer: { width: '100%', height: 680 }, pdfUnavailable: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }, message: { gap: 9 }, skeletons: { gap: 12 },
});
