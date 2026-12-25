import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import { ArrowLeft, MessageCircle } from 'lucide-react';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatIDR } from '@/lib/domain/money';
import { buildProductWhatsAppUrl, WHATSAPP_DISPLAY } from '@/lib/whatsapp';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';

export const dynamic = 'force-dynamic';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  if (!isDatabaseConfigured()) notFound();
  const { slug } = await params;

  const product = await prisma.product.findFirst({
    where: { slug, isActive: true, deletedAt: null },
    include: {
      category: true,
      images: { orderBy: { sortOrder: 'asc' } },
    },
  });

  if (!product) notFound();

  const priceFormatted = formatIDR(product.price.toString());
  const waHref = buildProductWhatsAppUrl({
    name: product.name,
    priceFormatted,
    unit: product.unit,
    slug: product.slug,
  });

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <StorefrontHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <Link
          href="/catalog"
          className="inline-flex items-center gap-1.5 text-sm text-[#666670] hover:text-[#1A1A1A]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Katalog
        </Link>

        <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
          {/* Gallery */}
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-[#E6E6EB] bg-[#F8F8FA]">
              {product.images[0]?.url ? (
                <Image
                  src={product.images[0].url}
                  alt={product.images[0].altText}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  referrerPolicy="no-referrer"
                  className="object-cover"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-[#666670]">
                  {product.category.name}
                </div>
              )}
            </div>
            {product.images.length > 1 ? (
              <div className="mt-4 grid grid-cols-4 gap-3">
                {product.images.slice(1).map((img) => (
                  <div
                    key={img.id}
                    className="relative aspect-square overflow-hidden rounded-lg border border-[#E6E6EB] bg-[#F8F8FA]"
                  >
                    <Image
                      src={img.url}
                      alt={img.altText}
                      fill
                      sizes="150px"
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {/* Product Details + WhatsApp CTA */}
          <div className="lg:col-span-6">
            <p className="text-xs font-medium text-[#B82026]">{product.category.name}</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#1A1A1A] sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-6 border-y border-[#E6E6EB] py-5">
              <p className="tabular-nums text-3xl font-bold text-[#1A1A1A]">
                {priceFormatted}
                <span className="text-sm font-normal text-[#666670]"> / {product.unit}</span>
              </p>
              <p className="mt-2 text-xs text-[#666670]">
                Harga satuan katalog. Konfirmasi ketersediaan stok dan pemesanan melalui WhatsApp.
              </p>
            </div>

            <div className="mt-6">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-md bg-[#157347] px-6 text-sm font-medium text-white transition-colors hover:bg-[#115E3A] sm:w-auto"
              >
                <MessageCircle className="h-5 w-5" aria-hidden="true" />
                Pesan / Hubungi via WhatsApp
              </a>
              <p className="mt-2 text-xs text-[#666670]">
                WhatsApp resmi: <span className="tabular-nums font-medium">{WHATSAPP_DISPLAY}</span>
              </p>
            </div>

            {product.description ? (
              <div className="mt-8 border-t border-[#E6E6EB] pt-6">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">Deskripsi Barang</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#666670]">
                  {product.description}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </main>

      <StorefrontFooter />
    </div>
  );
}
