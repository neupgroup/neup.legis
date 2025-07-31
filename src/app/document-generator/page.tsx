"use client";

import { useFormStatus } from 'react-dom';
import { useActionState, useEffect, useRef, useState } from 'react';
import { handleGenerateDocument, type GenerateDocumentState } from './actions';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { FileCheck2, FileText, Loader2, Wand2, Download, FileType, Paintbrush } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { z } from 'zod';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

const generateDocumentSchema = z.object({
  documentType: z.string().min(1, 'Document type is required.'),
  jurisdiction: z.string().min(1, 'Jurisdiction is required.'),
  additionalInstructions: z.string().optional(),
  caseDocument: z.any(),
});

function SubmitButton({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full">
      {pending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Wand2 className="mr-2 h-4 w-4" />}
      {children}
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

function TemplateDialog({ template, open, onOpenChange, onFormSubmit }: { template: typeof templates[0] | null, open: boolean, onOpenChange: (open: boolean) => void, onFormSubmit: (result: GenerateDocumentState) => void }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction] = useActionState(handleGenerateDocument, {});

  useEffect(() => {
    if (state.message) {
      onFormSubmit(state);
      if (!state.error) {
        onOpenChange(false);
        formRef.current?.reset();
      }
    }
  }, [state, onFormSubmit, onOpenChange]);

  if (!template) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Generate: {template.title}</DialogTitle>
          <DialogDescription>{template.description}</DialogDescription>
        </DialogHeader>
        <form ref={formRef} action={formAction} className="space-y-4 py-4">
          <input type="hidden" name="documentType" value={template.value} />
          <div className="space-y-2">
            <Label htmlFor="caseDocument-dialog">Upload Supporting Document</Label>
            <Input id="caseDocument-dialog" name="caseDocument" type="file" required />
            <p className="text-xs text-muted-foreground">Upload any relevant file (e.g., a summary, notes, or related contract).</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="jurisdiction-dialog">Jurisdiction</Label>
            <Input id="jurisdiction-dialog" name="jurisdiction" placeholder="e.g., California, Federal" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="additionalInstructions-dialog">Additional Instructions (Optional)</Label>
            <Textarea id="additionalInstructions-dialog" name="additionalInstructions" placeholder="Any specific clauses or points to include..." />
          </div>
          <DialogFooter>
             <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <SubmitButton>Generate Document</SubmitButton>
          </DialogFooter>
          {state.error && <p className="text-sm text-destructive text-center mt-2">{state.message}</p>}
        </form>
      </DialogContent>
    </Dialog>
  );
}


