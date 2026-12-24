import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { generateOpaqueToken, sha256Hex } from '@/lib/crypto';
import { sendEmail } from '@/lib/email';
import { getAppBaseUrl } from '@/lib/env';
import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIpFromRequest, verifyCsrfOrigin } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';

const schema = z.object({
  email: z.string().trim().email('Format email tidak valid.').max(191),
});

export async function POST(req: NextRequest) {
  try {
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Permintaan tidak diizinkan.' }, { status: 403 });
    }
    assertDatabaseConfigured();
    const ip = getClientIpFromRequest(req);
    const rl = await checkRateLimit({ key: `forgot:${ip}`, limit: 6, windowSeconds: 900 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Terlalu banyak permintaan. Coba kembali beberapa saat lagi.' },
        { status: 429 },
      );
    }

    const body: unknown = await req.json();
    const { email } = schema.parse(body);
    const normalized = email.toLowerCase();

    const user = await prisma.user.findUnique({ where: { email: normalized } });
    if (user && user.isActive) {
      const rawToken = generateOpaqueToken(32);
      const tokenHash = sha256Hex(rawToken);
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

      await prisma.verificationToken.create({
        data: {
          userId: user.id,
          type: 'PASSWORD_RESET',
          tokenHash,
          target: normalized,
          expiresAt,
        },
      });

      const resetUrl = `${getAppBaseUrl()}/reset-password?token=${encodeURIComponent(rawToken)}`;
      await sendEmail({
        to: normalized,
        subject: 'Atur Ulang Kata Sandi — Saga Gemilang',
        text: `Buka tautan berikut untuk mengatur ulang kata sandi Anda (berlaku 30 menit): ${resetUrl}`,
        html: `<p>Buka tautan berikut untuk mengatur ulang kata sandi Anda (berlaku 30 menit):</p><p><a href="${resetUrl}">Atur Ulang Kata Sandi</a></p>`,
      });
    }

    return NextResponse.json({
      message: 'Jika email terdaftar, tautan atur ulang kata sandi telah dikirim.',
    });
  } catch (err) {
    return handleApiError(err, 'auth-forgot-password');
  }
}
