import { NextResponse } from 'next/server';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { isEmailConfigured, isStorageConfigured } from '@/lib/env';

export const dynamic = 'force-dynamic';

export async function GET() {
  const checks = {
    database: false,
    storageConfigured: isStorageConfigured(),
    emailConfigured: isEmailConfigured(),
    timestamp: new Date().toISOString(),
  };

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { status: 'degraded', checks, message: 'Koneksi basis data belum dikonfigurasi.' },
      { status: 503 },
    );
  }

  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = true;
    return NextResponse.json({ status: 'ok', checks }, { status: 200 });
  } catch {
    return NextResponse.json(
      { status: 'error', checks, message: 'Koneksi basis data gagal.' },
      { status: 503 },
    );
  }
}
