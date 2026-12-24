import React from 'react';
import Link from 'next/link';
import { PackageSearch, Search } from 'lucide-react';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { formatIDR } from '@/lib/domain/money';
import { getStoreSettings } from '@/lib/settings';
import { getSession } from '@/lib/auth';
import { StorefrontHeader } from './header';
import { StorefrontFooter } from './footer';
import { SemanticStatusBadge } from '@/components/ui/status-badge';

interface CatalogParams {
  q?: string;
  category?: string;
  sector?: 'hotel' | 'hospital';
  msds?: string;
  available?: string;
  sort?: string;
  page?: string;
  title?: string;
  subtitle?: string;
}

export async function CatalogPageContent(params: CatalogParams) {
  const [settings, buyerSession] = await Promise.all([getStoreSettings(), getSession('BUYER')]);
  const showPrices = settings.priceVisibility === 'PUBLIC' || Boolean(buyerSession);
  const page = Math.max(1, Number(params.page ?? '1') || 1);
  const pageSize = 12;

  let categories: Array<{ id: string; slug: string; name: string }> = [];
  let products: Array<{
    id: string;
    slug: string;
    sku: string;
    name: string;
    unit: string;
    moq: number;
    stockQty: number;
    hasMsds: boolean;
    basePrice: string;
    categoryName: string;
    imageUrl: string | null;
  }> = [];
  let totalCount = 0;

  if (isDatabaseConfigured()) {
    try {
      categories = await prisma.category.findMany({
        where: { isActive: true },
        select: { id: true, slug: true, name: true },
        orderBy: { sortOrder: 'asc' },
      });

      const where = {
        isActive: true,
        deletedAt: null,
        ...(params.q?.trim()
          ? {
              OR: [
                { name: { contains: params.q.trim() } },
                { sku: { contains: params.q.trim() } },
              ],
            }
          : {}),
        ...(params.category ? { category: { slug: params.category } } : {}),
        ...(params.sector === 'hotel' ? { forHotel: true } : {}),
        ...(params.sector === 'hospital' ? { forHospital: true } : {}),
        ...(params.msds === '1' ? { hasMsds: true } : {}),
        ...(params.available === '1' ? { stockQty: { gt: 0 } } : {}),
      };

      const orderBy =
        params.sort === 'price_asc'
          ? { basePrice: 'asc' as const }
          : params.sort === 'price_desc'
            ? { basePrice: 'desc' as const }
            : { updatedAt: 'desc' as const };

      const [rows, count] = await Promise.all([
        prisma.product.findMany({
          where,
          include: {
            category: { select: { name: true } },
            images: { orderBy: { sortOrder: 'asc' }, take: 1 },
          },
          orderBy,
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        prisma.product.count({ where }),
      ]);

      totalCount = count;
      products = rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        sku: row.sku,
        name: row.name,
        unit: row.unit,
        moq: row.moq,
        stockQty: row.stockQty,
        hasMsds: row.hasMsds,
        basePrice: row.basePrice.toString(),
        categoryName: row.category.name,
        imageUrl: row.images[0]?.url ?? null,
      }));
    } catch {
      products = [];
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const heading = params.title ?? 'Katalog Produk';
  const subheading =
    params.subtitle ??
    'Telusuri perlengkapan amenities, laundry chemicals, housekeeping chemicals, dan linen sesuai kebutuhan operasional Anda.';

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <StorefrontHeader isLoggedIn={Boolean(buyerSession)} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="border-b border-[#E6E6EB] pb-6">
          <h1 className="text-3xl font-bold tracking-tight text-[#1A1A1A]">{heading}</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#666670]">{subheading}</p>
        </div>

        {/* Filter Toolbar */}
        <form
          method="get"
          action="/catalog"
          className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-[#E6E6EB] bg-[#F8F8FA] p-4 sm:grid-cols-2 lg:grid-cols-6"
        >
          <div className="relative sm:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#666670]"
              aria-hidden="true"
            />
            <input
              type="search"
              name="q"
              defaultValue={params.q ?? ''}
              placeholder="Cari nama produk atau SKU..."
              aria-label="Cari produk"
              className="h-10 w-full rounded-md border border-[#E6E6EB] bg-white pl-9 pr-3 text-sm text-[#1A1A1A] placeholder:text-[#666670]"
            />
          </div>

          <select
            name="category"
            defaultValue={params.category ?? ''}
            aria-label="Filter kategori"
            className="h-10 rounded-md border border-[#E6E6EB] bg-white px-3 text-sm text-[#1A1A1A]"
          >
            <option value="">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
            {categories.length === 0 ? (
              <>
                <option value="amenities">Amenities</option>
                <option value="laundry-chemicals">Laundry Chemicals</option>
                <option value="housekeeping-chemicals">Housekeeping Chemicals</option>
                <option value="linen-hotel-rumah-sakit">Linen Hotel &amp; Rumah Sakit</option>
              </>
            ) : null}
          </select>

          <select
            name="sector"
            defaultValue={params.sector ?? ''}
            aria-label="Filter sektor"
            className="h-10 rounded-md border border-[#E6E6EB] bg-white px-3 text-sm text-[#1A1A1A]"
          >
            <option value="">Semua Sektor</option>
            <option value="hotel">Hotel &amp; Resort</option>
            <option value="hospital">Rumah Sakit &amp; Klinik</option>
          </select>

          <select
            name="sort"
            defaultValue={params.sort ?? ''}
            aria-label="Urutkan produk"
            className="h-10 rounded-md border border-[#E6E6EB] bg-white px-3 text-sm text-[#1A1A1A]"
          >
            <option value="">Terbaru</option>
            <option value="price_asc">Harga Terendah</option>
            <option value="price_desc">Harga Tertinggi</option>
          </select>

          <button
            type="submit"
            className="h-10 rounded-md bg-[#B82026] px-4 text-sm font-medium text-white transition-colors hover:bg-[#8F161B]"
          >
            Terapkan Filter
          </button>
        </form>

        {/* Product Grid or Clean Empty State */}
        {products.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E6E6EB] bg-[#F8F8FA] px-6 py-20 text-center">
            <PackageSearch className="h-10 w-10 text-[#666670]" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-semibold text-[#1A1A1A]">
              Produk belum tersedia pada tampilan ini
            </h2>
            <p className="mt-2 max-w-md text-sm text-[#666670]">
              Saat katalog produk selesai ditambahkan oleh tim Saga Gemilang, seluruh item beserta
              harga grosir bertingkat dan dokumen MSDS akan tampil di sini. Anda tetap dapat
              mengirimkan daftar kebutuhan melalui formulir penawaran.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/rfq"
                className="inline-flex h-10 items-center rounded-md bg-[#B82026] px-5 text-sm font-medium text-white hover:bg-[#8F161B]"
              >
                Minta Penawaran
              </Link>
              <Link
                href="/catalog"
                className="inline-flex h-10 items-center rounded-md border border-[#E6E6EB] bg-white px-5 text-sm font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]"
              >
                Reset Filter
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => (
                <Link
                  key={p.id}
                  href={`/catalog/${p.slug}`}
                  className="group flex flex-col overflow-hidden rounded-xl border border-[#E6E6EB] bg-white transition-transform hover:-translate-y-0.5 hover:shadow-sm"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#F8F8FA]">
                    {p.imageUrl ? (
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-xs text-[#666670]">
                        {p.categoryName}
                      </div>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-xs text-[#666670]">
                      {p.categoryName} · <span className="tabular-nums">{p.sku}</span>
                    </p>
                    <h2 className="mt-1.5 text-base font-semibold text-[#1A1A1A] group-hover:text-[#B82026]">
                      {p.name}
                    </h2>
                    <div className="mt-3 flex items-center gap-2">
                      <SemanticStatusBadge
                        label={p.stockQty > 0 ? 'Tersedia' : 'Stok Habis'}
                        tone={p.stockQty > 0 ? 'success' : 'danger'}
                      />
                      {p.hasMsds ? <SemanticStatusBadge label="MSDS" tone="info" /> : null}
                    </div>
                    <div className="mt-auto flex items-baseline justify-between border-t border-[#E6E6EB] pt-4">
                      {showPrices ? (
                        <p className="tabular-nums whitespace-nowrap text-base font-bold text-[#1A1A1A]">
                          {formatIDR(p.basePrice)}
                          <span className="text-xs font-normal text-[#666670]"> / {p.unit}</span>
                        </p>
                      ) : (
                        <p className="text-xs font-medium text-[#B82026]">Masuk untuk melihat harga</p>
                      )}
                      <span className="tabular-nums whitespace-nowrap text-xs text-[#666670]">
                        MOQ {p.moq}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {totalPages > 1 ? (
              <div className="mt-10 flex items-center justify-center gap-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <Link
                    key={pageNum}
                    href={`/catalog?page=${pageNum}${params.category ? `&category=${params.category}` : ''}${params.q ? `&q=${encodeURIComponent(params.q)}` : ''}`}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-md border text-sm tabular-nums ${
                      pageNum === page
                        ? 'border-[#B82026] bg-[#B82026] text-white'
                        : 'border-[#E6E6EB] bg-white text-[#1A1A1A] hover:bg-[#F8F8FA]'
                    }`}
                  >
                    {pageNum}
                  </Link>
                ))}
              </div>
            ) : null}
          </>
        )}
      </main>

      <StorefrontFooter
        whatsappDigits={settings.whatsappNumber}
        companyAddress={settings.companyAddress}
        companyEmail={settings.companyEmail}
      />
    </div>
  );
}
