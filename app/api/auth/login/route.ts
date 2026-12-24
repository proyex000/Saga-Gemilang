import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import type { PortalScope } from '@prisma/client';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { verifyPassword } from '@/lib/crypto';
import {
  attachSessionCookie,
  createDbSession,
  getClientIpFromRequest,
  isAdminIpAllowed,
  verifyCsrfOrigin,
} from '@/lib/auth';
import { checkPortalScopeAccess } from '@/lib/domain/order-state';
import { checkRateLimit } from '@/lib/rate-limit';
import { writeAuditLog } from '@/lib/audit';
import { handleApiError } from '@/lib/api-utils';

const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid.').max(191),
  password: z.string().min(1, 'Kata sandi wajib diisi.').max(128),
  portalScope: z.enum(['BUYER', 'STAFF', 'ADMIN']),
});

export async function POST(req: NextRequest) {
  try {
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Permintaan tidak diizinkan.' }, { status: 403 });
    }

    assertDatabaseConfigured();
    const body: unknown = await req.json();
    const parsed = loginSchema.parse(body);
    const scope = parsed.portalScope as PortalScope;
    const ip = getClientIpFromRequest(req);

    if (scope === 'ADMIN' && !isAdminIpAllowed(ip)) {
      return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
    }

    const rl = await checkRateLimit({
      key: `login:${scope}:${ip}:${parsed.email.toLowerCase()}`,
      limit: 10,
      windowSeconds: 900,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Terlalu banyak percobaan masuk. Coba kembali dalam beberapa menit.' },
        { status: 429 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.email.toLowerCase() },
    });

    const genericError = 'Email atau kata sandi tidak sesuai.';
    if (!user || !user.passwordHash || !user.isActive) {
      return NextResponse.json({ error: genericError }, { status: 401 });
    }

    if (!checkPortalScopeAccess(user.role, scope)) {
      return NextResponse.json({ error: genericError }, { status: 401 });
    }

    const passwordOk = await verifyPassword(parsed.password, user.passwordHash);
    if (!passwordOk) {
      return NextResponse.json({ error: genericError }, { status: 401 });
    }

    if (scope === 'BUYER' && !user.emailVerifiedAt) {
      return NextResponse.json(
        {
          error: 'Email Anda belum diverifikasi. Silakan masukkan kode verifikasi yang telah dikirim.',
          requiresEmailVerification: true,
        },
        { status: 403 },
      );
    }

    const isAdminScope = scope === 'ADMIN';
    const sessionData = await createDbSession({
      userId: user.id,
      portalScope: scope,
      totpVerified: !isAdminScope,
      ipAddress: ip,
      userAgent: req.headers.get('user-agent') ?? undefined,
    });

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await writeAuditLog({
      actorUserId: user.id,
      action: `LOGIN_${scope}`,
      entityType: 'Session',
      entityId: sessionData.cookieName,
      ipAddress: ip,
      after: { totpRequired: isAdminScope, totpEnabled: user.totpEnabled },
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
      requiresTotpSetup: isAdminScope && !user.totpEnabled,
      requiresTotpVerify: isAdminScope && user.totpEnabled,
    });

    attachSessionCookie(res, scope, sessionData.rawToken, sessionData.expiresAt);
    return res;
  } catch (err) {
    return handleApiError(err, 'auth-login');
  }
}
