import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import {
  attachSessionCookie,
  createDbSession,
  getClientIpFromRequest,
  verifyCsrfOrigin,
  verifyGoogleIdToken,
} from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';

const googleSchema = z.object({
  idToken: z.string().min(20, 'Token Google tidak valid.'),
});

/**
 * Google Sign-In is strictly restricted to BUYER accounts only.
 * Safely links only to already-verified accounts (never auto-links to unverified password accounts).
 */
export async function POST(req: NextRequest) {
  try {
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Permintaan tidak diizinkan.' }, { status: 403 });
    }
    assertDatabaseConfigured();

    const body: unknown = await req.json();
    const { idToken } = googleSchema.parse(body);

    const googleUser = await verifyGoogleIdToken(idToken);
    if (!googleUser.emailVerified) {
      return NextResponse.json(
        { error: 'Akun Google Anda belum memiliki email terverifikasi.' },
        { status: 403 },
      );
    }

    let user = await prisma.user.findUnique({
      where: { googleSub: googleUser.sub },
    });

    if (!user) {
      const existingByEmail = await prisma.user.findUnique({
        where: { email: googleUser.email },
      });

      if (existingByEmail) {
        if (existingByEmail.role !== 'CUSTOMER') {
          return NextResponse.json(
            { error: 'Masuk dengan Google tidak tersedia untuk akun ini.' },
            { status: 403 },
          );
        }
        if (!existingByEmail.emailVerifiedAt) {
          return NextResponse.json(
            {
              error:
                'Email ini sudah terdaftar namun belum diverifikasi. Verifikasi email Anda terlebih dahulu sebelum menautkan akun Google.',
            },
            { status: 409 },
          );
        }
        user = await prisma.user.update({
          where: { id: existingByEmail.id },
          data: { googleSub: googleUser.sub, lastLoginAt: new Date() },
        });
      } else {
        user = await prisma.user.create({
          data: {
            email: googleUser.email,
            googleSub: googleUser.sub,
            fullName: googleUser.fullName,
            role: 'CUSTOMER',
            isActive: true,
            emailVerifiedAt: new Date(),
            privacyAcceptedAt: new Date(),
            lastLoginAt: new Date(),
          },
        });
      }
    } else if (user.role !== 'CUSTOMER' || !user.isActive) {
      return NextResponse.json({ error: 'Akses ditolak.' }, { status: 403 });
    }

    const sessionData = await createDbSession({
      userId: user.id,
      portalScope: 'BUYER',
      totpVerified: true,
      ipAddress: getClientIpFromRequest(req),
      userAgent: req.headers.get('user-agent') ?? undefined,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });
    attachSessionCookie(res, 'BUYER', sessionData.rawToken, sessionData.expiresAt);
    return res;
  } catch (err) {
    return handleApiError(err, 'auth-google');
  }
}
