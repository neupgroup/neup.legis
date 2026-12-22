'use client';

import * as React from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Input } from '@neup/components/ui/input';
import { Label } from '@neup/components/ui/label';
import { Textarea } from '@neup/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@neup/components/ui/select';
import { Skeleton } from '@neup/components/ui/skeleton';
import { useToast } from '@neup/core/hooks/useToast';
import { ArrowLeft, FileText, LoaderCircle, WandSparkles } from 'lucide-react';
import { romanizedNepaliSuggestion } from '@/lib/nepali-romanized';

type TemplateField = { name: string; label: string; type?: string; language?: 'en' | 'ne' | 'ne-rom'; placeholder?: string; required?: boolean; options?: string[] };
type TemplateRecord = { id: string; title: string; description: string | null; body: string; fields: unknown; pageSetup: { size: string; orientation: 'portrait' | 'landscape'; margins?: object; header?: string; footer?: string }; questions?: TemplateField[] };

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
    return Array.from(new Set(names)).filter((name) => name.startsWith('input.')).map((name) => ({
        name,
        label: configByName.get(name)?.label ?? name.slice('input.'.length).replace(/[._-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
        type: configByName.get(name)?.type,
        placeholder: configByName.get(name)?.placeholder,
        required: configByName.get(name)?.required,
    }));
}

// Converts an input field name to a readable label when the template has no configured label.
function getInputType(field: TemplateField) {
    return field.type === 'date' ? 'date' : field.type === 'email' ? 'email' : 'text';
}

// Loads the selected template, gathers its fields, and creates a filled document.
export default function TemplateDocumentForm({ slug }: { slug: string }) {
    const { toast } = useToast();
    const searchParams = useSearchParams();
    const profileId = searchParams.get('profile');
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
                const [templateResponse, fieldsResponse] = await Promise.all([
                    fetch(`${getAppBasePath()}/bridge/api.v1/templates/${encodeURIComponent(slug)}`, { cache: 'no-store' }),
                    fetch(`${getAppBasePath()}/bridge/api.v1/templates/${encodeURIComponent(slug)}/fields`, { cache: 'no-store' }),
                ]);
                const [payload, fieldsPayload] = await Promise.all([templateResponse.json(), fieldsResponse.json()]);
                if (!templateResponse.ok || !payload.success) throw new Error(payload.error?.description ?? payload.message ?? 'Could not load this template.');
                if (!fieldsResponse.ok || !fieldsPayload.success) throw new Error(fieldsPayload.error?.description ?? fieldsPayload.message ?? 'Could not load the template fields.');
                if (!cancelled) {
                    const loadedTemplate = payload.result as TemplateRecord;
                    const loadedForm = fieldsPayload.result as { questions: TemplateField[] };
                    const configuredTemplate = { ...loadedTemplate, questions: loadedForm.questions };
                    setTemplate(configuredTemplate);
                    setValues({ title: configuredTemplate.title });
                }
            } catch (loadError) {
                if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Could not load this template.');
            } finally {
                if (!cancelled) setLoading(false);
            }
        }
        void loadTemplate();
        return () => { cancelled = true; };
    }, [slug, profileId]);

    const fields = React.useMemo(() => template?.questions ?? (template ? extractTemplateFields(template.body, template.fields) : []), [template]);

    // Sends custom answers while the server supplies profile and universal values.
    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        if (!template) return;
        // Opens the destination tab during the user gesture so browser popup blockers allow it.
        const previewTab = window.open('about:blank', '_blank');
        if (previewTab) previewTab.opener = null;
        setSubmitting(true);
        setError('');
        try {
            const response = await fetch(`${getAppBasePath()}/bridge/api.v1/templates/${encodeURIComponent(slug)}/generate`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    profile: profileId,
                    title: values.title || template.title,
                    formData: values,
                }),
            });
            const payload = await response.json();
            if (!response.ok || !payload.success) throw new Error(payload.error?.description ?? payload.message ?? 'Could not generate the document.');
            const documentSlug = payload.result.slug as string;
            const previewUrl = `${getAppBasePath()}/bridge/api.v1/preview/${encodeURIComponent(documentSlug)}${profileId ? `?profile=${encodeURIComponent(profileId)}` : ''}`;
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
    if (!template) return <div className="mx-auto max-w-2xl space-y-4 p-6"><h1 className="text-2xl font-semibold">Template could not be opened</h1><p role="alert" className="text-muted-foreground">{error}</p><Button asChild type="outlined"><Link href="/templates">Back to templates</Link></Button></div>;

    return (
        <main className="mx-auto max-w-3xl space-y-6 p-4 md:p-8">
            <Button type="outlined" size="sm" asChild><Link href={`/templates${profileId ? `?profile=${encodeURIComponent(profileId)}` : ''}`}><ArrowLeft className="mr-2 h-4 w-4" />Back to templates</Link></Button>
            <header><h1 className="text-3xl font-bold">Generate a legal document</h1><p className="mt-2 text-muted-foreground">Create a document with {template.title}. Start generation, then provide the details needed to prepare it.</p>{template.description && <p className="mt-2 text-sm text-muted-foreground">{template.description}</p>}</header>
            {!showFields ? <Card>
                <CardHeader><CardTitle>{template.title}</CardTitle><CardDescription>Generate a legal document from this template. We’ll ask for the fields needed to complete it next.</CardDescription></CardHeader>
                <CardContent><Button htmlType="button" className="w-full" onClick={() => setShowFields(true)}><WandSparkles className="mr-2 h-4 w-4" />Generate</Button></CardContent>
            </Card> : <Card>
                <CardHeader><CardTitle>Enter the document fields</CardTitle><CardDescription>Profile details and universal dates are filled automatically.</CardDescription></CardHeader>
                <CardContent>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <div className="space-y-2"><Label htmlFor="document-title">Document title</Label><Input id="document-title" required value={values.title ?? ''} onChange={(event) => setValues((current) => ({ ...current, title: event.target.value }))} /></div>
                        {fields.map((field) => <div className="space-y-2" key={field.name} lang={field.language === 'ne' ? 'ne' : field.language === 'ne-rom' ? 'ne-Latn' : 'en'}><Label htmlFor={field.name}>{field.label}{field.required ? ' *' : ''}</Label>{field.type === 'multiline' || field.type === 'textarea' ? <Textarea id={field.name} name={field.name} required={field.required} placeholder={field.placeholder} value={values[field.name] ?? ''} onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))} /> : field.type === 'select' ? (field.options?.length ? <Select value={values[field.name] ?? ''} onValueChange={(value) => setValues((current) => ({ ...current, [field.name]: value }))}><SelectTrigger id={field.name}><SelectValue placeholder={field.placeholder || 'Choose an option'} /></SelectTrigger><SelectContent>{field.options.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}</SelectContent></Select> : <p className="rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground">No dropdown options are configured. Add options in the template form settings.</p>) : <Input id={field.name} name={field.name} type={getInputType(field)} required={field.required} placeholder={field.placeholder} value={values[field.name] ?? ''} onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))} />}{field.language === 'ne-rom' && <RomanizedAnswerSuggestion value={values[field.name] || ''} onSelect={(suggestion) => setValues((current) => ({ ...current, [field.name]: suggestion }))} />}</div>)}
                        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                        <Button htmlType="submit" disabled={submitting} className="w-full">{submitting ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <WandSparkles className="mr-2 h-4 w-4" />}{submitting ? 'Generating…' : 'Generate PDF'}</Button>
                    </form>
                </CardContent>
            </Card>}
        </main>
    );
}

