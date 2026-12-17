
'use server';

/**
 * @fileOverview A legal document generator AI agent that intelligently completes sections of a legal document.
 *
 * - generateLegalDocument - A function that handles the legal document generation process.
 * - GenerateLegalDocumentInput - The input type for the generateLegalDocument function.
 * - GenerateLegalDocumentOutput - The return type for the generateLegalDocument function.
 */

import { createNiaResponse } from '@neup/logica/intelligence/responses';
import { z } from 'zod';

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
  const placeholder = '{{ai.intervene}}';
  if (!input.partiallyCompletedDocument.includes(placeholder)) {
    return { completedDocument: input.partiallyCompletedDocument };
  }

  const response = await createNiaResponse({
    input: [
      {
        type: 'text',
        role: 'system',
        text: 'You are an expert legal assistant. Return only HTML content to replace the {{ai.intervene}} placeholder. Preserve the rest of the document by not repeating it. Use the supplied document type, jurisdiction, and instructions. Do not invent legal citations.',
      },
      {
        type: 'text',
        role: 'user',
        text: `Document type: ${input.documentType}\nJurisdiction: ${input.jurisdiction}\nAdditional instructions: ${input.additionalInstructions ?? 'None'}\n\nPartially completed document:\n${input.partiallyCompletedDocument}`,
      },
    ],
  });
  const intervention = response.data.output.map((item) => item.value).join('\n').trim();
  return { completedDocument: input.partiallyCompletedDocument.replace(placeholder, intervention) };
}
