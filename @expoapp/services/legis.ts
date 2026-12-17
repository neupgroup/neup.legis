import { runApi } from '@neup/core/infrastructure/api';
import { Directory, File, Paths } from 'expo-file-system';
import application from '@base/application.json';

export const LEGIS_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || `https://${application.domain}${application.basepath}`).replace(/\/$/, '');

export type LegisDocument = {
  id: string;
  name: string;
  slug?: string;
  date?: string | null;
  time?: string | null;
  createdOn?: string;
  createdBy?: string;
  creationMethod?: 'generated' | 'uploaded';
  status?: string;
  url?: string;
  details?: { mimeType?: string; originalName?: string } | null;
};

export type LegisTemplate = {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  fields?: Record<string, unknown>;
};

type ApiEnvelope<T> = { success?: boolean; data?: T; result?: T; message?: string };

// Fetch and validate the document library response from the Legis API.
export async function listDocuments(): Promise<LegisDocument[]> {
  const response = await runApi<ApiEnvelope<LegisDocument[]>>({ baseUrl: LEGIS_BASE_URL, path: '/api/documents' });
  if (!response.ok || response.body?.success === false || !Array.isArray(response.body?.data)) {
    throw new Error(response.body?.message || 'Documents are temporarily unavailable.');
  }
  return response.body.data.filter((document) => !['trashed', 'deleted'].includes(String(document.status || '').toLowerCase()));
}

// Build the in-app viewer URL from the generated-document API or uploaded file URL.
export function getDocumentViewerUrl(document: LegisDocument, routeSlug: string): string {
  if (document.creationMethod === 'generated') {
    return `${LEGIS_BASE_URL}/bridge/api.v1/preview/${encodeURIComponent(routeSlug)}`;
  }
  if (!document.url) throw new Error('This uploaded document does not have a viewable file URL.');
  return /^https?:\/\//i.test(document.url)
    ? document.url
    : `${LEGIS_BASE_URL}/${document.url.replace(/^\/+/, '')}`;
}

// Build a PDF download URL and request a watermarked copy only for generated documents.
export function getDocumentDownloadUrl(document: LegisDocument, routeSlug: string, watermark: boolean): string {
  if (watermark && document.creationMethod !== 'generated') {
    throw new Error('Watermarked copies are available for generated documents.');
  }
  const url = getDocumentViewerUrl(document, routeSlug);
  if (!watermark || document.creationMethod !== 'generated') return url;
  const downloadUrl = new URL(url);
  downloadUrl.searchParams.set('watermark', 'true');
  return downloadUrl.toString();
}

// Download the requested document copy into app cache or a user-selected folder.
export async function downloadDocumentFile(document: LegisDocument, routeSlug: string, token: string | null, watermark: boolean, destinationDirectory?: Directory): Promise<File> {
  const directory = destinationDirectory || new Directory(Paths.cache, 'legis-document-downloads');
  if (!destinationDirectory) directory.create({ idempotent: true, intermediates: true });
  const safeName = document.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
  const extension = watermark || document.creationMethod === 'generated' ? 'pdf' : getUploadedDocumentExtension(document);
  const filename = `${safeName}-${document.id}${watermark ? '-copy' : ''}.${extension}`;
  const url = getDocumentDownloadUrl(document, routeSlug, watermark);
  const requestHeaders = token && isLegisApiUrl(url) ? { 'x-auth': token } : {};
  return File.downloadFileAsync(
    url,
    new File(directory, filename),
    { headers: requestHeaders, idempotent: true },
  );
}

// Preserve a safe original extension for uploaded documents.
function getUploadedDocumentExtension(document: LegisDocument) {
  const fileName = document.details?.originalName || document.url || '';
  return fileName.match(/\.([a-z0-9]{1,8})(?:[?#]|$)/i)?.[1]?.toLowerCase() || 'pdf';
}

// Send the Legis auth token only to this application's own API host.
function isLegisApiUrl(url: string) {
  try {
    return new URL(url).origin === new URL(LEGIS_BASE_URL).origin;
  } catch {
    return false;
  }
}

// Move a document to trash using its public slug--uuid route value.
export async function trashDocument(routeSlug: string, token: string | null): Promise<void> {
  const response = await runApi<ApiEnvelope<{ slug: string }>>({
    baseUrl: LEGIS_BASE_URL,
    path: `/api/documents/${encodeURIComponent(routeSlug)}`,
    method: 'PATCH',
    body: { status: 'trashed' },
    headers: token ? { 'x-auth': token } : {},
  });
  if (!response.ok || response.body?.success !== true) {
    throw new Error(response.body?.message || 'This document could not be deleted.');
  }
}

// Fetch and validate the published document template collection.
export async function listTemplates(): Promise<LegisTemplate[]> {
  const response = await runApi<ApiEnvelope<LegisTemplate[]>>({ baseUrl: LEGIS_BASE_URL, path: '/api/templates' });
  if (!response.ok || response.body?.success === false || !Array.isArray(response.body?.data)) {
    throw new Error(response.body?.message || 'Templates are temporarily unavailable.');
  }
  return response.body.data;
}

// Fetch one template using its lowercase slug--uuid route value.
export async function getTemplate(slug: string): Promise<LegisTemplate> {
  const response = await runApi<ApiEnvelope<LegisTemplate>>({ baseUrl: LEGIS_BASE_URL, path: `/api/templates/${encodeURIComponent(slug)}` });
  if (!response.ok || response.body?.success === false || !response.body?.data) {
    throw new Error(response.body?.message || 'This template could not be found.');
  }
  return response.body.data;
}

