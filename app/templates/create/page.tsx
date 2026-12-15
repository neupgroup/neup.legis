import Link from 'next/link';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Input } from '@neup/components/ui/input';
import { Label } from '@neup/components/ui/label';
import { Textarea } from '@neup/components/ui/textarea';
import { ArrowLeft, Plus } from 'lucide-react';

export default function CreateTemplatePage() {
    return (
        <div className="p-4 md:p-6 space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" asChild>
                    <Link href="/templates">
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                </Button>
                <div className="flex-1">
                    <h1 className="text-2xl font-bold font-headline">Create New Template</h1>
                </div>
                <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Create
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>New Template Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="title">Template Title</Label>
                        <Input id="title" placeholder="e.g. Non-Disclosure Agreement" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="category">Category</Label>
                        <Input id="category" placeholder="e.g. Corporate, HR" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="content">Initial Content</Label>
                        <Textarea
                            id="content"
                            className="min-h-[400px] font-mono"
                            placeholder="Start typing your template content..."
                        />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
