"use client";

import { useFormState, useFormStatus } from 'react-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { handleGenerateDocument, type GenerateDocumentState } from './actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { FileCheck2, FileText, Loader2, Wand2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const generateDocumentSchema = z.object({
  documentType: z.string().min(1, 'Document type is required.'),
  jurisdiction: z.string().min(1, 'Jurisdiction is required.'),
  additionalInstructions: z.string().optional(),
  caseDocument: z.any().refine((file) => file instanceof File && file.size > 0, 'A case document is required.'),
});


function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
      Generate Document
    </Button>
  );
}

const templates = [
  { title: "Non-Disclosure Agreement", description: "A standard NDA to protect confidential information." },
  { title: "Last Will and Testament", description: "Designate beneficiaries for your assets." },
  { title: "Residential Lease Agreement", description: "Contract for leasing a residential property." },
  { title: "Employment Contract", description: "Define terms of employment between employer and employee." },
  { title: "Bill of Sale", description: "Transfer ownership of personal property." },
  { title: "Power of Attorney", description: "Grant legal authority to another person." },
];

function AIGeneratorForm() {
  const { toast } = useToast();
  const [state, formAction] = useFormState(handleGenerateDocument, {});

  const form = useForm<z.infer<typeof generateDocumentSchema>>({
    resolver: zodResolver(generateDocumentSchema),
    defaultValues: {
      documentType: '',
      jurisdiction: '',
      additionalInstructions: '',
      caseDocument: undefined,
    },
  });

  useEffect(() => {
    if (state.message && state.error) {
      toast({
        variant: 'destructive',
        title: state.error,
        description: state.message,
      });
    } else if (state.message) {
      toast({
        title: 'Success',
        description: state.message,
      });
    }
  }, [state, toast]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <Card>
        <CardHeader>
          <CardTitle>AI Document Creator</CardTitle>
          <CardDescription>Upload a case file and our AI will draft the legal document for you.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="caseDocument">Upload Case Document</Label>
              <Input id="caseDocument" name="caseDocument" type="file" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="documentType">Document Type</Label>
              <Select name="documentType" required>
                <SelectTrigger id="documentType">
                  <SelectValue placeholder="Select document type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="contract">Contract</SelectItem>
                  <SelectItem value="will">Will</SelectItem>
                  <SelectItem value="legal_notice">Legal Notice</SelectItem>
                  <SelectItem value="affidavit">Affidavit</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="jurisdiction">Jurisdiction</Label>
              <Input id="jurisdiction" name="jurisdiction" placeholder="e.g., California, Federal" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="additionalInstructions">Additional Instructions (Optional)</Label>
              <Textarea id="additionalInstructions" name="additionalInstructions" placeholder="Any specific clauses or points to include..." />
            </div>
            <SubmitButton />
          </form>
        </CardContent>
      </Card>
      <Card className="flex flex-col">
        <CardHeader>
          <CardTitle>Generated Document</CardTitle>
          <CardDescription>Your AI-generated document draft will appear here.</CardDescription>
        </CardHeader>
        <CardContent className="flex-grow">
          {state.result?.legalDocumentDraft ? (
            <Textarea readOnly value={state.result.legalDocumentDraft} className="h-full min-h-[400px] text-sm bg-secondary" />
          ) : (
             <div className="flex items-center justify-center h-full min-h-[400px] border-2 border-dashed rounded-lg bg-muted/50">
                <div className="text-center text-muted-foreground">
                    <FileCheck2 className="mx-auto h-12 w-12" />
                    <p className="mt-4">Your generated document will be displayed here.</p>
                </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function DocumentGeneratorPage() {
  return (
    <div className="p-4 md:p-6 space-y-6">
      <header>
        <h1 className="text-3xl font-bold font-headline">Document Generator</h1>
        <p className="text-muted-foreground">Create legal documents with AI assistance or start from a template.</p>
      </header>
      <Tabs defaultValue="ai-creator">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="ai-creator">AI Creator</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
        </TabsList>
        <TabsContent value="ai-creator">
          <AIGeneratorForm />
        </TabsContent>
        <TabsContent value="templates">
          <Card>
            <CardHeader>
              <CardTitle>Document Templates</CardTitle>
              <CardDescription>Choose from a list of standard legal document templates to get started.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.map((template) => (
                <Card key={template.title} className="hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="flex items-center gap-4">
                      <FileText className="w-6 h-6 text-primary" />
                      <CardTitle className="text-lg">{template.title}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{template.description}</p>
                  </CardContent>
                </Card>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
