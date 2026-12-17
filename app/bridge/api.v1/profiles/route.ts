import { NextRequest, NextResponse } from 'next/server';
import { getAuthTokenFromRequest, listAccessibleProfiles } from '@/lib/profile-accounts';

// List the current account and other accounts available to the signed-in user.
export async function GET(request: NextRequest) {
  const result = await listAccessibleProfiles(getAuthTokenFromRequest(request));
  if (!result.success) {
    return NextResponse.json({ success: false, error: { code: result.code, description: result.description } }, { status: result.status });
  }
  return NextResponse.json({ success: true, result: { currentProfile: result.currentAccountId, profiles: result.profiles } });
}
