import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../lib/crypto';
import { PRODUCT_CATEGORIES } from '../lib/categories';

const prisma = new PrismaClient();

async function main() {
  const email = process.env.WORKER_EMAIL?.trim().toLowerCase();
  const password = process.env.WORKER_PASSWORD?.trim();
  const fullName = process.env.WORKER_NAME?.trim() || 'Pekerja Saga Gemilang';

  if (!email || !password) {
    throw new Error('Set WORKER_EMAIL dan WORKER_PASSWORD sebelum menjalankan skrip ini.');
  }

  if (password.length < 10 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    throw new Error('WORKER_PASSWORD minimal 10 karakter serta memuat huruf dan angka.');
  }

  // Ensure the 4 confirmed product categories exist
  for (const cat of PRODUCT_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      create: {
        slug: cat.slug,
        name: cat.name,
        description: cat.description,
        sortOrder: cat.sortOrder,
        isActive: true,
      },
      update: {
        name: cat.name,
        description: cat.description,
        sortOrder: cat.sortOrder,
      },
    });
  }

  const existingCount = await prisma.worker.count();
  if (existingCount > 0) {
    throw new Error(
      'Akun pekerja sudah terdaftar. Sistem ini dibatasi hanya untuk 1 akun pekerja dan tidak akan menimpa akun yang sudah ada.',
    );
  }

  const passwordHash = await hashPassword(password);
  await prisma.worker.create({
    data: {
      email,
      fullName,
      passwordHash,
      isActive: true,
    },
  });

  console.log('1 akun pekerja dan 4 kategori produk berhasil disiapkan.');
}

main()
  .catch((err) => {
    console.error('Gagal menyiapkan akun pekerja:', err instanceof Error ? err.message : 'error');
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
