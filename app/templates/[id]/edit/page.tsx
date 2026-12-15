import TemplateEditor from './template-editor';

// Loads the slug route segment and renders the client-side document editor.
export default async function EditTemplatePage({ params }: { params: Promise<{ id: string }> }) {
    const { id: slug } = await params;
    return <TemplateEditor slug={slug} />;
}
