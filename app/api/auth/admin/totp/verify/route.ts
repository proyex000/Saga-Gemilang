import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { decryptSecret, generateRecoveryCodes, sha256Hex, verifyTotpCode } from '@/lib/crypto';
import { writeAuditLog } from '@/lib/audit';
import { handleApiError } from '@/lib/api-utils';

const verifySchema = z.object({
  code: z.string().trim().min(6).max(16),
});

export async function POST(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'ADMIN', { requireAdmin2fa: false });
    if (auth.errorResponse || !auth.session) {
      return auth.errorResponse!;
    }

    const body: unknown = await req.json();
    const { code } = verifySchema.parse(body);

    const user = await prisma.user.findUnique({ where: { id: auth.session.user.id } });
    if (!user || !user.totpSecretEncrypted) {
      return NextResponse.json(
        { error: 'Mulai aktivasi 2FA terlebih dahulu.' },
        { status: 400 },
      );
    }

    const secret = decryptSecret(user.totpSecretEncrypted);
    let verified = verifyTotpCode(secret, code);
    let usedRecoveryCode = false;

    if (!verified && user.totpEnabled) {
      const candidateHash = sha256Hex(code.toUpperCase());
      const recovery = await prisma.recoveryCode.findFirst({
        where: { userId: user.id, codeHash: candidateHash, usedAt: null },
      });
      if (recovery) {
        await prisma.recoveryCode.update({
          where: { id: recovery.id },
          data: { usedAt: new Date() },
        });
        verified = true;
        usedRecoveryCode = true;
      }
    }

    if (!verified) {
      return NextResponse.json({ error: 'Kode verifikasi 2FA tidak valid.' }, { status: 401 });
    }

    let plainRecoveryCodes: string[] | undefined;
    const isInitialEnable = !user.totpEnabled;

    await prisma.$transaction(async (tx) => {
      if (isInitialEnable) {
        plainRecoveryCodes = generateRecoveryCodes(8);
        await tx.recoveryCode.deleteMany({ where: { userId: user.id } });
        await tx.recoveryCode.createMany({
          data: plainRecoveryCodes.map((rc) => ({
            userId: user.id,
            codeHash: sha256Hex(rc),
          })),
        });
        await tx.user.update({
          where: { id: user.id },
          data: { totpEnabled: true, totpVerifiedAt: new Date() },
        });
      }

      await tx.session.update({
        where: { id: auth.session!.sessionId },
        data: { totpVerified: true },
      });
    });

    await writeAuditLog({
      actorUserId: user.id,
      action: isInitialEnable ? 'ADMIN_TOTP_ENABLED' : usedRecoveryCode ? 'ADMIN_RECOVERY_CODE_USED' : 'ADMIN_TOTP_VERIFIED',
      entityType: 'User',
      entityId: user.id,
    });

    return NextResponse.json({
      verified: true,
      recoveryCodes: plainRecoveryCodes,
      message: isInitialEnable
        ? 'Autentikasi dua langkah berhasil diaktifkan. Simpan kode pemulihan di tempat aman.'
        : 'Verifikasi berhasil.',
    });
  } catch (err) {
    return handleApiError(err, 'admin-totp-verify');
  }
}
