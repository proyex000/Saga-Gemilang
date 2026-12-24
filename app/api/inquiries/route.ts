import { NextRequest, NextResponse } from 'next/server';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { inquiryInputSchema, normalizeIndonesianPhone } from '@/lib/domain/validation';
import { getClientIpFromRequest, verifyCsrfOrigin } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { handleApiError } from '@/lib/api-utils';

export async function POST(req: NextRequest) {
  try {
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Permintaan tidak diizinkan.' }, { status: 403 });
    }
    assertDatabaseConfigured();

    const ip = getClientIpFromRequest(req);
    const rl = await checkRateLimit({ key: `inquiry:${ip}`, limit: 10, windowSeconds: 3600 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Terlalu banyak pesan terkirim. Silakan coba kembali nanti.' },
        { status: 429 },
      );
    }

    const body: unknown = await req.json();
    const parsed = inquiryInputSchema.parse(body);
    const whatsapp = normalizeIndonesianPhone(parsed.whatsapp);

    const inquiry = await prisma.inquiry.create({
      data: {
        name: parsed.name,
        companyName: parsed.companyName ?? null,
        email: parsed.email.toLowerCase(),
        whatsapp,
        subject: parsed.subject,
        message: parsed.message,
      },
    });

    return NextResponse.json(
      {
        id: inquiry.id,
        message: 'Pesan Anda telah tersimpan. Tim Saga Gemilang akan segera merespons.',
      },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err, 'inquiry-create');
  }
}
