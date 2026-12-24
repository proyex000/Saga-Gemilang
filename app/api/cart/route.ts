import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { resolveUnitPriceTier, senToDecimalString } from '@/lib/domain/money';
import { handleApiError } from '@/lib/api-utils';

const addItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive('Jumlah harus lebih dari 0.'),
});

const removeItemSchema = z.object({
  productId: z.string().min(1),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'BUYER');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const cart = await prisma.cart.findUnique({
      where: { userId: auth.session.user.id },
      include: {
        items: {
          include: {
            product: {
              include: {
                priceTiers: { orderBy: { minQty: 'asc' } },
                images: { orderBy: { sortOrder: 'asc' }, take: 1 },
              },
            },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!cart) return NextResponse.json({ items: [] });

    const items = cart.items.map((item) => {
      const calc = resolveUnitPriceTier({
        quantity: item.quantity,
        basePrice: item.product.basePrice.toString(),
        tiers: item.product.priceTiers.map((t) => ({
          minQty: t.minQty,
          unitPrice: t.unitPrice.toString(),
        })),
      });
      return {
        productId: item.productId,
        slug: item.product.slug,
        sku: item.product.sku,
        name: item.product.name,
        unit: item.product.unit,
        moq: item.product.moq,
        orderMultiple: item.product.orderMultiple,
        stockQty: item.product.stockQty,
        quantity: item.quantity,
        imageUrl: item.product.images[0]?.url ?? null,
        unitPrice: senToDecimalString(calc.appliedUnitPriceSen),
        lineTotal: senToDecimalString(calc.lineTotalSen),
      };
    });

    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err, 'cart-get');
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'BUYER');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const body: unknown = await req.json();
    const { productId, quantity } = addItemSchema.parse(body);

    const product = await prisma.product.findFirst({
      where: { id: productId, isActive: true, deletedAt: null },
    });
    if (!product) {
      return NextResponse.json({ error: 'Produk tidak ditemukan atau tidak tersedia.' }, { status: 404 });
    }
    if (quantity < product.moq) {
      return NextResponse.json(
        { error: `Jumlah minimal pemesanan untuk produk ini adalah ${product.moq} ${product.unit}.` },
        { status: 400 },
      );
    }
    if (product.orderMultiple > 1 && quantity % product.orderMultiple !== 0) {
      return NextResponse.json(
        { error: `Jumlah pesanan harus dalam kelipatan ${product.orderMultiple} ${product.unit}.` },
        { status: 400 },
      );
    }
    if (quantity > product.stockQty) {
      return NextResponse.json(
        { error: `Stok tersedia saat ini hanya ${product.stockQty} ${product.unit}.` },
        { status: 400 },
      );
    }

    const cart = await prisma.cart.upsert({
      where: { userId: auth.session.user.id },
      create: { userId: auth.session.user.id },
      update: {},
    });

    await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: cart.id, productId } },
      create: { cartId: cart.id, productId, quantity },
      update: { quantity },
    });

    return NextResponse.json({ message: 'Produk berhasil diperbarui di keranjang.' });
  } catch (err) {
    return handleApiError(err, 'cart-upsert');
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'BUYER');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const body: unknown = await req.json();
    const { productId } = removeItemSchema.parse(body);

    const cart = await prisma.cart.findUnique({ where: { userId: auth.session.user.id } });
    if (cart) {
      await prisma.cartItem.deleteMany({
        where: { cartId: cart.id, productId },
      });
    }

    return NextResponse.json({ message: 'Produk dihapus dari keranjang.' });
  } catch (err) {
    return handleApiError(err, 'cart-delete');
  }
}
