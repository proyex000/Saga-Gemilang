import { NextRequest, NextResponse } from 'next/server';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { detectDuplicatePayment } from '@/lib/domain/order-state';
import { senToDecimalString, toSen } from '@/lib/domain/money';
import { uploadPrivateDocument } from '@/lib/storage';
import { writeAuditLog } from '@/lib/audit';
import { handleApiError } from '@/lib/api-utils';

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

    const order = await prisma.order.findFirst({
      where: { orderNumber, companyId },
    });
    if (!order) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
    }

    if (order.status === 'PENDING_CONFIRMATION') {
      return NextResponse.json(
        { error: 'Ongkos kirim belum dikonfirmasi Admin. Tunggu konfirmasi sebelum mengunggah bukti transfer.' },
        { status: 400 },
      );
    }

    if (
      order.status !== 'AWAITING_PAYMENT' &&
      order.status !== 'PARTIALLY_PAID' &&
      order.status !== 'PAYMENT_REVIEW'
    ) {
      return NextResponse.json(
        { error: 'Pesanan ini tidak sedang menunggu pembayaran.' },
        { status: 400 },
      );
    }

    const formData = await req.formData();
    const amountRaw = String(formData.get('amount') ?? '').trim();
    const bankName = String(formData.get('bankName') ?? '').trim().slice(0, 100);
    const senderName = String(formData.get('senderName') ?? '').trim().slice(0, 150);
    const bankReferenceNumber = String(formData.get('bankReferenceNumber') ?? '').trim().slice(0, 120);
    const file = formData.get('proofFile');

    const amountSen = toSen(amountRaw);
    if (amountSen <= BigInt(0)) {
      return NextResponse.json({ error: 'Nominal pembayaran harus lebih dari Rp 0.' }, { status: 400 });
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Unggah berkas bukti transfer (JPG, PNG, WebP, atau PDF).' }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const uploaded = await uploadPrivateDocument({
      fileName: file.name,
      mimeType: file.type,
      bytes,
      folder: 'payments',
      allowedKinds: ['image', 'pdf'],
    });

    const existingForDuplicateCheck = await prisma.payment.findMany({
      where: {
        OR: [
          { proofSha256Hash: uploaded.sha256 },
          ...(bankReferenceNumber ? [{ bankReferenceNumber }] : []),
        ],
      },
      select: {
        id: true,
        orderId: true,
        proofSha256Hash: true,
        bankReferenceNumber: true,
      },
    });

    const dup = detectDuplicatePayment({
      proofSha256Hash: uploaded.sha256,
      bankReferenceNumber: bankReferenceNumber || null,
      existingRecords: existingForDuplicateCheck,
    });

    const payment = await prisma.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: {
          orderId: order.id,
          submittedById: auth.session!.user.id,
          amount: senToDecimalString(amountSen),
          bankName: bankName || null,
          senderName: senderName || null,
          bankReferenceNumber: bankReferenceNumber || null,
          proofStorageKey: uploaded.storageKey,
          proofSha256Hash: uploaded.sha256,
          duplicateWarning: dup.isDuplicate,
          duplicateNote: dup.reasons.join(' ').slice(0, 250) || null,
          status: 'SUBMITTED',
        },
      });

      if (order.status === 'AWAITING_PAYMENT') {
        await tx.order.update({
          where: { id: order.id },
          data: { status: 'PAYMENT_REVIEW', version: { increment: 1 } },
        });
        await tx.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: order.status,
            toStatus: 'PAYMENT_REVIEW',
            note: 'Bukti transfer diunggah oleh pembeli.',
            actorUserId: auth.session!.user.id,
          },
        });
      }

      await writeAuditLog(
        {
          actorUserId: auth.session!.user.id,
          action: 'PAYMENT_PROOF_UPLOADED',
          entityType: 'Payment',
          entityId: created.id,
          after: {
            orderNumber: order.orderNumber,
            amount: created.amount.toString(),
            duplicateWarning: created.duplicateWarning,
          },
        },
        tx,
      );

      return created;
    });

    return NextResponse.json(
      {
        paymentId: payment.id,
        status: payment.status,
        message: 'Bukti transfer berhasil diunggah dan sedang menunggu pemeriksaan tim kami.',
      },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err, 'payment-upload');
  }
}
