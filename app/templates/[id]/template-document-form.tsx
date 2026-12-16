'use client';

import * as React from 'react';
import Link from 'next/link';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Input } from '@neup/components/ui/input';
import { Label } from '@neup/components/ui/label';
import { Textarea } from '@neup/components/ui/textarea';
import { Skeleton } from '@neup/components/ui/skeleton';
import { useToast } from '@neup/core/hooks/useToast';
import { ArrowLeft, FileText, LoaderCircle, WandSparkles } from 'lucide-react';

type TemplateField = { name: string; label: string; type?: string; placeholder?: string; required?: boolean };
type TemplateRecord = { id: string; title: string; description: string | null; body: string; fields: unknown; pageSetup: { size: string; orientation: 'portrait' | 'landscape'; margins?: object; header?: string; footer?: string } };

// Returns the configured app base path without a trailing slash.
function getAppBasePath() {
    const basePath = process.env.NEXT_PUBLIC_APP_BASEPATH ?? '/legis';
    return basePath === '/' ? '' : `/${basePath.replace(/^\/+|\/+$/g, '')}`;
}

// Reads named form tokens from a template and preserves their document order.
function extractTemplateFields(body: string, configured: unknown): TemplateField[] {
    const configuredFields = Array.isArray(configured) ? configured : [];
    const configByName = new Map<string, TemplateField>(configuredFields.filter((field): field is TemplateField => Boolean(field && typeof field === 'object' && 'name' in field && typeof field.name === 'string')).map((field) => [field.name, field]));
    const names = Array.from(body.matchAll(/\{\{\{\s*([a-zA-Z][a-zA-Z0-9_.-]*)\s*\}\}\}/g), (match) => match[1]);
    return Array.from(new Set(names)).filter((name) => !name.startsWith('universal.')).map((name) => ({
        name,
        label: configByName.get(name)?.label ?? name.replace(/[_-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
        type: configByName.get(name)?.type,
        placeholder: configByName.get(name)?.placeholder,
        required: configByName.get(name)?.required,
    }));
}

// Replaces template tokens safely, including the automatically supplied universal values.
function fillTemplateBody(body: string, values: Record<string, string>) {
    return body.replace(/\{\{\{\s*([a-zA-Z][a-zA-Z0-9_.-]*)\s*\}\}\}/g, (_token, name: string) => values[name] ?? '');
}

// Converts an input field name to a readable label when the template has no configured label.
function getInputType(field: TemplateField) {
    return field.type === 'date' ? 'date' : field.type === 'email' ? 'email' : 'text';
}

// Loads the selected template, gathers its fields, and creates a filled document.
export default function TemplateDocumentForm({ slug }: { slug: string }) {
    const { toast } = useToast();
    const [template, setTemplate] = React.useState<TemplateRecord | null>(null);
    const [loading, setLoading] = React.useState(true);
    const [submitting, setSubmitting] = React.useState(false);
    const [showFields, setShowFields] = React.useState(false);
    const [error, setError] = React.useState('');
    const [values, setValues] = React.useState<Record<string, string>>({ title: '' });

    React.useEffect(() => {
        let cancelled = false;
        async function loadTemplate() {
            try {
                const response = await fetch(`${getAppBasePath()}/api/templates/${encodeURIComponent(slug)}`);
                const payload = await response.json();
                if (!response.ok || !payload.success) throw new Error(payload.message ?? 'Could not load this template.');
                if (!cancelled) {
                    setTemplate(payload.data as TemplateRecord);
                    setValues({ title: payload.data.title });
                }
            } catch (loadError) {
                if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Could not load this template.');
            } finally {
                if (!cancelled) setLoading(false);
            }
        }
        void loadTemplate();
        return () => { cancelled = true; };
    }, [slug]);

    const fields = React.useMemo(() => template ? extractTemplateFields(template.body, template.fields) : [], [template]);

    // Validates user fields, fills universal values, and saves the generated document.
    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!template) return;
        // Opens the destination tab during the user gesture so browser popup blockers allow it.
        const previewTab = window.open('about:blank', '_blank');
        if (previewTab) previewTab.opener = null;
        setSubmitting(true);
        setError('');
        const now = new Date();
        const documentValues: Record<string, string> = {
            ...values,
            'universal.data': new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(now),
            'universal.time': new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(now),
            'universal.dateday': new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(now),
        };
        try {
            const response = await fetch(`${getAppBasePath()}/api/generated-documents`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    templateId: template.id,
                    title: documentValues.title || template.title,
                    formData: documentValues,
                    htmlContent: fillTemplateBody(template.body, documentValues),
                    pageSetup: template.pageSetup,
                }),
            });
            const payload = await response.json();
            if (!response.ok || !payload.success) throw new Error(payload.message ?? 'Could not generate the document.');
            const documentSlug = `${(documentValues.title || template.title).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document'}--${payload.data.id}`;
            const previewUrl = `${getAppBasePath()}/bridge/api.v1/preview/${encodeURIComponent(documentSlug)}`;
            if (previewTab) previewTab.location.replace(previewUrl);
            else window.location.assign(previewUrl);
        } catch (submitError) {
            previewTab?.close();
            const message = submitError instanceof Error ? submitError.message : 'Could not generate the document.';
            setError(message);
            toast({ variant: 'destructive', title: 'Generation failed', description: message });
        } finally {
            setSubmitting(false);
        }
    }

    if (loading) return <TemplateDocumentFormSkeleton />;
    if (!template) return <div className="mx-auto max-w-2xl space-y-4 p-6"><h1 className="text-2xl font-semibold">Template could not be opened</h1><p role="alert" className="text-muted-foreground">{error}</p><Button asChild variant="outline"><Link href="/templates">Back to templates</Link></Button></div>;

    return (
        <main className="mx-auto max-w-3xl space-y-6 p-4 md:p-8">
            <Button variant="outline" size="sm" asChild><Link href="/templates"><ArrowLeft className="mr-2 h-4 w-4" />Back to templates</Link></Button>
            <header><h1 className="text-3xl font-bold">Generate a legal document</h1><p className="mt-2 text-muted-foreground">Create a document with {template.title}. Start generation, then provide the details needed to prepare it.</p>{template.description && <p className="mt-2 text-sm text-muted-foreground">{template.description}</p>}</header>
            {!showFields ? <Card>
                <CardHeader><CardTitle>{template.title}</CardTitle><CardDescription>Generate a legal document from this template. We’ll ask for the fields needed to complete it next.</CardDescription></CardHeader>
                <CardContent><Button type="button" className="w-full" onClick={() => setShowFields(true)}><WandSparkles className="mr-2 h-4 w-4" />Generate</Button></CardContent>
            </Card> : <Card>
                <CardHeader><CardTitle>Enter the document fields</CardTitle><CardDescription>We’ll add the current date, time, and day automatically.</CardDescription></CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-2"><Label htmlFor="document-title">Document title</Label><Input id="document-title" required value={values.title ?? ''} onChange={(event) => setValues((current) => ({ ...current, title: event.target.value }))} /></div>
                        {fields.map((field) => <div className="space-y-2" key={field.name}><Label htmlFor={field.name}>{field.label}{field.required ? ' *' : ''}</Label>{field.type === 'multiline' || field.type === 'textarea' ? <Textarea id={field.name} name={field.name} required={field.required} placeholder={field.placeholder} value={values[field.name] ?? ''} onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))} /> : <Input id={field.name} name={field.name} type={getInputType(field)} required={field.required} placeholder={field.placeholder} value={values[field.name] ?? ''} onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))} />}</div>)}
                        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                        <Button htmlType="submit" disabled={submitting} className="w-full">{submitting ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <WandSparkles className="mr-2 h-4 w-4" />}{submitting ? 'Generating…' : 'Generate PDF'}</Button>
                    </form>
                </CardContent>
            </Card>}
        </main>
    );
}

// Shows the same form structure while template data is loading.
function TemplateDocumentFormSkeleton() {
    return <main className="mx-auto max-w-3xl space-y-6 p-4 md:p-8"><Skeleton className="h-9 w-40" /><div className="space-y-2"><Skeleton className="h-9 w-72" /><Skeleton className="h-5 w-full max-w-xl" /></div><Card><CardHeader><Skeleton className="h-7 w-56" /><Skeleton className="h-4 w-72" /></CardHeader><CardContent className="space-y-5">{[0, 1, 2].map((item) => <div className="space-y-2" key={item}><Skeleton className="h-4 w-28" /><Skeleton className="h-10 w-full" /></div>)}<Skeleton className="h-10 w-full" /></CardContent></Card></main>;
}
