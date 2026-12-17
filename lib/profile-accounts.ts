import { cookies } from 'next/headers';
import { account } from '@neup/logica/account';
import { prisma } from '@neup/core/database/prisma';
import { validateAndUpsertAccount } from '@/lib/authenticated-account';

const ACCOUNT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type ProfileAccountResult =
  | { success: true; accountId: string; currentAccountId: string }
  | { success: false; status: 401 | 403 | 502; code: string; description: string };

// Extract auth using the application's x-auth-first then browser-cookie rule.
export function getAuthTokenFromRequest(request: Request) {
  if (request.headers.has('x-auth')) return request.headers.get('x-auth');
  return getAuthTokenFromCookieHeader(request.headers.get('cookie'));
}

// Read the browser account token for server-rendered pages.
export async function getAuthTokenFromCookies() {
  const cookieStore = await cookies();
  return cookieStore.get('auth')?.value ?? cookieStore.get('auth_account')?.value ?? null;
}

// Parse account auth cookies without accepting malformed URI-encoded tokens.
function getAuthTokenFromCookieHeader(cookieHeader: string | null) {
  const parts = (cookieHeader || '').split(';').map((part) => part.trim());
  const cookie = parts.find((part) => part.startsWith('auth=')) ?? parts.find((part) => part.startsWith('auth_account='));
  if (!cookie) return null;
  try { return decodeURIComponent(cookie.slice(cookie.indexOf('=') + 1)); }
  catch { return null; }
}

// Resolve the signed-in account or an account that the signed-in user can access.
export async function resolveProfileAccount(profileId: string | null | undefined, authToken: string | null | undefined): Promise<ProfileAccountResult> {
  const authentication = await validateAndUpsertAccount(authToken);
  if (!authentication.authenticated) {
    return { success: false, status: authentication.status, code: authentication.error, description: authentication.description };
  }
  if (!profileId || profileId === authentication.accountId) {
    return { success: true, accountId: authentication.accountId, currentAccountId: authentication.accountId };
  }
  if (!ACCOUNT_ID_PATTERN.test(profileId)) {
    return { success: false, status: 403, code: 'profile_access_denied', description: 'You do not have access to this profile.' };
  }

  try {
    const accessible = await account.accessible.list({ authAccountToken: authToken });
    const accounts = accessible.body?.accounts;
    const accessibleAccount = accessible.ok && Array.isArray(accounts) ? accounts.find((item) => item.id === profileId && (!item.status || item.status === 'active')) : undefined;
    if (!accessibleAccount) {
      return { success: false, status: 403, code: 'profile_access_denied', description: 'You do not have access to this profile.' };
    }
    await prisma.account.upsert({
      where: { id: profileId },
      create: { id: profileId, displayName: accessibleAccount.displayName, displayImage: accessibleAccount.displayImage, type: accessibleAccount.accountType, neupid: accessibleAccount.neupId },
      update: { displayName: accessibleAccount.displayName, displayImage: accessibleAccount.displayImage, type: accessibleAccount.accountType, neupid: accessibleAccount.neupId },
    });
    return { success: true, accountId: profileId, currentAccountId: authentication.accountId };
  } catch {
    return { success: false, status: 502, code: 'profile_lookup_failed', description: 'Could not verify access to this profile.' };
  }
}

// List the signed-in account and its accessible profiles for the account switcher.
export async function listAccessibleProfiles(authToken: string | null | undefined) {
  const authentication = await validateAndUpsertAccount(authToken);
  if (!authentication.authenticated) {
    return { success: false as const, status: authentication.status, code: authentication.error, description: authentication.description };
  }

  const [currentAccount, accessible] = await Promise.all([
    prisma.account.findUnique({ where: { id: authentication.accountId }, select: { id: true, displayName: true, displayImage: true, type: true } }),
    account.accessible.list({ authAccountToken: authToken }),
  ]);
  const accounts = accessible.ok && Array.isArray(accessible.body?.accounts) ? accessible.body.accounts : [];
  const profiles = new Map<string, { id: string; displayName: string | null; displayImage: string | null; type: string }>();
  if (currentAccount) profiles.set(currentAccount.id, { id: currentAccount.id, displayName: currentAccount.displayName, displayImage: currentAccount.displayImage, type: currentAccount.type });
  for (const item of accounts) {
    if (item.id && (!item.status || item.status === 'active')) {
      profiles.set(item.id, { id: item.id, displayName: item.displayName, displayImage: item.displayImage, type: item.accountType });
    }
  }
  return { success: true as const, currentAccountId: authentication.accountId, profiles: Array.from(profiles.values()) };
}
