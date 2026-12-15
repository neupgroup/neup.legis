import Link from 'next/link';
import { prisma } from '@neup/core/database/prisma';
import { format } from 'date-fns';
import { FileText, Plus, ExternalLink, Calendar, AlertCircle } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@neup/components/ui/table';
import { Button } from '@neup/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@neup/components/ui/alert';
import { CardGroup, CardGroupItem } from '@/components/ui/card-group';

export const dynamic = 'force-dynamic';


async function getDocuments() {
  try {
    const documents = await prisma.document.findMany({
      orderBy: { uploadedOn: 'desc' },
    });
    
    return { documents, error: null };
  } catch (err: any) {
    console.error("Failed to fetch documents:", err);
    return { documents: [], error: err.message || "Failed to load documents" };
  }
}

export default async function DocumentsPage() {
  const { documents, error } = await getDocuments();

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
          <Link href="/documents/uploads">
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Upload Document
            </Button>
          </Link>
        </div>
      </div>

      <CardGroup>
      {error && (
        <CardGroupItem className="p-0">
          <Alert variant="destructive" className="rounded-[inherit] border-0">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>
            <span className="font-mono text-xs block mb-2">{error}</span>
            <div className="text-xs opacity-70">
              Note: If this says "Cannot read properties of undefined", you MUST restart your server.
            </div>
          </AlertDescription>
          </Alert>
        </CardGroupItem>
      )}

      <CardGroupItem className="overflow-hidden p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Document Date</TableHead>
              <TableHead>Uploaded On</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {documents.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center">
                  {error ? 'No documents available due to error.' : 'No documents found. Upload your first document!'}
                </TableCell>
              </TableRow>
            ) : (
              documents.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-blue-500" />
                      {doc.name}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Calendar className="w-3 h-3" />
                      {format(new Date(doc.date), 'MMM d, yyyy')}
                    </div>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {format(new Date(doc.uploadedOn), 'MMM d, yyyy HH:mm')}
                  </TableCell>
                  <TableCell className="text-right">
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center p-2 rounded-md hover:bg-accent hover:text-accent-foreground transition-colors"
                      title="Open Document"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </CardGroupItem>
      </CardGroup>
    </div>
  );
}
