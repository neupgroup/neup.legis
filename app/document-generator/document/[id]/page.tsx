
"use client";

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { ChevronLeft, Download, Loader2 } from 'lucide-react';
import { useToast } from '@neup/core/hooks/useToast';
import { Skeleton } from '@neup/components/ui/skeleton';

interface GeneratedDocument {
    id: string;
    title: string;
    htmlContent: string;
    templateId: string;
}

export default function ViewDocumentPage(props: { params: Promise<{ id: string }> }) {
    const { id } = use(props.params);
    const { toast } = useToast();
    const [document, setDocument] = useState<GeneratedDocument | null>(null);
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);

    useEffect(() => {
        const fetchDocument = async () => {
            if (id) {
                setLoading(true);
                try {
                    const res = await fetch(`/api/generated-documents/${id}`);
                    const json = await res.json();
                    if (json.success) {
                        setDocument(json.data);
                    } else {
                        toast({ variant: "destructive", title: "Error", description: json.message || "Document not found." });
                    }
                } catch (error) {
                    toast({ variant: "destructive", title: "Error", description: "Failed to fetch document." });
                } finally {
                    setLoading(false);
                }
            }
        };
        fetchDocument();
    }, [id, toast]);

    const handleDownload = async () => {
        if (!document?.htmlContent) return;
        setDownloading(true);
        try {
            const basePath = process.env.NEXT_PUBLIC_APP_BASEPATH ?? '/legis';
            const response = await fetch(`${basePath}/api/generated-documents/pdf`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ htmlContent: document.htmlContent }),
            });
            if (!response.ok) throw new Error('Could not generate the PDF.');
            const pdfBlob = await response.blob();
            const pdfUrl = URL.createObjectURL(pdfBlob);
            const link = window.document.createElement("a");
            link.href = pdfUrl;
            link.download = `${document.title.replace(/[^a-z0-9]+/gi, '_')}.pdf`;
            link.click();
            URL.revokeObjectURL(pdfUrl);
        } catch (error) {
            toast({ variant: "destructive", title: "Download Failed", description: error instanceof Error ? error.message : 'Could not generate the PDF.' });
        } finally {
            setDownloading(false);
        }
    }

    if (loading) {
        return (
            <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
                <Skeleton className="h-8 w-48" />
                <Card>
                    <CardHeader className="flex-row justify-between items-center">
                        <div className="space-y-2">
                            <Skeleton className="h-8 w-64" />
                            <Skeleton className="h-4 w-48" />
                        </div>
                        <Skeleton className="h-10 w-32" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-[600px] w-full" />
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (!document) {
        return <div className="p-6 text-center">Document not found.</div>;
    }

    return (
        <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
            <Button variant="outline" size="sm" asChild>
                <Link href={`/document-generator/${document.templateId}`}>
                    <ChevronLeft className="mr-2 h-4 w-4" />
                    Back to Template
                </Link>
            </Button>
            <Card>
                <CardHeader className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                    <div>
                        <CardTitle>{document.title}</CardTitle>
                        <CardDescription>Generated Document</CardDescription>
                    </div>
                    <Button onClick={handleDownload} disabled={downloading}>
                        {downloading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                        Download as PDF
                    </Button>
                </CardHeader>
                <CardContent>
                    <div 
                        className="prose dark:prose-invert max-w-none p-6 border rounded-lg bg-background"
                        dangerouslySetInnerHTML={{ __html: document.htmlContent }}
                    />
                </CardContent>
            </Card>
        </div>
    );
}
