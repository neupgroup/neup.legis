
"use client";

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { ChevronLeft, UploadCloud, ListTodo, MessageCircle, Share2, FileText } from 'lucide-react';
import { useToast } from '@neup/core/hooks/useToast';
import { Skeleton } from '@neup/components/ui/skeleton';
import { Badge } from '@neup/components/ui/badge';
import { format } from 'date-fns';

interface DriveItem {
    id: string;
    title: string;
    category: string;
    status: 'Placeholder' | 'Uploaded';
    createdAt: string;
}

const LoadingSkeleton = () => (
    <div className="p-4 md:p-6 space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-8 w-32" />
        <header className="space-y-2">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
        </header>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 space-y-6">
                <Card>
                    <CardHeader><Skeleton className="h-6 w-32" /></CardHeader>
                    <CardContent className="h-40 flex items-center justify-center">
                        <Skeleton className="h-12 w-1/2" />
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader><Skeleton className="h-6 w-24" /></CardHeader>
                    <CardContent className="h-64">
                         <Skeleton className="h-full w-full" />
                    </CardContent>
                </Card>
            </div>
            <div className="md:col-span-1 space-y-6">
                 <Card>
                    <CardHeader><Skeleton className="h-6 w-32" /></CardHeader>
                    <CardContent className="space-y-4">
                        <Skeleton className="h-8 w-full" />
                        <Skeleton className="h-8 w-full" />
                    </CardContent>
                </Card>
            </div>
        </div>
    </div>
);

export default function DriveItemPage(props: { params: Promise<{ id: string }> }) {
    const { id } = use(props.params);
    const { toast } = useToast();
    const [item, setItem] = useState<DriveItem | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (id) {
            const fetchItem = async () => {
                setLoading(true);
                try {
                    const res = await fetch(`/api/drive/${id}`);
                    const json = await res.json();
                    if (json.success) {
                        setItem(json.data);
                    } else {
                        toast({ variant: "destructive", title: "Error", description: json.message || "Document not found." });
                    }
                } catch (error) {
                    toast({ variant: "destructive", title: "Error", description: "Failed to fetch document." });
                } finally {
                    setLoading(false);
                }
            };
            fetchItem();
        }
    }, [id, toast]);

    if (loading) {
        return <LoadingSkeleton />;
    }

    if (!item) {
        return (
            <div className="text-center p-8">
                <FileText className="mx-auto h-12 w-12 text-muted-foreground" />
                <h2 className="mt-4 text-xl font-semibold">Document not found</h2>
                <p className="text-muted-foreground">The document you are looking for does not exist.</p>
                <Button asChild className="mt-6">
                    <Link href="/drive">Back to Drive</Link>
                </Button>
            </div>
        )
    }

    return (
        <div className="p-4 md:p-6 space-y-6 max-w-5xl mx-auto">
            <header className="flex flex-col gap-4">
                 <Button variant="outline" size="sm" asChild className="self-start">
                    <Link href="/drive">
                        <ChevronLeft className="mr-2 h-4 w-4" />
                        Back to Drive
                    </Link>
                </Button>
                <div>
                    <h1 className="text-3xl font-bold font-headline">{item.title}</h1>
                    <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
                        <Badge variant="outline">{item.category}</Badge>
                        <span>•</span>
                        <p>Created on {item.createdAt ? format(new Date(item.createdAt), 'PPP') : 'N/A'}</p>
                    </div>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Main Content Column */}
                <div className="lg:col-span-2 space-y-6">
                    {/* File Upload / Viewer Area */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Document File</CardTitle>
                        </CardHeader>
                        <CardContent>
                             <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed rounded-lg text-center">
                                <UploadCloud className="w-12 h-12 text-muted-foreground" />
                                <h3 className="mt-4 font-semibold">No file uploaded yet</h3>
                                <p className="text-sm text-muted-foreground mt-1">Upload the document to get started.</p>
                                <Button className="mt-4">
                                    <UploadCloud className="mr-2 h-4 w-4"/>
                                    Upload Document
                                </Button>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Tasks Area */}
                    <Card>
                        <CardHeader>
                            <CardTitle>Tasks</CardTitle>
                             <CardDescription>Manage tasks related to this document.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <div className="text-center p-12 text-muted-foreground border-2 border-dashed rounded-lg">
                                <ListTodo className="h-12 w-12 mx-auto" />
                                <p className="mt-4">Task management will be available here.</p>
                             </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Sidebar */}
                <div className="lg:col-span-1 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Actions</CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-2">
                             <Button variant="outline"><Share2 className="mr-2 h-4 w-4" /> Share</Button>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>Comments</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-center py-8 text-muted-foreground">
                                <MessageCircle className="h-8 w-8 mx-auto" />
                                <p className="mt-2 text-sm">Commenting will be enabled soon.</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

