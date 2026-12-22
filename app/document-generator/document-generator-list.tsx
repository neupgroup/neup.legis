
"use client";

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Button } from '@neup/components/ui/button';
import { useToast } from '@neup/core/hooks/useToast';
import { FileText } from 'lucide-react';
import { Skeleton } from '@neup/components/ui/skeleton';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

interface Template {
  id: string;
  routeSlug: string;
  title: string;
  description: string;
}

// Renders the document generator catalog after URL search parameters are available.
export default function DocumentGeneratorList() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const profileId = searchParams.get('profile');
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState(true);

  useEffect(() => {
    const fetchTemplates = async () => {
      setLoadingTemplates(true);
      try {
        const basePath = process.env.NEXT_PUBLIC_APP_BASEPATH ?? '/legis';
        const res = await fetch(`${basePath}/bridge/api.v1/templates`);
        const json = await res.json();
        if (json.success) {
          const templatesData = json.result.map((t: any) => ({
            id: t.id,
            routeSlug: t.routeSlug,
            title: t.title || 'Untitled',
            description: t.description || 'No description available.',
          }));
          setTemplates(templatesData);
        } else {
          toast({
            variant: 'destructive',
            title: 'Error fetching templates',
            description: json.message || 'Could not load document templates from the database.',
          });
        }
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error fetching templates',
          description: 'Could not load document templates from the database.',
        });
      } finally {
        setLoadingTemplates(false);
      }
    };

    fetchTemplates();
  }, [toast]);

  return (
    <div className="p-4 md:p-6 space-y-6">
      <header>
        <h1 className="text-3xl font-bold font-headline">Document Generator</h1>
        <p className="text-muted-foreground">Choose a template to start generating legal documents.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>Document Templates</CardTitle>
          <CardDescription>Choose from a list of standard legal document templates to get started.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {loadingTemplates ? (
            [...Array(6)].map((_, i) => (
              <Card key={i}>
                <CardHeader><Skeleton className="h-6 w-3/4" /></CardHeader>
                <CardContent><Skeleton className="h-10 w-full" /></CardContent>
                <CardFooter><Skeleton className="h-10 w-full" /></CardFooter>
              </Card>
            ))
          ) : (
            templates.map((template) => (
              <Link key={template.id} href={`/document-generator/${template.routeSlug}${profileId ? `?profile=${encodeURIComponent(profileId)}` : ''}`} className="block hover:shadow-lg transition-shadow rounded-lg">
                <Card 
                  className="cursor-pointer flex flex-col h-full"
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
                    <Button variant="outline" className="w-full">View Template</Button>
                  </CardFooter>
                </Card>
              </Link>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
