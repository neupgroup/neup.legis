"use client";

import { useFormState, useFormStatus } from 'react-dom';
import { z } from 'zod';
import { handleGenerateDocument, type GenerateDocumentState } from './actions';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useEffect, useRef, useState } from 'react';
import { useToast } from '@/hooks/use-toast';
import { FileCheck2, FileText, Loader2, Wand2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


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
  { value: "non_disclosure_agreement", title: "Non-Disclosure Agreement", description: "A standard NDA to protect confidential information." },
  { value: "last_will_and_testament", title: "Last Will and Testament", description: "Designate beneficiaries for your assets." },
  { value: "residential_lease_agreement", title: "Residential Lease Agreement", description: "Contract for leasing a residential property." },
  { value: "employment_contract", title: "Employment Contract", description: "Define terms of employment between employer and employee." },
  { value: "bill_of_sale", title: "Bill of Sale", description: "Transfer ownership of personal property." },
  { value: "power_of_attorney", title: "Power of Attorney", description: "Grant legal authority to another person." },
];

function AIGeneratorForm({ documentType, setDocumentType }: { documentType: string, setDocumentType: (value: string) => void }) {
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useFormState(handleGenerateDocument, { result: undefined, error: undefined, message: undefined, fields: undefined });

  useEffect(() => {
    if (state.message && state.error) {
      toast({
        variant: 'destructive',
        title: state.error,
        description: state.message,
      });
    } else if (state.message && state.result) {
      toast({
        title: 'Success',
        description: state.message,
      });
      formRef.current?.reset();
      setDocumentType('');
    }
  }, [state, toast, setDocumentType]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
      <Card>
        <CardHeader>
          <CardTitle>AI Document Creator</CardTitle>
          <CardDescription>Upload a case file and our AI will draft the legal document for you.</CardDescription>
        </CardHeader>
        <CardContent>
          <form ref={formRef} action={formAction} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="caseDocument">Upload Case Document</Label>
              <Input id="caseDocument" name="caseDocument" type="file" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="documentType">Document Type</Label>
              <Select name="documentType" required onValueChange={setDocumentType} value={documentType}>
                <SelectTrigger id="documentType">
                  <SelectValue placeholder="Select document type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="contract">Contract</SelectItem>
                  <SelectItem value="will">Will</SelectItem>
                  <SelectItem value="legal_notice">Legal Notice</SelectItem>
                  <SelectItem value="affidavit">Affidavit</SelectItem>
                  <SelectItem value="non_disclosure_agreement">Non-Disclosure Agreement</SelectItem>
                  <SelectItem value="last_will_and_testament">Last Will and Testament</SelectItem>
                  <SelectItem value="residential_lease_agreement">Residential Lease Agreement</SelectItem>
                  <SelectItem value="employment_contract">Employment Contract</SelectItem>
                  <SelectItem value="bill_of_sale">Bill of Sale</SelectItem>
                  <SelectItem value="power_of_attorney">Power of Attorney</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="jurisdiction">Jurisdiction</Label>
              <Input id="jurisdiction" name="jurisdiction" placeholder="e.g., California, Federal" required defaultValue={state.fields?.jurisdiction} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="additionalInstructions">Additional Instructions (Optional)</Label>
              <Textarea id="additionalInstructions" name="additionalInstructions" placeholder="Any specific clauses or points to include..." defaultValue={state.fields?.additionalInstructions} />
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
  const [activeTab, setActiveTab] = useState("ai-creator");
  const [documentType, setDocumentType] = useState('');

  const handleTemplateClick = (templateValue: string) => {
    setDocumentType(templateValue);
    setActiveTab("ai-creator");
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      <header>
        <h1 className="text-3xl font-bold font-headline">Document Generator</h1>
        <p className="text-muted-foreground">Create legal documents with AI assistance or start from a template.</p>
      </header>
      <Tabs value={activeTab} onValueChange={setActiveTab} defaultValue="ai-creator">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="ai-creator">AI Creator</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
        </TabsList>
        <TabsContent value="ai-creator">
          <AIGeneratorForm documentType={documentType} setDocumentType={setDocumentType} />
        </TabsContent>
        <TabsContent value="templates">
          <Card>
            <CardHeader>
              <CardTitle>Document Templates</CardTitle>
              <CardDescription>Choose from a list of standard legal document templates to get started.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.map((template) => (
                <Card 
                  key={template.title} 
                  className="hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => handleTemplateClick(template.value)}
                >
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