// Shows a Nepali-script suggestion for Romanized answers as the user types.
function RomanizedAnswerSuggestion({ value, onSelect }: { value: string; onSelect: (suggestion: string) => void }) {
    const suggestion = romanizedNepaliSuggestion(value);
    if (!value.trim() || !suggestion || suggestion === value) return null;
    return <button type="button" className="text-left text-xs text-muted-foreground hover:text-foreground" onClick={() => onSelect(suggestion)}>नेपाली सुझाव: <span className="font-medium">{suggestion}</span> · Use suggestion</button>;
}

// Shows the same form structure while template data is loading.
function TemplateDocumentFormSkeleton() {
    return <main className="mx-auto max-w-3xl space-y-6 p-4 md:p-8"><Skeleton className="h-9 w-40" /><div className="space-y-2"><Skeleton className="h-9 w-72" /><Skeleton className="h-5 w-full max-w-xl" /></div><Card><CardHeader><Skeleton className="h-7 w-56" /><Skeleton className="h-4 w-72" /></CardHeader><CardContent className="space-y-5">{[0, 1, 2].map((item) => <div className="space-y-2" key={item}><Skeleton className="h-4 w-28" /><Skeleton className="h-10 w-full" /></div>)}<Skeleton className="h-10 w-full" /></CardContent></Card></main>;
}