export default function DocumentGeneratorPage() {
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);

  const [initialState, setInitialState] = useState<GenerateDocumentState>({});
  const [state, formAction] = useActionState(handleGenerateDocument, initialState);
  
  const [activeTab, setActiveTab] = useState("templates");
  const [documentType, setDocumentType] = useState('');
  const [generatedPdf, setGeneratedPdf] = useState<string | undefined>(undefined);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<typeof templates[0] | null>(null);

  const handleTemplateClick = (template: typeof templates[0]) => {
    setSelectedTemplate(template);
    setIsDialogOpen(true);
  }

  const handleTemplateFormSubmit = (result: GenerateDocumentState) => {
    if (result.error) {
      toast({
        variant: 'destructive',
        title: result.error,
        description: result.message,
      });
    } else if (result.result) {
      toast({
        title: 'Success',
        description: 'Document generated from template.',
      });
      setGeneratedPdf(result.result.pdfDataUri);
      setActiveTab('ai-creator');
    }
  };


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
      setGeneratedPdf(state.result.pdfDataUri);
      formRef.current?.reset();
      setDocumentType('');
    }
  }, [state, toast]);

  return (
    <div className="p-4 md:p-6 space-y-6">
      <header>
        <h1 className="text-3xl font-bold font-headline">Document Generator</h1>
        <p className="text-muted-foreground">Create legal documents with AI assistance or start from a template.</p>
      </header>
      <Tabs value={activeTab} onValueChange={setActiveTab} defaultValue="templates">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
           <TabsTrigger value="templates">Templates</TabsTrigger>
           <TabsTrigger value="ai-creator">Custom AI Creator</TabsTrigger>
        </TabsList>
        <TabsContent value="ai-creator">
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
                          {templates.map(t => <SelectItem key={t.value} value={t.value}>{t.title}</SelectItem>)}
                          <SelectItem value="other_custom">Other (Custom)</SelectItem>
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

                    <Accordion type="single" collapsible className="w-full">
                      <AccordionItem value="styling">
                        <AccordionTrigger>
                          <div className="flex items-center gap-2">
                            <Paintbrush className="h-4 w-4" />
                            Styling Options
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="space-y-4 pt-4">
                           <div className="space-y-2">
                            <Label htmlFor="fontFamily">Font Family</Label>
                            <Select name="fontFamily" defaultValue={state.fields?.fontFamily || "Helvetica"}>
                                <SelectTrigger>
                                <SelectValue placeholder="Select a font" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Helvetica">Helvetica</SelectItem>
                                    <SelectItem value="TimesRoman">Times New Roman</SelectItem>
                                    <SelectItem value="Courier">Courier</SelectItem>
                                </SelectContent>
                            </Select>
                           </div>
                           <div className="space-y-2">
                             <Label htmlFor="fontSize">Font Size</Label>
                             <Input id="fontSize" name="fontSize" type="number" placeholder="12" defaultValue={state.fields?.fontSize || "12"}/>
                           </div>
                           <div className="space-y-2">
                              <Label htmlFor="fontColor">Font Color</Label>
                              <Input id="fontColor" name="fontColor" type="color" defaultValue={state.fields?.fontColor || "#000000"} className="h-10 p-1" />
                           </div>
                        </AccordionContent>
                      </AccordionItem>
                    </Accordion>


                    <SubmitButton>Generate Document</SubmitButton>
                  </form>
                </CardContent>
              </Card>
              <Card className="flex flex-col">
                <CardHeader>
                  <CardTitle>Generated Document</CardTitle>
                  <CardDescription>Your AI-generated PDF will be available for download here.</CardDescription>
                </CardHeader>
                <CardContent className="flex-grow flex items-center justify-center">
                  {generatedPdf ? (
                     <div className="text-center p-6 border-2 border-dashed rounded-lg bg-muted/50 w-full min-h-[400px] flex flex-col items-center justify-center">
                        <FileType className="mx-auto h-16 w-16 text-primary" />
                        <p className="mt-4 font-semibold">Your PDF is ready!</p>
                        <p className="text-muted-foreground text-sm">Click the button below to download your document.</p>
                        <Button asChild className="mt-6">
                           <a href={generatedPdf} download="legal_document.pdf">
                            <Download className="mr-2 h-4 w-4" />
                            Download PDF
                           </a>
                        </Button>
                    </div>
                  ) : (
                     <div className="flex items-center justify-center h-full min-h-[400px] border-2 border-dashed rounded-lg bg-muted/50 w-full">
                        <div className="text-center text-muted-foreground">
                            <FileCheck2 className="mx-auto h-12 w-12" />
                            <p className="mt-4">Your generated document will be displayed here.</p>
                        </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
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
                  className="hover:shadow-md transition-shadow cursor-pointer flex flex-col"
                  onClick={() => handleTemplateClick(template)}
                >
                  <CardHeader>
                    <div className="flex items-center gap-4">
                      <FileText className="w-6 h-6 text-primary" />
                      <CardTitle className="text-lg">{template.title}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent className="flex-grow">
                    <p className="text-sm text-muted-foreground">{template.description}</p>
                  </CardContent>
                   <CardFooter>
                    <Button variant="outline" className="w-full">Start with this template</Button>
                  </CardFooter>
                </Card>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
       <TemplateDialog 
        template={selectedTemplate}
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onFormSubmit={handleTemplateFormSubmit}
      />
    </div>
  );
}
