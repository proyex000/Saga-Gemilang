import 'dotenv/config';
import { prisma, assertDatabaseConfigured } from '../lib/prisma';
import { hashPassword } from '../lib/crypto';
import { writeAuditLog } from '../lib/audit';

async function main() {
  assertDatabaseConfigured();

  const email = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.INITIAL_ADMIN_PASSWORD;

  if (!email || !password) {
    console.error('INITIAL_ADMIN_EMAIL dan INITIAL_ADMIN_PASSWORD wajib diset di environment.');
    process.exit(1);
  }

  if (password.length < 12) {
    console.error('INITIAL_ADMIN_PASSWORD wajib minimal 12 karakter.');
    process.exit(1);
  }

  const existingSuperAdmin = await prisma.user.findFirst({
    where: { role: 'SUPER_ADMIN' },
  });

  if (existingSuperAdmin) {
    console.error('Akun SUPER_ADMIN sudah ada. Skrip menolak menimpa akun yang sudah terdaftar.');
    process.exit(1);
  }

  const existingEmail = await prisma.user.findUnique({ where: { email } });
  if (existingEmail) {
    console.error('Email sudah terdaftar di basis data.');
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);
  const created = await prisma.user.create({
    data: {
      email,
      passwordHash,
      fullName: 'Super Admin Saga Gemilang',
      role: 'SUPER_ADMIN',
      isActive: true,
      emailVerifiedAt: new Date(),
      privacyAcceptedAt: new Date(),
      totpEnabled: false,
    },
  });

  await writeAuditLog({
    actorUserId: created.id,
    action: 'BOOTSTRAP_SUPER_ADMIN',
    entityType: 'User',
    entityId: created.id,
    after: { email: created.email, role: created.role },
  });

  console.log('SUPER_ADMIN berhasil dibuat. Login ke /admin/login untuk aktivasi wajib 2FA.');
}

main()
  .catch((err) => {
    console.error('Gagal membuat SUPER_ADMIN:', err instanceof Error ? err.message : 'unknown');
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
