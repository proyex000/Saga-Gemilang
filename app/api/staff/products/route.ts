import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma, assertDatabaseConfigured } from '@/lib/prisma';
import { requireApiSession } from '@/lib/auth';
import { computePriceDropPercent } from '@/lib/domain/money';
import { getStoreSettings } from '@/lib/settings';
import { writeAuditLog } from '@/lib/audit';
import { handleApiError } from '@/lib/api-utils';

const createProductSchema = z.object({
  sku: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9\-]+$/, 'Slug hanya huruf kecil, angka, dan tanda hubung.'),
  name: z.string().trim().min(3).max(191),
  categoryId: z.string().min(1),
  unit: z.string().trim().min(1).max(50),
  packagingInfo: z.string().max(120).optional().nullable(),
  shortDescription: z.string().max(300).optional().nullable(),
  description: z.string().max(5000).optional().nullable(),
  moq: z.number().int().positive().default(1),
  orderMultiple: z.number().int().positive().default(1),
  basePrice: z.string().regex(/^\d+(\.\d{1,2})?$/),
  stockQty: z.number().int().min(0).default(0),
  forHotel: z.boolean().default(true),
  forHospital: z.boolean().default(false),
  hasMsds: z.boolean().default(false),
  priceTiers: z
    .array(
      z.object({
        minQty: z.number().int().positive(),
        unitPrice: z.string().regex(/^\d+(\.\d{1,2})?$/),
      }),
    )
    .optional(),
});

const patchProductSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(3).max(191).optional(),
  basePrice: z.string().regex(/^\d+(\.\d{1,2})?$/).optional(),
  stockDelta: z.number().int().optional(),
  stockReason: z.string().max(255).optional(),
  priceReason: z.string().max(255).optional(),
  forHotel: z.boolean().optional(),
  forHospital: z.boolean().optional(),
  hasMsds: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

