import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Directory } from 'expo-file-system';
import { Text } from '@neup/components/ui/text';
import { useAuthSession } from '@neup/auth/AuthSessionProvider';
import { useAppTheme } from '@/components/theme/AppThemeProvider';
import { CardGroup, DocumentMark, Eyebrow, SegmentedCard, Surface } from '@/components/elements/legis-ui';
import { downloadDocumentFile, getDocumentViewerUrl, listDocuments, trashDocument, type LegisDocument } from '@/services/legis';

// Keep document metadata and embedded viewer placeholders in the screen file.
function DocumentDetailSkeleton() {
  const { colors } = useAppTheme();
  return <View style={styles.skeletons}>{[42, 24, 128, 420].map((height, index) => <View key={index} style={{ height, borderRadius: 24, backgroundColor: colors['background--lvl1'] }} />)}</View>;
}

// Show document metadata and its API-backed preview on the same screen.
export default function DocumentDetailScreen() {
  const { slug: routeSlug } = useLocalSearchParams<{ slug: string }>();
  const slug = Array.isArray(routeSlug) ? routeSlug[0] : routeSlug;
  const router = useRouter();
  const { colors } = useAppTheme();
  const { token } = useAuthSession();
  const [document, setDocument] = useState<LegisDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewerError, setViewerError] = useState('');
  const [busyAction, setBusyAction] = useState('');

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

  // Download a selected copy and offer it through the native system sheet for saving or sending.
  async function handleFileAction(action: 'download-watermark' | 'download-original' | 'share-watermark') {
    if (!document || !slug) return;
    const watermark = action !== 'download-original';
    const share = action === 'share-watermark';
    setBusyAction(action);
    try {
      const destination = share ? undefined : await Directory.pickDirectoryAsync();
      const file = await downloadDocumentFile(document, slug, token, watermark, destination);
      if (share) {
        await shareDocumentFile(file.uri, document.name);
      } else {
        Alert.alert('Download complete', `Saved ${file.name} to the selected folder.`);
      }
    } catch (cause) {
      if (!(cause instanceof Error) || !/cancel/i.test(cause.message)) {
        Alert.alert('Document action failed', cause instanceof Error ? cause.message : 'The document could not be downloaded. Please try again.');
      }
    } finally {
      setBusyAction('');
    }
  }

  // Soft-delete the document after the user confirms the destructive action.
  async function handleDelete() {
    if (!document || !slug) return;
    setBusyAction('delete');
    try {
      await trashDocument(slug, token);
      router.replace('/(tabs)/documents');
    } catch (cause) {
      Alert.alert('Could not delete document', cause instanceof Error ? cause.message : 'Please try again later.');
    } finally {
      setBusyAction('');
    }
  }

  // Ask before moving a document to the library trash.
  function confirmDelete() {
    Alert.alert('Delete this document?', 'It will be moved to trash and removed from your library.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { void handleDelete(); } },
    ]);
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
      {viewerError || sourceError ? <Surface style={styles.message}><Text size={14} lineHeight={21} color={colors.muted}>{viewerError || sourceError}</Text></Surface> : viewerUrl && isImageDocument(document) ? <Surface style={styles.viewerSurface}><Image source={{ uri: viewerUrl, headers: getAuthHeaders(token) }} resizeMode="contain" style={styles.imageViewer} onError={(event) => setViewerError(`The document image could not be loaded${event.nativeEvent.error ? `: ${event.nativeEvent.error}` : '.'}`)} /></Surface> : null}
      <CardGroup>
        {viewerUrl && !isImageDocument(document) && <SegmentedCard style={styles.previewCard} onPress={() => router.push({ pathname: '/viewer/pdf', params: { slug } })}><DocumentMark /><View style={styles.previewCopy}><Text size={15} color={colors.text} style={styles.title}>Preview document</Text><Text size={12} lineHeight={18} color={colors.muted}>Open in the full-screen PDF viewer</Text></View><Text size={22} color={colors.muted}>›</Text></SegmentedCard>}
        {!viewerUrl && !viewerError && !sourceError && <SegmentedCard style={styles.actionRow}><View style={styles.actionCopy}><Text size={14} color={colors.text} style={styles.title}>Preview unavailable</Text><Text size={12} lineHeight={17} color={colors.muted}>A preview is not available for this document.</Text></View></SegmentedCard>}
        <DocumentAction label="Download with watermark" detail={document.creationMethod === 'generated' ? 'Save a copy marked COPY' : 'Watermarking is available for generated documents'} disabled={document.creationMethod !== 'generated' || Boolean(busyAction && busyAction !== 'download-watermark')} busy={busyAction === 'download-watermark'} onPress={() => void handleFileAction('download-watermark')} />
        <DocumentAction label="Download without watermark" detail="Save the original PDF or uploaded file" disabled={Boolean(busyAction && busyAction !== 'download-original')} busy={busyAction === 'download-original'} onPress={() => void handleFileAction('download-original')} />
        <DocumentAction label="Share with watermark" detail={document.creationMethod === 'generated' ? 'Send a watermarked copy to another app' : 'Watermarking is available for generated documents'} disabled={document.creationMethod !== 'generated' || Boolean(busyAction && busyAction !== 'share-watermark')} busy={busyAction === 'share-watermark'} onPress={() => void handleFileAction('share-watermark')} />
        <DocumentAction danger label="Delete document" detail="Move this document to trash" disabled={Boolean(busyAction && busyAction !== 'delete')} busy={busyAction === 'delete'} onPress={confirmDelete} />
      </CardGroup>
    </>}
  </ScrollView></SafeAreaView>;
}

