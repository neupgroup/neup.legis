import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import type { Prisma } from '@/prisma/client';
import { prisma } from '@neup/core/database/prisma';
import { getAuthTokenFromRequest, resolveProfileAccount } from '@/lib/profile-accounts';

const localizedNameSchema = z.object({ ne: z.string().trim().max(120).optional().default(''), en: z.string().trim().max(120).optional().default('') });
const profileSchema = z.object({
  name: z.object({
    first: localizedNameSchema.optional().default({ ne: '', en: '' }),
    middle: localizedNameSchema.optional().default({ ne: '', en: '' }),
    last: localizedNameSchema.optional().default({ ne: '', en: '' }),
  }).optional().default({ first: { ne: '', en: '' }, middle: { ne: '', en: '' }, last: { ne: '', en: '' } }),
  gender: z.enum(['male', 'female', 'other']).or(z.literal('')).optional().nullable(),
  nationality: z.array(z.string().trim().regex(/^[A-Z]{2}$/)).max(20).optional().default([]),
  birth: z.object({ date: z.string().refine((value) => {
    if (value === '') return true;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }).optional().default(''), place: z.string().trim().max(160).optional().default('') }).optional().default({ date: '', place: '' }),
  maritalStatus: z.enum(['married', 'divorced', 'unmarried', 'widowed']).or(z.literal('')).optional().nullable(),
});

// Return general information saved for the currently authenticated account.
export async function GET(request: NextRequest) {
  const profileId = new URL(request.url).searchParams.get('profile');
  const authentication = await resolveProfileAccount(profileId, getAuthTokenFromRequest(request));
  if (!authentication.success) {
    return NextResponse.json({ success: false, error: { code: authentication.code, description: authentication.description } }, { status: authentication.status });
  }
  const account = await prisma.account.findUnique({ where: { id: authentication.accountId }, select: { profile: true } });
  return NextResponse.json({ success: true, result: { profile: account?.profile ?? null } });
}

// Save validated general information to the signed-in account's profile JSONB column.
export async function PATCH(request: NextRequest) {
  const profileId = new URL(request.url).searchParams.get('profile');
  const authentication = await resolveProfileAccount(profileId, getAuthTokenFromRequest(request));
  if (!authentication.success) {
    return NextResponse.json({ success: false, error: { code: authentication.code, description: authentication.description } }, { status: authentication.status });
  }
  const parsed = profileSchema.safeParse((await request.json().catch(() => null))?.profile);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: { code: 'profile_invalid', description: 'Review the profile fields and try again.' } }, { status: 400 });
  }
  const existing = await prisma.account.findUnique({ where: { id: authentication.accountId }, select: { profile: true } });
  const profile = { ...(existing?.profile && typeof existing.profile === 'object' && !Array.isArray(existing.profile) ? existing.profile : {}), ...parsed.data };
  await prisma.account.update({ where: { id: authentication.accountId }, data: { profile: profile as Prisma.InputJsonValue } });
  return NextResponse.json({ success: true, result: { profile } });
}
