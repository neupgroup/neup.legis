import { NextResponse } from 'next/server';
import { prisma } from '@neup/core/database/prisma';

type RouteContext = { params: Promise<{ slug: string }> };
type TemplateQuestion = { name: string; label: string; type: string; language: 'en' | 'ne' | 'ne-rom'; placeholder?: string; required: boolean; options?: string[] };

// Find a template by its public slug--uuid segment and verify both parts.
async function findTemplate(routeSlug: string) {
  const separatorIndex = routeSlug.lastIndexOf('--');
  if (separatorIndex < 0) return null;
  return prisma.template.findFirst({
    where: { slug: routeSlug.slice(0, separatorIndex), id: routeSlug.slice(separatorIndex + 2) },
  });
}

// Convert the template token list and configured field metadata into form questions.
function getTemplateQuestions(body: string, configuredFields: unknown): TemplateQuestion[] {
  const configured = Array.isArray(configuredFields) ? configuredFields : [];
  const configByName = new Map<string, Record<string, unknown>>(
    configured.filter((field): field is Record<string, unknown> => Boolean(field && typeof field === 'object' && 'name' in field && typeof field.name === 'string'))
      .map((field) => [field.name as string, field] as const),
  );
  const names = Array.from(body.matchAll(/\{\{\{\s*([a-zA-Z][a-zA-Z0-9_.-]*)\s*\}\}\}/g), (match) => match[1]);
  return Array.from(new Set(names)).filter((name) => name.startsWith('input.')).map((name) => {
    const config = configByName.get(name);
    return {
      name,
      label: typeof config?.label === 'string' ? config.label : name.slice('input.'.length).replace(/[._-]+/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()),
      type: typeof config?.type === 'string' ? config.type : 'text',
      language: config?.language === 'ne' || config?.language === 'ne-rom' ? config.language : 'en',
      ...(typeof config?.placeholder === 'string' ? { placeholder: config.placeholder } : {}),
      required: config?.required !== false,
      ...(Array.isArray(config?.options) ? { options: config.options.filter((option): option is string => typeof option === 'string') } : {}),
    };
  });
}

// Return the questions the native app should ask before generating this template.
export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { slug: routeSlug } = await params;
    const template = await findTemplate(routeSlug);
    if (!template) return NextResponse.json({ success: false, error: { code: 'template_not_found', description: 'Template not found.' } }, { status: 404 });
    return NextResponse.json({
      success: true,
      result: {
        slug: `${template.slug}--${template.id}`,
        title: template.title,
        description: template.description,
        pageSetup: template.pageSetup,
        questions: getTemplateQuestions(template.body, template.fields),
      },
    });
  } catch (error) {
    console.error('Error loading template questions:', error);
    return NextResponse.json({ success: false, error: { code: 'template_questions_unavailable', description: 'Could not load the template questions.' } }, { status: 500 });
  }
}
