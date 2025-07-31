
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
  
  // Case document is now optional for AI intervention
  const caseFile = caseDocument instanceof File && caseDocument.size > 0 ? caseDocument : null;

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
      
      const input: GenerateLegalDocumentInput = {
        documentType: templateData.title,
        jurisdiction: jurisdiction.toString(),
        additionalInstructions: additionalInstructions?.toString(),
        partiallyCompletedDocument: processedContent
      };

      const result = await generateLegalDocument(input);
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
     finalHtmlContent = finalHtmlContent.replace(/{{ai.intervene}}/g, '');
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

// A simple utility to decode HTML entities
function decodeHtmlEntities(text: string) {
    return text.replace(/&nbsp;/g, ' ')
               .replace(/&amp;/g, '&')
               .replace(/&lt;/g, '<')
               .replace(/&gt;/g, '>')
               .replace(/&quot;/g, '"')
               .replace(/&#39;/g, "'");
}


// A very basic HTML to PDF text converter using pdf-lib
async function drawHtmlAsText(htmlContent: string) {
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage();
    const { width, height } = page.getSize();
    const margin = 50;
    const maxWidth = width - margin * 2;

    const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const helveticaItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
    const helveticaBoldItalic = await pdfDoc.embedFont(StandardFonts.HelveticaBoldOblique);

    let y = height - margin;
    let inList = false;

    // A very simple state for text styling
    let isBold = false;
    let isItalic = false;

    const moveDown = (amount: number) => {
        y -= amount;
        if (y < margin) {
            y = height - margin; // Naive new page, doesn't handle content splitting
        }
    };

    // Replace <br> with newlines, remove other container tags but keep content
    const lines = htmlContent
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(h[1-6]|p|li)>/gi, '\n')
        .split('\n');
    
    for (let line of lines) {
        // Handle list items
        if (line.match(/<li/i)) {
            line = '• ' + line;
            inList = true;
        } else if (!line.match(/<ul|<ol/i)) {
            inList = false;
        }

        const segments = line.split(/(<\/?(?:b|i|strong|em|u)>)/g);
        let x = margin;
        
        // Handle heading tags for font size
        let fontSize = 12;
        let lineSpacing = 18;
        if (line.match(/<h[1-3]/i)) {
           fontSize = 18;
           lineSpacing = 24;
           moveDown(10); // Extra space before heading
        }

        let currentFont = helvetica;
        if (isBold && isItalic) currentFont = helveticaBoldItalic;
        else if (isBold) currentFont = helveticaBold;
        else if (isItalic) currentFont = helveticaItalic;
        else currentFont = helvetica;

        for (const segment of segments) {
            if (segment.match(/<b>|<strong>/i)) { isBold = true; continue; }
            if (segment.match(/<i>|<em>/i)) { isItalic = true; continue; }
            if (segment.match(/<\/b>|<\/strong>/i)) { isBold = false; continue; }
            if (segment.match(/<\/i>|<\/em>/i)) { isItalic = false; continue; }
            
            // Basic tag stripping for anything else
            const cleanText = decodeHtmlEntities(segment.replace(/<[^>]+>/g, ''));
            if (!cleanText.trim()) continue;
            
            if (isBold && isItalic) currentFont = helveticaBoldItalic;
            else if (isBold) currentFont = helveticaBold;
            else if (isItalic) currentFont = helveticaItalic;
            else currentFont = helvetica;

            page.drawText(cleanText, {
                x: x,
                y: y,
                font: currentFont,
                size: fontSize,
                color: rgb(0, 0, 0),
                maxWidth: maxWidth,
            });
            
            x += currentFont.widthOfTextAtSize(cleanText, fontSize);
        }
        moveDown(lineSpacing);
    }
    
    return pdfDoc.save();
}


export async function downloadPdf(htmlContent: string) {
    try {
        const pdfBytes = await drawHtmlAsText(htmlContent);
        return Buffer.from(pdfBytes).toString('base64');
    } catch (e: any) {
        console.error("PDF generation failed:", e);
        throw new Error("Failed to generate PDF.");
    }
}
