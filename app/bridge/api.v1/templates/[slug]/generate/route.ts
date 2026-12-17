import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';
import { getAppBasePath } from '@/lib/app-base-path';
import { getAuthTokenFromRequest, resolveProfileAccount } from '@/lib/profile-accounts';
import { getTemplateProfileValues, getUniversalTemplateValues } from '@/lib/template-profile-values';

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
    .filter((name) => name.startsWith('input.') && requiredByName.get(name) !== false);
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
    const profile = await resolveProfileAccount(typeof body.profile === 'string' ? body.profile : null, getAuthTokenFromRequest(request));
    if (!profile.success) return NextResponse.json({ success: false, error: { code: profile.code, description: profile.description } }, { status: profile.status });
    const formData = body.formData && typeof body.formData === 'object' && !Array.isArray(body.formData) ? body.formData as Record<string, unknown> : {};
    const accountProfile = await prisma.account.findUnique({ where: { id: profile.accountId }, select: { profile: true } });
    const profileValues = getTemplateProfileValues(accountProfile?.profile);
    const submittedValues = Object.fromEntries(Object.entries(formData).filter((entry): entry is [string, string] => entry[0].startsWith('input.') && typeof entry[1] === 'string'));
    // Only input answers are accepted from the client; system namespaces stay server-controlled.
    const now = new Date();
    const documentValues = { ...getUniversalTemplateValues(template.body, now), ...profileValues, ...submittedValues };
    const requiredNames = getRequiredQuestionNames(template.body, template.fields);
    const missing = requiredNames.find((name) => !documentValues[name]?.trim());
    if (missing) return NextResponse.json({ success: false, error: { code: 'required_answers_missing', description: 'Please answer all required input fields.' } }, { status: 400 });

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
        createdBy: profile.accountId,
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
