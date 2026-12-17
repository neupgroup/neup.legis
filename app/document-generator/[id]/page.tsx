
"use client";

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { ChevronLeft, FilePlus, FileText, ChevronRight } from 'lucide-react';
import { useToast } from '@neup/core/hooks/useToast';
import { Skeleton } from '@neup/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@neup/components/ui/table';
import { Badge } from '@neup/components/ui/badge';
import { format } from 'date-fns';


interface Template {
  id: string;
  routeSlug: string;
  title: string;
  description: string;
}

interface GeneratedDocument {
    slug: string;
    title: string;
    createdAt: string;
    status: string;
}

export default function TemplateDetailPage(props: { params: Promise<{ id: string }> }) {
    const { id } = use(props.params);
    const { toast } = useToast();
    const searchParams = useSearchParams()
    const profileId = searchParams.get('profile');
    
    const [template, setTemplate] = useState<Template | null>(null);
    const [documents, setDocuments] = useState<GeneratedDocument[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (searchParams.get('success')) {
            toast({
                title: "Document Generated",
                description: "Your new document has been created successfully.",
            });
        }
    }, [searchParams, toast]);

    useEffect(() => {
        if (!id) return;

        setLoading(true);
        const fetchTemplate = async () => {
            try {
                const basePath = process.env.NEXT_PUBLIC_APP_BASEPATH ?? '/legis';
                const res = await fetch(`${basePath}/bridge/api.v1/templates/${encodeURIComponent(id)}`);
                const json = await res.json();
                if (json.success) {
                    setTemplate(json.result);
                } else {
                    toast({ variant: "destructive", title: "Error", description: json.message || "Template not found." });
                }
            } catch (error) {
                toast({ variant: "destructive", title: "Error", description: "Failed to fetch template." });
            } finally {
                setLoading(false);
            }
        };
        fetchTemplate();
        
        const fetchDocuments = async () => {
            try {
                const basePath = process.env.NEXT_PUBLIC_APP_BASEPATH ?? '/legis';
                const templateId = id.includes('--') ? id.slice(id.lastIndexOf('--') + 2) : id;
                const params = new URLSearchParams({ templateId, ...(profileId ? { profile: profileId } : {}) });
                const res = await fetch(`${basePath}/bridge/api.v1/generated-documents?${params}`);
                const json = await res.json();
                if (json.success) {
                    setDocuments(json.result);
                }
            } catch (error) {
                console.error("Failed to fetch documents:", error);
            }
        };
        fetchDocuments();
    }, [id, profileId, toast]);

    if (loading) {
        return (
            <div className="p-4 md:p-6 space-y-6">
                <Skeleton className="h-8 w-48" />
                <Skeleton className="h-5 w-64" />
                <div className="flex justify-end">
                    <Skeleton className="h-10 w-48" />
                </div>
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-1/2" />
                        <Skeleton className="h-4 w-3/4" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-center p-12 text-muted-foreground">
                            <Skeleton className="h-12 w-12 mx-auto rounded-full" />
                            <Skeleton className="h-4 w-40 mx-auto mt-4" />
                        </div>
                    </CardContent>
                </Card>
            </div>
        )
    }
    
    if (!template) {
        return <div className="p-6 text-center">Template not found.</div>
    }
    
    return (
        <div className="p-4 md:p-6 space-y-6">
             <Button variant="outline" size="sm" asChild>
                <Link href={`/document-generator${profileId ? `?profile=${encodeURIComponent(profileId)}` : ''}`}>
                    <ChevronLeft className="mr-2 h-4 w-4" />
                    Back to Templates
                </Link>
            </Button>

            <header>
                <h1 className="text-3xl font-bold font-headline">{template.title}</h1>
                <p className="text-muted-foreground">{template.description}</p>
            </header>
            
            <div className="flex justify-end">
                <Button asChild>
                    <Link href={`/document-generator/${id}/new${profileId ? `?profile=${encodeURIComponent(profileId)}` : ''}`}>
                        <FilePlus className="mr-2 h-4 w-4" />
                        Create New Document
                    </Link>
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Generated Documents</CardTitle>
                    <CardDescription>Documents created using the "{template.title}" template.</CardDescription>
                </CardHeader>
                <CardContent>
                   {documents.length > 0 ? (
                       <Table>
                           <TableHeader>
                               <TableRow>
                                   <TableHead>Title</TableHead>
                                   <TableHead>Created At</TableHead>
                                   <TableHead>Status</TableHead>
                                   <TableHead className="text-right">Action</TableHead>
                               </TableRow>
                           </TableHeader>
                           <TableBody>
                               {documents.map((doc) => (
                               <TableRow key={doc.slug}>
                                       <TableCell className="font-medium">{doc.title || 'Untitled Document'}</TableCell>
                                       <TableCell>{doc.createdAt ? format(new Date(doc.createdAt), 'PPP') : 'N/A'}</TableCell>
                                       <TableCell><Badge variant="secondary">{doc.status}</Badge></TableCell>
                                       <TableCell className="text-right">
                                            <Button asChild variant="outline" size="sm">
                                                <Link href={`/documents/${encodeURIComponent(doc.slug)}${profileId ? `?profile=${encodeURIComponent(profileId)}` : ''}`}>
                                                    View Document <ChevronRight className="h-4 w-4 ml-2"/>
                                                </Link>
                                            </Button>
                                       </TableCell>
                                   </TableRow>
                               ))}
                           </TableBody>
                       </Table>
                   ) : (
                    <div className="text-center p-12 text-muted-foreground border-2 border-dashed rounded-lg">
                        <FileText className="h-12 w-12 mx-auto" />
                        <p className="mt-4">No documents have been generated from this template yet.</p>
                    </div>
                   )}
                </CardContent>
            </Card>

        </div>
    );
}
