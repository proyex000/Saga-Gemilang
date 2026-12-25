import { NextRequest, NextResponse } from 'next/server';
import { requireWorkerSession, verifyCsrfOrigin } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';
import { prisma } from '@/lib/prisma';
import { deletePublicProductImage, uploadPublicProductImage } from '@/lib/storage';

export const dynamic = 'force-dynamic';

export async function POST(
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
    const product = await prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: { images: true },
    });
    if (!product) {
      return NextResponse.json({ error: 'Barang tidak ditemukan.' }, { status: 404 });
    }
    if (product.images.length >= 6) {
      return NextResponse.json({ error: 'Maksimal 6 foto per barang.' }, { status: 400 });
    }

    const formData = await req.formData();
    const file = formData.get('photo');
    if (!(file instanceof File) || file.size <= 0) {
      return NextResponse.json({ error: 'Pilih berkas foto terlebih dahulu.' }, { status: 400 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const uploaded = await uploadPublicProductImage({
      fileName: file.name,
      mimeType: file.type,
      bytes,
    });

    const image = await prisma.productImage.create({
      data: {
        productId: product.id,
        storageKey: uploaded.storageKey,
        url: uploaded.publicUrl,
        altText: product.name,
        sortOrder: product.images.length,
      },
    });

    return NextResponse.json(
      {
        image: {
          id: image.id,
          url: image.url,
          altText: image.altText,
          sortOrder: image.sortOrder,
        },
      },
      { status: 201 },
    );
  } catch (err) {
    return handleApiError(err, 'worker-product-image-post');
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
    const imageId = req.nextUrl.searchParams.get('imageId');
    if (!imageId) {
      return NextResponse.json({ error: 'ID foto wajib dikirim.' }, { status: 400 });
    }

    const image = await prisma.productImage.findFirst({
      where: { id: imageId, productId: id },
    });
    if (!image) {
      return NextResponse.json({ error: 'Foto tidak ditemukan.' }, { status: 404 });
    }

    await prisma.productImage.delete({ where: { id: image.id } });
    await deletePublicProductImage(image.storageKey);

    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (err) {
    return handleApiError(err, 'worker-product-image-delete');
  }
}
