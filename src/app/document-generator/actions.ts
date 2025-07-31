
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


// A more robust HTML to PDF text converter using pdf-lib
async function drawHtmlAsText(htmlContent: string) {
    const pdfDoc = await PDFDocument.create();
    let page = pdfDoc.addPage();
    const { width, height } = page.getSize();
    const margin = 50;
    const maxWidth = width - margin * 2;

    const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const helveticaItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
    const helveticaBoldItalic = await pdfDoc.embedFont(StandardFonts.HelveticaBoldOblique);

    let y = height - margin;
    
    const checkNewPage = (lineHeight: number) => {
        if (y - lineHeight < margin) {
            page = pdfDoc.addPage();
            y = height - margin;
        }
    };

    const moveDown = (amount: number) => {
        y -= amount;
        checkNewPage(0);
    };
    
    const lines = htmlContent
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/(h[1-3]|p|li)>/gi, '\n')
        .split('\n');

    for (let line of lines) {
        let fontSize = 12;
        let lineSpacing = 18;
        let isListItem = false;
        let isBold = false;
        let isItalic = false;
        let isUnderline = false; // Not directly supported by pdf-lib standard fonts, but we can track it.

        if (line.match(/<h[1-3]/i)) {
            fontSize = 18;
            lineSpacing = 24;
            isBold = true;
            checkNewPage(lineSpacing + 10);
            moveDown(10);
        }
        if (line.match(/<li/i)) {
            isListItem = true;
        }

        const segments = line.split(/(<\/?(?:b|i|u|strong|em)>)/g);
        let x = margin + (isListItem ? 20 : 0);
        
        let lineBuffer = '';
        
        const drawLineBuffer = (currentFont: any) => {
            checkNewPage(lineSpacing);
            page.drawText(lineBuffer, { x, y, font: currentFont, size: fontSize, color: rgb(0, 0, 0) });
            if (isListItem && lineBuffer === lineBuffer.trim().split(' ')[0]) { // Draw bullet only for the first part of a wrapped list item
                 page.drawText('•', { x: margin, y, font: helvetica, size: fontSize, color: rgb(0, 0, 0) });
            }
            moveDown(lineSpacing);
            lineBuffer = '';
        }

        for (const segment of segments) {
            if (segment.match(/<b>|<strong>/i)) isBold = true;
            else if (segment.match(/<i>|<em>/i)) isItalic = true;
            else if (segment.match(/<u>/i)) isUnderline = true; // pdf-lib doesn't support underline out of box.
            else if (segment.match(/<\/b>|<\/strong>/i)) isBold = false;
            else if (segment.match(/<\/i>|<\/em>/i)) isItalic = false;
            else if (segment.match(/<\/u>/i)) isUnderline = false;
            else {
                const cleanText = decodeHtmlEntities(segment.replace(/<[^>]+>/g, ''));
                if (cleanText) {
                    let currentFont = helvetica;
                    if (isBold && isItalic) currentFont = helveticaBoldItalic;
                    else if (isBold) currentFont = helveticaBold;
                    else if (isItalic) currentFont = helveticaItalic;

                    const words = cleanText.split(' ');
                    for (const word of words) {
                        const testLine = lineBuffer ? `${lineBuffer} ${word}` : word;
                        const testWidth = currentFont.widthOfTextAtSize(testLine, fontSize);
                        
                        if (x + testWidth > width - margin) {
                            drawLineBuffer(currentFont);
                            x = margin + (isListItem ? 20 : 0); // Reset x for new line
                            lineBuffer = word;
                        } else {
                            lineBuffer = testLine;
                        }
                    }
                }
            }
        }
        
        // Draw any remaining text in the buffer
        if (lineBuffer) {
            let currentFont = helvetica;
            if (isBold && isItalic) currentFont = helveticaBoldItalic;
            else if (isBold) currentFont = helveticaBold;
            else if (isItalic) currentFont = helveticaItalic;

            drawLineBuffer(currentFont);
        }
        
        // Add extra space after paragraphs
        if (line.match(/<p/i) && line.replace(/<[^>]+>/g, '').trim()) {
            moveDown(6);
        }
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
