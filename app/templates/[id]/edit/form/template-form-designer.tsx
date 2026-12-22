'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, LoaderCircle, Plus } from 'lucide-react';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Input } from '@neup/components/ui/input';
import { Label } from '@neup/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@neup/components/ui/select';
import { Textarea } from '@neup/components/ui/textarea';
import { Skeleton } from '@neup/components/ui/skeleton';
import { romanizedNepaliSuggestion } from '@/lib/nepali-romanized';

type FieldType = 'text' | 'date' | 'multiline' | 'select';
type FieldLanguage = 'en' | 'ne' | 'ne-rom';
type TemplateField = { name: string; label: string; type: FieldType; language: FieldLanguage; placeholder?: string; required: boolean; options?: string[] };
type TemplateRecord = { title: string; body: string; fields: unknown };
type SaveState = 'saved' | 'saving' | 'error';

// Returns the base path used by this Next.js application.
function getAppBasePath() {
    return process.env.NEXT_PUBLIC_APP_BASEPATH ?? '';
}

// Derives all input tokens and keeps existing configuration for each matching field.
function getTemplateFields(body: string, savedFields: unknown): TemplateField[] {
    const existing = Array.isArray(savedFields) ? savedFields : [];
    const byName = new Map<string, TemplateField>();
    for (const value of existing) {
        if (value && typeof value === 'object' && 'name' in value && 'label' in value && typeof value.name === 'string' && typeof value.label === 'string') {
            byName.set(value.name, value as TemplateField);
        }
    }
    const names = Array.from(new Set(Array.from(body.matchAll(/\{\{\{\s*(input\.[a-zA-Z][a-zA-Z0-9_.-]*)\s*\}\}\}/g), (match) => match[1])));
    return names.map((name) => {
        const field = byName.get(name);
        return {
            name,
            label: field?.label || name.slice(6).replace(/[._-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
            type: field && ['text', 'date', 'multiline', 'select'].includes(field.type) ? field.type : 'text',
            language: field?.language === 'ne' || field?.language === 'ne-rom' ? field.language : 'en',
            placeholder: field?.placeholder || '',
            required: field?.required !== false,
            options: Array.isArray(field?.options) ? field.options : [],
        };
    });
}

// Shows and saves the input fields detected in a template's document body.
export default function TemplateFormDesigner({ slug }: { slug: string }) {
    const [template, setTemplate] = React.useState<TemplateRecord | null>(null);
    const [fields, setFields] = React.useState<TemplateField[]>([]);
    const [error, setError] = React.useState('');
    const [saveState, setSaveState] = React.useState<SaveState>('saved');
    const [saveError, setSaveError] = React.useState('');
    const [loading, setLoading] = React.useState(true);
    const [saving, setSaving] = React.useState(false);

    React.useEffect(() => {
        let cancelled = false;
        async function loadTemplate() {
            try {
                const response = await fetch(`${getAppBasePath()}/api/templates/${encodeURIComponent(slug)}`);
                const payload = await response.json();
                if (!response.ok || !payload.success) throw new Error(payload.message || 'Could not load this template.');
                if (cancelled) return;
                const record = payload.data as TemplateRecord;
                setTemplate(record);
                setFields(getTemplateFields(record.body || '', record.fields));
            } catch (loadError) {
                if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Could not load this template.');
            } finally {
                if (!cancelled) setLoading(false);
            }
        }
        void loadTemplate();
        return () => { cancelled = true; };
    }, [slug]);

    // Applies one configuration change without replacing other field settings.
    function updateField(index: number, updates: Partial<TemplateField>) {
        setFields((current) => current.map((field, fieldIndex) => fieldIndex === index ? { ...field, ...updates } : field));
        setSaveState('saving');
    }

    // Persists the complete field configuration for the template.
    async function saveFields(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setSaving(true);
        setSaveState('saving');
        setSaveError('');
        try {
            const response = await fetch(`${getAppBasePath()}/api/templates/${encodeURIComponent(slug)}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ fields }),
            });
            const payload = await response.json();
            if (!response.ok || !payload.success) throw new Error(payload.message || 'Could not save form fields.');
            const savedTemplate = payload.data as TemplateRecord;
            setTemplate(savedTemplate);
            setFields(getTemplateFields(savedTemplate.body || '', savedTemplate.fields));
            setSaveState('saved');
        } catch (saveError) {
            setSaveState('error');
            setSaveError(saveError instanceof Error ? saveError.message : 'Could not save form fields.');
        } finally {
            setSaving(false);
        }
    }

    if (loading) return <TemplateFormDesignerSkeleton />;
    if (!template) return <main className="mx-auto max-w-3xl space-y-4 p-6"><h1 className="text-2xl font-semibold">Form fields could not be loaded</h1><p role="alert" className="text-muted-foreground">{error}</p><Button asChild type="outlined"><Link href="/templates">Back to templates</Link></Button></main>;

    return <main className="mx-auto max-w-4xl space-y-6 p-4 md:p-8">
        <header className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2"><Button asChild size="sm" type="outlined"><Link href={`/templates/${encodeURIComponent(slug)}/edit`}><ArrowLeft className="mr-2 h-4 w-4" />Back to editor</Link></Button><h1 className="text-3xl font-bold">Form fields</h1><p className="text-muted-foreground">Configure how people provide details for {template.title}.</p></div>
            <div className="flex items-center gap-3"><span className="text-sm text-muted-foreground" aria-live="polite">{saveState === 'saving' ? 'Unsaved changes' : saveState === 'error' ? 'Save failed' : <span className="inline-flex items-center gap-1"><Check className="h-4 w-4" />Saved</span>}</span><Button htmlType="submit" form="template-fields-form" disabled={saving}>{saving && <LoaderCircle className="mr-2 h-4 w-4 animate-spin" />}Save fields</Button></div>
        </header>
        <form id="template-fields-form" onSubmit={saveFields} className="space-y-4">
            {fields.length === 0 ? <Card><CardContent className="space-y-2 p-6"><CardTitle>No input fields found</CardTitle><p className="text-sm text-muted-foreground">Add a field in the document editor using Insert field. Input fields will appear here automatically.</p><Button asChild type="outlined" className="mt-2"><Link href={`/templates/${encodeURIComponent(slug)}/edit`}><Plus className="mr-2 h-4 w-4" />Open document editor</Link></Button></CardContent></Card> : fields.map((field, index) => <Card key={field.name}><CardHeader className="pb-3"><CardTitle className="text-base">{field.label}</CardTitle><CardDescription><code>{`{{{ ${field.name} }}}`}</code></CardDescription></CardHeader><CardContent className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label htmlFor={`label-${index}`}>Question label</Label><Input id={`label-${index}`} value={field.label} onChange={(event) => updateField(index, { label: event.target.value })} />{field.language === 'ne-rom' && <RomanizedSuggestion value={field.label} onSelect={(label) => updateField(index, { label })} />}</div>
                <div className="space-y-2"><Label htmlFor={`language-${index}`}>Field language</Label><Select value={field.language} onValueChange={(value: FieldLanguage) => updateField(index, { language: value })}><SelectTrigger id={`language-${index}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="en">English</SelectItem><SelectItem value="ne">Nepali (नेपाली)</SelectItem><SelectItem value="ne-rom">Nepali Romanized</SelectItem></SelectContent></Select><p className="text-xs text-muted-foreground">Enter the question label, placeholder, and dropdown choices in this language.</p></div>
                <div className="space-y-2"><Label htmlFor={`type-${index}`}>Answer type</Label><Select value={field.type} onValueChange={(value: FieldType) => updateField(index, { type: value })}><SelectTrigger id={`type-${index}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="text">Short text</SelectItem><SelectItem value="multiline">Long text</SelectItem><SelectItem value="date">Date</SelectItem><SelectItem value="select">Dropdown</SelectItem></SelectContent></Select></div>
                <div className="space-y-2"><Label htmlFor={`placeholder-${index}`}>Placeholder or help text</Label><Input id={`placeholder-${index}`} value={field.placeholder || ''} onChange={(event) => updateField(index, { placeholder: event.target.value })} placeholder="Optional guidance" /></div>
                <div className="flex items-center gap-2 self-end pb-2"><input id={`required-${index}`} type="checkbox" checked={field.required} onChange={(event) => updateField(index, { required: event.target.checked })} className="h-4 w-4 rounded border-input accent-primary" /><Label htmlFor={`required-${index}`}>Answer is required</Label></div>
                {field.type === 'select' && <div className="space-y-2 sm:col-span-2"><Label htmlFor={`options-${index}`}>Dropdown options</Label><Textarea id={`options-${index}`} value={(field.options || []).join('\n')} onChange={(event) => updateField(index, { options: event.target.value.split('\n').map((option) => option.trim()).filter(Boolean) })} placeholder={'One option per line\nIndividual\nBusiness'} rows={4} />{field.language === 'ne-rom' && <RomanizedSuggestion value={(field.options || []).join('\n')} onSelect={(options) => updateField(index, { options: options.split('\n') })} />}<p className="text-xs text-muted-foreground">Enter one option per line. Save fields after editing to publish them in the form.</p></div>}
            </CardContent></Card>)}
            {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
        </form>
    </main>;
}

// Offers a clickable Devanagari conversion while preserving the Romanized text.
function RomanizedSuggestion({ value, onSelect }: { value: string; onSelect: (suggestion: string) => void }) {
    const suggestion = romanizedNepaliSuggestion(value);
    if (!value.trim() || !suggestion || suggestion === value) return null;
    return <button type="button" className="block text-left text-xs text-muted-foreground hover:text-foreground" onClick={() => onSelect(suggestion)}>Nepali suggestion: <span className="font-medium">{suggestion}</span> · Use suggestion</button>;
}

// Shows the form designer's loading structure while template data is fetched.
function TemplateFormDesignerSkeleton() {
    return <main className="mx-auto max-w-4xl space-y-6 p-4 md:p-8"><Skeleton className="h-28 w-full" /><Skeleton className="h-56 w-full" /><Skeleton className="h-56 w-full" /></main>;
}
