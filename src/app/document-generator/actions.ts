'use server';

import { generateLegalDocument, GenerateLegalDocumentInput, GenerateLegalDocumentOutput } from '@/ai/flows/generate-legal-document';
import { fileToDataUrl } from '@/lib/utils';
import { z } from 'zod';

const generateDocumentSchema = z.object({
  documentType: z.string().min(1, 'Document type is required.'),
  jurisdiction: z.string().min(1, 'Jurisdiction is required.'),
  additionalInstructions: z.string().optional(),
  caseDocument: z.any(),
});

export type GenerateDocumentState = {
  result?: GenerateLegalDocumentOutput;
  error?: string;
  fields?: Record<string, string>;
  message?: string;
};

export async function handleGenerateDocument(
  prevState: GenerateDocumentState,
  formData: FormData
): Promise<GenerateDocumentState> {
  const validatedFields = generateDocumentSchema.safeParse({
    documentType: formData.get('documentType'),
    jurisdiction: formData.get('jurisdiction'),
    additionalInstructions: formData.get('additionalInstructions'),
    caseDocument: formData.get('caseDocument'),
  });

  if (!validatedFields.success) {
    const fields: Record<string, string> = {
        documentType: formData.get('documentType')?.toString() ?? '',
        jurisdiction: formData.get('jurisdiction')?.toString() ?? '',
        additionalInstructions: formData.get('additionalInstructions')?.toString() ?? '',
    };
    return {
      error: 'Invalid form data.',
      fields,
      message: validatedFields.error.flatten().fieldErrors.documentType?.[0] 
        || validatedFields.error.flatten().fieldErrors.jurisdiction?.[0]
        || 'Please check the fields and try again.',
    };
  }
  
  const { caseDocument, ...rest } = validatedFields.data;

  if (!caseDocument || caseDocument.size === 0) {
     return {
      error: 'Invalid form data.',
      fields: {
        documentType: formData.get('documentType')?.toString() ?? '',
        jurisdiction: formData.get('jurisdiction')?.toString() ?? '',
        additionalInstructions: formData.get('additionalInstructions')?.toString() ?? '',
      },
      message: 'A case document is required.',
    };
  }


  try {
    const caseDocumentDataUri = await fileToDataUrl(caseDocument);

    const input: GenerateLegalDocumentInput = {
      ...rest,
      caseDocumentDataUri,
    };

    const result = await generateLegalDocument(input);

    return { result, message: 'Document generated successfully.' };
  } catch (e: any) {
    return {
      error: 'Failed to generate document.',
      message: e.message || 'An unknown error occurred.',
      fields: validatedFields.data as any,
    };
  }
}
