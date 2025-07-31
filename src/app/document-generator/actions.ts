'use server';

import { generateLegalDocument, GenerateLegalDocumentInput } from '@/ai/flows/generate-legal-document';
import { fileToDataUrl } from '@/lib/utils';

export type GenerateDocumentState = {
  result?: { htmlContent: string };
  error?: string;
  fields?: Record<string, string>;
  message?: string;
};


export async function handleGenerateDocument(
  prevState: GenerateDocumentState,
  formData: FormData
): Promise<GenerateDocumentState> {
  
  const documentType = formData.get('documentType');
  const jurisdiction = formData.get('jurisdiction');
  const additionalInstructions = formData.get('additionalInstructions');
  const caseDocument = formData.get('caseDocument');

  const fields: Record<string, string> = {
    documentType: documentType?.toString() ?? '',
    jurisdiction: jurisdiction?.toString() ?? '',
    additionalInstructions: additionalInstructions?.toString() ?? '',
  };

  if (!documentType) {
    return {
      error: 'Invalid form data.',
      fields,
      message: 'Document type is required.',
    };
  }

  if (!jurisdiction) {
    return {
      error: 'Invalid form data.',
      fields,
      message: 'Jurisdiction is required.',
    };
  }
  
  if (!caseDocument || !(caseDocument instanceof File) || caseDocument.size === 0) {
     return {
      error: 'Invalid form data.',
      fields,
      message: 'A case document is required.',
    };
  }


  try {
    const caseDocumentDataUri = await fileToDataUrl(caseDocument);

    const input: GenerateLegalDocumentInput = {
      documentType: documentType.toString(),
      jurisdiction: jurisdiction.toString(),
      additionalInstructions: additionalInstructions?.toString(),
      caseDocumentDataUri,
    };

    const result = await generateLegalDocument(input);

    return { result: { htmlContent: result.legalDocumentDraft }, message: 'Document generated successfully.' };
  } catch (e: any) {
    return {
      error: 'Failed to generate document.',
      message: e.message || 'An unknown error occurred.',
      fields,
    };
  }
}
