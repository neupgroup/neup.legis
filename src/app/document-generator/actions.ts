
'use server';

import { generateLegalDocument, GenerateLegalDocumentInput } from '@/ai/flows/generate-legal-document';
import { fileToDataUrl } from '@/lib/utils';
import { doc, getDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { redirect } from 'next/navigation';
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export type GenerateDocumentState = {
  result?: { documentId: string };
  error?: string;
  fields?: Record<string, string>;
  message?: string;
};


export async function handleGenerateDocument(
  templateId: string,
  prevState: GenerateDocumentState,
  formData: FormData
): Promise<GenerateDocumentState> {
  
  const jurisdiction = formData.get('jurisdiction');
  const additionalInstructions = formData.get('additionalInstructions');
  const caseDocument = formData.get('caseDocument');

  const fields: Record<string, string> = {
    jurisdiction: jurisdiction?.toString() ?? '',
    additionalInstructions: additionalInstructions?.toString() ?? '',
  };
  
  let templateData: { title: string, format: string };
  try {
      const docRef = doc(db, "templates", templateId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
          const data = docSnap.data();
          templateData = { title: data.title, format: data.format };
      } else {
          return { error: 'Invalid form data.', message: 'Selected template not found.' };
      }
  } catch (e) {
      return { error: 'Database error.', message: 'Could not retrieve template details.' };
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

  let generatedHtml = '';
  try {
    const caseDocumentDataUri = await fileToDataUrl(caseDocument);

    const input: GenerateLegalDocumentInput = {
      documentType: templateData.title,
      jurisdiction: jurisdiction.toString(),
      additionalInstructions: additionalInstructions?.toString(),
      caseDocumentDataUri,
    };

    const result = await generateLegalDocument(input);
    generatedHtml = result.legalDocumentDraft;
    
  } catch (e: any) {
    return {
      error: 'Failed to generate document.',
      message: e.message || 'An unknown error occurred.',
      fields,
    };
  }

  try {
    // Save to Firestore
    const newDocRef = await addDoc(collection(db, "documents"), {
      templateId,
      title: `${templateData.title} - ${new Date().toISOString()}`,
      htmlContent: generatedHtml,
      status: 'draft',
      createdAt: serverTimestamp(),
      formData: fields,
    });
    
    // Redirect to the new document page
    redirect(`/document-generator/document/${newDocRef.id}?success=true`);

  } catch(e: any) {
     return {
      error: 'Failed to save document.',
      message: e.message || 'Could not save the generated document to the database.',
      fields,
    };
  }
}

export async function downloadPdf(htmlContent: string) {
    try {
        const pdfDoc = await PDFDocument.create();
        const page = pdfDoc.addPage();

        // This is a simplified conversion. `pdf-lib` does not directly support HTML.
        // We will just write the raw text content. A real app would need a more robust converter.
        const { width, height } = page.getSize();
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        
        // Basic stripping of HTML tags for PDF content
        const textContent = htmlContent.replace(/<[^>]*>/g, '\\n');
        
        page.drawText(textContent, {
            x: 50,
            y: height - 4 * 50,
            font,
            size: 12,
            color: rgb(0, 0, 0),
            maxWidth: width - 100,
            lineHeight: 24,
        });

        const pdfBytes = await pdfDoc.save();
        return Buffer.from(pdfBytes).toString('base64');
    } catch (e: any) {
        console.error("PDF generation failed:", e);
        throw new Error("Failed to generate PDF.");
    }
}
