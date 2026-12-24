import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { hashPassword, sha256Hex } from '@/lib/crypto';
import { revokeAllUserSessions, verifyCsrfOrigin } from '@/lib/auth';
import { writeAuditLog } from '@/lib/audit';
import { handleApiError } from '@/lib/api-utils';

const schema = z.object({
  token: z.string().min(10).max(200),
  newPassword: z
    .string()
    .min(10, 'Kata sandi minimal 10 karakter.')
    .max(128)
    .regex(/[A-Za-z]/, 'Kata sandi harus memuat huruf.')
    .regex(/\d/, 'Kata sandi harus memuat angka.'),
});

export async function POST(req: NextRequest) {
  try {
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Permintaan tidak diizinkan.' }, { status: 403 });
    }
    assertDatabaseConfigured();
    const body: unknown = await req.json();
    const parsed = schema.parse(body);

    const tokenHash = sha256Hex(parsed.token);
    const record = await prisma.verificationToken.findUnique({ where: { tokenHash } });
    if (
      !record ||
      record.type !== 'PASSWORD_RESET' ||
      record.usedAt ||
      record.expiresAt.getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { error: 'Tautan atur ulang tidak valid atau sudah kedaluwarsa.' },
        { status: 400 },
      );
    }

    const passwordHash = await hashPassword(parsed.newPassword);
    await prisma.$transaction([
      prisma.verificationToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
    ]);

    await revokeAllUserSessions(record.userId);
    await writeAuditLog({
      actorUserId: record.userId,
      action: 'PASSWORD_RESET_COMPLETED',
      entityType: 'User',
      entityId: record.userId,
    });

    return NextResponse.json({
      message: 'Kata sandi berhasil diperbarui. Silakan masuk kembali dengan kata sandi baru.',
    });
  } catch (err) {
    return handleApiError(err, 'auth-reset-password');
  }
}
