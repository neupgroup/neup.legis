import Link from 'next/link';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@neup/components/ui/card';
import { ArrowLeft, Edit } from 'lucide-react';

export default function TemplateDetailsPage({ params }: { params: { id: string } }) {
    return (
        <div className="p-4 md:p-6 space-y-6">
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" asChild>
                    <Link href="/templates">
                        <ArrowLeft className="h-4 w-4" />
                    </Link>
                </Button>
                <div className="flex-1">
                    <h1 className="text-2xl font-bold font-headline">Template {params.id}</h1>
                    <p className="text-muted-foreground">Template Details</p>
                </div>
                <Button asChild>
                    <Link href={`/templates/${params.id}/edit`}>
                        <Edit className="mr-2 h-4 w-4" />
                        Edit Template
                    </Link>
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Content Preview</CardTitle>
                </CardHeader>
                <CardContent className="min-h-[400px] prose dark:prose-invert max-w-none">
                    <p>
                        This is a placeholder for the content of template {params.id}. In a real application, this would render the full legal text.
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
