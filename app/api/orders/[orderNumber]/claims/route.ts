import { NextRequest, NextResponse } from 'next/server';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { uploadPrivateDocument } from '@/lib/storage';
import { generateBusinessNumber, handleApiError } from '@/lib/api-utils';
import type { ClaimType } from '@prisma/client';

const ALLOWED_TYPES: ClaimType[] = ['LEAKAGE', 'DAMAGE', 'SHORTAGE', 'WRONG_ITEM', 'OTHER'];

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ orderNumber: string }> },
) {
  try {
    const auth = await requireApiSession(req, 'BUYER');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const { orderNumber } = await context.params;
    const companyId = auth.session.user.companyId;
    if (!companyId) {
      return NextResponse.json({ error: 'Profil perusahaan belum lengkap.' }, { status: 400 });
    }

    const order = await prisma.order.findFirst({ where: { orderNumber, companyId } });
    if (!order) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
    }

    const formData = await req.formData();
    const rawType = String(formData.get('type') ?? 'DAMAGE').toUpperCase() as ClaimType;
    const description = String(formData.get('description') ?? '').trim();
    if (!ALLOWED_TYPES.includes(rawType)) {
      return NextResponse.json({ error: 'Jenis kendala tidak valid.' }, { status: 400 });
    }
    if (description.length < 10) {
      return NextResponse.json({ error: 'Jelaskan kendala minimal 10 karakter.' }, { status: 400 });
    }

    const photoKeys: string[] = [];
    const photo = formData.get('photo');
    if (photo instanceof File && photo.size > 0) {
      const bytes = new Uint8Array(await photo.arrayBuffer());
      const uploaded = await uploadPrivateDocument({
        fileName: photo.name,
        mimeType: photo.type,
        bytes,
        folder: 'claims',
        allowedKinds: ['image'],
      });
      photoKeys.push(uploaded.storageKey);
    }

    const claim = await prisma.orderClaim.create({
      data: {
        claimNumber: generateBusinessNumber('SG-CLM'),
        orderId: order.id,
        companyId,
        submittedById: auth.session.user.id,
        type: rawType,
        description: description.slice(0, 2000),
        photoKeysJson: photoKeys,
        status: 'OPEN',
      },
    });

    return NextResponse.json(
      {
        claimNumber: claim.claimNumber,
        message: 'Laporan kendala berhasil dikirim. Tim kami akan menindaklanjuti segera.',
      },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err, 'order-claim-create');
  }
}
