import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { sha256Hex } from '@/lib/crypto';
import { verifyCsrfOrigin, getClientIpFromRequest } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { handleApiError } from '@/lib/api-utils';

const verifySchema = z.object({
  token: z.string().min(10).max(200).optional(),
  email: z.string().email().max(191).optional(),
  otp: z.string().regex(/^\d{6}$/, 'Kode verifikasi harus 6 digit angka.').optional(),
});

export async function POST(req: NextRequest) {
  try {
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Permintaan tidak diizinkan.' }, { status: 403 });
    }
    assertDatabaseConfigured();

    const ip = getClientIpFromRequest(req);
    const rl = await checkRateLimit({ key: `verify-email:${ip}`, limit: 15, windowSeconds: 600 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Terlalu banyak percobaan. Silakan tunggu beberapa menit.' },
        { status: 429 },
      );
    }

    const body: unknown = await req.json();
    const parsed = verifySchema.parse(body);

    if (parsed.token) {
      const tokenHash = sha256Hex(parsed.token);
      const record = await prisma.verificationToken.findUnique({
        where: { tokenHash },
      });
      if (
        !record ||
        record.usedAt ||
        record.expiresAt.getTime() <= Date.now() ||
        (record.type !== 'EMAIL_VERIFY' && record.type !== 'EMAIL_CHANGE')
      ) {
        return NextResponse.json(
          { error: 'Tautan verifikasi tidak valid atau sudah kedaluwarsa.' },
          { status: 400 },
        );
      }

      await prisma.$transaction(async (tx) => {
        await tx.verificationToken.update({
          where: { id: record.id },
          data: { usedAt: new Date() },
        });
        if (record.type === 'EMAIL_CHANGE' && record.target) {
          await tx.user.update({
            where: { id: record.userId },
            data: { email: record.target, pendingEmail: null, emailVerifiedAt: new Date() },
          });
        } else {
          await tx.user.update({
            where: { id: record.userId },
            data: { emailVerifiedAt: new Date() },
          });
        }
      });

      return NextResponse.json({ message: 'Email berhasil diverifikasi. Silakan masuk ke akun Anda.' });
    }

    if (!parsed.email || !parsed.otp) {
      return NextResponse.json(
        { error: 'Masukkan email dan kode verifikasi 6 digit.' },
        { status: 400 },
      );
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.email.toLowerCase() },
    });
    if (!user) {
      return NextResponse.json({ error: 'Kode verifikasi tidak valid.' }, { status: 400 });
    }

    const latest = await prisma.verificationToken.findFirst({
      where: {
        userId: user.id,
        type: 'EMAIL_VERIFY',
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!latest || latest.attempts >= 5) {
      return NextResponse.json(
        { error: 'Kode verifikasi kedaluwarsa atau melebihi batas percobaan.' },
        { status: 400 },
      );
    }

    const otpHash = sha256Hex(parsed.otp);
    if (latest.otpHash !== otpHash) {
      await prisma.verificationToken.update({
        where: { id: latest.id },
        data: { attempts: { increment: 1 } },
      });
      return NextResponse.json({ error: 'Kode verifikasi tidak sesuai.' }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.verificationToken.update({
        where: { id: latest.id },
        data: { usedAt: new Date() },
      }),
      prisma.user.update({
        where: { id: user.id },
        data: { emailVerifiedAt: new Date() },
      }),
    ]);

    return NextResponse.json({ message: 'Email berhasil diverifikasi. Silakan masuk ke akun Anda.' });
  } catch (err) {
    return handleApiError(err, 'auth-verify-email');
  }
}
