import { runApi } from '@neup/core/infrastructure/api';
import application from '@base/application.json';

export const LEGIS_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || `https://${application.domain}${application.basepath}`).replace(/\/$/, '');

export type LegisDocument = {
  id: string;
  name: string;
  slug?: string;
  date?: string | null;
  createdOn?: string;
  creationMethod?: 'generated' | 'uploaded';
  status?: string;
  url?: string;
};

export type LegisTemplate = {
  id: string;
  slug: string;
  title: string;
  description?: string | null;
  fields?: Record<string, unknown>;
};

type ApiEnvelope<T> = { success?: boolean; data?: T; message?: string };

// Fetch and validate the document library response from the Legis API.
export async function listDocuments(): Promise<LegisDocument[]> {
  const response = await runApi<ApiEnvelope<LegisDocument[]>>({ baseUrl: LEGIS_BASE_URL, path: '/api/documents' });
  if (!response.ok || response.body?.success === false || !Array.isArray(response.body?.data)) {
    throw new Error(response.body?.message || 'Documents are temporarily unavailable.');
  }
  return response.body.data.filter((document) => !['trashed', 'deleted'].includes(String(document.status || '').toLowerCase()));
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

