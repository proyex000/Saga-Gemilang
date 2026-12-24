import { NextRequest, NextResponse } from 'next/server';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { normalizeIndonesianPhone, rfqInputSchema } from '@/lib/domain/validation';
import { getClientIpFromRequest, getSession, verifyCsrfOrigin } from '@/lib/auth';
import { checkRateLimit } from '@/lib/rate-limit';
import { generateBusinessNumber, handleApiError } from '@/lib/api-utils';

export async function POST(req: NextRequest) {
  try {
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Permintaan tidak diizinkan.' }, { status: 403 });
    }
    assertDatabaseConfigured();

    const ip = getClientIpFromRequest(req);
    const rl = await checkRateLimit({ key: `rfq:${ip}`, limit: 15, windowSeconds: 3600 });
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Terlalu banyak permintaan penawaran. Coba kembali beberapa saat lagi.' },
        { status: 429 },
      );
    }

    const body: unknown = await req.json();
    const parsed = rfqInputSchema.parse(body);
    const whatsapp = normalizeIndonesianPhone(parsed.whatsapp);
    const session = await getSession('BUYER');

    const rfqNumber = generateBusinessNumber('SG-RFQ');
    const created = await prisma.rfqRequest.create({
      data: {
        rfqNumber,
        buyerUserId: session?.user.id ?? null,
        companyId: session?.user.companyId ?? null,
        contactName: parsed.contactName,
        companyName: parsed.companyName,
        whatsapp,
        email: parsed.email.toLowerCase(),
        businessType: parsed.businessType,
        notes: parsed.notes ?? null,
        items: {
          create: parsed.items.map((item) => ({
            productId: item.productId ?? null,
            itemName: item.itemName,
            unit: item.unit ?? null,
            quantity: item.quantity,
            notes: item.notes ?? null,
          })),
        },
      },
    });

    return NextResponse.json(
      {
        rfqNumber: created.rfqNumber,
        message: 'Permintaan penawaran berhasil diterima. Tim kami akan menghubungi Anda segera.',
      },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err, 'rfq-create');
  }
}
