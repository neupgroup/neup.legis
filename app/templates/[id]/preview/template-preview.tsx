'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, LoaderCircle } from 'lucide-react';
import { Button } from '@neup/components/ui/button';
import { Skeleton } from '@neup/components/ui/skeleton';

type PageSetup = { size: string; orientation: 'portrait' | 'landscape'; width?: number; height?: number; margins?: { top: number; right: number; bottom: number; left: number }; header?: string; footer?: string };
type TemplateRecord = { title: string; body: string; pageSetup: PageSetup };

// Returns the deployment base path used by template and PDF APIs.
function getAppBasePath() { return (process.env.NEXT_PUBLIC_APP_BASEPATH ?? '/legis').replace(/\/$/, ''); }

// Replaces document tokens with representative sample values.
function fillWithSampleData(body: string) {
    let counter = 0;
    const today = new Date();
    const formatDate = (date: Date) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
    return body.replace(/\{\{\{\s*([a-zA-Z][a-zA-Z0-9_.-]*)\s*\}\}\}/g, (_token, name: string) => {
        const label = name.split('.').pop()?.replace(/[_-]+/g, ' ') ?? 'Sample value';
        if (name.startsWith('universal.')) {
            if (name === 'universal.date') return formatDate(today);
            if (name === 'universal.date.day') return new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(today);
            if (name === 'universal.date.month') return new Intl.DateTimeFormat(undefined, { month: 'long' }).format(today);
            if (name === 'universal.date.year') return new Intl.DateTimeFormat('en', { year: 'numeric' }).format(today);
            const offset = name.match(/^universal\.date\.(?:plus|minus)\.?([0-9]+)(?:\.days?)?$/);
            if (offset) {
                const shifted = new Date(today);
                shifted.setDate(shifted.getDate() + Number(offset[1]) * (name.includes('.minus') ? -1 : 1));
                return formatDate(shifted);
            }
            return 'Sample date';
        }
        if (name.startsWith('profile.')) return `${label.replace(/[._-]+/g, ' ')} Example`;
        if (!name.startsWith('input.')) return '';
        counter += 1;
        return `${label.replace(/\b\w/g, (letter) => letter.toUpperCase())} Example ${counter}`;
    });
}

// Loads a template and generates a sample-filled PDF for the viewer.
export default function TemplatePreview({ slug }: { slug: string }) {
    const [template, setTemplate] = React.useState<TemplateRecord | null>(null);
    const [pdfUrl, setPdfUrl] = React.useState('');
    const [error, setError] = React.useState('');
    const [loadingPdf, setLoadingPdf] = React.useState(false);

    React.useEffect(() => {
        let cancelled = false;
        let generatedUrl = '';
        async function loadTemplateAndPdf() {
            try {
                const response = await fetch(`${getAppBasePath()}/api/templates/${encodeURIComponent(slug)}`);
                const payload = await response.json();
                if (!response.ok || !payload.success) throw new Error(payload.message ?? 'Could not load this template.');
                const record = payload.data as TemplateRecord;
                if (cancelled) return;
                setTemplate(record);
                setLoadingPdf(true);
                const pdfResponse = await fetch(`${getAppBasePath()}/api/generated-documents/pdf`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ htmlContent: fillWithSampleData(record.body), pageSetup: record.pageSetup }),
                });
                if (!pdfResponse.ok) {
                    const failure = await pdfResponse.json().catch(() => null);
                    throw new Error(failure?.message ?? 'Could not generate the PDF preview.');
                }
                generatedUrl = URL.createObjectURL(await pdfResponse.blob());
                if (!cancelled) setPdfUrl(generatedUrl);
            } catch (previewError) {
                if (!cancelled) setError(previewError instanceof Error ? previewError.message : 'Could not generate the PDF preview.');
            } finally {
                if (!cancelled) setLoadingPdf(false);
            }
        }
        void loadTemplateAndPdf();
        return () => {
            cancelled = true;
            if (generatedUrl) URL.revokeObjectURL(generatedUrl);
        };
    }, [slug]);

    if (!template && !error) return <main className="min-h-screen bg-muted/30 p-6"><Skeleton className="mx-auto h-[900px] max-w-[794px]" /></main>;
    return <main className="flex h-screen flex-col bg-[#f5f5f2] dark:bg-muted/30">
        <header className="z-10 flex shrink-0 items-center gap-3 border-b bg-background px-4 py-3">
            <Button asChild type="outlined" variant="primary" size="sm"><Link href={`/templates/${encodeURIComponent(slug)}/edit`}><ArrowLeft className="mr-2 h-4 w-4" />Editor</Link></Button>
            <h1 className="min-w-0 flex-1 truncate font-semibold">{template?.title ?? 'Template'} <span className="font-normal text-muted-foreground">· Sample PDF</span></h1>
            {pdfUrl && <Button asChild type="outlined" variant="primary" size="sm"><a href={pdfUrl} target="_blank" rel="noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Open PDF</a></Button>}
        </header>
        {error ? <div className="m-auto space-y-4 text-center"><p role="alert" className="text-destructive">{error}</p><Button asChild type="outlined" variant="primary"><Link href={`/templates/${encodeURIComponent(slug)}/edit`}>Back to editor</Link></Button></div>
            : loadingPdf || !pdfUrl ? <div className="m-auto flex items-center gap-3 text-muted-foreground"><LoaderCircle className="h-5 w-5 animate-spin" />Generating sample PDF…</div>
                : <iframe title={`${template?.title ?? 'Template'} sample PDF`} src={pdfUrl} className="min-h-0 w-full flex-1 border-0" />}
    </main>;
}
