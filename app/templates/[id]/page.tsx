import TemplateDocumentForm from './template-document-form';

// Loads the route segment before rendering the client-side generation form.
export default async function TemplateDetailsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id: slug } = await params;
    return <TemplateDocumentForm slug={slug} />;
}
