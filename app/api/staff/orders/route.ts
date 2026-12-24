import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { canTransitionOrderStatus, canVerifyPayment } from '@/lib/domain/order-state';
import { writeAuditLog } from '@/lib/audit';
import { handleApiError } from '@/lib/api-utils';

const shipSchema = z.object({
  action: z.literal('ship'),
  orderId: z.string().min(1),
  version: z.number().int().positive(),
  courierName: z.string().trim().min(2, 'Nama kurir/armada wajib diisi.').max(100),
  trackingNumber: z.string().trim().min(2, 'Nomor resi/surat jalan wajib diisi.').max(120),
});

const reviewProofSchema = z.object({
  action: z.literal('review_proof'),
  paymentId: z.string().min(1),
  note: z.string().max(255).optional(),
});

const bodySchema = z.discriminatedUnion('action', [shipSchema, reviewProofSchema]);

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'STAFF');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const body: unknown = await req.json();
    const parsed = bodySchema.parse(body);

    if (parsed.action === 'review_proof') {
      const payment = await prisma.payment.findUnique({ where: { id: parsed.paymentId } });
      if (!payment) {
        return NextResponse.json({ error: 'Pembayaran tidak ditemukan.' }, { status: 404 });
      }
      if (payment.status !== 'SUBMITTED') {
        return NextResponse.json(
          { error: 'Bukti transfer ini sudah diperiksa sebelumnya.' },
          { status: 400 },
        );
      }

      // Staff cannot mark orders PAID unless explicitly granted payment.verify
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: 'STAFF_REVIEWED',
          reviewedById: auth.session.user.id,
        },
      });
      await writeAuditLog({
        actorUserId: auth.session.user.id,
        action: 'PAYMENT_PROOF_STAFF_REVIEWED',
        entityType: 'Payment',
        entityId: payment.id,
        after: {
          note: parsed.note ?? 'Direkomendasikan untuk verifikasi Admin',
          canVerifyDirect: canVerifyPayment(auth.session.user.role, auth.session.user.permissions),
        },
      });

      return NextResponse.json({
        message: 'Bukti transfer ditandai telah diperiksa dan diteruskan untuk verifikasi Admin.',
      });
    }

    const order = await prisma.order.findUnique({ where: { id: parsed.orderId } });
    if (!order) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
    }

    const check = canTransitionOrderStatus({
      from: order.status,
      to: 'SHIPPED',
      hasCourierAndTracking: Boolean(parsed.courierName && parsed.trackingNumber),
    });
    if (!check.allowed) {
      return NextResponse.json({ error: check.error }, { status: 400 });
    }

    const updated = await prisma.order.updateMany({
      where: { id: order.id, version: parsed.version },
      data: {
        status: 'SHIPPED',
        courierName: parsed.courierName,
        trackingNumber: parsed.trackingNumber,
        shippedAt: new Date(),
        version: { increment: 1 },
      },
    });
    if (updated.count !== 1) {
      return NextResponse.json(
        { error: 'Pesanan telah berubah oleh pengguna lain. Muat ulang halaman.' },
        { status: 409 },
      );
    }

    await prisma.orderStatusHistory.create({
      data: {
        orderId: order.id,
        fromStatus: order.status,
        toStatus: 'SHIPPED',
        note: `Dikirim via ${parsed.courierName} (${parsed.trackingNumber}).`,
        actorUserId: auth.session.user.id,
      },
    });

    return NextResponse.json({ message: 'Status pengiriman berhasil diperbarui.' });
  } catch (err) {
    return handleApiError(err, 'staff-orders-patch');
  }
}
