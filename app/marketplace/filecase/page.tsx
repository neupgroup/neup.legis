"use client";

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@neup/components/ui/form';
import { Input } from '@neup/components/ui/input';
import { Textarea } from '@neup/components/ui/textarea';
import { useToast } from '@neup/core/hooks/useToast';
import { FilePlus } from 'lucide-react';

const caseFilingSchema = z.object({
  fullName: z.string().min(2, "Full name must be at least 2 characters."),
  email: z.string().email("Invalid email address."),
  phone: z.string().min(10, "Phone number seems too short."),
  caseType: z.string().min(1, "Please specify the type of case."),
  caseDescription: z.string().min(50, "Please provide a detailed description of at least 50 characters."),
  document: z.any().optional(),
});

type CaseFilingFormValues = z.infer<typeof caseFilingSchema>;

export default function FileCasePage() {
  const { toast } = useToast();
  const form = useForm<CaseFilingFormValues>({
    resolver: zodResolver(caseFilingSchema),
  });

  function onSubmit(data: CaseFilingFormValues) {
    console.log(data);
    toast({
      title: "Case Submitted Successfully",
      description: "Your case details have been received. We will contact you shortly.",
    });
    form.reset({
        fullName: '',
        email: '',
        phone: '',
        caseType: '',
        caseDescription: '',
        document: null
    });
  }

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-8">
      <header className="text-center">
        <h1 className="text-3xl font-bold font-headline">Case Filing Portal</h1>
        <p className="text-muted-foreground mt-2">Submit your case details securely through our portal.</p>
      </header>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
              <CardDescription>Please provide your contact details.</CardDescription>
            </CardHeader>
            <CardContent className="grid md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Full Name</FormLabel>
                    <FormControl>
                      <Input placeholder="John Doe" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email Address</FormLabel>
                    <FormControl>
                      <Input placeholder="john.doe@example.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem className="md:col-span-2">
                    <FormLabel>Phone Number</FormLabel>
                    <FormControl>
                      <Input placeholder="(123) 456-7890" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Case Details</CardTitle>
              <CardDescription>Describe your legal issue.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <FormField
                control={form.control}
                name="caseType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type of Case</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Copyright Infringement, Contract Dispute" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="caseDescription"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Detailed Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Please describe the situation in as much detail as possible..." {...field} rows={8} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Upload Documents</CardTitle>
              <CardDescription>Attach any relevant files (optional).</CardDescription>
            </CardHeader>
            <CardContent>
                <FormField
                    control={form.control}
                    name="document"
                    render={({ field }) => (
                    <FormItem>
                        <FormLabel>Relevant Document</FormLabel>
                        <FormControl>
                           <Input type="file" onChange={(e) => field.onChange(e.target.files ? e.target.files[0] : null)} />
                        </FormControl>
                        <FormDescription>
                            Please upload contracts, screenshots, or any other supporting evidence.
                        </FormDescription>
                        <FormMessage />
                    </FormItem>
                    )}
                />
            </CardContent>
          </Card>

          <div className="flex justify-end">
            <Button type="submit" size="lg">
              <FilePlus className="mr-2 h-5 w-5" />
              Submit Case
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
