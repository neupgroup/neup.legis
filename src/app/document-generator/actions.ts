
'use server';

import { generateLegalDocument, GenerateLegalDocumentInput } from '@/ai/flows/generate-legal-document';
import { fileToDataUrl } from '@/lib/utils';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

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
  
  let documentType = formData.get('documentType')?.toString();
  const jurisdiction = formData.get('jurisdiction');
  const additionalInstructions = formData.get('additionalInstructions');
  const caseDocument = formData.get('caseDocument');

  const fields: Record<string, string> = {
    documentType: documentType ?? '',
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

  // If documentType is a firestore ID, get the title
  const isFirestoreId = !documentType.includes(' ') && documentType !== 'other_custom'; 
  
  let documentTitle = documentType;
  if (isFirestoreId) {
      try {
          const docRef = doc(db, "templates", documentType);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
              documentTitle = docSnap.data().title;
          } else {
              return { error: 'Invalid form data.', message: 'Selected template not found.' };
          }
      } catch (e) {
          return { error: 'Database error.', message: 'Could not retrieve template details.' };
      }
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

    return { result: { htmlContent: result.legalDocumentDraft }, message: 'Document generated successfully.' };
  } catch (e: any) {
    return {
      error: 'Failed to generate document.',
      message: e.message || 'An unknown error occurred.',
      fields,
    };
  }
}

    