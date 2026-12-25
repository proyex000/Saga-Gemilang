import { NextRequest, NextResponse } from 'next/server';
import { requireWorkerSession, verifyCsrfOrigin } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';
import { findCategoryMeta } from '@/lib/categories';
import { senToDecimalString, toSen } from '@/lib/domain/money';
import { productUpdateSchema } from '@/lib/domain/validation';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Asal permintaan tidak diizinkan.' }, { status: 403 });
    }
    const auth = await requireWorkerSession();
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await params;
    const existing = await prisma.product.findFirst({
      where: { id, deletedAt: null },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Barang tidak ditemukan.' }, { status: 404 });
    }

    const body = await req.json();
    const parsed = productUpdateSchema.parse(body);

    let categoryId = existing.categoryId;
    if (parsed.categorySlug) {
      const meta = findCategoryMeta(parsed.categorySlug);
      if (!meta) {
        return NextResponse.json({ error: 'Kategori tidak ditemukan.' }, { status: 400 });
      }
      const cat = await prisma.category.upsert({
        where: { slug: meta.slug },
        create: {
          slug: meta.slug,
          name: meta.name,
          description: meta.description,
          sortOrder: meta.sortOrder,
          isActive: true,
        },
        update: {},
      });
      categoryId = cat.id;
    }

    const updated = await prisma.product.update({
      where: { id: existing.id },
      data: {
        categoryId,
        ...(parsed.name !== undefined ? { name: parsed.name } : {}),
        ...(parsed.unit !== undefined ? { unit: parsed.unit } : {}),
        ...(parsed.price !== undefined ? { price: senToDecimalString(toSen(parsed.price)) } : {}),
        ...(parsed.description !== undefined ? { description: parsed.description || null } : {}),
        ...(parsed.isActive !== undefined ? { isActive: parsed.isActive } : {}),
      },
      include: {
        category: { select: { slug: true, name: true } },
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });

    return NextResponse.json(
      {
        product: {
          id: updated.id,
          slug: updated.slug,
          name: updated.name,
          categorySlug: updated.category.slug,
          categoryName: updated.category.name,
          unit: updated.unit,
          price: updated.price.toString(),
          description: updated.description,
          isActive: updated.isActive,
          images: updated.images.map((img) => ({
            id: img.id,
            url: img.url,
            altText: img.altText,
            sortOrder: img.sortOrder,
          })),
          createdAt: updated.createdAt.toISOString(),
        },
      },
      { status: 200 },
    );
  } catch (err) {
    return handleApiError(err, 'worker-product-patch');
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Asal permintaan tidak diizinkan.' }, { status: 403 });
    }
    const auth = await requireWorkerSession();
    if (auth.errorResponse) return auth.errorResponse;

    const { id } = await params;
    const existing = await prisma.product.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Barang tidak ditemukan.' }, { status: 404 });
    }

    await prisma.product.update({
      where: { id: existing.id },
      data: { isActive: false, deletedAt: new Date() },
    });

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    return handleApiError(err, 'worker-product-delete');
  }
}
