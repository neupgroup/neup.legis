import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';
import { getAppBasePath } from '@/lib/app-base-path';

type RouteContext = { params: Promise<{ slug: string }> };

// Resolve a template by its public slug--uuid value.
async function findTemplate(routeSlug: string) {
  const separatorIndex = routeSlug.lastIndexOf('--');
  if (separatorIndex < 0) return null;
  return prisma.template.findFirst({
    where: { slug: routeSlug.slice(0, separatorIndex), id: routeSlug.slice(separatorIndex + 2) },
  });
}

// Extract required question names from the template while excluding automatic values.
function getRequiredQuestionNames(body: string, configuredFields: unknown) {
  const configured = Array.isArray(configuredFields) ? configuredFields : [];
  const requiredByName = new Map<string, boolean>(configured.filter((field): field is { name: string; required?: boolean } => Boolean(field && typeof field === 'object' && 'name' in field && typeof field.name === 'string')).map((field) => [field.name, field.required !== false] as const));
  return Array.from(new Set(Array.from(body.matchAll(/\{\{\{\s*([a-zA-Z][a-zA-Z0-9_.-]*)\s*\}\}\}/g), (match) => match[1])))
    .filter((name) => !name.startsWith('universal.') && requiredByName.get(name) !== false);
}

// Replace template tokens with provided values and generated universal date/time values.
function fillTemplate(body: string, values: Record<string, string>) {
  return body.replace(/\{\{\{\s*([a-zA-Z][a-zA-Z0-9_.-]*)\s*\}\}\}/g, (_token, name: string) => values[name] ?? '');
}

// Generate a document from native form answers and store it in the document library.
export async function POST(request: NextRequest, { params }: RouteContext) {
  try {
    const { slug: routeSlug } = await params;
    const template = await findTemplate(routeSlug);
    if (!template) return NextResponse.json({ success: false, error: { code: 'template_not_found', description: 'Template not found.' } }, { status: 404 });
    const body = await request.json();
    const formData = body.formData && typeof body.formData === 'object' && !Array.isArray(body.formData) ? body.formData as Record<string, unknown> : {};
    const requiredNames = getRequiredQuestionNames(template.body, template.fields);
    const missing = requiredNames.find((name) => typeof formData[name] !== 'string' || !(formData[name] as string).trim());
    if (missing) return NextResponse.json({ success: false, error: { code: 'required_answers_missing', description: 'Please answer all required questions.' } }, { status: 400 });

    const now = new Date();
    const documentValues: Record<string, string> = Object.fromEntries(Object.entries(formData).filter((entry): entry is [string, string] => typeof entry[1] === 'string'));
    documentValues['universal.data'] = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
    documentValues['universal.time'] = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' }).format(now);
    documentValues['universal.dateday'] = new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(now);

    const title = typeof body.title === 'string' && body.title.trim() ? body.title.trim() : template.title;
    const id = crypto.randomUUID();
    const nameSlug = title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'document';
    const documentSlug = `${nameSlug}--${id}`;
    await prisma.document.create({
      data: {
        id,
        name: title.slice(0, 256),
        url: `${getAppBasePath()}/bridge/api.v1/preview/${documentSlug}`.slice(0, 256),
        creationMethod: 'generated',
        createdBy: 'system',
        status: 'active',
        details: {
          generationData: {
            templateId: template.id,
            templateData: documentValues,
            htmlContent: fillTemplate(template.body, documentValues),
            pageSetup: template.pageSetup,
          },
        },
      },
    });
    return NextResponse.json({ success: true, result: { slug: documentSlug } }, { status: 201 });
  } catch (error) {
    console.error('Error generating a document from template:', error);
    return NextResponse.json({ success: false, error: { code: 'document_generation_failed', description: 'Could not generate the document.' } }, { status: 500 });
  }
}
