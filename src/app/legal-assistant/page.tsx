"use client";

import { useFormState, useFormStatus } from 'react-dom';
import { handleAskQuestion, type AskQuestionState } from './actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Bot, Gavel, Loader2, Scale } from 'lucide-react';
import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { z } from 'zod';


const askQuestionSchema = z.object({
  question: z.string().min(10, 'Question must be at least 10 characters long.'),
});

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Bot className="mr-2 h-4 w-4" />}
      Ask AI Assistant
    </Button>
  );
}

export default function LegalAssistantPage() {
  const { toast } = useToast();
  const [state, formAction] = useFormState(handleAskQuestion, {});

  useEffect(() => {
    if(state.message && state.error) {
        toast({
            variant: "destructive",
            title: state.error,
            description: state.message
        });
    }
  }, [state, toast]);

  return (
    <div className="p-4 md:p-6 space-y-8">
      <header className="text-center">
        <h1 className="text-3xl font-bold font-headline">AI Legal Assistant</h1>
        <p className="text-muted-foreground mt-2">Get insights into your legal questions in plain English.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>Ask a Question</CardTitle>
              <CardDescription>Describe your legal situation or question below.</CardDescription>
            </CardHeader>
            <CardContent>
              <form action={formAction} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="question">Your Question</Label>
                  <Textarea
                    id="question"
                    name="question"
                    placeholder="e.g., What are the first steps to trademark a business name?"
                    rows={6}
                    required
                    defaultValue={state.field}
                  />
                </div>
                 {state.error && <p className="text-sm text-destructive">{state.message}</p>}
                <SubmitButton />
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center gap-4">
              <Scale className="w-8 h-8 text-primary" />
              <div>
                <CardTitle>Relevant Laws</CardTitle>
                <CardDescription>AI-identified laws and statutes related to your question.</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {state.result?.relevantLaws ? (
                <p className="text-sm text-foreground whitespace-pre-wrap">{state.result.relevantLaws}</p>
              ) : (
                <p className="text-sm text-muted-foreground">Legal insights will appear here...</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center gap-4">
                <Gavel className="w-8 h-8 text-primary" />
                <div>
                    <CardTitle>Potential Cases</CardTitle>
                    <CardDescription>Examples of similar cases and their precedents.</CardDescription>
                </div>
            </CardHeader>
            <CardContent>
              {state.result?.potentialCases ? (
                <p className="text-sm text-foreground whitespace-pre-wrap">{state.result.potentialCases}</p>
              ) : (
                <p className="text-sm text-muted-foreground">Case examples will appear here...</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
