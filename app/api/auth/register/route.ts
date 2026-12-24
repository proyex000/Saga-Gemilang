import { NextRequest, NextResponse } from 'next/server';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { registerInputSchema } from '@/lib/domain/validation';
import { generateNumericOtp, generateOpaqueToken, hashPassword, sha256Hex } from '@/lib/crypto';
import { buildVerificationEmailContent, sendEmail, validateDeliverableEmail } from '@/lib/email';
import { getAppBaseUrl } from '@/lib/env';
import { checkRateLimit } from '@/lib/rate-limit';
import { getClientIpFromRequest, verifyCsrfOrigin } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';

export async function POST(req: NextRequest) {
  try {
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Permintaan tidak diizinkan.' }, { status: 403 });
    }

    assertDatabaseConfigured();
    const ip = getClientIpFromRequest(req);
    const rl = await checkRateLimit({ key: `register:${ip}`, limit: 10, windowSeconds: 900 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Terlalu banyak percobaan pendaftaran. Silakan tunggu beberapa menit.' },
        { status: 429 },
      );
    }

    const body: unknown = await req.json();
    const parsed = registerInputSchema.parse(body);
    const email = parsed.email.toLowerCase();

    const emailCheck = await validateDeliverableEmail(email);
    if (!emailCheck.valid) {
      return NextResponse.json({ error: emailCheck.error }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      // Generic message to prevent account enumeration
      return NextResponse.json(
        {
          message:
            'Jika email dapat digunakan, tautan dan kode verifikasi telah dikirim ke kotak masuk Anda.',
        },
        { status: 200 },
      );
    }

    const passwordHash = await hashPassword(parsed.password);
    const rawToken = generateOpaqueToken(32);
    const otp = generateNumericOtp();
    const tokenHash = sha256Hex(rawToken);
    const otpHash = sha256Hex(otp);
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    const user = await prisma.user.create({
      data: {
        email,
        fullName: parsed.fullName,
        passwordHash,
        role: 'CUSTOMER',
        isActive: true,
        privacyAcceptedAt: new Date(),
      },
    });

    await prisma.verificationToken.create({
      data: {
        userId: user.id,
        type: 'EMAIL_VERIFY',
        tokenHash,
        otpHash,
        target: email,
        expiresAt,
      },
    });

    const verifyUrl = `${getAppBaseUrl()}/verify-email?token=${encodeURIComponent(rawToken)}`;
    const content = buildVerificationEmailContent({
      fullName: user.fullName,
      otp,
      verifyUrl,
    });

    // Fail closed if email provider secrets are missing — never fake "sent!"
    await sendEmail({
      to: email,
      subject: content.subject,
      html: content.html,
      text: content.text,
    });

    return NextResponse.json(
      {
        message: 'Pendaftaran berhasil. Periksa email Anda untuk kode dan tautan verifikasi.',
        email,
      },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err, 'auth-register');
  }
}
