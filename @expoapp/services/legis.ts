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

export type TemplateQuestion = { name: string; label: string; type: string; language?: 'en' | 'ne' | 'ne-rom'; placeholder?: string; required: boolean; options?: string[] };
export type TemplateDocumentForm = { slug: string; title: string; description?: string | null; pageSetup: Record<string, unknown>; questions: TemplateQuestion[] };

type ApiEnvelope<T> = { success?: boolean; data?: T; result?: T; message?: string; error?: { code?: string; description?: string } };

// Fetch and validate the document library response from the Legis API.
export async function listDocuments(): Promise<LegisDocument[]> {
  const response = await runApi<ApiEnvelope<LegisDocument[]>>({ baseUrl: LEGIS_BASE_URL, path: '/bridge/api.v1/documents' });
  const documents = response.body?.result ?? response.body?.data;
  if (!response.ok || response.body?.success === false || !Array.isArray(documents)) {
    throw new Error(response.body?.error?.description || response.body?.message || 'Documents are temporarily unavailable.');
  }
  return documents.filter((document) => !['trashed', 'deleted'].includes(String(document.status || '').toLowerCase()));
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
    path: `/bridge/api.v1/documents/${encodeURIComponent(routeSlug)}`,
    method: 'PATCH',
    body: { status: 'trashed' },
    headers: token ? { 'x-auth': token } : {},
  });
  if (!response.ok || response.body?.success !== true) {
    throw new Error(response.body?.error?.description || response.body?.message || 'This document could not be deleted.');
  }
}

// Fetch and validate the published document template collection.
export async function listTemplates(): Promise<LegisTemplate[]> {
  const response = await runApi<ApiEnvelope<LegisTemplate[]>>({ baseUrl: LEGIS_BASE_URL, path: '/bridge/api.v1/templates' });
  const templates = response.body?.result ?? response.body?.data;
  if (!response.ok || response.body?.success === false || !Array.isArray(templates)) {
    throw new Error(response.body?.error?.description || response.body?.message || 'Templates are temporarily unavailable.');
  }
  return templates;
}

// Fetch one template using its lowercase slug--uuid route value.
export async function getTemplate(slug: string): Promise<LegisTemplate> {
  const response = await runApi<ApiEnvelope<LegisTemplate>>({ baseUrl: LEGIS_BASE_URL, path: `/bridge/api.v1/templates/${encodeURIComponent(slug)}` });
  const template = response.body?.result ?? response.body?.data;
  if (!response.ok || response.body?.success === false || !template) {
    throw new Error(response.body?.error?.description || response.body?.message || 'This template could not be found.');
  }
  return template;
}

// Fetch the server-defined questions used to create a document from a template.
export async function getTemplateDocumentForm(slug: string): Promise<TemplateDocumentForm> {
  const response = await runApi<ApiEnvelope<TemplateDocumentForm>>({ baseUrl: LEGIS_BASE_URL, path: `/bridge/api.v1/templates/${encodeURIComponent(slug)}/fields` });
  const form = response.body?.result ?? response.body?.data;
  if (!response.ok || response.body?.success === false || !form) {
    throw new Error(response.body?.error?.description || response.body?.message || 'Could not load the questions for this template.');
  }
  return form;
}

// Submit native form answers and receive the generated document's public composite slug.
export async function generateTemplateDocument(slug: string, title: string, formData: Record<string, string>): Promise<string> {
  const response = await runApi<ApiEnvelope<{ slug: string }>>({
    baseUrl: LEGIS_BASE_URL,
    path: `/bridge/api.v1/templates/${encodeURIComponent(slug)}/generate`,
    method: 'POST',
    body: { title, formData },
  });
  const result = response.body?.result ?? response.body?.data;
  if (!response.ok || response.body?.success !== true || !result?.slug) {
    throw new Error(response.body?.error?.description || response.body?.message || 'Could not generate the document.');
  }
  return result.slug;
}

