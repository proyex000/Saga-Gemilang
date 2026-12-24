import { NextRequest, NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { prisma } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { buildTotpUri, encryptSecret, generateTotpSecret } from '@/lib/crypto';
import { handleApiError } from '@/lib/api-utils';

export async function POST(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'ADMIN', { requireAdmin2fa: false });
    if (auth.errorResponse || !auth.session) {
      return auth.errorResponse!;
    }

    const user = await prisma.user.findUnique({ where: { id: auth.session.user.id } });
    if (!user) {
      return NextResponse.json({ error: 'Pengguna tidak ditemukan.' }, { status: 404 });
    }
    if (user.totpEnabled) {
      return NextResponse.json(
        { error: 'Autentikasi dua langkah (2FA) sudah aktif pada akun ini.' },
        { status: 400 },
      );
    }

    const secretBase32 = generateTotpSecret();
    const encrypted = encryptSecret(secretBase32);
    const otpauthUri = buildTotpUri({ email: user.email, secretBase32 });
    const qrDataUrl = await QRCode.toDataURL(otpauthUri, { width: 220, margin: 1 });

    await prisma.user.update({
      where: { id: user.id },
      data: { totpSecretEncrypted: encrypted },
    });

    return NextResponse.json({
      qrDataUrl,
      manualKey: secretBase32,
      message: 'Pindai kode QR dengan aplikasi autentikator, lalu masukkan kode 6 digit.',
    });
  } catch (err) {
    return handleApiError(err, 'admin-totp-setup');
  }
}
