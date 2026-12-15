"use client";

import Link from 'next/link';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Plus, FileText, Search } from 'lucide-react';
import { Input } from '@neup/components/ui/input';

const templates = [
    { id: 1, title: 'Non-Disclosure Agreement', category: 'Corporate', description: 'Standard NDA for business discussions.' },
    { id: 2, title: 'Employment Contract', category: 'HR', description: 'Full-time employment agreement template.' },
    { id: 3, title: 'Lease Agreement', category: 'Real Estate', description: 'Residential property lease agreement.' },
    { id: 4, title: 'Service Agreement', category: 'Services', description: 'General contract for service providers.' },
    { id: 5, title: 'Privacy Policy', category: 'Legal', description: 'Website privacy policy compliant with GDPR.' },
    { id: 6, title: 'Terms of Use', category: 'Legal', description: 'Standard terms of use for web applications.' },
];

export default function TemplatesPage() {
    return (
        <div className="p-4 md:p-6 space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-3xl font-bold font-headline">Templates</h1>
                    <p className="text-muted-foreground mt-2">Browse and use legal templates for your documents.</p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="relative w-full md:w-64">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Search templates..."
                            className="w-full bg-background pl-8"
                        />
                    </div>
                    <Button asChild>
                        <Link href="/templates/create">
                            <Plus className="mr-2 h-4 w-4" />
                            Create Template
                        </Link>
                    </Button>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {templates.map((template) => (
                    <Card key={template.id} className="group hover:shadow-md transition-all cursor-pointer border-muted bg-card">
                        <CardHeader>
                            <div className="flex items-start justify-between">
                                <div className="p-2 bg-primary/10 rounded-lg text-primary mb-2">
                                    <FileText className="h-6 w-6" />
                                </div>
                                <span className="text-xs font-medium px-2 py-1 bg-muted rounded-full text-muted-foreground">
                                    {template.category}
                                </span>
                            </div>
                            <CardTitle className="text-lg group-hover:text-primary transition-colors">{template.title}</CardTitle>
                            <CardDescription className="line-clamp-2">
                                {template.description}
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button variant="outline" className="w-full" asChild>
                                <Link href={`/templates/${template.id}`}>Use Template</Link>
                            </Button>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}
