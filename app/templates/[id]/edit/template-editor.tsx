'use client';

import * as React from 'react';
import Link from 'next/link';
import { Building2, Check, CloudAlert, LoaderCircle } from 'lucide-react';
import { Button } from '@neup/components/ui/button';
import { Skeleton } from '@neup/components/ui/skeleton';
import { DocumentRichEditor } from './document-rich-editor';

type TemplateField = { name: string; label: string; type: 'text' | 'date' | 'multiline' | 'select'; placeholder?: string; required: boolean; options?: string[] };
type PageSetup = { size: string; orientation: 'portrait' | 'landscape'; margins?: { top: number; right: number; bottom: number; left: number }; header?: string; footer?: string };
type TemplateRecord = { title: string; description: string; body: string; fields: unknown; pageSetup: PageSetup };
type SaveState = 'saved' | 'saving' | 'error';

// Returns the API prefix configured by Next.js for this app deployment.
function getAppBasePath() {
    return process.env.NEXT_PUBLIC_APP_BASEPATH ?? '/legis';
}

// Derives user-editable fields from input namespace tokens only.
function extractTemplateFields(body: string, savedFields: unknown): TemplateField[] {
    const existingFields = Array.isArray(savedFields) ? savedFields.filter((field): field is TemplateField => Boolean(field && typeof field === 'object' && 'name' in field && typeof field.name === 'string')) : [];
    const fieldsByName = new Map(existingFields.map((field) => [field.name, field]));
    const names = Array.from(body.matchAll(/\{\{\{\s*(input\.[a-zA-Z][a-zA-Z0-9_.-]*)\s*\}\}\}/g), (match) => match[1]);
    return Array.from(new Set(names)).map((name) => ({
        ...fieldsByName.get(name),
        name,
        label: fieldsByName.get(name)?.label || name.slice('input.'.length).replace(/[._-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
        type: fieldsByName.get(name)?.type || 'text',
        required: fieldsByName.get(name)?.required !== false,
    }));
}

// Builds a guided editor for the saved document template.
export default function TemplateEditor({ slug }: { slug: string }) {
    const [template, setTemplate] = React.useState<TemplateRecord | null>(null);
    const [title, setTitle] = React.useState('');
    const [body, setBody] = React.useState('');
    const [pageSetup, setPageSetup] = React.useState<PageSetup>({ size: 'A4', orientation: 'portrait' });
    const [error, setError] = React.useState('');
    const [saveState, setSaveState] = React.useState<SaveState>('saved');
    const [saveError, setSaveError] = React.useState('');
    const [loaded, setLoaded] = React.useState(false);
    const latestValues = React.useRef({ title: '', body: '', pageSetup: { size: 'A4', orientation: 'portrait' as 'portrait' | 'landscape' } });
    const savedValues = React.useRef({ title: '', body: '', pageSetup: { size: 'A4', orientation: 'portrait' as 'portrait' | 'landscape' } });
    const latestFields = React.useRef<unknown>([]);

    const fields = React.useMemo(() => extractTemplateFields(body, template?.fields), [body, template?.fields]);

    React.useEffect(() => {
        let cancelled = false;
        async function loadTemplate() {
            try {
                const response = await fetch(`${getAppBasePath()}/api/templates/${encodeURIComponent(slug)}`);
                const payload = await response.json();
                if (!response.ok || !payload.success) throw new Error(payload.message ?? 'Could not load this template.');
                if (cancelled) return;
                const record = payload.data as TemplateRecord;
                const loadedTitle = record.title ?? '';
                const loadedBody = record.body ?? '';
                setTemplate(record);
                latestFields.current = record.fields;
                setTitle(loadedTitle);
                setBody(loadedBody);
                const loadedPageSetup = record.pageSetup ?? { size: 'A4', orientation: 'portrait' as const };
                setPageSetup(loadedPageSetup);
                latestValues.current = { title: loadedTitle, body: loadedBody, pageSetup: loadedPageSetup };
                savedValues.current = { ...latestValues.current };
                setLoaded(true);
            } catch (loadError) {
                if (!cancelled) setError(loadError instanceof Error ? loadError.message : 'Could not load this template.');
            }
        }
        void loadTemplate();
        return () => { cancelled = true; };
    }, [slug]);

    // Saves the newest editor values and repeats if edits arrived during a request.
    const saveLatestTemplate = React.useCallback(async () => {
        if (!loaded) return;
        const snapshot = latestValues.current;
        if (JSON.stringify(snapshot) === JSON.stringify(savedValues.current)) return;
        setSaveState('saving');
        setSaveError('');
        try {
            const response = await fetch(`${getAppBasePath()}/api/templates/${encodeURIComponent(slug)}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: snapshot.title, body: snapshot.body, pageSetup: snapshot.pageSetup, fields: extractTemplateFields(snapshot.body, latestFields.current) }),
            });
            const payload = await response.json();
            if (!response.ok || !payload.success) throw new Error(payload.message ?? 'Could not save changes.');
            savedValues.current = snapshot;
            latestFields.current = (payload.data as TemplateRecord).fields;
            setSaveState('saved');
        } catch (saveError) {
            setSaveError(saveError instanceof Error ? saveError.message : 'Could not save changes.');
            setSaveState('error');
        } finally {
            if (JSON.stringify(latestValues.current) !== JSON.stringify(savedValues.current)) {
                window.setTimeout(() => void saveLatestTemplate(), 0);
            }
        }
    }, [loaded, slug]);

    // Debounces persistence so rapid typing produces a single API request.
    React.useEffect(() => {
        if (!loaded) return;
        latestValues.current = { title, body, pageSetup };
        if (JSON.stringify(latestValues.current) === JSON.stringify(savedValues.current)) return;
        const timeout = window.setTimeout(() => void saveLatestTemplate(), 700);
        return () => window.clearTimeout(timeout);
    }, [body, loaded, saveLatestTemplate, title, pageSetup]);

    if (!template && !error) return <TemplateEditorSkeleton />;

    if (!template) return <div className="mx-auto max-w-2xl space-y-4 p-6"><h1 className="text-2xl font-semibold">Template could not be opened</h1><p role="alert" className="text-muted-foreground">{error}</p><Button asChild type="outlined"><Link href="/templates">Back to templates</Link></Button></div>;

    return (
        <div className="flex h-[calc(100dvh-0px)] min-h-[700px] flex-col overflow-hidden bg-[#f5f5f2] text-[#17170f] dark:bg-background dark:text-foreground">
            <header className="z-20 flex min-h-[68px] items-center gap-4 border-b bg-background px-4 md:px-7">
                    <Link href="/templates" className="flex shrink-0 items-center gap-3" aria-label="Back to templates"><span className="flex h-9 w-9 items-center justify-center text-[#41420b]"><Building2 className="h-7 w-7" /></span><span className="hidden text-xl font-bold tracking-tight sm:inline">NeupLegis</span></Link>
                    <span className="hidden h-8 w-px bg-border md:block" />
                    <div className="flex min-w-0 flex-1 items-center gap-3 text-sm"><Link href="/templates" className="text-muted-foreground hover:text-foreground">Templates</Link><span className="text-muted-foreground">/</span><input aria-label="Template title" value={title} onChange={(event) => setTitle(event.target.value)} className="min-w-0 max-w-[500px] flex-1 truncate bg-transparent font-semibold outline-none" /><span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex" aria-live="polite">{saveState === 'saving' ? <><LoaderCircle className="h-3.5 w-3.5 animate-spin" />Saving…</> : saveState === 'error' ? <><CloudAlert className="h-3.5 w-3.5 text-destructive" />Save failed</> : <><Check className="h-3.5 w-3.5 text-emerald-600" />Saved</>}</span></div>
                    <Button asChild type="outlined" variant="primary" size="sm"><Link href={`/templates/${encodeURIComponent(slug)}/preview`}>Preview sample</Link></Button>
            </header>
            <div className="flex min-h-0 flex-1">
                <DocumentRichEditor value={body} onChange={setBody} pageSetup={pageSetup} onPageSetupChange={setPageSetup} />
            </div>
            {(error || saveError) && <p role="alert" className="border-t bg-background p-2 text-center text-sm text-destructive">{error || saveError}{saveState === 'error' && <button type="button" className="ml-2 underline" onClick={() => void saveLatestTemplate()}>Retry</button>}</p>}
        </div>
    );
}

// Shows the editor's loading structure before template data arrives.
function TemplateEditorSkeleton() {
    return <div className="flex h-screen flex-col bg-muted/30"><div className="border-b bg-background px-4 py-4 md:px-6"><Skeleton className="h-10 w-full" /></div><div className="flex min-h-0 flex-1"><Skeleton className="m-6 flex-1 rounded-xl" /></div></div>;
}
