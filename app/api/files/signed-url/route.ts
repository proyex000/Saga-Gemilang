import { NextRequest, NextResponse } from 'next/server';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { getSession } from '@/lib/auth';
import { getPrivateSignedDownloadUrl } from '@/lib/storage';
import { handleApiError } from '@/lib/api-utils';

export async function GET(req: NextRequest) {
  try {
    assertDatabaseConfigured();
    const kind = req.nextUrl.searchParams.get('kind');
    const id = req.nextUrl.searchParams.get('id');
    if (!kind || !id) {
      return NextResponse.json({ error: 'Parameter berkas tidak lengkap.' }, { status: 400 });
    }

    const adminSession = await getSession('ADMIN');
    const staffSession = adminSession ?? (await getSession('STAFF'));
    const buyerSession = staffSession ?? (await getSession('BUYER'));

    if (!buyerSession) {
      return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });
    }

    let storageKey: string | null = null;
    let fileName = 'dokumen';

    if (kind === 'payment') {
      const payment = await prisma.payment.findUnique({
        where: { id },
        include: { order: { select: { companyId: true, orderNumber: true } } },
      });
      if (!payment) return NextResponse.json({ error: 'Berkas tidak ditemukan.' }, { status: 404 });
      if (
        buyerSession.user.role === 'CUSTOMER' &&
        payment.order.companyId !== buyerSession.user.companyId
      ) {
        return NextResponse.json({ error: 'Berkas tidak ditemukan.' }, { status: 404 });
      }
      storageKey = payment.proofStorageKey;
      fileName = `bukti-transfer-${payment.order.orderNumber}`;
    } else if (kind === 'tax-invoice') {
      const order = await prisma.order.findUnique({ where: { id } });
      if (!order || !order.taxInvoiceDocKey) {
        return NextResponse.json({ error: 'Faktur Pajak belum tersedia.' }, { status: 404 });
      }
      if (
        buyerSession.user.role === 'CUSTOMER' &&
        order.companyId !== buyerSession.user.companyId
      ) {
        return NextResponse.json({ error: 'Berkas tidak ditemukan.' }, { status: 404 });
      }
      storageKey = order.taxInvoiceDocKey;
      fileName = `faktur-pajak-${order.orderNumber}.pdf`;
    } else if (kind === 'company-npwp' || kind === 'company-nib') {
      if (buyerSession.user.role === 'CUSTOMER' && buyerSession.user.companyId !== id) {
        return NextResponse.json({ error: 'Berkas tidak ditemukan.' }, { status: 404 });
      }
      const company = await prisma.companyProfile.findUnique({ where: { id } });
      storageKey = kind === 'company-npwp' ? company?.npwpDocKey ?? null : company?.nibDocKey ?? null;
      fileName = `${kind}-${company?.companyName ?? 'dokumen'}.pdf`;
    } else if (kind === 'product-doc') {
      const doc = await prisma.productDocument.findUnique({ where: { id } });
      if (!doc) return NextResponse.json({ error: 'Dokumen tidak ditemukan.' }, { status: 404 });
      storageKey = doc.storageKey;
      fileName = `${doc.docType}-${doc.title}.pdf`;
    }

    if (!storageKey) {
      return NextResponse.json({ error: 'Berkas tidak ditemukan.' }, { status: 404 });
    }

    const url = await getPrivateSignedDownloadUrl({
      storageKey,
      downloadFileName: fileName,
      expiresInSeconds: 180,
    });

    return NextResponse.json(
      { url },
      {
        headers: {
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'private, no-store',
        },
      },
    );
  } catch (err) {
    return handleApiError(err, 'signed-url');
  }
}
