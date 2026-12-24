import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { requireApiSession, revokeAllUserSessions } from '@/lib/auth';
import { hashPassword } from '@/lib/crypto';
import { writeAuditLog } from '@/lib/audit';
import { handleApiError } from '@/lib/api-utils';

const createStaffSchema = z.object({
  fullName: z.string().trim().min(2).max(150),
  email: z.string().trim().email().max(191),
  password: z.string().min(12, 'Kata sandi staf minimal 12 karakter.').max(128),
  permissions: z.record(z.string(), z.boolean()).optional(),
});

const patchStaffSchema = z.object({
  userId: z.string().min(1),
  isActive: z.boolean().optional(),
  permissions: z.record(z.string(), z.boolean()).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'ADMIN');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const body: unknown = await req.json();
    const parsed = createStaffSchema.parse(body);

    const passwordHash = await hashPassword(parsed.password);
    const created = await prisma.user.create({
      data: {
        fullName: parsed.fullName,
        email: parsed.email.toLowerCase(),
        passwordHash,
        role: 'STAFF',
        isActive: true,
        emailVerifiedAt: new Date(),
        privacyAcceptedAt: new Date(),
        permissionsJson: parsed.permissions ?? {},
      },
      select: { id: true, fullName: true, email: true, role: true, isActive: true },
    });

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      action: 'STAFF_CREATED',
      entityType: 'User',
      entityId: created.id,
      after: { email: created.email, permissions: parsed.permissions ?? {} },
    });

    return NextResponse.json({ staff: created, message: 'Akun staf berhasil dibuat.' }, { status: 201 });
  } catch (err) {
    return handleApiError(err, 'admin-staff-post');
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'ADMIN');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const body: unknown = await req.json();
    const parsed = patchStaffSchema.parse(body);

    const staff = await prisma.user.findUnique({ where: { id: parsed.userId } });
    if (!staff || staff.role !== 'STAFF') {
      return NextResponse.json({ error: 'Akun staf tidak ditemukan.' }, { status: 404 });
    }

    await prisma.user.update({
      where: { id: staff.id },
      data: {
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
        ...(parsed.permissions !== undefined ? { permissionsJson: parsed.permissions } : {}),
      },
    });

    if (parsed.isActive === false) {
      await revokeAllUserSessions(staff.id);
    }

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      action: 'STAFF_UPDATED',
      entityType: 'User',
      entityId: staff.id,
      after: { isActive: parsed.isActive, permissions: parsed.permissions },
    });

    return NextResponse.json({ message: 'Hak akses staf berhasil diperbarui.' });
  } catch (err) {
    return handleApiError(err, 'admin-staff-patch');
  }
}
