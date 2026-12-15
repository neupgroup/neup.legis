"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@neup/components/ui/button';
import { Input } from '@neup/components/ui/input';
import { Label } from '@neup/components/ui/label';
import { Switch } from '@neup/components/ui/switch';
import { Textarea } from '@neup/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@neup/components/ui/select';
import { ChevronLeft, FilePlus } from 'lucide-react';
import { useToast } from '@neup/core/hooks/useToast';

export default function NewDocumentPage() {
    const { toast } = useToast();
    const router = useRouter();

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        const data = Object.fromEntries(formData.entries());

        const newTemplate = {
            title: data.title,
            language: data.language,
            description: data.description,
            notes: data.notes,
            aiRequired: data.aiRequired === 'on',
            format: '<h1>New Document Template</h1><p>Start writing your document here...</p><p>{{ai.intervene}}</p>',
        };

        try {
            const res = await fetch('/api/templates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newTemplate),
            });
            const json = await res.json();
            if (json.success) {
                toast({ title: "Success", description: "New template created successfully." });
                router.push(`/manage/document/${json.data.id}`);
            } else {
                toast({ variant: "destructive", title: "Error", description: json.message || "Failed to create new template." });
            }
        } catch (error) {
            console.error("Error adding document: ", error);
            toast({ variant: "destructive", title: "Error", description: "Failed to create new template." });
        }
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
                    <h1 className="text-3xl font-bold font-headline mt-2">New Template</h1>
                    <p className="text-muted-foreground">Create a new document template from scratch.</p>
                </div>
                 <Button form="new-template-form" type="submit">
                    <FilePlus className="mr-2 h-4 w-4" />
                    Create Template
                </Button>
            </header>
            
            <form id="new-template-form" onSubmit={handleSubmit} className="grid max-w-4xl grid-cols-1 gap-6 p-1 md:grid-cols-2">
                <div className="space-y-2">
                    <Label htmlFor="title">Document Title</Label>
                    <Input id="title" name="title" placeholder="e.g., Non-Disclosure Agreement" required />
                </div>
                    <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Select name="language" defaultValue="English">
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
                    <Textarea id="description" name="description" placeholder="A short description of what this document is for."/>
                </div>
                    <div className="col-span-1 space-y-2 md:col-span-2">
                    <Label htmlFor="notes">Internal Notes</Label>
                    <Textarea id="notes" name="notes" placeholder="Notes for internal team members."/>
                </div>

                <div className="col-span-1 flex items-center space-x-2 rounded-md border p-4 md:col-span-2">
                    <Switch id="aiRequired" name="aiRequired" defaultChecked={true} />
                    <Label htmlFor="aiRequired" className="flex flex-col gap-1">
                        <span>AI Intervention Required</span>
                        <span className="font-normal text-muted-foreground">Does generating this document require processing by the AI?</span>
                    </Label>
                </div>
            </form>
        </div>
    );
}
