
'use server';

import { generateLegalDocument, GenerateLegalDocumentInput } from '@/ai/flows/generate-legal-document';
import { fileToDataUrl } from '@/lib/utils';
import { doc, getDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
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
  
  const formEntries = Object.fromEntries(formData.entries());
  const { title, jurisdiction, additionalInstructions, caseDocument, ...customFields } = formEntries;
  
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
  if (!caseDocument || !(caseDocument instanceof File) || caseDocument.size === 0) {
     return { error: 'Invalid form data.', message: 'A supporting document is required.', fields };
  }

  let templateData: { title: string, format: string, aiRequired: boolean };
  try {
      const docRef = doc(db, "templates", templateId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
          const data = docSnap.data();
          templateData = { title: data.title, format: data.format, aiRequired: data.aiRequired };
      } else {
          return { error: 'Invalid form data.', message: 'Selected template not found.' };
      }
  } catch (e) {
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
      const caseDocumentDataUri = await fileToDataUrl(caseDocument as File);

      const input: GenerateLegalDocumentInput = {
        documentType: templateData.title,
        jurisdiction: jurisdiction.toString(),
        additionalInstructions: additionalInstructions?.toString(),
        partiallyCompletedDocument: processedContent
      };
      
      // The AI flow is complex and now expects a different input.
      // For now, let's just make a simple replacement. A more robust flow is needed.
      const aiInputForPrompt = {
         ...input,
         // We still need to provide the document for context, even if not in the schema
         caseDocumentDataUri: caseDocumentDataUri,
      }

      const result = await generateLegalDocument(aiInputForPrompt);
      finalHtmlContent = result.completedDocument;

    } catch (e: any) {
      return {
        error: 'Failed to generate AI content.',
        message: e.message || 'An unknown error occurred during AI processing.',
        fields,
      };
    }
  } else {
     // If AI is not required, just remove the placeholder if it exists
     finalHtmlContent = finalHtmlContent.replace('{{ai.intervene}}', '');
  }

  try {
    // Save to Firestore
    const newDocRef = await addDoc(collection(db, "documents"), {
      templateId,
      title: title.toString(),
      htmlContent: finalHtmlContent,
      status: 'draft',
      createdAt: serverTimestamp(),
      formData: fields,
    });
    
    return {
        result: { documentId: newDocRef.id },
        message: "Document generated successfully!"
    }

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
