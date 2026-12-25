import { NextRequest, NextResponse } from 'next/server';
import {
  clearWorkerSessionCookie,
  revokeCurrentWorkerSession,
  verifyCsrfOrigin,
} from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Asal permintaan tidak diizinkan.' }, { status: 403 });
    }
    await revokeCurrentWorkerSession();
    const res = NextResponse.json({ ok: true }, { status: 200 });
    clearWorkerSessionCookie(res);
    return res;
  } catch (err) {
    return handleApiError(err, 'auth-logout');
  }
}
