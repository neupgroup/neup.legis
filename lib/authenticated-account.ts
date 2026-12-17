import { account } from '@neup/logica/account';
import { prisma } from '@neup/core/database/prisma';

const ACCOUNT_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type AuthenticatedAccountResult =
  | { authenticated: true; accountId: string }
  | { authenticated: false; status: 401 | 502; error: string; description: string };

// Validate a Neup account token, fetch its profile with server credentials, and refresh the local account cache.
export async function validateAndUpsertAccount(authToken: string | null | undefined): Promise<AuthenticatedAccountResult> {
  const token = authToken?.trim();
  if (!token) {
    return { authenticated: false, status: 401, error: 'auth_required', description: 'A valid account token is required.' };
  }

  try {
    const session = await account.self.isAuthenticated('remote', token);
    if (!session.authenticated) {
      return { authenticated: false, status: 401, error: 'auth_invalid', description: 'The account token is invalid or expired.' };
    }

    const currentAccount = await account.lookup.current.get(token, ['accountId']);
    if (!currentAccount.ok || !currentAccount.body.success || !currentAccount.body.accountId || !ACCOUNT_ID_PATTERN.test(currentAccount.body.accountId)) {
      return { authenticated: false, status: 502, error: 'account_lookup_failed', description: 'The account service did not return a valid account identifier.' };
    }

    const profile = await account.lookup.byId(currentAccount.body.accountId).get([
      'accountId', 'displayName', 'displayImage', 'accountType', 'neupid',
      'connectionId', 'appId', 'lastActive', 'isMinor', 'gender', 'birthDate', 'createdAt',
    ]);
    if (!profile.ok || !profile.body.success || profile.body.accountId !== currentAccount.body.accountId) {
      return { authenticated: false, status: 502, error: 'account_lookup_failed', description: 'The account service did not return a valid account profile.' };
    }

    const accountId = profile.body.accountId;
    const accountData = {
      displayName: profile.body.displayName,
      displayImage: profile.body.displayImage,
      type: profile.body.accountType || 'individual',
      neupid: profile.body.neupid,
      details: {
        connectionId: profile.body.connectionId,
        appId: profile.body.appId,
        lastActive: profile.body.lastActive,
        isMinor: profile.body.isMinor,
        gender: profile.body.gender,
        birthDate: profile.body.birthDate,
        createdAt: profile.body.createdAt,
      },
    };

    await prisma.account.upsert({
      where: { id: accountId },
      create: { id: accountId, ...accountData },
      update: accountData,
    });

    return { authenticated: true, accountId };
  } catch {
    return { authenticated: false, status: 502, error: 'account_service_unavailable', description: 'The account service is temporarily unavailable.' };
  }
}
