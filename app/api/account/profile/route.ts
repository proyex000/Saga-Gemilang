import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { requireApiSession, revokeAllUserSessions } from '@/lib/auth';
import { hashPassword, verifyPassword } from '@/lib/crypto';
import { writeAuditLog } from '@/lib/audit';
import { handleApiError } from '@/lib/api-utils';

const passwordSchema = z.object({
  action: z.literal('change_password'),
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(10, 'Kata sandi baru minimal 10 karakter.')
    .regex(/[A-Za-z]/, 'Harus memuat huruf.')
    .regex(/\d/, 'Harus memuat angka.'),
});

const anonymizeSchema = z.object({
  action: z.literal('anonymize'),
  currentPassword: z.string().min(1),
  confirmText: z.literal('HAPUS AKUN'),
});

const actionSchema = z.discriminatedUnion('action', [passwordSchema, anonymizeSchema]);

export async function POST(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'BUYER');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const body: unknown = await req.json();
    const parsed = actionSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { id: auth.session.user.id } });
    if (!user || !user.passwordHash) {
      return NextResponse.json({ error: 'Operasi ini memerlukan kata sandi akun.' }, { status: 400 });
    }

    const ok = await verifyPassword(parsed.currentPassword, user.passwordHash);
    if (!ok) {
      return NextResponse.json({ error: 'Kata sandi saat ini tidak sesuai.' }, { status: 401 });
    }

    if (parsed.action === 'change_password') {
      const passwordHash = await hashPassword(parsed.newPassword);
      await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
      await revokeAllUserSessions(user.id);
      await writeAuditLog({
        actorUserId: user.id,
        action: 'BUYER_PASSWORD_CHANGED',
        entityType: 'User',
        entityId: user.id,
      });
      return NextResponse.json({ message: 'Kata sandi berhasil diperbarui. Silakan masuk kembali.' });
    }

    // UU PDP No. 27/2022: scrub personal contact info while retaining 10-year tax/invoice records
    const anonymizedEmail = `anon-${user.id}@deleted.invalid`;
    await prisma.user.update({
      where: { id: user.id },
      data: {
        email: anonymizedEmail,
        pendingEmail: null,
        fullName: 'Pengguna Dihapus',
        phone: null,
        passwordHash: null,
        googleSub: null,
        isActive: false,
        anonymizedAt: new Date(),
      },
    });
    await revokeAllUserSessions(user.id);
    await writeAuditLog({
      actorUserId: user.id,
      action: 'BUYER_ANONYMIZED_UU_PDP',
      entityType: 'User',
      entityId: user.id,
    });

    return NextResponse.json({
      message: 'Data pribadi akun Anda telah dianonimkan sesuai ketentuan privasi. Catatan faktur pajak disimpan sesuai kewajiban hukum 10 tahun.',
    });
  } catch (err) {
    return handleApiError(err, 'account-profile');
  }
}
