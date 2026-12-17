'use client';

import { useState, useCallback } from 'react';
import { Upload, File, CheckCircle2, XCircle, Loader2, Copy, ExternalLink, Calendar, Type } from 'lucide-react';
import { format } from 'date-fns';
import { getAppBasePath } from '@/lib/app-base-path';

interface UploadedFile {
    name: string;
    url: string;
    status: 'uploading' | 'saving_meta' | 'success' | 'error';
    error?: string;
    pathParts?: string[];
}

export default function UploadsPage() {
    const [files, setFiles] = useState<UploadedFile[]>([]);
    const [documentTitle, setDocumentTitle] = useState('');
    const [documentDate, setDocumentDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [isDragging, setIsDragging] = useState(false);

    const uploadFile = async (file: File) => {
        const fileEntry: UploadedFile = {
            name: file.name,
            url: '',
            status: 'uploading',
        };

        setFiles(prev => [...prev, fileEntry]);

        const formData = new FormData();
        formData.append('file', file);
        formData.append('platform', 'legis');

        // Use custom title as 'name' for the CDN file if provided, otherwise file name
        if (documentTitle) {
            formData.append('name', documentTitle);
        }

        try {
            // Step 1: Upload to CDN
            const cdnResponse = await fetch('https://cdn.neupgroup.com/bridge/api/v1/upload', {
                method: 'POST',
                body: formData,
            });

            const cdnData = await cdnResponse.json();

            if (!cdnData.success) {
                throw new Error(cdnData.message || 'CDN Upload failed');
            }

            // Update status to saving metadata
            setFiles(prev =>
                prev.map(f =>
                    f.name === file.name && f.status === 'uploading'
                        ? { ...f, status: 'saving_meta', url: cdnData.url }
                        : f
                )
            );

            // Step 2: Save to Database
            const profile = new URLSearchParams(window.location.search).get('profile');
            const dbResponse = await fetch(`${getAppBasePath()}/bridge/api.v1/documents`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    name: documentTitle || file.name,
                    date: documentDate,
                    url: cdnData.url,
                    profile,
                    details: {
                        originalName: file.name,
                        fileSize: file.size,
                        mimeType: file.type,
                        cdnPath: cdnData.pathParts
                    }
                }),
            });

            const dbData = await dbResponse.json();

            if (!dbData.success) {
                throw new Error(dbData.message || 'Database save failed');
            }

            // Final Success
            setFiles(prev =>
                prev.map(f =>
                    f.name === file.name && (f.status === 'uploading' || f.status === 'saving_meta')
                        ? { ...f, status: 'success', url: cdnData.url, pathParts: cdnData.pathParts }
                        : f
                )
            );

        } catch (error) {
            console.error(error);
            setFiles(prev =>
                prev.map(f =>
                    f.name === file.name && f.status !== 'success'
                        ? { ...f, status: 'error', error: error instanceof Error ? error.message : 'Operation failed' }
                        : f
                )
            );
        }
    };

    const handleFileSelect = (selectedFiles: FileList | null) => {
        if (!selectedFiles) return;

        Array.from(selectedFiles).forEach(file => {
            uploadFile(file);
        });
    };

    const handleDragOver = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(true);
    }, []);

    const handleDragLeave = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
    }, []);

    const handleDrop = useCallback((e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        handleFileSelect(e.dataTransfer.files);
    }, []);

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
    };

    return (
        <div className="p-4 md:p-6 space-y-6 max-w-6xl mx-auto">
            {/* Header */}
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight">Upload Documents</h1>
                <p className="text-muted-foreground">
                    Upload and register documents in the system.
                </p>
            </div>

            {/* Configuration Panel */}
            <div className="rounded-xl border bg-card p-6 space-y-4">
                <h2 className="text-lg font-semibold">Document Details</h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <label className="text-sm font-medium flex items-center gap-2">
                            <Type className="w-4 h-4" />
                            Document Title (Optional)
                        </label>
                        <input
                            type="text"
                            value={documentTitle}
                            onChange={(e) => setDocumentTitle(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border bg-background"
                            placeholder="e.g., Annual Report 2025"
                        />
                        <p className="text-xs text-muted-foreground">
                            If left blank, original filename will be used.
                        </p>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            Document Date
                        </label>
                        <input
                            type="date"
                            value={documentDate}
                            onChange={(e) => setDocumentDate(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border bg-background"
                        />
                        <p className="text-xs text-muted-foreground">
                            The official date of the document.
                        </p>
                    </div>
                </div>
            </div>

            {/* Upload Area */}
            <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`
          relative rounded-xl border-2 border-dashed p-12 text-center transition-all cursor-pointer
          ${isDragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50'}
        `}
                onClick={() => document.getElementById('file-upload')?.click()}
            >
                <input
                    type="file"
                    multiple // You can keep multiple if you want to allow batch uploads, they will all inherit the same Date/Title setting though!
                    onChange={(e) => handleFileSelect(e.target.files)}
                    className="hidden" // Hidden input, triggered by div click
                    id="file-upload"
                />
                <div className="flex flex-col items-center gap-4">
                    <div className="p-4 rounded-full bg-primary/10">
                        <Upload className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                        <p className="text-lg font-medium">
                            Drop documents here or click to browse
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                            PDFs, Images, Office Docs supported
                        </p>
                    </div>
                </div>
            </div>

            {/* Uploaded Files List */}
            {files.length > 0 && (
                <div className="rounded-xl border bg-card p-6 space-y-4">
                    <h2 className="text-lg font-semibold">Upload Status</h2>
                    <div className="space-y-3">
                        {files.map((file, index) => (
                            <div
                                key={index}
                                className="flex items-center gap-4 p-4 rounded-lg border bg-background"
                            >
                                <div className="flex-shrink-0">
                                    <File className="w-8 h-8 text-muted-foreground" />
                                </div>

                                <div className="flex-1 min-w-0">
                                    <p className="font-medium truncate">{file.name}</p>

                                    <div className="flex items-center gap-2 text-sm">
                                        {file.status === 'uploading' && <span className="text-blue-500">Uploading to CDN...</span>}
                                        {file.status === 'saving_meta' && <span className="text-yellow-500">Saving to Database...</span>}
                                        {file.status === 'success' && <span className="text-green-500">Completed</span>}
                                        {file.status === 'error' && <span className="text-red-500">{file.error}</span>}
                                    </div>

                                    {file.status === 'success' && file.url && (
                                        <div className="flex items-center gap-2 mt-1">
                                            <a
                                                href={file.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-sm text-primary hover:underline truncate flex items-center gap-1"
                                            >
                                                {file.url}
                                                <ExternalLink className="w-3 h-3 flex-shrink-0" />
                                            </a>
                                            <button
                                                onClick={() => copyToClipboard(file.url)}
                                                className="p-1 hover:bg-accent rounded"
                                                title="Copy URL"
                                            >
                                                <Copy className="w-4 h-4" />
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="flex-shrink-0">
                                    {(file.status === 'uploading' || file.status === 'saving_meta') && (
                                        <Loader2 className="w-5 h-5 text-primary animate-spin" />
                                    )}
                                    {file.status === 'success' && (
                                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                                    )}
                                    {file.status === 'error' && (
                                        <XCircle className="w-5 h-5 text-destructive" />
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
