'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, FileText, LoaderCircle, Plus, Save, Trash2 } from 'lucide-react';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Input } from '@neup/components/ui/input';
import { Label } from '@neup/components/ui/label';
import { Textarea } from '@neup/components/ui/textarea';
import { Skeleton } from '@neup/components/ui/skeleton';

type TemplateField = { name: string; label: string; type: 'text' | 'date' | 'multiline' };
type TemplateRecord = { title: string; description: string; body: string; fields: unknown };

// Reads the saved field configuration and safely normalizes it for the editor.
function normalizeFields(value: unknown): TemplateField[] {
    if (!Array.isArray(value)) return [];
    return value.filter((field): field is TemplateField =>
        Boolean(field && typeof field === 'object' && 'name' in field && 'label' in field && 'type' in field),
    );
}

// Replaces whitespace and unsupported characters for placeholder names.
function toFieldName(value: string) {
    return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') || 'field';
}

// Builds the visual document editor for a saved template.
export default function TemplateEditor({ slug }: { slug: string }) {
    const router = useRouter();
    const [template, setTemplate] = React.useState<TemplateRecord | null>(null);
    const [title, setTitle] = React.useState('');
    const [description, setDescription] = React.useState('');
    const [body, setBody] = React.useState('');
    const [fields, setFields] = React.useState<TemplateField[]>([]);
    const [newField, setNewField] = React.useState('');
    const [error, setError] = React.useState('');
    const [isSaving, setIsSaving] = React.useState(false);

    React.useEffect(() => {
        let cancelled = false;
        async function loadTemplate() {
            try {
                const response = await fetch(`${process.env.NEXT_PUBLIC_APP_BASEPATH ?? ''}/api/templates/${encodeURIComponent(slug)}`);
                const payload = await response.json();
                if (!response.ok || !payload.success) throw new Error(payload.message ?? 'Could not load this template.');
                if (cancelled) return;
                const record = payload.data as TemplateRecord;
                setTemplate(record);
                setTitle(record.title);
                setDescription(record.description ?? '');
                setBody(record.body ?? '');
                setFields(normalizeFields(record.fields));
            } catch (loadError) {
                if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Could not load this template.');
            }
        }
        void loadTemplate();
        return () => { cancelled = true; };
    }, [slug]);

    // Adds a fillable placeholder field and inserts its token at the document end.
    function addField() {
        const label = newField.trim();
        if (!label) return;
        const baseName = toFieldName(label);
        const fieldName = fields.some((field) => field.name === baseName) ? `${baseName}_${fields.length + 1}` : baseName;
        setFields((current) => [...current, { name: fieldName, label, type: 'text' }]);
        setBody((current) => `${current}${current && !current.endsWith('\n') ? '\n' : ''}{{${fieldName}}}`);
        setNewField('');
    }

    // Persists template metadata, body text, and fillable field configuration.
    async function saveTemplate() {
        setIsSaving(true);
        setError('');
        try {
            const response = await fetch(`${process.env.NEXT_PUBLIC_APP_BASEPATH ?? ''}/api/templates/${encodeURIComponent(slug)}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, description, body, fields }),
            });
            const payload = await response.json();
            if (!response.ok || !payload.success) throw new Error(payload.message ?? 'Could not save this template.');
            const nextSlug = payload.data.routeSlug as string;
            if (nextSlug !== slug) router.replace(`/templates/${nextSlug}/edit`);
            setTemplate(payload.data);
        } catch (saveError) {
            setError(saveError instanceof Error ? saveError.message : 'Could not save this template.');
        } finally {
            setIsSaving(false);
        }
    }

    if (!template && !error) return <TemplateEditorSkeleton />;

    return (
        <div className="space-y-6 p-4 md:p-6">
            <header className="flex flex-wrap items-center gap-3">
                <Button variant="ghost" size="icon" asChild>
                    <Link href="/templates" aria-label="Back to templates"><ArrowLeft className="h-4 w-4" /></Link>
                </Button>
                <div className="min-w-0 flex-1">
                    <h1 className="truncate font-headline text-2xl font-bold">{title || 'Template editor'}</h1>
                    <p className="text-sm text-muted-foreground">Design the document and define fields that users will fill in.</p>
                </div>
                <Button onClick={saveTemplate} disabled={isSaving || !template}>
                    {isSaving ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    {isSaving ? 'Saving…' : 'Save template'}
                </Button>
            </header>

            {error && <p role="alert" className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive">{error}</p>}

            {template && <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
                <section className="min-w-0 space-y-4">
                    <Card>
                        <CardHeader className="border-b border-border/60">
                            <CardTitle className="flex items-center gap-2 text-base"><FileText className="h-4 w-4 text-primary" />Document page</CardTitle>
                            <CardDescription>Write the template text and place field tokens where information should be filled in.</CardDescription>
                        </CardHeader>
                        <CardContent className="bg-muted/40 p-6 md:p-10">
                            <div className="mx-auto max-w-[816px] bg-white p-8 text-slate-900 shadow-sm ring-1 ring-black/10 dark:bg-slate-950 dark:text-slate-100 dark:ring-white/10 md:min-h-[1056px] md:p-14">
                                <div className="mb-6 border-b border-current/15 pb-4">
                                    <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Document template</p>
                                    <h2 className="mt-2 text-xl font-semibold">{title || 'Untitled template'}</h2>
                                    <p className="mt-1 text-sm text-muted-foreground">{description}</p>
                                </div>
                                <Label htmlFor="document-body" className="sr-only">Document content</Label>
                                <Textarea id="document-body" value={body} onChange={(event) => setBody(event.target.value)} placeholder="Write the document text here. Add fillable fields from the side panel." className="min-h-[720px] resize-y border-0 bg-transparent p-0 font-serif text-base leading-8 text-inherit shadow-none focus-visible:ring-0" />
                            </div>
                        </CardContent>
                    </Card>
                </section>

                <aside className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Template details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2"><Label htmlFor="template-title">Name</Label><Input id="template-title" value={title} onChange={(event) => setTitle(event.target.value)} /></div>
                            <div className="space-y-2"><Label htmlFor="template-description">Description</Label><Textarea id="template-description" value={description} onChange={(event) => setDescription(event.target.value)} className="min-h-24" /></div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Fillable fields</CardTitle>
                            <CardDescription>Add a field to insert its placeholder into the document.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex gap-2">
                                <Input aria-label="New field label" value={newField} onChange={(event) => setNewField(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); addField(); } }} placeholder="e.g. Client name" />
                                <Button type="button" variant="outline" size="icon" onClick={addField} aria-label="Add field"><Plus className="h-4 w-4" /></Button>
                            </div>
                            {fields.length === 0 ? <p className="text-sm text-muted-foreground">No fillable fields yet.</p> : <ul className="space-y-2">
                                {fields.map((field) => <li key={field.name} className="flex items-center gap-2 rounded-lg bg-muted/60 p-3">
                                    <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{field.label}</p><code className="text-xs text-muted-foreground">{'{{'}{field.name}{'}}'}</code></div>
                                    <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${field.label}`} onClick={() => { setFields((current) => current.filter((item) => item.name !== field.name)); setBody((current) => current.replaceAll(`{{${field.name}}}`, field.label)); }}><Trash2 className="h-4 w-4 text-muted-foreground" /></Button>
                                </li>)}
                            </ul>}
                        </CardContent>
                    </Card>
                </aside>
            </div>}
        </div>
    );
}

// Shows the same editor structure while template details are loading.
function TemplateEditorSkeleton() {
    return <div className="space-y-6 p-4 md:p-6"><Skeleton className="h-12 w-full" /><div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]"><Skeleton className="min-h-[760px] rounded-[24px]" /><Skeleton className="h-80 rounded-[24px]" /></div></div>;
}
