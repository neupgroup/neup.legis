import { Suspense } from 'react';
import { Skeleton } from '@neup/components/ui/skeleton';
import DocumentGeneratorList from './document-generator-list';

// Wraps the client catalog in Suspense so Next.js can prerender the route safely.
export default function DocumentGeneratorPage() {
    return <Suspense fallback={<DocumentGeneratorSkeleton />}><DocumentGeneratorList /></Suspense>;
}

// Shows the document generator layout while URL parameters and templates load.
function DocumentGeneratorSkeleton() {
    return <main className="space-y-6 p-4 md:p-6"><div className="space-y-2"><Skeleton className="h-9 w-64" /><Skeleton className="h-5 w-96 max-w-full" /></div><section className="rounded-xl border bg-card p-6"><Skeleton className="mb-6 h-7 w-56" /><div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{[0, 1, 2, 3, 4, 5].map((item) => <Skeleton key={item} className="h-48 w-full rounded-lg" />)}</div></section></main>;
}
