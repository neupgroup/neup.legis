
"use client";

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Input } from '@neup/components/ui/input';
import { Label } from '@neup/components/ui/label';
import { Switch } from '@neup/components/ui/switch';
import { Textarea } from '@neup/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@neup/components/ui/select';
import { ChevronLeft, Save, FileSignature, ChevronRight } from 'lucide-react';
import { useToast } from '@neup/core/hooks/useToast';
import { Skeleton } from '@neup/components/ui/skeleton';

interface Template {
    id: string;
    title: string;
    language: string;
    aiRequired: boolean;
    description: string;
    notes: string;
}

export default function EditDocumentPage(props: { params: Promise<{ id: string }> }) {
    const { id } = use(props.params);
    const { toast } = useToast();
    const [template, setTemplate] = useState<Template | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (id) {
            const fetchTemplate = async () => {
                setLoading(true);
                try {
                    const res = await fetch(`/api/templates/${id}`);
                    const json = await res.json();
                    if (json.success) {
                        setTemplate(json.data);
                    } else {
                        toast({ variant: "destructive", title: "Error", description: json.message || "Template not found." });
                    }
                } catch (error) {
                    toast({ variant: "destructive", title: "Error", description: "Failed to fetch template." });
                } finally {
                    setLoading(false);
                }
            };
            fetchTemplate();
        }
    }, [id, toast]);

    const handleSwitchChange = (checked: boolean) => {
        if (template) {
            setTemplate({ ...template, aiRequired: checked });
        }
    }

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!template) return;

        const formData = new FormData(event.currentTarget);
        const data = {
            title: formData.get('title') as string,
            language: formData.get('language') as string,
            description: formData.get('description') as string,
            notes: formData.get('notes') as string,
            aiRequired: template.aiRequired,
        };

        try {
            const res = await fetch(`/api/templates/${id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data),
            });
            const json = await res.json();
            if (json.success) {
                setTemplate(json.data);
                toast({ title: "Success", description: "Template details saved successfully." });
            } else {
                toast({ variant: "destructive", title: "Error", description: json.message || "Failed to save template." });
            }
        } catch (error) {
            toast({ variant: "destructive", title: "Error", description: "Failed to save template." });
        }
    }

    if (loading) {
        return (
             <div className="p-4 md:p-6 space-y-6">
                 <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                     <div>
                         <Skeleton className="h-8 w-32" />
                         <Skeleton className="h-8 w-48 mt-2" />
                         <Skeleton className="h-4 w-64 mt-2" />
                     </div>
                     <Skeleton className="h-10 w-32" />
                 </header>
                 <div className="grid max-w-4xl grid-cols-1 gap-6 p-1 md:grid-cols-2">
                     <div className="space-y-2">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-10 w-full" />
                     </div>
                     <div className="space-y-2">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-10 w-full" />
                     </div>
                      <div className="col-span-1 space-y-2 md:col-span-2">
                        <Skeleton className="h-4 w-20" />
                        <Skeleton className="h-20 w-full" />
                     </div>
                 </div>
            </div>
        )
    }
    
    return (
        <div className="p-4 md:p-6 space-y-6">
            <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <Button variant="outline" size="sm" asChild>
                        <Link href="/manage/document">
                            <ChevronLeft className="mr-2 h-4 w-4" />
                            Back to Documents
                        </Link>
                    </Button>
                    <h1 className="text-3xl font-bold font-headline mt-2">Edit Template</h1>
                    <p className="text-muted-foreground">Editing template: <span className="font-semibold text-foreground">{template?.title}</span></p>
                </div>
                 <Button form="edit-template-form" type="submit">
                    <Save className="mr-2 h-4 w-4" />
                    Save Changes
                </Button>
            </header>
            
            <form id="edit-template-form" onSubmit={handleSubmit} className="grid max-w-4xl grid-cols-1 gap-6 p-1 md:grid-cols-2">
                <div className="space-y-2">
                    <Label htmlFor="title">Document Title</Label>
                    <Input id="title" name="title" defaultValue={template?.title} placeholder="e.g., Non-Disclosure Agreement" required />
                </div>
                    <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Select name="language" defaultValue={template?.language || "English"}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select language" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="English">English</SelectItem>
                            <SelectItem value="Spanish">Spanish</SelectItem>
                            <SelectItem value="French">French</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="col-span-1 space-y-2 md:col-span-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea id="description" name="description" defaultValue={template?.description} placeholder="A short description of what this document is for."/>
                </div>
                    <div className="col-span-1 space-y-2 md:col-span-2">
                    <Label htmlFor="notes">Internal Notes</Label>
                    <Textarea id="notes" name="notes" defaultValue={template?.notes} placeholder="Notes for internal team members."/>
                </div>

                <div className="col-span-1 flex items-center space-x-2 rounded-md border p-4 md:col-span-2">
                    <Switch 
                        id="aiRequired" 
                        name="aiRequired" 
                        checked={template?.aiRequired} 
                        onCheckedChange={handleSwitchChange}
                    />
                    <Label htmlFor="aiRequired" className="flex flex-col gap-1">
                        <span>AI Intervention Required</span>
                        <span className="font-normal text-muted-foreground">Does generating this document require processing by the AI?</span>
                    </Label>
                </div>
                
                <Card className="col-span-1 md:col-span-2">
                    <CardHeader>
                        <CardTitle>Document Format</CardTitle>
                        <CardDescription>
                            Define the structure, content, and placeholders for this document. This includes the text, layout, and where dynamic data should be inserted.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button asChild>
                            <Link href={`/manage/document/${id}/format`}>
                                <FileSignature className="mr-2 h-4 w-4" />
                                Edit Document Format
                                <ChevronRight className="ml-auto h-4 w-4" />
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </form>
        </div>
    );
}
