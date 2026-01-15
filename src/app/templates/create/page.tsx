import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Plus } from 'lucide-react';

export default function CreateDocumentPage() {
    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" asChild>
                    <Link href="/root/document">
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                </Button>
                <div className="flex-1">
                    <h1 className="text-2xl font-bold font-headline">Create New Document</h1>
                </div>
                <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Create
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>New Document Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="title">Document Title</Label>
                        <Input id="title" placeholder="e.g. Non-Disclosure Agreement" />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="content">Initial Content</Label>
                        <Textarea
                            id="content"
                            className="min-h-[400px] font-mono"
                            placeholder="Start typing your document..."
                        />
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
