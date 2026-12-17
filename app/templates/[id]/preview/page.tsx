import TemplatePreview from './template-preview';

// Loads the route slug and renders a sample-filled template preview.
export default async function TemplatePreviewPage({ params }: { params: Promise<{ id: string }> }) {
    const { id: slug } = await params;
    return <TemplatePreview slug={slug} />;
}
