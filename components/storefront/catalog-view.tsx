import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { MessageCircle, PackageSearch, Search } from 'lucide-react';
import { PRODUCT_CATEGORIES } from '@/lib/categories';
import { formatIDR } from '@/lib/domain/money';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { buildProductWhatsAppUrl, buildWhatsAppUrl } from '@/lib/whatsapp';
import { StorefrontHeader } from './header';
import { StorefrontFooter } from './footer';

interface CatalogParams {
  q?: string;
  category?: string;
  sort?: string;
  page?: string;
}

export async function CatalogPageContent(params: CatalogParams) {
  const page = Math.max(1, Number(params.page ?? '1') || 1);
  const pageSize = 12;

  let products: Array<{
    id: string;
    slug: string;
    name: string;
    unit: string;
    price: string;
    categoryName: string;
    imageUrl: string | null;
  }> = [];
  let totalCount = 0;

  if (isDatabaseConfigured()) {
    try {
      const where = {
        isActive: true,
        deletedAt: null,
        ...(params.q?.trim() ? { name: { contains: params.q.trim() } } : {}),
        ...(params.category ? { category: { slug: params.category } } : {}),
      };

      const orderBy =
        params.sort === 'price_asc'
          ? { price: 'asc' as const }
          : params.sort === 'price_desc'
            ? { price: 'desc' as const }
            : params.sort === 'name_asc'
              ? { name: 'asc' as const }
              : { createdAt: 'desc' as const };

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
        name: row.name,
        unit: row.unit,
        price: row.price.toString(),
        categoryName: row.category.name,
        imageUrl: row.images[0]?.url ?? null,
      }));
    } catch {
      products = [];
    }
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const fallbackWa = buildWhatsAppUrl(
    'Halo Saga Gemilang, saya ingin menanyakan daftar barang dan harga terbaru.',
  );

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <StorefrontHeader />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="border-b border-[#E6E6EB] pb-6">
          <h1 className="text-3xl font-bold tracking-tight text-[#1A1A1A]">Katalog Produk</h1>
          <p className="mt-2 max-w-2xl text-sm text-[#666670]">
            Lihat koleksi barang lengkap dengan foto dan harga satuan. Hubungi kami langsung melalui
            WhatsApp untuk ketersediaan stok atau pemesanan.
          </p>
        </div>

        {/* Filter Toolbar */}
        <form
          method="get"
          action="/catalog"
          className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-[#E6E6EB] bg-[#F8F8FA] p-4 sm:grid-cols-2 lg:grid-cols-5"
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
              placeholder="Cari nama barang..."
              aria-label="Cari barang"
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
            {PRODUCT_CATEGORIES.map((cat) => (
              <option key={cat.slug} value={cat.slug}>
                {cat.name}
              </option>
            ))}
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
            <option value="name_asc">Nama A–Z</option>
          </select>

          <button
            type="submit"
            className="h-10 rounded-md bg-[#B82026] px-4 text-sm font-medium text-white transition-colors hover:bg-[#8F161B]"
          >
            Terapkan
          </button>
        </form>

        {/* Product Grid or Clean Empty State */}
        {products.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E6E6EB] bg-[#F8F8FA] px-6 py-20 text-center">
            <PackageSearch className="h-10 w-10 text-[#666670]" aria-hidden="true" />
            <h2 className="mt-4 text-lg font-semibold text-[#1A1A1A]">
              Belum ada barang pada tampilan ini
            </h2>
            <p className="mt-2 max-w-md text-sm text-[#666670]">
              Setelah barang ditambahkan oleh tim Saga Gemilang, foto dan harganya akan langsung
              tampil di sini. Anda tetap dapat menanyakan ketersediaan barang melalui WhatsApp.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <a
                href={fallbackWa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#B82026] px-5 text-sm font-medium text-white hover:bg-[#8F161B]"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Hubungi WhatsApp
              </a>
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
              {products.map((p) => {
                const formattedPrice = formatIDR(p.price);
                const waUrl = buildProductWhatsAppUrl({
                  name: p.name,
                  priceFormatted: formattedPrice,
                  unit: p.unit,
                  slug: p.slug,
                });
                return (
                  <div
                    key={p.id}
                    className="group flex flex-col overflow-hidden rounded-xl border border-[#E6E6EB] bg-white transition-transform hover:-translate-y-0.5 hover:shadow-sm"
                  >
                    <Link
                      href={`/catalog/${p.slug}`}
                      className="relative aspect-[4/3] overflow-hidden bg-[#F8F8FA]"
                    >
                      {p.imageUrl ? (
                        <Image
                          src={p.imageUrl}
                          alt={p.name}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          referrerPolicy="no-referrer"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-xs text-[#666670]">
                          {p.categoryName}
                        </div>
                      )}
                    </Link>
                    <div className="flex flex-1 flex-col p-5">
                      <p className="text-xs text-[#666670]">{p.categoryName}</p>
                      <Link
                        href={`/catalog/${p.slug}`}
                        className="mt-1.5 text-base font-semibold text-[#1A1A1A] group-hover:text-[#B82026]"
                      >
                        {p.name}
                      </Link>
                      <div className="mt-auto border-t border-[#E6E6EB] pt-4">
                        <p className="tabular-nums whitespace-nowrap text-lg font-bold text-[#1A1A1A]">
                          {formattedPrice}
                          <span className="text-xs font-normal text-[#666670]"> / {p.unit}</span>
                        </p>
                        <div className="mt-3 flex items-center gap-2">
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md bg-[#157347] px-3 text-xs font-medium text-white transition-colors hover:bg-[#115E3A]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Pesan via WhatsApp
                          </a>
                          <Link
                            href={`/catalog/${p.slug}`}
                            className="inline-flex h-9 items-center justify-center rounded-md border border-[#E6E6EB] bg-white px-3 text-xs font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]"
                          >
                            Detail
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {totalPages > 1 ? (
              <div className="mt-10 flex items-center justify-center gap-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                  const qs = new URLSearchParams();
                  qs.set('page', String(pageNum));
                  if (params.category) qs.set('category', params.category);
                  if (params.q) qs.set('q', params.q);
                  if (params.sort) qs.set('sort', params.sort);
                  return (
                    <Link
                      key={pageNum}
                      href={`/catalog?${qs.toString()}`}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-md border text-sm tabular-nums ${
                        pageNum === page
                          ? 'border-[#B82026] bg-[#B82026] text-white'
                          : 'border-[#E6E6EB] bg-white text-[#1A1A1A] hover:bg-[#F8F8FA]'
                      }`}
                    >
                      {pageNum}
                    </Link>
                  );
                })}
              </div>
            ) : null}
          </>
        )}
      </main>

      <StorefrontFooter />
    </div>
  );
}
