'use server';

import { generateLegalDocument, GenerateLegalDocumentInput } from '@/ai/flows/generate-legal-document';
import { fileToDataUrl } from '@/lib/utils';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export type GenerateDocumentState = {
  result?: { pdfDataUri: string };
  error?: string;
  fields?: Record<string, string>;
  message?: string;
};

async function createPdf(text: string): Promise<string> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage();
  const { width, height } = page.getSize();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontSize = 12;

  page.drawText(text, {
    x: 50,
    y: height - 4 * fontSize,
    font,
    size: fontSize,
    color: rgb(0, 0, 0),
    maxWidth: width - 100,
    lineHeight: 15,
  });

  const pdfBytes = await pdfDoc.save();
  const pdfBase64 = Buffer.from(pdfBytes).toString('base64');
  return `data:application/pdf;base64,${pdfBase64}`;
}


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
    const pdfDataUri = await createPdf(result.legalDocumentDraft);


    return { result: { pdfDataUri }, message: 'Document generated successfully.' };
  } catch (e: any) {
    return {
      error: 'Failed to generate document.',
      message: e.message || 'An unknown error occurred.',
      fields,
    };
  }
}
