
"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@neup/components/ui/table';
import { Badge } from '@neup/components/ui/badge';
import { ShieldAlert, FileWarning } from 'lucide-react';
import { useToast } from '@neup/core/hooks/useToast';
import { formatDistanceToNow } from 'date-fns';
import { Skeleton } from '@neup/components/ui/skeleton';

interface ErrorLog {
  id: string;
  message: string;
  context?: Record<string, any>;
  createdAt: string;
}

export default function ErrorLogsPage() {
  const [errorLogs, setErrorLogs] = useState<ErrorLog[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const res = await fetch('/api/error-logs');
        const json = await res.json();
        if (json.success) {
          setErrorLogs(json.data);
        } else {
          toast({ variant: "destructive", title: "Fetch Error", description: json.message });
        }
      } catch (error) {
        console.error("Failed to fetch error logs:", error);
        toast({ variant: "destructive", title: "Fetch Error", description: "Could not load error logs." });
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, [toast]);

  return (
    <div className="p-4 md:p-6 space-y-6">
      <header>
          <h1 className="text-3xl font-bold font-headline">Application Error Logs</h1>
          <p className="text-muted-foreground">A real-time stream of errors occurring in the application.</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-destructive"/>
            <span>Error Stream</span>
          </CardTitle>
          <CardDescription>
            This list automatically updates with new errors as they are logged.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[150px]">Timestamp</TableHead>
                        <TableHead>Error Message</TableHead>
                        <TableHead>Context</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {loading ? (
                       [...Array(5)].map((_, i) => (
                           <TableRow key={i}>
                               <TableCell><Skeleton className="h-4 w-full"/></TableCell>
                               <TableCell><Skeleton className="h-4 w-full"/></TableCell>
                               <TableCell><Skeleton className="h-4 w-2/3"/></TableCell>
                           </TableRow>
                       ))
                    ) : errorLogs.length > 0 ? (
                        errorLogs.map((log) => (
                            <TableRow key={log.id}>
                                <TableCell className="text-xs text-muted-foreground">
                                     {log.createdAt ? `${formatDistanceToNow(new Date(log.createdAt))} ago` : 'N/A'}
                                </TableCell>
                                <TableCell className="font-mono text-sm text-destructive">{log.message}</TableCell>
                                <TableCell>
                                    {log.context && Object.keys(log.context).length > 0 && (
                                        <Badge variant="outline">{log.context.source}</Badge>
                                    )}
                                </TableCell>
                            </TableRow>
                        ))
                    ) : (
                        <TableRow>
                            <TableCell colSpan={3} className="h-24 text-center">
                                <FileWarning className="mx-auto h-12 w-12 text-muted-foreground"/>
                                <p className="text-muted-foreground mt-2">No errors logged yet. Everything looks stable!</p>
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
