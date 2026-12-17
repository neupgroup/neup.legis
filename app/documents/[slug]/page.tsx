import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { format } from 'date-fns';
import { ArrowLeft, Calendar, Clock3, FileText, Printer, ShieldAlert } from 'lucide-react';
import type { Document as PrismaDocument } from '@/prisma/client';
import { prisma } from '@neup/core/database/prisma';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Skeleton } from '@neup/components/ui/skeleton';
import { DocumentControls } from './document-controls';
import { getAuthTokenFromCookies, resolveProfileAccount } from '@/lib/profile-accounts';

type GenerationData = {
  htmlContent?: string | null;
  templateId?: string;
  templateData?: Record<string, unknown>;
};

type DocumentDetails = { generationData?: GenerationData } | null;

// Converts a document name to the lowercase URL slug format.
function slugifyDocumentName(name: string) {
  return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
}

// Parses and validates the UUID portion of a slug--uuid route segment.
function parseDocumentRouteSlug(routeSlug: string) {
  const separatorIndex = routeSlug.lastIndexOf('--');
  if (separatorIndex < 0) return null;

  const slug = routeSlug.slice(0, separatorIndex);
  const id = routeSlug.slice(separatorIndex + 2);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) return null;
  return { slug, id };
}

// Resolves a document only when its URL slug matches the UUID-selected database row.
async function getDocument(routeSlug: string, accountId: string): Promise<PrismaDocument> {
  const route = parseDocumentRouteSlug(routeSlug);
  if (!route) notFound();

  const document = await prisma.document.findUnique({ where: { id: route.id } });
  if (!document || slugifyDocumentName(document.name) !== route.slug || document.createdBy !== accountId) notFound();
  return document;
}

// Loads and renders document details after the route shell has displayed its skeleton.
async function DocumentDetails({ routeSlug, profileId }: { routeSlug: string; profileId?: string }) {
  const profile = await resolveProfileAccount(profileId, await getAuthTokenFromCookies());
  if (!profile.success) notFound();
  const document = await getDocument(routeSlug, profile.accountId);
  const generationData = (document.details as DocumentDetails)?.generationData;
  const isGenerated = document.creationMethod === 'generated';

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <Button variant="outline" size="sm" asChild>
        <Link href={`/documents?profile=${encodeURIComponent(profile.accountId)}`}><ArrowLeft className="mr-2 h-4 w-4" />Back to documents</Link>
      </Button>

      <Card>
        <CardHeader className="space-y-4">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 space-y-1">
              <CardTitle className="break-words">{document.name}</CardTitle>
              <CardDescription>{isGenerated ? 'Generated document' : 'Uploaded document'}</CardDescription>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {document.date && <span className="inline-flex items-center gap-2"><Calendar className="h-4 w-4" aria-hidden="true" />{format(new Date(document.date), 'PPP')}</span>}
            {document.time && <span className="inline-flex items-center gap-2"><Clock3 className="h-4 w-4" aria-hidden="true" />{format(new Date(document.time), 'HH:mm')}</span>}
            <span>Created {format(new Date(document.createdOn), 'PPP · p')}</span>
            <span className="capitalize">Status: {document.status}</span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-6 space-y-4">
            <DocumentControls
              routeSlug={routeSlug}
              profileId={profile.accountId}
              initialDate={document.date ? new Date(document.date).toISOString().slice(0, 10) : ''}
              initialStatus={document.status}
            />
            <div className="flex flex-wrap gap-3">
              {isGenerated ? (
                <>
                  <Button asChild>
                    <Link href={`/bridge/api.v1/preview/${encodeURIComponent(routeSlug)}?profile=${encodeURIComponent(profile.accountId)}`} target="_blank">
                      <Printer className="mr-2 h-4 w-4" />Print document
                    </Link>
                  </Button>
                  <Button asChild variant="outline">
                    <Link href={`/bridge/api.v1/preview/${encodeURIComponent(routeSlug)}?profile=${encodeURIComponent(profile.accountId)}&watermark=true`} target="_blank">
                      <ShieldAlert className="mr-2 h-4 w-4" />Print document with watermark
                    </Link>
                  </Button>
                </>
              ) : (
                <Button asChild>
                  <a href={document.url} target="_blank" rel="noopener noreferrer">
                    <Printer className="mr-2 h-4 w-4" />Print document
                  </a>
                </Button>
              )}
            </div>
          </div>
          {isGenerated && generationData?.htmlContent ? (
            <article className="prose max-w-none rounded-xl bg-background p-4 dark:prose-invert sm:p-8" dangerouslySetInnerHTML={{ __html: generationData.htmlContent }} />
          ) : !isGenerated ? (
            <iframe className="h-[75vh] min-h-[500px] w-full rounded-xl border bg-background" src={document.url} title={document.name} />
          ) : (
            <p className="rounded-xl bg-muted p-6 text-center text-muted-foreground">This document does not have a preview available.</p>
          )}
        </CardContent>
      </Card>
    </main>
  );
}

// Shows the document detail structure while its record loads.
function DocumentDetailsSkeleton() {
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 md:p-8">
      <Skeleton className="h-9 w-40" />
      <Card>
        <CardHeader className="space-y-4">
          <Skeleton className="h-10 w-72" />
          <Skeleton className="h-5 w-60" />
        </CardHeader>
        <CardContent><Skeleton className="h-[65vh] w-full" /></CardContent>
      </Card>
    </main>
  );
}

// Renders a document detail route identified by its name slug and UUID.
export default async function DocumentPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ profile?: string | string[] }> }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const profileId = Array.isArray(query.profile) ? query.profile[0] : query.profile;
  return <Suspense fallback={<DocumentDetailsSkeleton />}><DocumentDetails routeSlug={slug} profileId={profileId} /></Suspense>;
}
