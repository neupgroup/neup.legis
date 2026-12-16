'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@neup/components/ui/card';
import { Input } from '@neup/components/ui/input';
import { Label } from '@neup/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@neup/components/ui/select';
import { ArrowLeft, LoaderCircle, Plus } from 'lucide-react';

// Renders the interactive fields for creating a legal template.
export default function CreateTemplateForm() {
    const router = useRouter();
    const [title, setTitle] = React.useState('');
    const [description, setDescription] = React.useState('');
    const [pageSize, setPageSize] = React.useState('A4');
    const [orientation, setOrientation] = React.useState('portrait');
    const [error, setError] = React.useState('');
    const [isSubmitting, setIsSubmitting] = React.useState(false);

    // Creates a template record and opens its editor.
    async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsSubmitting(true);
        setError('');

        try {
            const appBasePath = process.env.NEXT_PUBLIC_APP_BASEPATH ?? '/legis';
            const response = await fetch(`${appBasePath}/api/templates`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ title, description, pageSetup: { size: pageSize, orientation } }),
            });
            const payload = await response.json();
            if (!response.ok || !payload.success) {
                throw new Error(payload.message ?? 'Could not create the template.');
            }

            router.push(`/templates/${payload.data.slug}/edit`);
        } catch (createError) {
            setError(createError instanceof Error ? createError.message : 'Could not create the template.');
            setIsSubmitting(false);
        }
    }

    return (
        <div className="space-y-6 p-4 md:p-6">
            <div className="flex items-center gap-4">
                <Button type="ghost" variant="tertiary" size="icon" asChild>
                    <Link href="/templates">
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                </Button>
                <div className="flex-1">
                    <h1 className="font-headline text-2xl font-bold">Create New Template</h1>
                </div>
            </div>

            <form onSubmit={handleCreate}>
            <Card>
                <CardHeader>
                    <CardTitle>New Template Details</CardTitle>
                    <CardDescription>Start with a name and description. You can design the document in the next step.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="title">Template Title</Label>
                        <Input id="title" required maxLength={160} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Non-Disclosure Agreement" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Input id="description" required maxLength={1000} value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What is this document template for?" />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="space-y-2"><Label>Page size</Label><Select value={pageSize} onValueChange={setPageSize}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="A4">A4</SelectItem><SelectItem value="Letter">Letter</SelectItem><SelectItem value="Legal">Legal</SelectItem><SelectItem value="A3">A3</SelectItem></SelectContent></Select></div>
                        <div className="space-y-2"><Label>Orientation</Label><Select value={orientation} onValueChange={setOrientation}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="portrait">Portrait</SelectItem><SelectItem value="landscape">Landscape</SelectItem></SelectContent></Select></div>
                    </div>
                    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
                    <div className="flex justify-end">
                        <Button htmlType="submit" disabled={isSubmitting || !title.trim() || !description.trim()}>
                            {isSubmitting ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
                            {isSubmitting ? 'Creating…' : 'Create template'}
                        </Button>
                    </div>
                </CardContent>
            </Card>
            </form>
        </div>
    );
}
