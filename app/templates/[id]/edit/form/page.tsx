import TemplateFormDesigner from './template-form-designer';

// Loads the composite template slug for the form field designer.
export default async function TemplateFormPage({ params }: { params: Promise<{ id: string }> }) {
    const { id: slug } = await params;
    return <TemplateFormDesigner slug={slug} />;
}
