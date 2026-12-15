
"use client";

import { useState, useEffect, useMemo, useCallback, use } from 'react';
import Link from 'next/link';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Save, Copy, ChevronLeft } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useToast } from '@neup/core/hooks/useToast';
import { Skeleton } from '@neup/components/ui/skeleton';

const placeholderTags = [
    { tag: "{{ai.intervene}}", description: "Where AI should add content." },
    { tag: "{{form.full_name}}", description: "The client's full name." },
    { tag: "{{form.address}}", description: "The client's address." },
    { tag: "{{form.case_description}}", description: "The user-provided case description." },
    { tag: "{{form.date}}", description: "The current date." },
];

const LoadingSkeleton = () => (
    <div className="p-4 md:p-6 space-y-6">
        <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
                <Skeleton className="h-8 w-32" />
                <Skeleton className="h-4 w-64 mt-2" />
            </div>
            <Skeleton className="h-10 w-32" />
        </header>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
               <Card>
                   <CardHeader>
                      <Skeleton className="h-6 w-40" />
                      <Skeleton className="h-4 w-full mt-2" />
                   </CardHeader>
                   <CardContent>
                       <Skeleton className="w-full h-[600px]"/>
                   </CardContent>
               </Card>
            </div>
            <div>
               <Card>
                    <CardHeader>
                       <Skeleton className="h-6 w-32" />
                       <Skeleton className="h-4 w-48 mt-2" />
                   </CardHeader>
                   <CardContent className="space-y-2">
                       {[...Array(5)].map((_, i) => (
                           <Skeleton key={i} className="h-16 w-full" />
                       ))}
                   </CardContent>
               </Card>
            </div>
        </div>
   </div>
);


export default function TemplateEditorPage(props: { params: Promise<{ id: string }> }) {
    const { id } = use(props.params);
    const Editor = useMemo(() => dynamic(() => import('react-simple-wysiwyg').then(mod => mod.default), { ssr: false, loading: () => <Skeleton className="w-full h-[600px]"/> }), []);
    const { toast } = useToast();
    const [html, setHtml] = useState('');
    const [templateName, setTemplateName] = useState("");
    const [loading, setLoading] = useState(true);

    const fetchTemplate = useCallback(async () => {
        if (id) {
            setLoading(true);
            try {
                const res = await fetch(`/api/templates/${id}/format`);
                const json = await res.json();
                if (json.success) {
                    const data = json.data;
                    setHtml(data.format || '<h1>New Document Template</h1><p>Start writing your document here...</p><p>{{ai.intervene}}</p>');
                    setTemplateName(data.title || "Untitled Template");
                } else {
                    toast({ variant: "destructive", title: "Error", description: json.message || "Template not found." });
                }
            } catch (error) {
                 toast({ variant: "destructive", title: "Error", description: "Failed to fetch template." });
            } finally {
                setLoading(false);
            }
        }
    }, [id, toast]);

    useEffect(() => {
        fetchTemplate();
    }, [fetchTemplate]);


    function onChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
        setHtml(e.target.value);
    }
    
    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast({
            title: "Copied to clipboard",
            description: text,
        });
    }

    const handleSave = async () => {
        try {
            const res = await fetch(`/api/templates/${id}/format`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ format: html }),
            });
            const json = await res.json();
            if (json.success) {
                toast({
                    title: "Template Saved",
                    description: `The format for "${templateName}" has been updated.`
                });
            } else {
                toast({ variant: "destructive", title: "Error", description: json.message || "Failed to save template format." });
            }
        } catch (error) {
            toast({ variant: "destructive", title: "Error", description: "Failed to save template format." });
        }
    }

    if (loading) {
        return <LoadingSkeleton />;
    }

    return (
        <div className="p-4 md:p-6 space-y-6">
            <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                     <Button variant="outline" size="sm" asChild>
                        <Link href={`/manage/document/${id}`}>
                            <ChevronLeft className="mr-2 h-4 w-4" />
                            Back to Template
                        </Link>
                    </Button>
                    <h1 className="text-3xl font-bold font-headline mt-2">Template Editor</h1>
                    <p className="text-muted-foreground">Editing the format for template: <span className="font-semibold text-foreground">{templateName}</span></p>
                </div>
                 <Button onClick={handleSave}>
                    <Save className="mr-2 h-4 w-4" />
                    Save Template
                </Button>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <Card>
                        <CardHeader>
                           <CardTitle>Document Content</CardTitle>
                           <CardDescription>Use the editor below to define the structure and content of your document. You can use placeholders to insert dynamic data.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <Editor 
                                value={html} 
                                onChange={onChange}
                                containerProps={{ style: { height: '600px', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)' } }}
                             />
                        </CardContent>
                    </Card>
                </div>
                <div>
                    <Card>
                        <CardHeader>
                            <CardTitle>Placeholders</CardTitle>
                            <CardDescription>Click to copy and then paste these into the editor.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                           {placeholderTags.map(item => (
                               <div key={item.tag} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                                   <div>
                                       <p className="font-mono text-sm text-primary">{item.tag}</p>
                                       <p className="text-xs text-muted-foreground">{item.description}</p>
                                   </div>
                                   <Button variant="ghost" size="icon" onClick={() => copyToClipboard(item.tag)}>
                                       <Copy className="h-4 w-4"/>
                                       <span className="sr-only">Copy</span>
                                   </Button>
                               </div>
                           ))}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
