"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent } from '@neup/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@neup/components/ui/table';
import { Badge } from '@neup/components/ui/badge';
import { FilePlus, FileText, Pencil, Trash2, FileSignature } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@neup/components/ui/alert-dialog"
import { useToast } from '@neup/core/hooks/useToast';

interface Template {
  id: string;
  title: string;
  language: string;
  aiRequired: boolean;
}

export default function ManageDocumentsPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const res = await fetch('/api/templates');
        const json = await res.json();
        if (json.success) {
          const templatesData = json.data.map((t: any) => ({
            id: t.id,
            title: t.title,
            language: t.language || 'English',
            aiRequired: t.aiRequired || false,
          }));
          setTemplates(templatesData);
        }
      } catch (error) {
        console.error("Failed to fetch templates:", error);
      }
    };
    fetchTemplates();
  }, []);

  const handleDelete = async (id: string) => {
      try {
        const res = await fetch(`/api/templates/${id}`, { method: 'DELETE' });
        const json = await res.json();
        if (json.success) {
          setTemplates(templates.filter(t => t.id !== id));
          toast({ title: "Success", description: "Template deleted successfully." });
        } else {
          toast({ variant: "destructive", title: "Error", description: json.message || "Failed to delete template." });
        }
      } catch (error) {
        toast({ variant: "destructive", title: "Error", description: "Failed to delete template." });
      }
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
            <h1 className="text-3xl font-bold font-headline">Manage Documents</h1>
            <p className="text-muted-foreground">Add, edit, and configure your document templates.</p>
        </div>
        <Button asChild>
            <Link href="/manage/document/new">
                <FilePlus className="mr-2"/> Add New Template
            </Link>
        </Button>
      </header>

      <Card>
        <CardContent className="p-0">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Language</TableHead>
                        <TableHead>AI Required</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {templates.map((template) => (
                        <TableRow key={template.id}>
                            <TableCell className="font-medium flex items-center gap-3">
                                <FileText className="w-5 h-5 text-muted-foreground"/>
                                {template.title}
                            </TableCell>
                            <TableCell>{template.language}</TableCell>
                            <TableCell>
                                <Badge variant={template.aiRequired ? "default" : "secondary"}>
                                    {template.aiRequired ? "Yes" : "No"}
                                </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                                <div className="flex justify-end gap-1">
                                     <Button asChild variant="ghost" size="icon">
                                        <Link href={`/manage/document/${template.id}/format`} title="Edit Format">
                                            <FileSignature className="h-4 w-4" />
                                            <span className="sr-only">Edit Format</span>
                                        </Link>
                                    </Button>
                                    <Button asChild variant="ghost" size="icon">
                                        <Link href={`/manage/document/${template.id}`} title="Edit General Info">
                                            <Pencil className="h-4 w-4" />
                                            <span className="sr-only">Edit</span>
                                        </Link>
                                    </Button>
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                            <Trash2 className="h-4 w-4" />
                                            <span className="sr-only">Delete</span>
                                        </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                          <AlertDialogDescription>
                                            This action cannot be undone. This will permanently delete this template.
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                                          <AlertDialogAction onClick={() => handleDelete(template.id)}>Continue</AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </CardContent>
      </Card>
    </div>
  );
}
