'use server';

/**
 * @fileOverview An AI agent to answer legal questions.
 *
 * - askLegalQuestion - A function that takes a legal question and returns relevant laws and potential cases.
 * - AskLegalQuestionInput - The input type for the askLegalQuestion function.
 * - AskLegalQuestionOutput - The return type for the askLegalQuestion function.
 */

import { createNiaResponse } from '@neup/logica/intelligence/responses';
import { z } from 'zod';

const AskLegalQuestionInputSchema = z.object({
  question: z.string().describe('The legal question asked by the user.'),
});
export type AskLegalQuestionInput = z.infer<typeof AskLegalQuestionInputSchema>;

const AskLegalQuestionOutputSchema = z.object({
  relevantLaws: z.string().describe('The relevant laws related to the question.'),
  potentialCases: z.string().describe('Potential cases related to the question.'),
});
export type AskLegalQuestionOutput = z.infer<typeof AskLegalQuestionOutputSchema>;

export async function askLegalQuestion(input: AskLegalQuestionInput): Promise<AskLegalQuestionOutput> {
  const response = await createNiaResponse({
    input: [
      { type: 'text', role: 'system', text: 'You are a legal expert. Answer legal questions with two clearly labeled sections: Relevant Laws and Potential Cases. Clearly identify uncertainty and do not invent citations.' },
      { type: 'text', role: 'user', text: input.question },
    ],
  });
  const answer = response.data.output.map((item) => item.value).join('\n').trim();
  const laws = answer.match(/relevant laws\s*:?\s*([\s\S]*?)(?=potential cases\s*:?|$)/i)?.[1]?.trim();
  const cases = answer.match(/potential cases\s*:?\s*([\s\S]*)/i)?.[1]?.trim();
  return {
    relevantLaws: laws || answer,
    potentialCases: cases || 'No specific cases were identified in the response.',
  };
}
