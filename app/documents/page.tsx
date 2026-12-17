import Link from 'next/link';
import { prisma } from '@neup/core/database/prisma';
import { format } from 'date-fns';
import { FileText, Plus, Calendar, Clock3, AlertCircle, ArrowRight } from 'lucide-react';
import { Button } from '@neup/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@neup/components/ui/alert';
import { CardGroup, CardGroupItem } from '@/components/ui/card-group';
import { logger } from '@neup/logica/logger';
import { getAuthTokenFromCookies, resolveProfileAccount } from '@/lib/profile-accounts';

export const dynamic = 'force-dynamic';

// Builds the required lowercase document-name--uuid route segment.
function getDocumentSlug(name: string, id: string) {
  const nameSlug = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
  return `${nameSlug}--${id}`;
}

// Sends document page failures to the shared logger without exposing internals in the UI.
async function logDocumentPageError(error: unknown) {
  try {
    await logger
      .data({
        source: 'app/documents/page.tsx:getDocuments',
        error: error instanceof Error
          ? { name: error.name, message: error.message, stack: error.stack }
          : { message: String(error) },
      })
      .type('database')
      .log();
  } catch (loggingError) {
    console.error('Could not send the documents page error to the shared logger.', loggingError);
  }
}

async function getDocuments(accountId: string) {
  try {
    const documents = await prisma.document.findMany({
      where: { createdBy: accountId },
      orderBy: { createdOn: 'desc' },
    });
    
    return { documents, hasError: false };
  } catch (error) {
    await logDocumentPageError(error);
    return { documents: [], hasError: true };
  }
}

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<{ profile?: string | string[] }> }) {
  const query = await searchParams;
  const profileQuery = Array.isArray(query.profile) ? query.profile[0] : query.profile;
  const accountContext = await resolveProfileAccount(profileQuery, await getAuthTokenFromCookies());
  const { documents, hasError } = accountContext.success
    ? await getDocuments(accountContext.accountId)
    : { documents: [], hasError: true };

  return (
    <div className="p-4 md:p-6 space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight">Documents</h1>
          <p className="text-muted-foreground">
            Manage and organize all your case-related files.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/documents/uploads?profile=${encodeURIComponent(accountContext.success ? accountContext.accountId : '')}`}>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Upload Document
            </Button>
          </Link>
        </div>
      </div>

      <CardGroup>
      {hasError && (
        <CardGroupItem className="p-0">
          <Alert variant="destructive" className="rounded-[inherit] border-0">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Something went wrong</AlertTitle>
          <AlertDescription>
            Please try again later. The developers have been notified of the error. Please check back soon.
          </AlertDescription>
          </Alert>
        </CardGroupItem>
      )}

      {documents.length === 0 ? (
        <CardGroupItem className="py-10 text-center text-muted-foreground">
          {hasError ? 'Documents are temporarily unavailable.' : 'No documents found. Upload your first document!'}
        </CardGroupItem>
      ) : (
        documents.map((doc) => (
          <CardGroupItem key={doc.id} className="p-0">
            <Link
            href={`/documents/${encodeURIComponent(getDocumentSlug(doc.name, doc.id))}?profile=${encodeURIComponent(accountContext.success ? accountContext.accountId : '')}`}
              className="group flex w-full flex-col gap-5 rounded-[inherit] p-4 outline-none transition-colors hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset sm:flex-row sm:items-center sm:justify-between"
              aria-label={`View document: ${doc.name}`}
            >
              <div className="min-w-0 space-y-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <FileText className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <h2 className="truncate text-lg font-semibold" title={doc.name}>{doc.name}</h2>
                </div>
                <div className="flex flex-wrap gap-x-5 gap-y-2 pl-1 text-sm text-muted-foreground sm:pl-[52px]">
                  <span className="inline-flex items-center gap-2">
                    <Calendar className="h-4 w-4" aria-hidden="true" />
                    {doc.date ? format(new Date(doc.date), 'MMM d, yyyy') : 'No document date'}
                  </span>
                  {doc.time && (
                    <span className="inline-flex items-center gap-2">
                      <Clock3 className="h-4 w-4" aria-hidden="true" />
                      {format(new Date(doc.time), 'HH:mm')}
                    </span>
                  )}
                  <span>Created {format(new Date(doc.createdOn), 'MMM d, yyyy · HH:mm')}</span>
                </div>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1 group-focus-visible:translate-x-1" aria-hidden="true" />
            </Link>
          </CardGroupItem>
        ))
      )}
      </CardGroup>
    </div>
  );
}
