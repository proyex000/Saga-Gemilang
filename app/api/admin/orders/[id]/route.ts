import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, assertDatabaseConfigured, withDeadlockRetry } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { canTransitionOrderStatus } from '@/lib/domain/order-state';
import { senToDecimalString, toSen } from '@/lib/domain/money';
import { uploadPrivateDocument } from '@/lib/storage';
import { writeAuditLog } from '@/lib/audit';
import { handleApiError } from '@/lib/api-utils';

const lockShippingSchema = z.object({
  action: z.literal('lock_shipping'),
  version: z.number().int().positive(),
  shippingCost: z.string().regex(/^\d+(\.\d{1,2})?$/),
  shippingNote: z.string().max(255).optional(),
  approveTempoNow: z.boolean().optional(),
});

const cancelSchema = z.object({
  action: z.literal('cancel'),
  version: z.number().int().positive(),
  reason: z.string().trim().min(5, 'Alasan pembatalan wajib minimal 5 karakter.').max(255),
});

const transitionSchema = z.object({
  action: z.literal('transition'),
  version: z.number().int().positive(),
  toStatus: z.enum(['PROCESSING', 'COMPLETED']),
  note: z.string().max(255).optional(),
});

const patchSchema = z.discriminatedUnion('action', [
  lockShippingSchema,
  cancelSchema,
  transitionSchema,
]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiSession(req, 'ADMIN');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const { id } = await context.params;
    const body: unknown = await req.json();
    const parsed = patchSchema.parse(body);

    const result = await withDeadlockRetry(async () => {
      return prisma.$transaction(async (tx) => {
        const order = await tx.order.findUnique({
          where: { id },
          include: { items: true, company: true },
        });
        if (!order) {
          throw new Error('Pesanan tidak ditemukan.');
        }

        if (parsed.action === 'lock_shipping') {
          if (order.status !== 'PENDING_CONFIRMATION') {
            throw new Error('Biaya kirim hanya dapat dikunci saat status Menunggu Konfirmasi.');
          }
          const shippingSen = toSen(parsed.shippingCost);
          const subtotalSen = toSen(order.subtotal.toString());
          const taxSen = toSen(order.taxAmount.toString());
          const grandTotalSen = subtotalSen + taxSen + shippingSen;

          const nextStatus =
            parsed.approveTempoNow && order.paymentMethod === 'TEMPO' && order.company.isVerified
              ? 'PROCESSING'
              : 'AWAITING_PAYMENT';

          const updated = await tx.order.updateMany({
            where: { id: order.id, version: parsed.version },
            data: {
              shippingCost: senToDecimalString(shippingSen),
              shippingConfirmed: true,
              shippingNote: parsed.shippingNote?.trim() || null,
              grandTotal: senToDecimalString(grandTotalSen),
              status: nextStatus,
              version: { increment: 1 },
            },
          });
          if (updated.count !== 1) {
            throw new Error('Konflik pembaruan versi pesanan. Muat ulang halaman.');
          }

          await tx.orderStatusHistory.create({
            data: {
              orderId: order.id,
              fromStatus: order.status,
              toStatus: nextStatus,
              note: `Ongkos kirim dikonfirmasi (${senToDecimalString(shippingSen)}).`,
              actorUserId: auth.session!.user.id,
            },
          });
          await writeAuditLog(
            {
              actorUserId: auth.session!.user.id,
              action: 'ORDER_SHIPPING_LOCKED',
              entityType: 'Order',
              entityId: order.id,
              before: { shippingCost: order.shippingCost.toString(), status: order.status },
              after: { shippingCost: senToDecimalString(shippingSen), grandTotal: senToDecimalString(grandTotalSen), status: nextStatus },
            },
            tx,
          );
          return nextStatus;
        }

        if (parsed.action === 'cancel') {
          const check = canTransitionOrderStatus({
            from: order.status,
            to: 'CANCELLED',
            reason: parsed.reason,
          });
          if (!check.allowed) {
            throw new Error(check.error ?? 'Pembatalan tidak diizinkan.');
          }

          const updated = await tx.order.updateMany({
            where: { id: order.id, version: parsed.version },
            data: {
              status: 'CANCELLED',
              cancelReason: parsed.reason,
              cancelledAt: new Date(),
              version: { increment: 1 },
            },
          });
          if (updated.count !== 1) {
            throw new Error('Konflik pembaruan versi pesanan. Muat ulang halaman.');
          }

          // Atomically restore stock in sorted productId order
          const sortedItems = [...order.items].sort((a, b) => a.productId.localeCompare(b.productId));
          for (const item of sortedItems) {
            const p = await tx.product.update({
              where: { id: item.productId },
              data: { stockQty: { increment: item.quantity } },
              select: { stockQty: true },
            });
            await tx.stockMovement.create({
              data: {
                productId: item.productId,
                type: 'ORDER_CANCEL_RESTORE',
                deltaQty: item.quantity,
                balanceAfter: p.stockQty,
                referenceId: order.orderNumber,
                reason: `Pengembalian stok pembatalan ${order.orderNumber}: ${parsed.reason}`,
                actorUserId: auth.session!.user.id,
              },
            });
          }

          await tx.orderStatusHistory.create({
            data: {
              orderId: order.id,
              fromStatus: order.status,
              toStatus: 'CANCELLED',
              note: parsed.reason,
              actorUserId: auth.session!.user.id,
            },
          });
          await writeAuditLog(
            {
              actorUserId: auth.session!.user.id,
              action: 'ORDER_CANCELLED',
              entityType: 'Order',
              entityId: order.id,
              after: { reason: parsed.reason },
            },
            tx,
          );
          return 'CANCELLED';
        }

        const check = canTransitionOrderStatus({ from: order.status, to: parsed.toStatus });
        if (!check.allowed) {
          throw new Error(check.error ?? 'Perubahan status tidak diizinkan.');
        }

        const updated = await tx.order.updateMany({
          where: { id: order.id, version: parsed.version },
          data: {
            status: parsed.toStatus,
            ...(parsed.toStatus === 'COMPLETED' ? { completedAt: new Date() } : {}),
            version: { increment: 1 },
          },
        });
        if (updated.count !== 1) {
          throw new Error('Konflik pembaruan versi pesanan. Muat ulang halaman.');
        }
        await tx.orderStatusHistory.create({
          data: {
            orderId: order.id,
            fromStatus: order.status,
            toStatus: parsed.toStatus,
            note: parsed.note ?? null,
            actorUserId: auth.session!.user.id,
          },
        });
        return parsed.toStatus;
      });
    });

    return NextResponse.json({ status: result, message: 'Pesanan berhasil diperbarui.' });
  } catch (err) {
    return handleApiError(err, 'admin-orders-patch');
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireApiSession(req, 'ADMIN');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const { id } = await context.params;
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
    }

    const formData = await req.formData();
    const nsfpNumber = String(formData.get('nsfpNumber') ?? '').trim().slice(0, 60);
    const file = formData.get('taxInvoicePdf');
    if (!nsfpNumber) {
      return NextResponse.json({ error: 'Nomor Seri Faktur Pajak (NSFP) wajib diisi.' }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'Unggah berkas Faktur Pajak berformat PDF.' }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const uploaded = await uploadPrivateDocument({
      fileName: file.name,
      mimeType: file.type,
      bytes,
      folder: 'tax-invoices',
      allowedKinds: ['pdf'],
    });

    await prisma.order.update({
      where: { id: order.id },
      data: {
        nsfpNumber,
        taxInvoiceDocKey: uploaded.storageKey,
      },
    });

    await writeAuditLog({
      actorUserId: auth.session.user.id,
      action: 'TAX_INVOICE_UPLOADED',
      entityType: 'Order',
      entityId: order.id,
      after: { nsfpNumber },
    });

    return NextResponse.json({ message: 'Faktur Pajak dan NSFP berhasil disimpan.' });
  } catch (err) {
    return handleApiError(err, 'admin-tax-invoice-upload');
  }
}
