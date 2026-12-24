import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';

const repeatSchema = z.object({
  orderNumber: z.string().min(4).max(60),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'BUYER');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    if (!auth.session.user.companyId) {
      return NextResponse.json({ orders: [] });
    }

    const orders = await prisma.order.findMany({
      where: { companyId: auth.session.user.companyId },
      select: {
        id: true,
        orderNumber: true,
        status: true,
        paymentMethod: true,
        grandTotal: true,
        totalPaidVerified: true,
        shippingConfirmed: true,
        customerPoNumber: true,
        dueDate: true,
        createdAt: true,
        items: { select: { id: true, nameSnapshot: true, quantity: true, unitSnapshot: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({ orders });
  } catch (err) {
    return handleApiError(err, 'orders-list');
  }
}

/**
 * 1-click Repeat Order ("Pesan Lagi"): adds items from a company-owned historical order
 * strictly at CURRENT live prices and stock (never replays stale snapshot prices).
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'BUYER');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const companyId = auth.session.user.companyId;
    if (!companyId) {
      return NextResponse.json({ error: 'Profil perusahaan belum lengkap.' }, { status: 400 });
    }

    const body: unknown = await req.json();
    const { orderNumber } = repeatSchema.parse(body);

    const order = await prisma.order.findFirst({
      where: { orderNumber, companyId },
      include: { items: true },
    });
    if (!order) {
      return NextResponse.json({ error: 'Pesanan tidak ditemukan.' }, { status: 404 });
    }

    const cart = await prisma.cart.upsert({
      where: { userId: auth.session.user.id },
      create: { userId: auth.session.user.id },
      update: {},
    });

    let addedCount = 0;
    const skipped: string[] = [];

    for (const item of order.items) {
      const liveProduct = await prisma.product.findFirst({
        where: { id: item.productId, isActive: true, deletedAt: null },
      });
      if (!liveProduct || liveProduct.stockQty < liveProduct.moq) {
        skipped.push(item.nameSnapshot);
        continue;
      }
      const clampedQty = Math.min(Math.max(item.quantity, liveProduct.moq), liveProduct.stockQty);
      await prisma.cartItem.upsert({
        where: { cartId_productId: { cartId: cart.id, productId: liveProduct.id } },
        create: { cartId: cart.id, productId: liveProduct.id, quantity: clampedQty },
        update: { quantity: clampedQty },
      });
      addedCount += 1;
    }

    return NextResponse.json({
      addedCount,
      skipped,
      message:
        addedCount > 0
          ? `${addedCount} produk ditambahkan ke keranjang dengan harga dan stok terkini.`
          : 'Produk dari pesanan sebelumnya sedang tidak tersedia.',
    });
  } catch (err) {
    return handleApiError(err, 'orders-repeat');
  }
}
