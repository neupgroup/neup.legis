
'use server';

import { generateLegalDocument, GenerateLegalDocumentInput } from '@/ai/flows/generate-legal-document';
import { logError } from '@neup/logica/logger/files';
import { prisma } from '@neup/core/database/prisma';
import { getAppBasePath } from '@/lib/app-base-path';
import { getAuthTokenFromCookies, resolveProfileAccount } from '@/lib/profile-accounts';

export type GenerateDocumentState = {
  result?: { documentId: string; documentSlug: string };
  error?: string;
  fields?: Record<string, string>;
  message?: string;
};


export async function handleGenerateDocument(
  templateRouteSlug: string,
  profileId: string | null,
  prevState: GenerateDocumentState,
  formData: FormData
): Promise<GenerateDocumentState> {
  const accountContext = await resolveProfileAccount(profileId, await getAuthTokenFromCookies());
  if (!accountContext.success) return { error: 'Profile access failed.', message: accountContext.description };
  const separatorIndex = templateRouteSlug.lastIndexOf('--');
  const templateId = separatorIndex < 0 ? templateRouteSlug : templateRouteSlug.slice(separatorIndex + 2);
  
  const formEntries = Object.fromEntries(formData.entries());
  
  const { title, jurisdiction, additionalInstructions, ...customFields } = formEntries;
  
  const fields: Record<string, string> = {
    title: title?.toString() ?? '',
    jurisdiction: jurisdiction?.toString() ?? '',
    additionalInstructions: additionalInstructions?.toString() ?? '',
  };

  if (!title) {
     return { error: 'Invalid form data.', message: 'Document title is required.', fields };
  }
  if (!jurisdiction) {
    return { error: 'Invalid form data.', message: 'Jurisdiction is required.', fields };
  }
  
  let templateData: { title: string, format: string, aiRequired: boolean };
  try {
      const template = separatorIndex < 0
        ? await prisma.template.findUnique({ where: { id: templateId }, select: { title: true, body: true } })
        : await prisma.template.findFirst({ where: { id: templateId, slug: templateRouteSlug.slice(0, separatorIndex) }, select: { title: true, body: true } });
      if (template) {
          templateData = { title: template.title, format: template.body, aiRequired: false };
      } else {
          return { error: 'Invalid form data.', message: 'Selected template not found.' };
      }
  } catch (e: any) {
      await logError(e, { source: 'handleGenerateDocument.getTemplate' });
      return { error: 'Database error.', message: 'Could not retrieve template details.' };
  }

  // First pass: Replace form placeholders
  let processedContent = templateData.format;
  for (const [key, value] of Object.entries(customFields)) {
      const placeholder = `{{form.${key}}}`;
      processedContent = processedContent.replace(new RegExp(placeholder, 'g'), value.toString());
  }
   // Also handle built-in fields
  processedContent = processedContent.replace(/{{form.title}}/g, title.toString());
  processedContent = processedContent.replace(/{{form.jurisdiction}}/g, jurisdiction.toString());


  let finalHtmlContent = processedContent;

  // Second pass: AI intervention if required
  if (templateData.aiRequired && processedContent.includes('{{ai.intervene}}')) {
    try {
      
      const input: GenerateLegalDocumentInput = {
        documentType: templateData.title,
        jurisdiction: jurisdiction.toString(),
        additionalInstructions: additionalInstructions?.toString(),
        partiallyCompletedDocument: processedContent
      };

      const result = await generateLegalDocument(input);
      finalHtmlContent = result.completedDocument;

    } catch (e: any) {
      await logError(e, { source: 'handleGenerateDocument.ai' });
      return {
        error: 'Failed to generate AI content.',
        message: e.message || 'An unknown error occurred during AI processing.',
        fields,
      };
    }
  } else {
     // If AI is not required, just remove the placeholder if it exists
     finalHtmlContent = finalHtmlContent.replace(/{{ai.intervene}}/g, '');
  }

  try {
    // Save to database
    const id = crypto.randomUUID();
    const titleSlug = title.toString().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 180) || 'document';
    const documentSlug = `${titleSlug}--${id}`;
    const newDoc = await prisma.document.create({
      data: {
        id,
        name: title.toString().slice(0, 256),
        url: `${getAppBasePath()}/bridge/api.v1/preview/${documentSlug}`.slice(0, 256),
        creationMethod: 'generated',
      createdBy: accountContext.accountId,
        status: 'pending',
        details: {
          generationData: {
            templateId,
            templateData: fields,
            htmlContent: finalHtmlContent,
          },
        },
      },
    });
    
    return {
        result: { documentId: newDoc.id, documentSlug },
        message: "Document generated successfully!"
    }

  } catch(e: any) {
     await logError(e, { source: 'handleGenerateDocument.save' });
     return {
      error: 'Failed to save document.',
      message: e.message || 'Could not save the generated document to the database.',
      fields,
    };
  }
}
