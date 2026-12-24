import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, FileText } from 'lucide-react';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatIDR } from '@/lib/domain/money';
import { getStoreSettings } from '@/lib/settings';
import { getSession } from '@/lib/auth';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { SemanticStatusBadge } from '@/components/ui/status-badge';
import { AddToCartButton } from '@/components/storefront/add-to-cart-button';

export const dynamic = 'force-dynamic';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  if (!isDatabaseConfigured()) notFound();
  const { slug } = await params;

  const [product, settings, buyerSession] = await Promise.all([
    prisma.product.findFirst({
      where: { slug, isActive: true, deletedAt: null },
      include: {
        category: true,
        priceTiers: { orderBy: { minQty: 'asc' } },
        images: { orderBy: { sortOrder: 'asc' } },
        documents: { where: { isPublic: true }, orderBy: { createdAt: 'asc' } },
      },
    }),
    getStoreSettings(),
    getSession('BUYER'),
  ]);

  if (!product) notFound();

  const showPrices = settings.priceVisibility === 'PUBLIC' || Boolean(buyerSession);
  const specs =
    product.specificationsJson && typeof product.specificationsJson === 'object' && !Array.isArray(product.specificationsJson)
      ? Object.entries(product.specificationsJson as Record<string, unknown>)
      : [];

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <StorefrontHeader isLoggedIn={Boolean(buyerSession)} />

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
            <div className="aspect-[4/3] overflow-hidden rounded-xl border border-[#E6E6EB] bg-[#F8F8FA]">
              {product.images[0]?.url ? (
                <img
                  src={product.images[0].url}
                  alt={product.images[0].altText}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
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
                  <div key={img.id} className="aspect-square overflow-hidden rounded-lg border border-[#E6E6EB] bg-[#F8F8FA]">
                    <img src={img.url} alt={img.altText} referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {/* Contiguous Purchase Module */}
          <div className="lg:col-span-6">
            <p className="text-xs text-[#666670]">
              {product.category.name} · SKU: <span className="tabular-nums">{product.sku}</span>
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#1A1A1A] sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <SemanticStatusBadge
                label={product.stockQty > 0 ? `Stok Tersedia (${product.stockQty} ${product.unit})` : 'Stok Habis'}
                tone={product.stockQty > 0 ? 'success' : 'danger'}
              />
              {product.forHotel ? <SemanticStatusBadge label="Hotel" tone="neutral" /> : null}
              {product.forHospital ? <SemanticStatusBadge label="Rumah Sakit" tone="info" /> : null}
            </div>

            <div className="mt-6 border-y border-[#E6E6EB] py-5">
              {showPrices ? (
                <p className="tabular-nums text-3xl font-bold text-[#1A1A1A]">
                  {formatIDR(product.basePrice.toString())}
                  <span className="text-sm font-normal text-[#666670]"> / {product.unit}</span>
                </p>
              ) : (
                <p className="text-sm font-medium text-[#B82026]">
                  Silakan{' '}
                  <Link href="/login" className="underline">
                    masuk
                  </Link>{' '}
                  untuk melihat harga dan potongan grosir.
                </p>
              )}
              <p className="mt-2 text-xs text-[#666670]">
                Minimal order: <span className="tabular-nums font-medium">{product.moq} {product.unit}</span> · Kelipatan:{' '}
                <span className="tabular-nums font-medium">{product.orderMultiple} {product.unit}</span>
                {product.packagingInfo ? ` · Kemasan: ${product.packagingInfo}` : ''}
              </p>
            </div>

            {/* Volume Tier Table */}
            {showPrices && product.priceTiers.length > 0 ? (
              <div className="mt-6">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">Harga Grosir Bertingkat</h2>
                <table className="mt-3 w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E6E6EB] text-left text-xs text-[#666670]">
                      <th className="py-2 font-medium">Minimum Pembelian</th>
                      <th className="py-2 text-right font-medium">Harga Satuan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E6EB]">
                    {product.priceTiers.map((tier) => (
                      <tr key={tier.id}>
                        <td className="py-2.5 tabular-nums text-[#2E2E32]">
                          ≥ {tier.minQty} {product.unit}
                        </td>
                        <td className="py-2.5 text-right tabular-nums whitespace-nowrap font-semibold text-[#1A1A1A]">
                          {formatIDR(tier.unitPrice.toString())}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}

            <div className="mt-6">
              <AddToCartButton
                productId={product.id}
                moq={product.moq}
                orderMultiple={product.orderMultiple}
                stockQty={product.stockQty}
                unit={product.unit}
                isLoggedIn={Boolean(buyerSession)}
              />
            </div>

            {product.description ? (
              <div className="mt-8 border-t border-[#E6E6EB] pt-6">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">Deskripsi Produk</h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#666670]">
                  {product.description}
                </p>
              </div>
            ) : null}

            {specs.length > 0 ? (
              <div className="mt-6 border-t border-[#E6E6EB] pt-6">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">Spesifikasi</h2>
                <dl className="mt-3 divide-y divide-[#E6E6EB] text-sm">
                  {specs.map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-4 py-2">
                      <dt className="text-[#666670]">{k}</dt>
                      <dd className="text-right font-medium text-[#1A1A1A]">{String(v)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ) : null}

            {product.documents.length > 0 ? (
              <div className="mt-6 border-t border-[#E6E6EB] pt-6">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">Dokumen Produk</h2>
                <ul className="mt-3 space-y-2">
                  {product.documents.map((doc) => (
                    <li key={doc.id}>
                      <a
                        href={`/api/files/signed-url?kind=product-doc&id=${encodeURIComponent(doc.id)}`}
                        className="inline-flex items-center gap-2 text-sm text-[#1D4ED8] hover:underline"
                      >
                        <FileText className="h-4 w-4" aria-hidden="true" />
                        {doc.docType} — {doc.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </div>
      </main>

      <StorefrontFooter
        whatsappDigits={settings.whatsappNumber}
        companyAddress={settings.companyAddress}
        companyEmail={settings.companyEmail}
      />
    </div>
  );
}