/**
 * Staff product API strictly strips costPrice (HPP) and margin fields.
 * Price drops exceeding Admin's threshold create a pending PriceChangeRequest.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'STAFF');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const products = await prisma.product.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        sku: true,
        slug: true,
        name: true,
        unit: true,
        moq: true,
        orderMultiple: true,
        basePrice: true,
        stockQty: true,
        lowStockThreshold: true,
        forHotel: true,
        forHospital: true,
        hasMsds: true,
        isActive: true,
        priceApprovalStatus: true,
        category: { select: { id: true, name: true, slug: true } },
        priceTiers: { orderBy: { minQty: 'asc' } },
      },
      orderBy: { updatedAt: 'desc' },
      take: 300,
    });

    return NextResponse.json({ products });
  } catch (err) {
    return handleApiError(err, 'staff-products-get');
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'STAFF');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const body: unknown = await req.json();
    const parsed = createProductSchema.parse(body);

    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          sku: parsed.sku,
          slug: parsed.slug,
          name: parsed.name,
          categoryId: parsed.categoryId,
          unit: parsed.unit,
          packagingInfo: parsed.packagingInfo ?? null,
          shortDescription: parsed.shortDescription ?? null,
          description: parsed.description ?? null,
          moq: parsed.moq,
          orderMultiple: parsed.orderMultiple,
          basePrice: parsed.basePrice,
          costPrice: '0.00',
          stockQty: parsed.stockQty,
          forHotel: parsed.forHotel,
          forHospital: parsed.forHospital,
          hasMsds: parsed.hasMsds,
          priceTiers: parsed.priceTiers?.length
            ? { create: parsed.priceTiers }
            : undefined,
        },
        select: {
          id: true,
          sku: true,
          slug: true,
          name: true,
          basePrice: true,
          stockQty: true,
        },
      });

      if (parsed.stockQty > 0) {
        await tx.stockMovement.create({
          data: {
            productId: product.id,
            type: 'INITIAL',
            deltaQty: parsed.stockQty,
            balanceAfter: parsed.stockQty,
            reason: 'Stok awal produk baru',
            actorUserId: auth.session!.user.id,
          },
        });
      }

      await writeAuditLog(
        {
          actorUserId: auth.session!.user.id,
          action: 'PRODUCT_CREATED',
          entityType: 'Product',
          entityId: product.id,
          after: { sku: product.sku, name: product.name, basePrice: product.basePrice.toString() },
        },
        tx,
      );

      return product;
    });

    return NextResponse.json({ product: created, message: 'Produk berhasil ditambahkan.' }, { status: 201 });
  } catch (err) {
    return handleApiError(err, 'staff-products-post');
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireApiSession(req, 'STAFF');
    if (auth.errorResponse || !auth.session) return auth.errorResponse!;
    assertDatabaseConfigured();

    const body: unknown = await req.json();
    const parsed = patchProductSchema.parse(body);
    const settings = await getStoreSettings();

    const existing = await prisma.product.findUnique({ where: { id: parsed.id } });
    if (!existing || existing.deletedAt) {
      return NextResponse.json({ error: 'Produk tidak ditemukan.' }, { status: 404 });
    }

    let pendingPriceRequestCreated = false;
    await prisma.$transaction(async (tx) => {
      if (parsed.basePrice !== undefined) {
        const dropPercent = computePriceDropPercent(existing.basePrice.toString(), parsed.basePrice);
        const isStaffOnly = auth.session!.user.role === 'STAFF';
        if (isStaffOnly && dropPercent > settings.staffMaxPriceDropPercent) {
          await tx.priceChangeRequest.create({
            data: {
              productId: existing.id,
              requestedById: auth.session!.user.id,
              oldBasePrice: existing.basePrice,
              newBasePrice: parsed.basePrice,
              dropPercent: dropPercent.toFixed(2),
              reason: parsed.priceReason?.trim() || 'Penyesuaian harga oleh staf',
              status: 'PENDING',
            },
          });
          await tx.product.update({
            where: { id: existing.id },
            data: { priceApprovalStatus: 'PENDING' },
          });
          pendingPriceRequestCreated = true;
        } else {
          await tx.product.update({
            where: { id: existing.id },
            data: { basePrice: parsed.basePrice, priceApprovalStatus: 'APPROVED' },
          });
        }
      }

      if (parsed.stockDelta !== undefined && parsed.stockDelta !== 0) {
        const nextStock = existing.stockQty + parsed.stockDelta;
        if (nextStock < 0) {
          throw new Error('Stok tidak boleh menjadi negatif.');
        }
        await tx.product.update({
          where: { id: existing.id },
          data: { stockQty: nextStock },
        });
        await tx.stockMovement.create({
          data: {
            productId: existing.id,
            type: parsed.stockDelta > 0 ? 'RESTOCK' : 'MANUAL_ADJUSTMENT',
            deltaQty: parsed.stockDelta,
            balanceAfter: nextStock,
            reason: parsed.stockReason?.trim() || 'Penyesuaian stok operasional',
            actorUserId: auth.session!.user.id,
          },
        });
      }

      await tx.product.update({
        where: { id: existing.id },
        data: {
          ...(parsed.name ? { name: parsed.name } : {}),
          ...(parsed.forHotel !== undefined ? { forHotel: parsed.forHotel } : {}),
          ...(parsed.forHospital !== undefined ? { forHospital: parsed.forHospital } : {}),
          ...(parsed.hasMsds !== undefined ? { hasMsds: parsed.hasMsds } : {}),
          ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
        },
      });
    });

    return NextResponse.json({
      pendingPriceRequestCreated,
      message: pendingPriceRequestCreated
        ? `Penurunan harga melebihi batas ${settings.staffMaxPriceDropPercent}% dan telah diajukan untuk persetujuan Admin.`
        : 'Perubahan produk berhasil disimpan.',
    });
  } catch (err) {
    return handleApiError(err, 'staff-products-patch');
  }
}
