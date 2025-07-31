"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { FilePlus, FileText, Pencil, Trash2 } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const initialTemplates = [
  {
    id: "nda",
    title: "Non-Disclosure Agreement",
    language: "English",
    aiRequired: true,
    description: "A standard NDA to protect confidential information.",
    notes: "Requires review by legal team if modified.",
    styling: { font: 'Helvetica', fontSize: 12, color: '#000000' }
  },
  {
    id: "employment_contract",
    title: "Employment Contract",
    language: "English",
    aiRequired: true,
    description: "Define terms of employment between employer and employee.",
    notes: "",
    styling: { font: 'TimesRoman', fontSize: 12, color: '#000000' }
  },
  {
    id: "simple_will",
    title: "Simple Will",
    language: "English",
    aiRequired: false,
    description: "A simple will without complex trusts or estate planning.",
    notes: "Does not require AI. Standard form.",
    styling: { font: 'Courier', fontSize: 11, color: '#333333' }
  }
];

type DocumentTemplate = typeof initialTemplates[0];

function ManageTemplateDialog({ template, onSave, children }: { template?: DocumentTemplate, onSave: (data: any) => void, children: React.ReactNode }) {
    const [open, setOpen] = useState(false);

    const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        const data = Object.fromEntries(formData.entries());
        // massage data
        data.aiRequired = data.aiRequired === 'on';
        data.styling = {
            font: data.font,
            fontSize: Number(data.fontSize),
            color: data.fontColor
        };
        onSave(data);
        setOpen(false);
    }
    
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {children}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>{template ? "Edit Document Template" : "Add New Document Template"}</DialogTitle>
                    <DialogDescription>
                        Configure the properties for this document template.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="grid max-h-[70vh] grid-cols-1 gap-6 overflow-y-auto p-1 md:grid-cols-2">
                    <div className="space-y-2">
                        <Label htmlFor="title">Document Title</Label>
                        <Input id="title" name="title" defaultValue={template?.title} placeholder="e.g., Non-Disclosure Agreement" required />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="language">Language</Label>
                        <Select name="language" defaultValue={template?.language || "English"}>
                            <SelectTrigger>
                                <SelectValue placeholder="Select language" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="English">English</SelectItem>
                                <SelectItem value="Spanish">Spanish</SelectItem>
                                <SelectItem value="French">French</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="col-span-1 space-y-2 md:col-span-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea id="description" name="description" defaultValue={template?.description} placeholder="A short description of what this document is for."/>
                    </div>
                     <div className="col-span-1 space-y-2 md:col-span-2">
                        <Label htmlFor="notes">Internal Notes</Label>
                        <Textarea id="notes" name="notes" defaultValue={template?.notes} placeholder="Notes for internal team members."/>
                    </div>

                    <div className="col-span-1 flex items-center space-x-2 rounded-md border p-4 md:col-span-2">
                        <Switch id="aiRequired" name="aiRequired" defaultChecked={template?.aiRequired ?? true} />
                        <Label htmlFor="aiRequired" className="flex flex-col gap-1">
                          <span>AI Intervention Required</span>
                          <span className="font-normal text-muted-foreground">Does generating this document require processing by the AI?</span>
                        </Label>
                    </div>
                    
                    <Card className="col-span-1 md:col-span-2">
                        <CardHeader>
                            <CardTitle className="text-base">Styling</CardTitle>
                            <CardDescription className="text-sm">Default look and feel for the generated document.</CardDescription>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                             <div className="space-y-2">
                                <Label htmlFor="font">Font Family</Label>
                                <Select name="font" defaultValue={template?.styling.font || "Helvetica"}>
                                    <SelectTrigger><SelectValue/></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Helvetica">Helvetica</SelectItem>
                                        <SelectItem value="TimesRoman">Times New Roman</SelectItem>
                                        <SelectItem value="Courier">Courier</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="fontSize">Font Size</Label>
                                <Input id="fontSize" name="fontSize" type="number" defaultValue={template?.styling.fontSize || 12} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="fontColor">Font Color</Label>
                                <Input id="fontColor" name="fontColor" type="color" defaultValue={template?.styling.color || "#000000"} className="h-10 p-1" />
                            </div>
                        </CardContent>
                    </Card>

                    <DialogFooter className="col-span-1 mt-4 md:col-span-2">
                        <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                        <Button type="submit">Save Template</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}

export default function ManageDocumentsPage() {
  const [templates, setTemplates] = useState(initialTemplates);

  const handleSave = (data: DocumentTemplate) => {
    // This is a mock save. In a real app, you'd call an API.
    const existingIndex = templates.findIndex(t => t.id === data.id);
    if (existingIndex > -1) {
        const updatedTemplates = [...templates];
        updatedTemplates[existingIndex] = data;
        setTemplates(updatedTemplates);
    } else {
        setTemplates([...templates, { ...data, id: Date.now().toString() }]);
    }
  }

  const handleDelete = (id: string) => {
      // Mock delete
      setTemplates(templates.filter(t => t.id !== id));
  }

  return (
    <div className="p-4 md:p-6 space-y-6">
      <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
            <h1 className="text-3xl font-bold font-headline">Manage Documents</h1>
            <p className="text-muted-foreground">Add, edit, and configure your document templates.</p>
        </div>
        <ManageTemplateDialog onSave={handleSave}>
            <Button><FilePlus className="mr-2"/> Add New Template</Button>
        </ManageTemplateDialog>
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
                                <div className="flex justify-end gap-2">
                                     <ManageTemplateDialog template={template} onSave={handleSave}>
                                        <Button variant="ghost" size="icon">
                                            <Pencil className="h-4 w-4" />
                                            <span className="sr-only">Edit</span>
                                        </Button>
                                    </ManageTemplateDialog>
                                    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => handleDelete(template.id)}>
                                        <Trash2 className="h-4 w-4" />
                                        <span className="sr-only">Delete</span>
                                    </Button>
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
