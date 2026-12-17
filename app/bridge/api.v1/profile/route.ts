import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@neup/core/database/prisma';
import { getAuthTokenFromRequest, resolveProfileAccount } from '@/lib/profile-accounts';

const localizedNameSchema = z.object({ ne: z.string().trim().max(120).optional().default(''), en: z.string().trim().max(120).optional().default('') });
const profileSchema = z.object({
  name: z.object({
    first: localizedNameSchema.optional().default({ ne: '', en: '' }),
    middle: localizedNameSchema.optional().default({ ne: '', en: '' }),
    last: localizedNameSchema.optional().default({ ne: '', en: '' }),
  }).optional().default({ first: { ne: '', en: '' }, middle: { ne: '', en: '' }, last: { ne: '', en: '' } }),
  gender: z.enum(['male', 'female', 'other']).optional().nullable(),
  nationality: z.array(z.string().trim().regex(/^[A-Z]{2}$/)).max(20).optional().default([]),
  birth: z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().default(''), place: z.string().trim().max(160).optional().default('') }).optional().default({ date: '', place: '' }),
  maritalStatus: z.enum(['married', 'divorced', 'unmarried', 'widowed']).optional().nullable(),
});

// Return general information saved for the currently authenticated account.
export async function GET(request: NextRequest) {
  const authentication = await resolveProfileAccount(null, getAuthTokenFromRequest(request));
  if (!authentication.success) {
    return NextResponse.json({ success: false, error: { code: authentication.code, description: authentication.description } }, { status: authentication.status });
  }
  const account = await prisma.account.findUnique({ where: { id: authentication.accountId }, select: { profile: true } });
  return NextResponse.json({ success: true, result: { profile: account?.profile ?? null } });
}

// Save validated general information to the signed-in account's profile JSONB column.
export async function PATCH(request: NextRequest) {
  const authentication = await resolveProfileAccount(null, getAuthTokenFromRequest(request));
  if (!authentication.success) {
    return NextResponse.json({ success: false, error: { code: authentication.code, description: authentication.description } }, { status: authentication.status });
  }
  const parsed = profileSchema.safeParse((await request.json().catch(() => null))?.profile);
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: { code: 'profile_invalid', description: 'Review the profile fields and try again.' } }, { status: 400 });
  }
  await prisma.account.update({ where: { id: authentication.accountId }, data: { profile: parsed.data } });
  return NextResponse.json({ success: true, result: { profile: parsed.data } });
}
