import { useEffect, useState, type ComponentType } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { Text } from '@neup/components/ui/text';
import { useAuthSession } from '@neup/auth/AuthSessionProvider';
import { useAppTheme } from '@/components/theme/AppThemeProvider';
import { listDocuments, getDocumentViewerUrl, type LegisDocument } from '@/services/legis';

// Show a fixed loading skeleton while the requested document is resolved from the library.
function PdfViewerSkeleton() {
  const { colors } = useAppTheme();
  return <View style={styles.skeleton}><View style={[styles.skeletonBar, { backgroundColor: colors['background--lvl1'] }]} /><View style={[styles.skeletonPage, { backgroundColor: colors['background-card'] }]} /></View>;
}

// Resolve a document by its lowercase slug--uuid value and render it in a full-screen native viewer.
export default function PdfViewerScreen() {
  const { slug: routeSlug } = useLocalSearchParams<{ slug: string }>();
  const slug = Array.isArray(routeSlug) ? routeSlug[0] : routeSlug;
  const router = useRouter();
  const { colors } = useAppTheme();
  const { token } = useAuthSession();
  const [document, setDocument] = useState<LegisDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [viewerUrl, setViewerUrl] = useState('');

  useEffect(() => {
    if (!slug) return;
    let active = true;
    void listDocuments().then((documents) => {
      const found = findDocumentByRouteSlug(documents, slug);
      if (!found) throw new Error('This document is no longer in your library.');
      if (isImageDocument(found)) throw new Error('This document is an image, not a PDF.');
      const url = getDocumentViewerUrl(found, slug);
      if (active) {
        setDocument(found);
        setViewerUrl(url);
      }
    }).catch((cause) => {
      if (active) setError(cause instanceof Error ? cause.message : 'This document is unavailable.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [slug]);

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/documents');
  }

  return <SafeAreaView edges={['top', 'bottom']} style={[styles.safeArea, { backgroundColor: colors.background }]}>
    <View style={[styles.header, { borderBottomColor: colors.border }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={goBack} hitSlop={12} style={styles.backButton}>
        <Text size={25} color={colors.text}>‹</Text>
      </Pressable>
      <View style={styles.headerCopy}>
        <Text size={16} color={colors.text} numberOfLines={1} style={styles.title}>{document?.name || 'PDF viewer'}</Text>
        <Text size={11} color={colors.muted}>DOCUMENT PREVIEW</Text>
      </View>
    </View>
    <View style={[styles.viewer, { backgroundColor: colors['background--lvl2'] }]}>
      {loading ? <PdfViewerSkeleton /> : error ? <ViewerMessage title="Document unavailable" message={error} /> : viewerUrl ? <NativePdfViewer uri={viewerUrl} token={token} colors={colors} /> : <ViewerMessage title="Preview unavailable" message="This document does not have a PDF preview." />}
    </View>
  </SafeAreaView>;
}

// Find a document using both pieces of its public route identifier.
function findDocumentByRouteSlug(documents: LegisDocument[], routeSlug: string) {
  const separatorIndex = routeSlug.lastIndexOf('--');
  if (separatorIndex < 0) return undefined;
  const nameSlug = routeSlug.slice(0, separatorIndex);
  const id = routeSlug.slice(separatorIndex + 2);
  return documents.find((item) => item.id === id && slugify(item.name) === nameSlug);
}

// Match the lowercase slug used by composite document routes.
function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
}

// Keep image uploads out of the native PDF renderer even when MIME metadata is missing.
function isImageDocument(document: LegisDocument) {
  const mimeType = document.details?.mimeType?.toLowerCase();
  const fileName = document.details?.originalName || document.url || '';
  return Boolean(mimeType?.startsWith('image/') || /\.(png|jpe?g|gif|webp|heic)(?:[?#]|$)/i.test(fileName));
}

// Load the native PDF component only in a development or production build.
function NativePdfViewer({ uri, token, colors }: { uri: string; token: string | null; colors: ReturnType<typeof useAppTheme>['colors'] }) {
  const [loadError, setLoadError] = useState('');
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);

  if (Platform.OS === 'web' || Constants.appOwnership === 'expo' || Constants.executionEnvironment === 'storeClient') {
    return <ViewerMessage title="PDF viewer unavailable" message="Something went wrong. Error code: build_lacks_pdf_viewer" />;
  }

  try {
    const pdfModule = require('react-native-pdf') as { default?: ComponentType<any> } | ComponentType<any> | undefined;
    const Pdf = pdfModule && 'default' in pdfModule ? pdfModule.default : pdfModule;
    if (!Pdf) return <ViewerMessage title="PDF viewer unavailable" message="Something went wrong. Error code: build_lacks_pdf_viewer" />;

    return <View style={styles.pdfContainer}>
      <Pdf
        source={{ uri, headers: getAuthHeaders(token), cache: true }}
        style={[styles.pdf, { backgroundColor: colors['background--lvl2'] }]}
        trustAllCerts={false}
        enableAntialiasing
        horizontal={false}
        enablePaging={false}
        enableDoubleTapZoom
        fitPolicy={0}
        minScale={0.8}
        maxScale={4}
        spacing={18}
        onLoadComplete={(pages: number) => { setPageCount(pages); setCurrentPage(1); }}
        onPageChanged={(page: number, pages: number) => { setCurrentPage(page); setPageCount(pages); }}
        onError={(cause: unknown) => {
          setLoadError(formatPdfError(cause));
          logPdfPreviewError(uri, cause);
        }}
      />
      {pageCount > 1 && <View pointerEvents="none" style={[styles.pageCounter, { backgroundColor: colors['background-card'] }]}><Text size={12} color={colors.text}>{currentPage} / {pageCount}</Text></View>}
      {loadError ? <View style={[styles.errorOverlay, { backgroundColor: colors.background }]}><ViewerMessage title="PDF preview could not be loaded" message={loadError} /></View> : null}
    </View>;
  } catch (cause) {
    return <ViewerMessage title="PDF viewer unavailable" message={formatPdfError(cause)} />;
  }
}

// Attach the signed-in account token to the protected document request.
function getAuthHeaders(token: string | null) {
  return token ? { 'x-auth': token } : {};
}

// Keep native viewer failures visible on screen with their useful error detail.
function formatPdfError(error: unknown) {
  const details = error instanceof Error ? error.message : typeof error === 'string' ? error : JSON.stringify(error);
  return details ? `The PDF preview could not be loaded. ${details}` : 'The PDF preview could not be loaded.';
}

// Log full native error fields and response metadata without logging the auth token.
function logPdfPreviewError(uri: string, error: unknown) {
  const details = error && typeof error === 'object'
    ? Object.fromEntries(Object.getOwnPropertyNames(error).map((key) => [key, (error as unknown as Record<string, unknown>)[key]]))
    : error;
  const response = error && typeof error === 'object' ? (error as { response?: unknown }).response : undefined;
  console.error('[document-pdf-preview] Viewer request failed', { uri, error: details, response });
}

// Center clear loading and failure states in the fixed reader viewport.
function ViewerMessage({ title, message }: { title: string; message: string }) {
  const { colors } = useAppTheme();
  return <View style={styles.message}><Text size={17} color={colors.text} style={styles.title}>{title}</Text><Text size={14} lineHeight={21} color={colors.muted}>{message}</Text></View>;
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  header: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  backButton: { width: 34, height: 40, alignItems: 'center', justifyContent: 'center' },
  headerCopy: { flex: 1, gap: 2 },
  title: { fontFamily: 'outfit.semiBold.ttf' },
  viewer: { flex: 1, overflow: 'hidden' },
  pdfContainer: { flex: 1 },
  pdf: { flex: 1, width: '100%' },
  pageCounter: { position: 'absolute', right: 16, bottom: 16, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 7, opacity: 0.92 },
  errorOverlay: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 24 },
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 24 },
  skeleton: { flex: 1, padding: 14, gap: 14 },
  skeletonBar: { height: 22, width: '42%', borderRadius: 10 },
  skeletonPage: { flex: 1, marginHorizontal: 12, marginBottom: 14, borderRadius: 3, opacity: 0.92 },
});
