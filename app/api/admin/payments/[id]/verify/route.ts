import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { canVerifyPayment } from '@/lib/domain/order-state';
import { senToDecimalString, toSen } from '@/lib/domain/money';
import { writeAuditLog } from '@/lib/audit';
import { handleApiError } from '@/lib/api-utils';

const schema = z.object({
  decision: z.enum(['VERIFY', 'REJECT']),
  bankReferenceNumber: z.string().trim().max(120).optional(),
  rejectReason: z.string().trim().max(255).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiSession(req, 'ADMIN');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    if (!canVerifyPayment(auth.session.user.role, auth.session.user.permissions)) {
      return NextResponse.json({ error: 'Anda tidak memiliki izin verifikasi pembayaran.' }, { status: 403 });
    }

    const { id } = await context.params;
    const body: unknown = await req.json();
    const parsed = schema.parse(body);

    const payment = await prisma.payment.findUnique({
      where: { id },
      include: { order: true },
    });
    if (!payment) {
      return NextResponse.json({ error: 'Data pembayaran tidak ditemukan.' }, { status: 404 });
    }

    if (parsed.decision === 'REJECT') {
      if (!parsed.rejectReason || parsed.rejectReason.length < 5) {
        return NextResponse.json({ error: 'Alasan penolakan minimal 5 karakter.' }, { status: 400 });
      }
      await prisma.$transaction(async (tx) => {
        await tx.payment.update({
          where: { id: payment.id },
          data: {
            status: 'REJECTED',
            rejectReason: parsed.rejectReason,
            verifiedById: auth.session!.user.id,
            verifiedAt: new Date(),
          },
        });
        await tx.order.update({
          where: { id: payment.orderId },
          data: { status: 'AWAITING_PAYMENT', version: { increment: 1 } },
        });
        await tx.orderStatusHistory.create({
          data: {
            orderId: payment.orderId,
            fromStatus: payment.order.status,
            toStatus: 'AWAITING_PAYMENT',
            note: `Bukti transfer ditolak: ${parsed.rejectReason}`,
            actorUserId: auth.session!.user.id,
          },
        });
        await writeAuditLog(
          {
            actorUserId: auth.session!.user.id,
            action: 'PAYMENT_REJECTED',
            entityType: 'Payment',
            entityId: payment.id,
            after: { reason: parsed.rejectReason },
          },
          tx,
        );
      });
      return NextResponse.json({ message: 'Bukti pembayaran ditolak.' });
    }

    const bankRef = parsed.bankReferenceNumber?.trim() || payment.bankReferenceNumber?.trim();
    if (!bankRef) {
      return NextResponse.json(
        { error: 'Nomor referensi mutasi bank wajib diisi saat memverifikasi pembayaran.' },
        { status: 400 },
      );
    }

    const dupRef = await prisma.payment.findFirst({
      where: {
        id: { not: payment.id },
        status: 'VERIFIED',
        bankReferenceNumber: bankRef,
      },
    });
    if (dupRef) {
      return NextResponse.json(
        { error: 'Nomor referensi bank tersebut sudah pernah diverifikasi pada transaksi lain.' },
        { status: 409 },
      );
    }

    const nextOrderStatus = await prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: payment.id },
        data: {
          status: 'VERIFIED',
          bankReferenceNumber: bankRef,
          verifiedById: auth.session!.user.id,
          verifiedAt: new Date(),
        },
      });

      const verifiedSum = await tx.payment.aggregate({
        where: { orderId: payment.orderId, status: 'VERIFIED' },
        _sum: { amount: true },
      });

      const paidSen = toSen(verifiedSum._sum.amount?.toString() ?? '0');
      const grandTotalSen = toSen(payment.order.grandTotal.toString());
      const status = paidSen >= grandTotalSen ? 'PAID' : 'PARTIALLY_PAID';

      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          totalPaidVerified: senToDecimalString(paidSen),
          status,
          version: { increment: 1 },
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: payment.orderId,
          fromStatus: payment.order.status,
          toStatus: status,
          note: `Pembayaran diverifikasi (${bankRef}).`,
          actorUserId: auth.session!.user.id,
        },
      });

      await writeAuditLog(
        {
          actorUserId: auth.session!.user.id,
          action: 'PAYMENT_VERIFIED',
          entityType: 'Payment',
          entityId: payment.id,
          after: {
            bankReferenceNumber: bankRef,
            totalPaidVerified: senToDecimalString(paidSen),
            orderStatus: status,
          },
        },
        tx,
      );

      return status;
    });

    return NextResponse.json({
      orderStatus: nextOrderStatus,
      message: 'Pembayaran berhasil diverifikasi.',
    });
  } catch (err) {
    return handleApiError(err, 'admin-payment-verify');
  }
}
