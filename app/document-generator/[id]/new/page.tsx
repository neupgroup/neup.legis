
"use client";

import { useActionState, useEffect, useState, use, useRef } from 'react';
import { useFormStatus } from 'react-dom';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Input } from '@neup/components/ui/input';
import { Label } from '@neup/components/ui/label';
import { Textarea } from '@neup/components/ui/textarea';
import { ChevronLeft, Loader2, Wand2, FileText, CheckCircle } from 'lucide-react';
import { useToast } from '@neup/core/hooks/useToast';
import { Skeleton } from '@neup/components/ui/skeleton';
import { handleGenerateDocument, type GenerateDocumentState } from '../../actions';

interface Template {
  id: string;
  title: string;
}

function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button htmlType="submit" disabled={pending} className="w-full">
      {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
      {children}
    </Button>
  );
}

export default function NewDocumentFromTemplatePage(props: { params: Promise<{ id: string }> }) {
    const { id } = use(props.params);
    const searchParams = useSearchParams();
    const profileId = searchParams.get('profile');
    const { toast } = useToast();
    const [template, setTemplate] = useState<Template | null>(null);
    const [loading, setLoading] = useState(true);
    const formRef = useRef<HTMLFormElement>(null);

    const [state, formAction] = useActionState(handleGenerateDocument.bind(null, id, profileId), {});

    useEffect(() => {
        if (state?.error) {
            toast({
                variant: 'destructive',
                title: state.error,
                description: state.message,
            });
        }
        if(state?.result?.documentId) {
            toast({
                title: "Success!",
                description: state.message
            });
            formRef.current?.reset();
        }
    }, [state, toast]);

    useEffect(() => {
        const fetchTemplate = async () => {
            if (id) {
                setLoading(true);
                try {
                    const basePath = process.env.NEXT_PUBLIC_APP_BASEPATH ?? '/legis';
                    const res = await fetch(`${basePath}/bridge/api.v1/templates/${encodeURIComponent(id)}`);
                    const json = await res.json();
                    if (json.success) {
                        setTemplate({ id: json.result.id, title: json.result.title });
                    } else {
                        toast({ variant: "destructive", title: "Error", description: json.message || "Template not found." });
                    }
                } catch (error) {
                    toast({ variant: "destructive", title: "Error", description: "Failed to fetch template." });
                } finally {
                    setLoading(false);
                }
            }
        };
        fetchTemplate();
    }, [id, toast]);

    if (loading) {
        return (
             <div className="p-4 md:p-6 space-y-6 max-w-2xl mx-auto">
                 <Skeleton className="h-8 w-48" />
                 <Card>
                    <CardHeader>
                        <Skeleton className="h-8 w-64" />
                        <Skeleton className="h-4 w-full mt-2" />
                    </CardHeader>
                     <CardContent className="space-y-6">
                        <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-10 w-full" /></div>
                        <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-10 w-full" /></div>
                        <div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-20 w-full" /></div>
                        <Skeleton className="h-10 w-full" />
                     </CardContent>
                 </Card>
             </div>
        );
    }
    
    if (!template) {
        return <div className="p-6 text-center">Template not found.</div>
    }

    // Example of how to extract form fields from template format.
    // A more robust regex might be needed for complex cases.
    const formFields = template.title.match(/{{form\.(\w+)}}/g)?.map(f => f.replace(/{{form\.|}}/g, '')) || [];

    return (
        <div className="p-4 md:p-6 space-y-6 max-w-2xl mx-auto">
             <Button variant="outline" size="sm" asChild>
                <Link href={`/document-generator/${id}${profileId ? `?profile=${encodeURIComponent(profileId)}` : ''}`}>
                    <ChevronLeft className="mr-2 h-4 w-4" />
                    Back to Template
                </Link>
            </Button>

            <Card>
                <CardHeader>
                    <CardTitle>Create: {template.title}</CardTitle>
                    <CardDescription>Fill in the details below to generate a new document using the "{template.title}" template.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form ref={formRef} action={formAction} className="space-y-6">
                         <div className="space-y-2">
                            <Label htmlFor="title">Document Title</Label>
                            <Input id="title" name="title" placeholder="e.g., My First NDA" required defaultValue={state.fields?.title}/>
                        </div>

                        {/* This is a placeholder for where you would dynamically render fields based on your template */}
                        {/* For example, if your template has {{form.client_name}}, you would render an input for it. */}

                        <div className="space-y-2">
                            <Label htmlFor="caseDocument">Upload Supporting Document</Label>
                            <Input id="caseDocument" name="caseDocument" type="file" required />
                            <p className="text-xs text-muted-foreground">This document provides context for the AI, if needed (e.g., a summary, notes).</p>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="jurisdiction">Jurisdiction</Label>
                            <Input id="jurisdiction" name="jurisdiction" placeholder="e.g., California, Federal" required defaultValue={state.fields?.jurisdiction}/>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="additionalInstructions">Additional Instructions (Optional)</Label>
                            <Textarea id="additionalInstructions" name="additionalInstructions" placeholder="Any specific clauses or points for the AI to include..." defaultValue={state.fields?.additionalInstructions} />
                        </div>
                        <SubmitButton>Generate Document</SubmitButton>
                        {state.error && <p className="text-sm text-destructive text-center mt-2">{state.message}</p>}
                    </form>
                </CardContent>
            </Card>

            {state?.result?.documentId && (
                <Card className="bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800">
                    <CardHeader className="flex-row gap-4 items-center">
                        <CheckCircle className="w-8 h-8 text-green-600"/>
                        <div>
                            <CardTitle className="text-green-800 dark:text-green-300">Document Generated Successfully</CardTitle>
                            <CardDescription className="text-green-700 dark:text-green-400">Your document is ready to be viewed and downloaded.</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Button asChild className="w-full">
                           <Link href={`/documents/${encodeURIComponent(state.result.documentSlug)}${profileId ? `?profile=${encodeURIComponent(profileId)}` : ''}`}>
                             <FileText className="mr-2 h-4 w-4" /> View Document
                           </Link>
                        </Button>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
