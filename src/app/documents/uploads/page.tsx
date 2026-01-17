'use client';

import { useState, useCallback } from 'react';
import { Upload, File, CheckCircle2, XCircle, Loader2, Copy, ExternalLink } from 'lucide-react';

interface UploadedFile {
    name: string;
    url: string;
    status: 'uploading' | 'success' | 'error';
    error?: string;
    pathParts?: string[];
}

export default function UploadsPage() {
    const [files, setFiles] = useState<UploadedFile[]>([]);
    const [customName, setCustomName] = useState('');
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

        if (customName) {
            formData.append('name', customName);
        }

        try {
            const response = await fetch('https://cdn.neupgroup.com/bridge/api/v1/upload', {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();

            if (data.success) {
                setFiles(prev =>
                    prev.map(f =>
                        f.name === file.name && f.status === 'uploading'
                            ? { ...f, status: 'success', url: data.url, pathParts: data.pathParts }
                            : f
                    )
                );
            } else {
                setFiles(prev =>
                    prev.map(f =>
                        f.name === file.name && f.status === 'uploading'
                            ? { ...f, status: 'error', error: data.message || 'Upload failed' }
                            : f
                    )
                );
            }
        } catch (error) {
            setFiles(prev =>
                prev.map(f =>
                    f.name === file.name && f.status === 'uploading'
                        ? { ...f, status: 'error', error: error instanceof Error ? error.message : 'Network error' }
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
                <h1 className="text-3xl font-bold tracking-tight">Upload Files</h1>
                <p className="text-muted-foreground">
                    Upload files to the CDN at cdn.neupgroup.com
                </p>
            </div>

            {/* Configuration Panel */}
            <div className="rounded-xl border bg-card p-6 space-y-4">
                <h2 className="text-lg font-semibold">Upload Configuration</h2>

                <div className="space-y-2">
                    <label className="text-sm font-medium">Custom Filename (Optional)</label>
                    <input
                        type="text"
                        value={customName}
                        onChange={(e) => setCustomName(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border bg-background"
                        placeholder="e.g., document"
                    />
                    <p className="text-xs text-muted-foreground">
                        Platform is set to <code className="px-1 py-0.5 rounded bg-muted">legis</code>. Content IDs are auto-generated.
                    </p>
                </div>
            </div>

            {/* Upload Area */}
            <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`
          relative rounded-xl border-2 border-dashed p-12 text-center transition-all
          ${isDragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-primary/50'}
        `}
            >
                <input
                    type="file"
                    multiple
                    onChange={(e) => handleFileSelect(e.target.files)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    id="file-upload"
                />
                <div className="flex flex-col items-center gap-4">
                    <div className="p-4 rounded-full bg-primary/10">
                        <Upload className="w-8 h-8 text-primary" />
                    </div>
                    <div>
                        <p className="text-lg font-medium">
                            Drop files here or click to browse
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">
                            Supports images, videos, audio, documents, and APK files
                        </p>
                    </div>
                </div>
            </div>

            {/* Uploaded Files List */}
            {files.length > 0 && (
                <div className="rounded-xl border bg-card p-6 space-y-4">
                    <h2 className="text-lg font-semibold">Uploaded Files</h2>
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
                                    {file.status === 'error' && file.error && (
                                        <p className="text-sm text-destructive mt-1">{file.error}</p>
                                    )}
                                </div>

                                <div className="flex-shrink-0">
                                    {file.status === 'uploading' && (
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

            {/* API Information */}
            <div className="rounded-xl border bg-muted/50 p-6 space-y-2">
                <h3 className="font-semibold text-sm">API Endpoint</h3>
                <code className="text-sm text-muted-foreground">
                    POST https://cdn.neupgroup.com/bridge/api/v1/upload
                </code>
                <p className="text-xs text-muted-foreground mt-2">
                    Files are organized by platform and content IDs in the CDN directory structure.
                </p>
            </div>
        </div>
    );
}
