import TemplateEditor from './template-editor';
import Link from 'next/link';
import { Button } from '@neup/components/ui/button';

// Loads the slug route segment and renders the client-side document editor.
export default async function EditTemplatePage({ params }: { params: Promise<{ id: string }> }) {
    const { id: slug } = await params;
    return <div className="flex min-h-dvh flex-col"><div className="flex justify-end border-b bg-background px-4 py-2"><Button asChild type="outlined" size="sm"><Link href={`/templates/${encodeURIComponent(slug)}/edit/form`}>Configure form fields</Link></Button></div><div className="min-h-0 flex-1"><TemplateEditor slug={slug} /></div></div>;
}
