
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

Do not alter any other part of the document. Only replace the '{{ai.intervene}}' placeholder with the necessary legal clauses and text based on the document's context.

Document Type: "{{documentType}}"
Jurisdiction: "{{jurisdiction}}"
Additional Instructions: "{{additionalInstructions}}"

Partially Completed Document:
---
{{{partiallyCompletedDocument}}}
---

Based on the context, generate the content for the '{{ai.intervene}}' section. The final output should be the complete document, with your generated content seamlessly integrated.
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
        return { completedDocument: input.partiallyCompletedDocument };
    }

    const {output} = await prompt(input);

    // Ensure the AI's output is correctly merged by replacing the placeholder.
    // The prompt asks the AI to return the whole document, but as a fallback, we can do the replacement here.
    if (output?.completedDocument.includes('{{ai.intervene}}')) {
       // If the AI failed to replace, we do it manually with its output.
       // This assumes the AI still outputs the full document text.
       // A more robust solution might be needed if the AI only outputs the intervention part.
       const aiContent = (await prompt(input)).output?.completedDocument ?? '';
       const finalDoc = input.partiallyCompletedDocument.replace('{{ai.intervene}}', aiContent);
       return { completedDocument: finalDoc };
    }

    return { completedDocument: output!.completedDocument };
  }
);
