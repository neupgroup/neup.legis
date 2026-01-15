import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, FileText } from 'lucide-react';

export default function DocumentsPage() {
    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold font-headline">Documents</h1>
                    <p className="text-muted-foreground">Manage your legal documents.</p>
                </div>
                <Button asChild>
                    <Link href="/root/document/create">
                        <Plus className="mr-2 h-4 w-4" />
                        New Document
                    </Link>
                </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {/* Placeholder for document list */}
                {[1, 2, 3].map((i) => (
                    <Card key={i} className="hover:bg-muted/50 transition-colors">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Contract Agreement {i}
                            </CardTitle>
                            <FileText className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">Draft</div>
                            <p className="text-xs text-muted-foreground">
                                Last updated 2 hours ago
                            </p>
                            <Button variant="link" className="px-0 mt-4" asChild>
                                <Link href={`/root/document/${i}`}>View Details</Link>
                            </Button>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    );
}
