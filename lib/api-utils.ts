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
        { error: 'Data serupa sudah ada. Silakan gunakan nama lain.' },
        { status: 409 },
      );
    }
    if (err.code === 'P2025') {
      return NextResponse.json({ error: 'Data tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json(
      { error: 'Terjadi gangguan pada basis data. Silakan coba beberapa saat lagi.' },
      { status: 500 },
    );
  }

  if (err instanceof Error) {
    const msg = err.message;
    if (
      msg.includes('wajib') ||
      msg.includes('tidak valid') ||
      msg.includes('tidak ditemukan') ||
      msg.includes('minimal') ||
      msg.includes('maksimal') ||
      msg.includes('SVG') ||
      msg.includes('foto') ||
      msg.includes('Foto') ||
      msg.includes('Format')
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
