import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { Prisma } from '@prisma/client';
import { MissingSecretError } from './env';

export function handleApiError(err: unknown, contextLabel = 'api'): NextResponse {
  if (err instanceof MissingSecretError) {
    console.error(`[${contextLabel}] missing required config:`, err.missingKeys.join(', '));
    return NextResponse.json({ error: err.message }, { status: 503 });
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? 'Data yang dikirim belum lengkap atau tidak valid.' },
      { status: 400 },
    );
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    console.error(`[${contextLabel}] database error code:`, err.code);
    if (err.code === 'P2002') {
      return NextResponse.json(
        { error: 'Data sudah terdaftar. Periksa kembali nilai yang unik.' },
        { status: 409 },
      );
    }
    if (err.code === 'P2025') {
      return NextResponse.json({ error: 'Data tidak ditemukan.' }, { status: 404 });
    }
    if (err.code === 'P2034') {
      return NextResponse.json(
        { error: 'Terjadi benturan transaksi bersamaan. Silakan coba kembali.' },
        { status: 409 },
      );
    }
    return NextResponse.json(
      { error: 'Terjadi gangguan pada basis data. Silakan coba beberapa saat lagi.' },
      { status: 500 },
    );
  }

  if (err instanceof Error) {
    const msg = err.message;
    // Only expose clean Indonesian business validation errors
    if (
      msg.includes('wajib') ||
      msg.includes('tidak valid') ||
      msg.includes('tidak cukup') ||
      msg.includes('tidak ditemukan') ||
      msg.includes('tidak diizinkan') ||
      msg.includes('minimal') ||
      msg.includes('maksimal') ||
      msg.includes('kelipatan') ||
      msg.includes('Stok') ||
      msg.includes('Limit kredit') ||
      msg.includes('Akun') ||
      msg.includes('SVG') ||
      msg.includes('Email') ||
      msg.includes('Google')
    ) {
      return NextResponse.json({ error: msg }, { status: 400 });
    }
    console.error(`[${contextLabel}] unexpected error:`, err.name);
  }

  return NextResponse.json(
    { error: 'Terjadi kendala saat memproses permintaan. Silakan coba kembali.' },
    { status: 500 },
  );
}

export function generateBusinessNumber(prefix: 'SG-ORD' | 'SG-RFQ' | 'SG-QTN' | 'SG-CLM'): string {
  const now = new Date();
  const y = now.getUTCFullYear().toString().slice(-2);
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const rand = Math.floor(100000 + Math.random() * 899999).toString();
  return `${prefix}-${y}${m}${d}-${rand}`;
}
