'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Users, UserRound } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Skeleton } from '@neup/components/ui/skeleton';
import { getAppBasePath } from '@/lib/app-base-path';

type ProfileChoice = { id: string; displayName: string | null; displayImage: string | null; type: string };

// Load accessible Neup accounts and let the user switch the active profile query.
export default function SwitchProfilePage() {
  const [profiles, setProfiles] = useState<ProfileChoice[]>([]);
  const [currentProfile, setCurrentProfile] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    void fetch(`${getAppBasePath()}/bridge/api.v1/profiles`, { cache: 'no-store' }).then(async (response) => {
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error?.description || 'Could not load profiles.');
      if (active) {
        setProfiles(payload.result.profiles);
        setCurrentProfile(payload.result.currentProfile);
      }
    }).catch((cause) => { if (active) setError(cause instanceof Error ? cause.message : 'Could not load profiles.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <main className="mx-auto max-w-3xl space-y-6 p-4 md:p-6">
    <header><div className="mb-2 flex items-center gap-3"><Users className="h-6 w-6 text-primary" /><h1 className="font-headline text-3xl font-bold">Switch profile</h1></div><p className="text-muted-foreground">Choose which account’s documents you want to view or create.</p></header>
    {loading ? <div className="space-y-2">{[0, 1, 2].map((item) => <Skeleton className="h-20 w-full rounded-2xl" key={item} />)}</div> : error ? <Card><CardContent className="p-6 text-sm text-destructive">{error}</CardContent></Card> : profiles.length ? <div className="space-y-3">{profiles.map((profile) => <Card key={profile.id} className="transition-colors hover:bg-accent/30"><CardHeader className="flex-row items-center gap-4 space-y-0"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary"><UserRound className="h-5 w-5" /></span><div className="min-w-0 flex-1"><CardTitle className="text-base">{profile.displayName || 'Unnamed profile'}{profile.id === currentProfile ? ' · You' : ''}</CardTitle><CardDescription className="capitalize">{profile.type || 'Account'}</CardDescription></div><Link className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground" href={`/documents?profile=${encodeURIComponent(profile.id)}`}>Use profile</Link></CardHeader></Card>)}</div> : <Card><CardContent className="p-6 text-sm text-muted-foreground">No accessible profiles were found.</CardContent></Card>}
  </main>;
}
