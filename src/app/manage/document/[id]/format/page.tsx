"use client";

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Save, Copy, ChevronLeft } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useToast } from '@/hooks/use-toast';

// Dynamically import the editor to avoid SSR issues.
const Editor = dynamic(() => import('react-simple-wysiwyg').then(mod => mod.default), { ssr: false });

const placeholderTags = [
    { tag: "{{ai.intervene}}", description: "Where AI should add content." },
    { tag: "{{form.full_name}}", description: "The client's full name." },
    { tag: "{{form.address}}", description: "The client's address." },
    { tag: "{{form.case_description}}", description: "The user-provided case description." },
    { tag: "{{form.date}}", description: "The current date." },
];

export default function TemplateEditorPage({ params }: { params: { id: string }}) {
    const { toast } = useToast();
    const { id } = params;
    const [html, setHtml] = useState('<h1>New Document Template</h1><p>Start writing your document here...</p><p>{{ai.intervene}}</p>');
    const [templateName, setTemplateName] = useState("My New Template");

    function onChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
        setHtml(e.target.value);
    }
    
    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast({
            title: "Copied to clipboard",
            description: text,
        });
    }

    const handleSave = () => {
        // In a real app, you would save the `html` and `templateName` to your database.
        console.log({ templateId: id, name: templateName, format: html });
        toast({
            title: "Template Saved",
            description: `The format for "${templateName}" has been updated.`
        })
    }

    return (
        <div className="p-4 md:p-6 space-y-6">
            <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                     <Button variant="outline" size="sm" asChild>
                        <Link href={`/manage/document/${id}`}>
                            <ChevronLeft className="mr-2 h-4 w-4" />
                            Back to Template
                        </Link>
                    </Button>
                    <h1 className="text-3xl font-bold font-headline mt-2">Template Editor</h1>
                    <p className="text-muted-foreground">Editing the format for template: <span className="font-semibold text-foreground">{templateName}</span></p>
                </div>
                 <Button onClick={handleSave}>
                    <Save className="mr-2 h-4 w-4" />
                    Save Template
                </Button>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                    <Card>
                        <CardHeader>
                           <CardTitle>Document Content</CardTitle>
                           <CardDescription>Use the editor below to define the structure and content of your document. You can use placeholders to insert dynamic data.</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <Editor 
                                value={html} 
                                onChange={onChange}
                                containerProps={{ style: { height: '600px', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)' } }}
                             />
                        </CardContent>
                    </Card>
                </div>
                <div>
                    <Card>
                        <CardHeader>
                            <CardTitle>Placeholders</CardTitle>
                            <CardDescription>Click to copy and then paste these into the editor.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2">
                           {placeholderTags.map(item => (
                               <div key={item.tag} className="flex items-center justify-between p-2 border rounded-md bg-muted/50">
                                   <div>
                                       <p className="font-mono text-sm text-primary">{item.tag}</p>
                                       <p className="text-xs text-muted-foreground">{item.description}</p>
                                   </div>
                                   <Button variant="ghost" size="icon" onClick={() => copyToClipboard(item.tag)}>
                                       <Copy className="h-4 w-4"/>
                                       <span className="sr-only">Copy</span>
                                   </Button>
                               </div>
                           ))}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
