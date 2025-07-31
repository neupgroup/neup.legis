'use server';

/**
 * @fileOverview A legal document generator AI agent that creates drafts of legal documents based on uploaded case documents.
 *
 * - generateLegalDocument - A function that handles the legal document generation process.
 * - GenerateLegalDocumentInput - The input type for the generateLegalDocument function.
 * - GenerateLegalDocumentOutput - The return type for the generateLegalDocument function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateLegalDocumentInputSchema = z.object({
  caseDocumentDataUri: z
    .string()
    .describe(
      "A case document, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  documentType: z.string().describe('The type of legal document to generate (e.g., contract, will, legal notice).'),
  jurisdiction: z.string().describe('The relevant legal jurisdiction for the document (e.g., California, federal).'),
  additionalInstructions: z.string().optional().describe('Any additional instructions or context for generating the document.'),
});
export type GenerateLegalDocumentInput = z.infer<typeof GenerateLegalDocumentInputSchema>;

const GenerateLegalDocumentOutputSchema = z.object({
  legalDocumentDraft: z.string().describe('The generated draft of the legal document.'),
});
export type GenerateLegalDocumentOutput = z.infer<typeof GenerateLegalDocumentOutputSchema>;

export async function generateLegalDocument(input: GenerateLegalDocumentInput): Promise<GenerateLegalDocumentOutput> {
  return generateLegalDocumentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateLegalDocumentPrompt',
  input: {schema: GenerateLegalDocumentInputSchema},
  output: {schema: GenerateLegalDocumentOutputSchema},
  prompt: `You are an expert legal assistant specializing in drafting legal documents. Based on the provided case document, generate a draft for a "{{documentType}}".

The document must be compliant with the laws of "{{jurisdiction}}".

Please incorporate the following instructions: "{{additionalInstructions}}".

Use the content of the case document provided to fill in the details.

Case Document: {{media url=caseDocumentDataUri}}

Return only the full, complete text of the final document draft.`,
});

const generateLegalDocumentFlow = ai.defineFlow(
  {
    name: 'generateLegalDocumentFlow',
    inputSchema: GenerateLegalDocumentInputSchema,
    outputSchema: GenerateLegalDocumentOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
