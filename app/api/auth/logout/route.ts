import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import type { PortalScope } from '@prisma/client';
import {
  clearSessionCookie,
  getSession,
  revokeSessionById,
  verifyCsrfOrigin,
} from '@/lib/auth';

const logoutSchema = z.object({
  portalScope: z.enum(['BUYER', 'STAFF', 'ADMIN']).default('BUYER'),
});

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'Permintaan tidak diizinkan.' }, { status: 403 });
  }

  let scope: PortalScope = 'BUYER';
  try {
    const raw = (await req.json()) as unknown;
    scope = logoutSchema.parse(raw).portalScope as PortalScope;
  } catch {
    scope = 'BUYER';
  }

  const session = await getSession(scope);
  if (session) {
    await revokeSessionById(session.sessionId);
  }

  const res = NextResponse.json({ message: 'Berhasil keluar dari akun.' });
  clearSessionCookie(res, scope);
  return res;
}
