
"use client";

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChevronLeft, FilePlus, FileText } from 'lucide-react';
import { doc, getDoc } from "firebase/firestore";
import { db } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from '@/components/ui/skeleton';

interface Template {
  id: string;
  title: string;
  description: string;
}

export default function TemplateDetailPage(props: { params: Promise<{ id: string }> }) {
    const { id } = use(props.params);
    const { toast } = useToast();
    const searchParams = useSearchParams()
    
    const [template, setTemplate] = useState<Template | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (searchParams.get('success')) {
            toast({
                title: "Document Generated",
                description: "Your document request has been processed.",
            });
        }
    }, [searchParams, toast]);

    useEffect(() => {
        const fetchTemplate = async () => {
            if (id) {
                setLoading(true);
                const docRef = doc(db, "templates", id);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    setTemplate({ id: docSnap.id, ...docSnap.data() } as Template);
                } else {
                    toast({ variant: "destructive", title: "Error", description: "Template not found." });
                }
                setLoading(false);
            }
        };
        fetchTemplate();
    }, [id, toast]);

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
                <Link href="/document-generator">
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
                    <Link href={`/document-generator/${id}/new`}>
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
                   <div className="text-center p-12 text-muted-foreground border-2 border-dashed rounded-lg">
                        <FileText className="h-12 w-12 mx-auto" />
                        <p className="mt-4">No documents have been generated from this template yet.</p>
                   </div>
                </CardContent>
            </Card>

        </div>
    );
}
