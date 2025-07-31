{'use server';

import { askLegalQuestion, AskLegalQuestionInput, AskLegalQuestionOutput } from '@/ai/flows/ask-legal-question';
import { z } from 'zod';

export const askQuestionSchema = z.object({
  question: z.string().min(10, 'Question must be at least 10 characters long.'),
});

export type AskQuestionState = {
  result?: AskLegalQuestionOutput;
  error?: string;
  field?: string;
  message?: string;
};

export async function handleAskQuestion(
  prevState: AskQuestionState,
  formData: FormData
): Promise<AskQuestionState> {
  const validatedFields = askQuestionSchema.safeParse({
    question: formData.get('question'),
  });

  if (!validatedFields.success) {
    return {
      error: 'Invalid question.',
      field: validatedFields.data?.question ?? '',
      message: validatedFields.error.flatten().fieldErrors.question?.[0],
    };
  }

  try {
    const input: AskLegalQuestionInput = validatedFields.data;
    const result = await askLegalQuestion(input);
    return { result, message: 'Successfully received legal insights.' };
  } catch (e: any) {
    return {
      error: 'Failed to get answer.',
      field: validatedFields.data.question,
      message: e.message || 'An unknown error occurred.',
    };
  }
}