// Load Expo's native share module only when a share action is requested.
async function shareDocumentFile(uri: string, name: string) {
  try {
    // Import the file-sharing module directly; the package root also exports incoming-share hooks
    // that this screen does not use and can resolve as a missing lazy Metro module.
    const sharing = await import('expo-sharing/build/Sharing');
    await sharing.shareAsync(uri, { mimeType: 'application/pdf', dialogTitle: `Share ${name}` });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : '';
    if (message.includes('ExpoSharing') || message.includes('native module')) {
      throw new Error('PDF sharing is missing from this installed app build. Install a new development build to enable it.');
    }
    throw cause;
  }
}

// Render a consistent label and value row for document metadata.
function InfoRow({ label, value }: { label: string; value: string }) {
  const { colors } = useAppTheme();
  return <View style={styles.infoRow}><Text size={13} color={colors.muted}>{label}</Text><Text size={13} color={colors.text} style={styles.infoValue}>{value}</Text></View>;
}

// Render a themed action row with clear disabled and in-progress states.
function DocumentAction({ label, detail, onPress, busy = false, disabled = false, danger = false }: { label: string; detail: string; onPress: () => void; busy?: boolean; disabled?: boolean; danger?: boolean }) {
  const { colors } = useAppTheme();
  const actionColor = danger ? '#b3423c' : colors.text;
  return <SegmentedCard style={[styles.actionRow, (disabled || busy) && styles.disabledAction]} onPress={disabled || busy ? undefined : onPress}>
    <View style={styles.actionCopy}><Text size={14} color={actionColor} style={styles.title}>{label}</Text><Text size={12} lineHeight={17} color={colors.muted}>{detail}</Text></View>
    {busy ? <ActivityIndicator size="small" color={actionColor} /> : <Text size={19} color={actionColor}>{danger ? '×' : '›'}</Text>}
  </SegmentedCard>;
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

// Attach the signed-in account token to protected document downloads and previews.
function getAuthHeaders(token: string | null) {
  return token ? { 'x-auth': token } : {};
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 }, content: { padding: 20, paddingTop: 24, paddingBottom: 32, gap: 16 }, heading: { gap: 8 }, title: { fontFamily: 'outfit.semiBold.ttf' }, information: { gap: 12 }, infoHeading: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 }, infoHeadingCopy: { flex: 1, gap: 5 }, infoRow: { minHeight: 32, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }, infoValue: { fontFamily: 'outfit.medium.ttf', textAlign: 'right', flexShrink: 1 }, viewerHeading: { gap: 5, marginTop: 4 }, viewerSurface: { height: 680, overflow: 'hidden', padding: 0 }, imageViewer: { width: '100%', height: 680 }, previewCard: { flexDirection: 'row', alignItems: 'center', gap: 12 }, previewCopy: { flex: 1, gap: 4 }, actionRow: { minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 14 }, disabledAction: { opacity: 0.5 }, actionCopy: { flex: 1, gap: 3 }, message: { gap: 9 }, skeletons: { gap: 12 },
});
