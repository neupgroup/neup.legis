
"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { FilePlus, Folder, MoreHorizontal, ChevronRight } from 'lucide-react';
import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
import { db } from '@/lib/firebase';
import { useToast } from '@/core/hooks/use-toast';
import { format } from 'date-fns';
import { Skeleton } from '@/components/ui/skeleton';

interface DriveItem {
  id: string;
  title: string;
  category: string;
  status: 'Placeholder' | 'Uploaded';
  createdAt: { seconds: number; nanoseconds: number; };
}

export default function DrivePage() {
  const [items, setItems] = useState<DriveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const q = query(collection(db, "drive_items"), orderBy("createdAt", "desc"));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
        const itemsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DriveItem));
        setItems(itemsData);
        setLoading(false);
    }, (error) => {
        console.error("Failed to fetch drive items:", error);
        toast({ variant: "destructive", title: "Fetch Error", description: "Could not load drive items." });
        setLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  return (
    <div className="p-4 md:p-6 space-y-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
            <h1 className="text-3xl font-bold font-headline">Drive</h1>
            <p className="text-muted-foreground">Manage your case files, documents, and tasks.</p>
        </div>
        <Button asChild>
            <Link href="/drive/new">
                <FilePlus className="mr-2"/> Create Placeholder
            </Link>
        </Button>
      </header>

      <Card>
        <CardHeader>
          <CardTitle>All Items</CardTitle>
          <CardDescription>A list of all documents and placeholders in your drive.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Date Created</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {loading ? (
                       [...Array(5)].map((_, i) => (
                           <TableRow key={i}>
                               <TableCell><Skeleton className="h-4 w-40"/></TableCell>
                               <TableCell><Skeleton className="h-4 w-24"/></TableCell>
                               <TableCell><Skeleton className="h-6 w-20 rounded-full"/></TableCell>
                               <TableCell><Skeleton className="h-4 w-32"/></TableCell>
                               <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto rounded-md"/></TableCell>
                           </TableRow>
                       ))
                    ) : items.length > 0 ? (
                        items.map((item) => (
                            <TableRow key={item.id}>
                                <TableCell className="font-medium flex items-center gap-3">
                                    <Folder className="w-5 h-5 text-muted-foreground"/>
                                    {item.title}
                                </TableCell>
                                <TableCell>
                                  <Badge variant="outline">{item.category}</Badge>
                                </TableCell>
                                <TableCell>
                                    <Badge variant={item.status === 'Uploaded' ? "default" : "secondary"}>
                                        {item.status}
                                    </Badge>
                                </TableCell>
                                 <TableCell className="text-sm text-muted-foreground">
                                    {item.createdAt ? format(new Date(item.createdAt.seconds * 1000), 'PPP') : 'N/A'}
                                </TableCell>
                                <TableCell className="text-right">
                                    <Button asChild variant="ghost" size="sm">
                                      <Link href={`/drive/${item.id}`}>
                                        View <ChevronRight className="h-4 w-4 ml-2"/>
                                      </Link>
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))
                    ) : (
                         <TableRow>
                            <TableCell colSpan={5} className="h-48 text-center">
                                <Folder className="mx-auto h-12 w-12 text-muted-foreground"/>
                                <p className="text-muted-foreground mt-4">No documents yet.</p>
                                <p className="text-sm text-muted-foreground">Create a placeholder to get started.</p>
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </CardContent>
      </Card>
    </div>
  );
}
