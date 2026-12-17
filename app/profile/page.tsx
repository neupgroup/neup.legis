'use client';

import { useEffect, useState } from 'react';
import { Button } from '@neup/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@neup/components/ui/card';
import { Input } from '@neup/components/ui/input';
import { Label } from '@neup/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@neup/components/ui/select';
import { Skeleton } from '@neup/components/ui/skeleton';
import { getAppBasePath } from '@/lib/app-base-path';

type LocalizedName = { ne: string; en: string };
type AccountProfile = {
  name: { first: LocalizedName; middle: LocalizedName; last: LocalizedName };
  gender: string;
  nationality: string[];
  birth: { date: string; place: string };
  maritalStatus: string;
};

const emptyProfile: AccountProfile = {
  name: { first: { ne: '', en: '' }, middle: { ne: '', en: '' }, last: { ne: '', en: '' } },
  gender: '', nationality: [], birth: { date: '', place: '' }, maritalStatus: '',
};

// Load and edit general personal information stored on the signed-in account.
export default function ProfilePage() {
  const [profile, setProfile] = useState<AccountProfile>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    void fetch(`${getAppBasePath()}/bridge/api.v1/profile${window.location.search}`, { cache: 'no-store' }).then(async (response) => {
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error?.description || 'Could not load your profile.');
      if (active && payload.result.profile) setProfile(normalizeProfile(payload.result.profile));
    }).catch((error) => { if (active) setMessage(error instanceof Error ? error.message : 'Could not load your profile.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  // Save localized name and general information to the account profile JSONB field.
  async function saveProfile(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const normalized = { ...profile, nationality: profile.nationality.map((code) => code.trim().toUpperCase()).filter(Boolean) };
      const response = await fetch(`${getAppBasePath()}/bridge/api.v1/profile${window.location.search}`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profile: normalized }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error?.description || 'Could not save your profile.');
      setProfile(normalizeProfile(payload.result.profile));
      setMessage('Profile saved.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save your profile.');
    } finally { setSaving(false); }
  }

  if (loading) return <ProfileSkeleton />;

  return <main className="space-y-6 p-4 md:p-6">
    <header><h1 className="font-headline text-3xl font-bold">Profile</h1><p className="mt-2 text-muted-foreground">Manage general information saved to your Legis account.</p></header>
    <form onSubmit={saveProfile} className="space-y-6">
      <Card>
        <CardHeader><CardTitle>Name</CardTitle><CardDescription>Enter your name in English and Nepali when available.</CardDescription></CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-3">
          {(['first', 'middle', 'last'] as const).map((part) => <fieldset className="space-y-3" key={part}>
            <legend className="text-sm font-medium capitalize">{part} name</legend>
            <div className="space-y-2"><Label htmlFor={`${part}-en`}>English</Label><Input id={`${part}-en`} value={profile.name[part].en} onChange={(event) => setProfile((current) => ({ ...current, name: { ...current.name, [part]: { ...current.name[part], en: event.target.value } } }))} /></div>
            <div className="space-y-2"><Label htmlFor={`${part}-ne`}>नेपाली</Label><Input id={`${part}-ne`} lang="ne" value={profile.name[part].ne} onChange={(event) => setProfile((current) => ({ ...current, name: { ...current.name, [part]: { ...current.name[part], ne: event.target.value } } }))} /></div>
          </fieldset>)}
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>General information</CardTitle><CardDescription>These details can be used when preparing your documents.</CardDescription></CardHeader>
        <CardContent className="grid gap-5 md:grid-cols-2">
          <div className="space-y-2"><Label>Gender</Label><Select value={profile.gender || 'unspecified'} onValueChange={(value) => setProfile((current) => ({ ...current, gender: value === 'unspecified' ? '' : value }))}><SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger><SelectContent><SelectItem value="unspecified">Prefer not to say</SelectItem><SelectItem value="male">Male</SelectItem><SelectItem value="female">Female</SelectItem><SelectItem value="other">Other</SelectItem></SelectContent></Select></div>
          <div className="space-y-2"><Label htmlFor="nationality">Nationality codes</Label><Input id="nationality" value={profile.nationality.join(', ')} placeholder="NP, IN" onChange={(event) => setProfile((current) => ({ ...current, nationality: event.target.value.split(',').map((code) => code.trim()).filter(Boolean) }))} /><p className="text-xs text-muted-foreground">Use two-letter country codes separated by commas.</p></div>
          <div className="space-y-2"><Label htmlFor="birth-date">Date of birth</Label><Input id="birth-date" type="date" value={profile.birth.date} onChange={(event) => setProfile((current) => ({ ...current, birth: { ...current.birth, date: event.target.value } }))} /></div>
          <div className="space-y-2"><Label htmlFor="birth-place">Place of birth</Label><Input id="birth-place" value={profile.birth.place} onChange={(event) => setProfile((current) => ({ ...current, birth: { ...current.birth, place: event.target.value } }))} /></div>
          <div className="space-y-2"><Label>Marital status</Label><Select value={profile.maritalStatus || 'unspecified'} onValueChange={(value) => setProfile((current) => ({ ...current, maritalStatus: value === 'unspecified' ? '' : value }))}><SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger><SelectContent><SelectItem value="unspecified">Not specified</SelectItem><SelectItem value="unmarried">Unmarried</SelectItem><SelectItem value="married">Married</SelectItem><SelectItem value="divorced">Divorced</SelectItem><SelectItem value="widowed">Widowed</SelectItem></SelectContent></Select></div>
        </CardContent>
      </Card>
      <div className="flex flex-wrap items-center justify-end gap-4">{message && <p role="status" className="mr-auto text-sm text-muted-foreground">{message}</p>}<Button htmlType="submit" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</Button></div>
    </form>
  </main>;
}

// Normalize nullable and legacy JSON fields before rendering them in form controls.
function normalizeProfile(value: unknown): AccountProfile {
  const source = value && typeof value === 'object' ? value as Record<string, any> : {};
  const name = source.name && typeof source.name === 'object' ? source.name : {};
  const localized = (part: unknown): LocalizedName => {
    const record = part && typeof part === 'object' ? part as Record<string, unknown> : {};
    return { ne: typeof record.ne === 'string' ? record.ne : '', en: typeof record.en === 'string' ? record.en : '' };
  };
  return {
    name: { first: localized(name.first), middle: localized(name.middle), last: localized(name.last) },
    gender: typeof source.gender === 'string' ? source.gender : '',
    nationality: Array.isArray(source.nationality) ? source.nationality.filter((item: unknown): item is string => typeof item === 'string') : [],
    birth: { date: typeof source.birth?.date === 'string' ? source.birth.date : '', place: typeof source.birth?.place === 'string' ? source.birth.place : '' },
    maritalStatus: typeof source.maritalStatus === 'string' ? source.maritalStatus : '',
  };
}

// Keep the profile loading state aligned with the finished form layout.
function ProfileSkeleton() {
  return <main className="space-y-6 p-4 md:p-6"><header className="space-y-2"><Skeleton className="h-9 w-48" /><Skeleton className="h-5 w-80" /></header>{[0, 1].map((section) => <Card key={section}><CardHeader><Skeleton className="h-6 w-40" /><Skeleton className="h-4 w-64" /></CardHeader><CardContent className="grid gap-5 md:grid-cols-3">{[0, 1, 2].map((field) => <Skeleton className="h-20" key={field} />)}</CardContent></Card>)}</main>;
}
