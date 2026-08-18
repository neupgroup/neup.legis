
'use server';

import { generateLegalDocument, GenerateLegalDocumentInput } from '@/ai/flows/generate-legal-document';
import { logError } from '@/core/utils';
import { doc, getDoc, addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { PDFDocument, rgb, StandardFonts, PDFFont } from 'pdf-lib';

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
  
  const { title, jurisdiction, additionalInstructions, ...customFields } = formEntries;
  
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
  } catch (e: any) {
      await logError(e, { source: 'handleGenerateDocument.getTemplate' });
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
      await logError(e, { source: 'handleGenerateDocument.ai' });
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
     await logError(e, { source: 'handleGenerateDocument.save' });
     return {
      error: 'Failed to save document.',
      message: e.message || 'Could not save the generated document to the database.',
      fields,
    };
  }
}

// A simple utility to decode HTML entities
function decodeHtmlEntities(text: string) {
    if (!text) return '';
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
    let y = height - margin;

    const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const helveticaItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
    const helveticaBoldItalic = await pdfDoc.embedFont(StandardFonts.HelveticaBoldOblique);
    
    let isBold = false;
    let isItalic = false;
    let isUnderline = false;
    let isOl = false;
    let olCounter = 1;

    const checkNewPage = (lineHeight: number) => {
        if (y - lineHeight < margin) {
            page = pdfDoc.addPage();
            y = height - margin;
        }
    };
    
    const moveDown = (amount: number) => {
        y -= amount;
        checkNewPage(amount);
    };
    
    const getCurrentFont = (): PDFFont => {
        if (isBold && isItalic) return helveticaBoldItalic;
        if (isBold) return helveticaBold;
        if (isItalic) return helveticaItalic;
        return helvetica;
    };

    const simplifiedHtml = htmlContent
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<\/p>|<\/h[1-3]>|<\/ol>|<\/ul>/gi, '\n')
        .replace(/<li>/gi, 'MAGIC_BULLET_POINT');
        
    const elements = simplifiedHtml.split(/(<[^>]+>)/g);

    for (const element of elements) {
        if (element.startsWith('<')) {
            if (element.match(/<b>|<strong>/i)) isBold = true;
            else if (element.match(/<\/b>|<\/strong>/i)) isBold = false;
            else if (element.match(/<i>|<em>/i)) isItalic = true;
            else if (element.match(/<\/i>|<\/em>/i)) isItalic = false;
            else if (element.match(/<u>/i)) isUnderline = true;
            else if (element.match(/<\/u>/i)) isUnderline = false;
            else if (element.match(/<ol>/i)) { isOl = true; olCounter = 1; }
            else if (element.match(/<\/ol>/i)) { isOl = false; }
            else if (element.match(/<ul>/i)) { isOl = false; }
            continue;
        }
        
        let text = decodeHtmlEntities(element);
        if (!text.trim() && !text.includes('\n')) {
             continue;
        }

        const isListItem = text.startsWith('MAGIC_BULLET_POINT');
        if (isListItem) {
            text = text.substring('MAGIC_BULLET_POINT'.length).trim();
        }

        const indent = isListItem ? 20 : 0;
        let currentX = margin + indent;
        let fontSize = 12;
        let lineHeight = 15;
        
        checkNewPage(lineHeight);
        
        if (isListItem) {
            const bullet = isOl ? `${olCounter++}. ` : '• ';
            page.drawText(bullet, { x: margin, y, font: helvetica, size: fontSize, color: rgb(0, 0, 0) });
        }
        
        const linesToDraw = text.split('\n');
        
        for (const singleLine of linesToDraw) {
            if (!singleLine.trim()) {
                 moveDown(lineHeight);
                 continue;
            }
            let words = singleLine.split(' ');
            let line = '';
            const font = getCurrentFont();

            for (const word of words) {
                const currentWidth = font.widthOfTextAtSize(line + ' ' + word, fontSize);

                if (currentWidth > maxWidth - indent) {
                    page.drawText(line, { x: currentX, y, font, size: fontSize, color: rgb(0,0,0) });
                    if (isUnderline) {
                        const lineWidth = font.widthOfTextAtSize(line, fontSize);
                        page.drawLine({
                            start: { x: currentX, y: y - 2 },
                            end: { x: currentX + lineWidth, y: y - 2 },
                            thickness: 0.5,
                            color: rgb(0, 0, 0),
                        });
                    }
                    
                    moveDown(lineHeight);
                    checkNewPage(lineHeight);
                    line = word;
                } else {
                    line = line ? line + ' ' + word : word;
                }
            }
            
            if (line) {
                page.drawText(line, { x: currentX, y, font, size: fontSize, color: rgb(0,0,0) });
                 if (isUnderline) {
                    const lineWidth = font.widthOfTextAtSize(line, fontSize);
                    page.drawLine({
                        start: { x: currentX, y: y - 2 },
                        end: { x: currentX + lineWidth, y: y - 2 },
                        thickness: 0.5,
                        color: rgb(0, 0, 0),
                    });
                }
                moveDown(lineHeight);
            }
        }
        
        if (element.endsWith('\n')) {
             moveDown(lineHeight * 0.5); // Extra space for paragraph break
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
        await logError(e, { source: 'downloadPdf' });
        throw new Error("Failed to generate PDF.");
    }
}
