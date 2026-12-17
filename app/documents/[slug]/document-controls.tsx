'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircle, Save } from 'lucide-react';
import { Button } from '@neup/components/ui/button';
import { Input } from '@neup/components/ui/input';
import { Label } from '@neup/components/ui/label';
import { getAppBasePath } from '@/lib/app-base-path';

type DocumentStatus = 'active' | 'pending' | 'trashed' | 'deleted';

// Saves the editable document date and lifecycle status.
export function DocumentControls({ routeSlug, profileId, initialDate, initialStatus }: {
  routeSlug: string;
  profileId: string;
  initialDate: string;
  initialStatus: DocumentStatus;
}) {
  const router = useRouter();
  const [date, setDate] = React.useState(initialDate);
  const [status, setStatus] = React.useState<DocumentStatus>(initialStatus);
  const [saving, setSaving] = React.useState(false);
  const [message, setMessage] = React.useState('');

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const response = await fetch(`${getAppBasePath()}/bridge/api.v1/documents/${encodeURIComponent(routeSlug)}?profile=${encodeURIComponent(profileId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: date || null, status }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error('Could not save document changes.');
      setMessage('Changes saved.');
      router.refresh();
    } catch {
      setMessage('Something went wrong. Please try again later. The developers have been notified.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="grid gap-4 rounded-xl bg-muted/50 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <div className="space-y-2">
        <Label htmlFor="document-date">Document date</Label>
        <Input id="document-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="document-status">Status</Label>
        <select
          id="document-status"
          value={status}
          onChange={(event) => setStatus(event.target.value as DocumentStatus)}
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="active">Active</option>
          <option value="pending">Pending</option>
          <option value="trashed">Trashed</option>
          <option value="deleted">Deleted</option>
        </select>
      </div>
      <Button htmlType="submit" disabled={saving}>
        {saving ? <LoaderCircle className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
        {saving ? 'Saving…' : 'Save changes'}
      </Button>
      {message && <p role="status" aria-live="polite" className="text-sm text-muted-foreground sm:col-span-3">{message}</p>}
    </form>
  );
}

// Shows the date and status fields while the controls are loading.
export function DocumentControlsSkeleton() {
  return <div className="grid gap-4 rounded-xl bg-muted/50 p-4 sm:grid-cols-[1fr_1fr_auto]"><div className="h-10 animate-pulse rounded-md bg-muted" /><div className="h-10 animate-pulse rounded-md bg-muted" /><div className="h-10 animate-pulse rounded-md bg-muted" /></div>;
}
