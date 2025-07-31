"use client";

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ChevronLeft, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// Mock data, in a real app you'd fetch this.
const initialTemplate = {
    id: "nda",
    title: "Non-Disclosure Agreement",
    language: "English",
    aiRequired: true,
    description: "A standard NDA to protect confidential information.",
    notes: "Requires review by legal team if modified.",
    styling: { font: 'Helvetica', fontSize: 12, color: '#000000' }
};

export default function EditDocumentPage({ params }: { params: { id: string }}) {
    const { toast } = useToast();
    const [template, setTemplate] = useState(initialTemplate);

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        // In a real app, you would submit this data to your backend.
        toast({ title: "Success", description: "Template details saved successfully." });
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
                    <p className="text-muted-foreground">Editing template: <span className="font-semibold text-foreground">{template.title}</span></p>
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
                    <Switch id="aiRequired" name="aiRequired" defaultChecked={template?.aiRequired ?? true} />
                    <Label htmlFor="aiRequired" className="flex flex-col gap-1">
                        <span>AI Intervention Required</span>
                        <span className="font-normal text-muted-foreground">Does generating this document require processing by the AI?</span>
                    </Label>
                </div>
                
                <Card className="col-span-1 md:col-span-2">
                    <CardHeader>
                        <CardTitle className="text-base">Styling</CardTitle>
                        <CardDescription className="text-sm">Default look and feel for the generated document.</CardDescription>
                    </CardHeader>
                    <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                            <div className="space-y-2">
                            <Label htmlFor="font">Font Family</Label>
                            <Select name="font" defaultValue={template?.styling.font || "Helvetica"}>
                                <SelectTrigger><SelectValue/></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Helvetica">Helvetica</SelectItem>
                                    <SelectItem value="TimesRoman">Times New Roman</SelectItem>
                                    <SelectItem value="Courier">Courier</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="fontSize">Font Size</Label>
                            <Input id="fontSize" name="fontSize" type="number" defaultValue={template?.styling.fontSize || 12} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="fontColor">Font Color</Label>
                            <Input id="fontColor" name="fontColor" type="color" defaultValue={template?.styling.color || "#000000"} className="h-10 p-1" />
                        </div>
                    </CardContent>
                </Card>
            </form>
        </div>
    );
}