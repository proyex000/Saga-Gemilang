import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { requireWorkerSession, verifyCsrfOrigin } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';
import { findCategoryMeta } from '@/lib/categories';
import { senToDecimalString, toSen } from '@/lib/domain/money';
import { productInputSchema, slugifyProductName } from '@/lib/domain/validation';
import { prisma } from '@/lib/prisma';
import { uploadPublicProductImage } from '@/lib/storage';

export const dynamic = 'force-dynamic';

async function ensureUniqueSlug(name: string): Promise<string> {
  const base = slugifyProductName(name);
  const existing = await prisma.product.findUnique({ where: { slug: base }, select: { id: true } });
  if (!existing) return base;
  return `${base}-${crypto.randomBytes(3).toString('hex')}`;
}

export async function GET() {
  const auth = await requireWorkerSession();
  if (auth.errorResponse) return auth.errorResponse;

  try {
    const rows = await prisma.product.findMany({
      where: { deletedAt: null },
      include: {
        category: { select: { slug: true, name: true } },
        images: { orderBy: { sortOrder: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const products = rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      categorySlug: row.category.slug,
      categoryName: row.category.name,
      unit: row.unit,
      price: row.price.toString(),
      description: row.description,
      isActive: row.isActive,
      images: row.images.map((img) => ({
        id: img.id,
        url: img.url,
        altText: img.altText,
        sortOrder: img.sortOrder,
      })),
      createdAt: row.createdAt.toISOString(),
    }));

    return NextResponse.json({ products }, { status: 200 });
  } catch (err) {
    return handleApiError(err, 'worker-products-get');
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Asal permintaan tidak diizinkan.' }, { status: 403 });
    }
    const auth = await requireWorkerSession();
    if (auth.errorResponse) return auth.errorResponse;

    const contentType = req.headers.get('content-type') ?? '';
    let rawFields: {
      name: string;
      categorySlug: string;
      unit: string;
      price: string;
      description?: string | null;
      isActive?: boolean;
    };
    const photoFiles: File[] = [];

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      rawFields = {
        name: String(formData.get('name') ?? ''),
        categorySlug: String(formData.get('categorySlug') ?? ''),
        unit: String(formData.get('unit') ?? 'pcs'),
        price: String(formData.get('price') ?? ''),
        description: formData.get('description') ? String(formData.get('description')) : null,
        isActive: String(formData.get('isActive') ?? 'true') !== 'false',
      };
      for (const entry of formData.getAll('photos')) {
        if (entry instanceof File && entry.size > 0) {
          photoFiles.push(entry);
        }
      }
    } else {
      rawFields = await req.json();
    }

    const parsed = productInputSchema.parse(rawFields);
    const meta = findCategoryMeta(parsed.categorySlug);
    if (!meta) {
      return NextResponse.json({ error: 'Kategori tidak ditemukan.' }, { status: 400 });
    }

    if (photoFiles.length > 6) {
      return NextResponse.json({ error: 'Maksimal 6 foto per barang.' }, { status: 400 });
    }

    // Upload photos first so we fail closed before creating broken rows when S3 is unconfigured
    const uploadedImages: Array<{ storageKey: string; publicUrl: string }> = [];
    for (const file of photoFiles) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const uploaded = await uploadPublicProductImage({
        fileName: file.name,
        mimeType: file.type,
        bytes,
      });
      uploadedImages.push({ storageKey: uploaded.storageKey, publicUrl: uploaded.publicUrl });
    }

    const category = await prisma.category.upsert({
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

    const slug = await ensureUniqueSlug(parsed.name);
    const priceDecimal = senToDecimalString(toSen(parsed.price));

    const created = await prisma.product.create({
      data: {
        categoryId: category.id,
        slug,
        name: parsed.name,
        unit: parsed.unit,
        price: priceDecimal,
        description: parsed.description || null,
        isActive: parsed.isActive ?? true,
        images: uploadedImages.length
          ? {
              create: uploadedImages.map((img, idx) => ({
                storageKey: img.storageKey,
                url: img.publicUrl,
                altText: parsed.name,
                sortOrder: idx,
              })),
            }
          : undefined,
      },
      include: {
        category: { select: { slug: true, name: true } },
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });

    return NextResponse.json(
      {
        product: {
          id: created.id,
          slug: created.slug,
          name: created.name,
          categorySlug: created.category.slug,
          categoryName: created.category.name,
          unit: created.unit,
          price: created.price.toString(),
          description: created.description,
          isActive: created.isActive,
          images: created.images.map((img) => ({
            id: img.id,
            url: img.url,
            altText: img.altText,
            sortOrder: img.sortOrder,
          })),
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err, 'worker-products-post');
  }
}
