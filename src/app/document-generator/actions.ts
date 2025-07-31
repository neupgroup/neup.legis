
'use server';

import { generateLegalDocument, GenerateLegalDocumentInput } from '@/ai/flows/generate-legal-document';
import { fileToDataUrl } from '@/lib/utils';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { redirect } from 'next/navigation';

export type GenerateDocumentState = {
  result?: { htmlContent: string };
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
  
  let documentTitle = '';
  try {
      const docRef = doc(db, "templates", templateId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
          documentTitle = docSnap.data().title;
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


  try {
    const caseDocumentDataUri = await fileToDataUrl(caseDocument);

    const input: GenerateLegalDocumentInput = {
      documentType: documentTitle,
      jurisdiction: jurisdiction.toString(),
      additionalInstructions: additionalInstructions?.toString(),
      caseDocumentDataUri,
    };

    const result = await generateLegalDocument(input);
    
    // For now, we don't have a place to display the single generated document.
    // Let's redirect back to the list of templates for now.
    // In a real app, you might redirect to a page showing the generated doc.
    
  } catch (e: any) {
    return {
      error: 'Failed to generate document.',
      message: e.message || 'An unknown error occurred.',
      fields,
    };
  }

  // On success, redirect to the template detail page.
  redirect(`/document-generator/${templateId}?success=true`);
}
