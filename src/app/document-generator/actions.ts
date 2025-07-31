'use server';

import { generateLegalDocument, GenerateLegalDocumentInput } from '@/ai/flows/generate-legal-document';
import { fileToDataUrl } from '@/lib/utils';
import { PDFDocument, rgb, StandardFonts, Color } from 'pdf-lib';

export type GenerateDocumentState = {
  result?: { pdfDataUri: string };
  error?: string;
  fields?: Record<string, string>;
  message?: string;
};

type StylingOptions = {
  font: keyof typeof StandardFonts;
  fontSize: number;
  color: Color;
};

function hexToRgb(hex: string): Color {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          red: parseInt(result[1], 16) / 255,
          green: parseInt(result[2], 16) / 255,
          blue: parseInt(result[3], 16) / 255,
        }
      : { red: 0, green: 0, blue: 0 }; // Default to black
}


async function createPdf(text: string, options: StylingOptions): Promise<string> {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage();
  const { width, height } = page.getSize();
  
  const font = await pdfDoc.embedFont(options.font || StandardFonts.Helvetica);
  const fontSize = options.fontSize || 12;

  page.drawText(text, {
    x: 50,
    y: height - 4 * fontSize,
    font,
    size: fontSize,
    color: options.color || rgb(0, 0, 0),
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

  // Styling options
  const font = formData.get('fontFamily') as keyof typeof StandardFonts || 'Helvetica';
  const fontSize = Number(formData.get('fontSize')) || 12;
  const fontColor = formData.get('fontColor')?.toString() || '#000000';

  const fields: Record<string, string> = {
    documentType: documentType?.toString() ?? '',
    jurisdiction: jurisdiction?.toString() ?? '',
    additionalInstructions: additionalInstructions?.toString() ?? '',
    fontFamily: font,
    fontSize: fontSize.toString(),
    fontColor: fontColor,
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

    const stylingOptions: StylingOptions = {
        font,
        fontSize,
        color: hexToRgb(fontColor),
    };

    const pdfDataUri = await createPdf(result.legalDocumentDraft, stylingOptions);


    return { result: { pdfDataUri }, message: 'Document generated successfully.' };
  } catch (e: any) {
    return {
      error: 'Failed to generate document.',
      message: e.message || 'An unknown error occurred.',
      fields,
    };
  }
}
