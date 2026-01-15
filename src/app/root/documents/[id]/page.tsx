import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Edit } from 'lucide-react';

export default function DocumentDetailsPage({ params }: { params: { id: string } }) {
    return (
        <div className="space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" asChild>
                    <Link href="/root/document">
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                </Button>
                <div className="flex-1">
                    <h1 className="text-2xl font-bold font-headline">Contract Agreement {params.id}</h1>
                    <p className="text-muted-foreground">Document Details</p>
                </div>
                <Button asChild>
                    <Link href={`/root/document/${params.id}/edit`}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit Document
                    </Link>
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Content Preview</CardTitle>
                </CardHeader>
                <CardContent className="min-h-[400px] prose dark:prose-invert max-w-none">
                    <p>
                        This is a placeholder for the content of document {params.id}. In a real application, this would render the full legal text.
                    </p>
                    <h3>1. Parties</h3>
                    <p>
                        This agreement is made between Party A and Party B...
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
