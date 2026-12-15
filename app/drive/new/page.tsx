
"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@neup/components/ui/button';
import { Input } from '@neup/components/ui/input';
import { Label } from '@neup/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@neup/components/ui/select';
import { ChevronLeft, FilePlus } from 'lucide-react';
import { useToast } from '@neup/core/hooks/useToast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';

export default function NewDriveItemPage() {
    const { toast } = useToast();
    const router = useRouter();

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        const data = Object.fromEntries(formData.entries());

        if (!data.title || !data.category) {
            toast({ variant: "destructive", title: "Missing Fields", description: "Please provide a title and category." });
            return;
        }

        try {
            const res = await fetch('/api/drive', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: data.title,
                    category: data.category,
                    status: 'Placeholder',
                }),
            });
            const json = await res.json();
            if (json.success) {
                toast({ title: "Success", description: "New document placeholder created." });
                router.push(`/drive/${json.data.id}`);
            } else {
                toast({ variant: "destructive", title: "Error", description: json.message || "Failed to create new placeholder." });
            }
        } catch (error) {
            console.error("Error adding document: ", error);
            toast({ variant: "destructive", title: "Error", description: "Failed to create new placeholder." });
        }
    }
    
    return (
        <div className="p-4 md:p-6 space-y-6 max-w-2xl mx-auto">
            <header>
                <Button variant="outline" size="sm" asChild>
                    <Link href="/drive">
                        <ChevronLeft className="mr-2 h-4 w-4" />
                        Back to Drive
                    </Link>
                </Button>
            </header>

            <Card>
                <CardHeader>
                    <CardTitle>Create Document Placeholder</CardTitle>
                    <CardDescription>This creates an entry for a document you plan to upload or manage later.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form id="new-placeholder-form" onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-2">
                            <Label htmlFor="title">Document Title</Label>
                            <Input id="title" name="title" placeholder="e.g., John Doe - Employment Contract" required />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="category">Category</Label>
                            <Select name="category" required>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a document category" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="Contract">Contract</SelectItem>
                                    <SelectItem value="Pleading">Pleading</SelectItem>
                                    <SelectItem value="Evidence">Evidence</SelectItem>
                                    <SelectItem value="Discovery">Discovery</SelectItem>
                                    <SelectItem value="Internal Memo">Internal Memo</SelectItem>
                                    <SelectItem value="Other">Other</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <Button type="submit" className="w-full">
                            <FilePlus className="mr-2 h-4 w-4" />
                            Create Placeholder
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
