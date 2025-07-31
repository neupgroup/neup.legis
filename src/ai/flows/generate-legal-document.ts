
'use server';

/**
 * @fileOverview A legal document generator AI agent that intelligently completes sections of a legal document.
 *
 * - generateLegalDocument - A function that handles the legal document generation process.
 * - GenerateLegalDocumentInput - The input type for the generateLegalDocument function.
 * - GenerateLegalDocumentOutput - The return type for the generateLegalDocument function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateLegalDocumentInputSchema = z.object({
  partiallyCompletedDocument: z
    .string()
    .describe(
      "The document content with user-filled data, containing an '{{ai.intervene}}' placeholder for the AI to fill."
    ),
  documentType: z.string().describe('The type of legal document to generate (e.g., contract, will, legal notice).'),
  jurisdiction: z.string().describe('The relevant legal jurisdiction for the document (e.g., California, federal).'),
  additionalInstructions: z.string().optional().describe('Any additional instructions or context for generating the document.'),
});
export type GenerateLegalDocumentInput = z.infer<typeof GenerateLegalDocumentInputSchema>;

const GenerateLegalDocumentOutputSchema = z.object({
  completedDocument: z.string().describe('The final, completed document with the AI-generated section integrated.'),
});
export type GenerateLegalDocumentOutput = z.infer<typeof GenerateLegalDocumentOutputSchema>;

export async function generateLegalDocument(input: GenerateLegalDocumentInput): Promise<GenerateLegalDocumentOutput> {
  return generateLegalDocumentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateLegalDocumentPrompt',
  input: {schema: GenerateLegalDocumentInputSchema},
  output: {schema: GenerateLegalDocumentOutputSchema},
  prompt: `You are an expert legal assistant. You have been given a partially completed legal document. Your task is to fill in the section marked with '{{ai.intervene}}'.

When generating content, you MUST use HTML for formatting where appropriate. You can use tags like <h3> for subtitles, <p> for paragraphs, <ul> and <ol> for lists, and <b>, <i>, or <u> for emphasis. This will ensure the final document is well-structured and readable.

Do not alter any other part of the document. Only replace the '{{ai.intervene}}' placeholder with the necessary legal clauses and text based on the document's context.

Document Type: "{{documentType}}"
Jurisdiction: "{{jurisdiction}}"
Additional Instructions: "{{additionalInstructions}}"

Partially Completed Document:
---
{{{partiallyCompletedDocument}}}
---

Based on the context, generate the formatted HTML content for the '{{ai.intervene}}' section. The final output should be the complete document, with your generated content seamlessly integrated.
`,
});


const generateLegalDocumentFlow = ai.defineFlow(
  {
    name: 'generateLegalDocumentFlow',
    inputSchema: GenerateLegalDocumentInputSchema,
    outputSchema: GenerateLegalDocumentOutputSchema,
  },
  async input => {
    // If AI intervention is not required, we can just remove the placeholder and return.
    if (!input.partiallyCompletedDocument.includes('{{ai.intervene}}')) {
        return { completedDocument: input.partiallyCompletedDocument.replace('{{ai.intervene}}', '') };
    }

    const {output} = await prompt(input);

    // Ensure the AI's output is correctly merged by replacing the placeholder.
    // The prompt asks the AI to return the whole document, but as a fallback, we can do the replacement here.
    if (output?.completedDocument.includes('{{ai.intervene}}')) {
       // This fallback logic handles cases where the model might fail to replace the placeholder itself.
       // It generates the content again, but this time we assume the output is just the replacement text.
       const interventionPrompt = ai.definePrompt({
         name: 'generateInterventionContent',
         input: {schema: GenerateLegalDocumentInputSchema},
         output: {schema: z.object({interventionText: z.string()})},
         prompt: `Based on the following document, generate only the legal text required to replace the '{{ai.intervene}}' placeholder. Do not output the full document. Use HTML for formatting (p, ul, ol, li, b, i, u, h3).

Document Context:
---
{{{partiallyCompletedDocument}}}
---
`,
       });
       const {output: interventionOutput} = await interventionPrompt(input);
       const finalDoc = input.partiallyCompletedDocument.replace('{{ai.intervene}}', interventionOutput?.interventionText || '');
       return { completedDocument: finalDoc };
    }

    return { completedDocument: output!.completedDocument };
  }
);
