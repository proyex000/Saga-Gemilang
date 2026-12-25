import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { CustomerFaqSection, SectorToggleSection } from '@/components/storefront/home-interactive';
import { PRODUCT_CATEGORIES } from '@/lib/categories';
import { formatIDR } from '@/lib/domain/money';
import { isDatabaseConfigured, prisma } from '@/lib/prisma';
import { buildProductWhatsAppUrl, buildWhatsAppUrl } from '@/lib/whatsapp';

export const dynamic = 'force-dynamic';

const STEPS = [
  {
    num: '01',
    title: 'Telusuri Katalog',
    desc: 'Lihat daftar barang beserta foto, kategori, satuan, dan harga katalog yang tersedia.',
  },
  {
    num: '02',
    title: 'Klik Hubungi WhatsApp',
    desc: 'Jika tertarik dengan barang tertentu, tekan tombol WhatsApp—nama dan harga barang akan terisi otomatis.',
  },
  {
    num: '03',
    title: 'Konfirmasi & Pengiriman',
    desc: 'Tim Saga Gemilang akan mengonfirmasi stok, jumlah pesanan, ongkos kirim, dan detail pembayaran langsung via WhatsApp.',
  },
];

export default async function HomePage() {
  const waHref = buildWhatsAppUrl(
    'Halo Saga Gemilang, saya ingin menanyakan produk dan daftar harga.',
  );

  let latestProducts: Array<{
    id: string;
    slug: string;
    name: string;
    unit: string;
    price: string;
    categoryName: string;
    imageUrl: string | null;
  }> = [];

  if (isDatabaseConfigured()) {
    try {
      const rows = await prisma.product.findMany({
        where: { isActive: true, deletedAt: null },
        include: {
          category: { select: { name: true } },
          images: { orderBy: { sortOrder: 'asc' }, take: 1 },
        },
        orderBy: { createdAt: 'desc' },
        take: 4,
      });
      latestProducts = rows.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        unit: row.unit,
        price: row.price.toString(),
        categoryName: row.category.name,
        imageUrl: row.images[0]?.url ?? null,
      }));
    } catch {
      latestProducts = [];
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <StorefrontHeader />

      <main className="flex-1">
        {/* Hero Split Section */}
        <section className="bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
            <div className="flex flex-col justify-center lg:col-span-5">
              <p className="text-sm font-medium text-[#B82026]">Hospitality Supplier</p>
              <h1 className="mt-3 text-4xl font-bold tracking-tight text-[#1A1A1A] sm:text-5xl lg:leading-[1.12]">
                Perlengkapan hotel dan fasilitas kesehatan dalam satu katalog
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-[#666670]">
                Jelajahi produk amenities, laundry chemicals, housekeeping chemicals, serta linen
                hotel dan rumah sakit lengkap dengan foto dan harga. Tertarik? Hubungi kami langsung
                melalui WhatsApp.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/catalog"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-[#B82026] px-6 text-sm font-medium text-white transition-colors hover:bg-[#8F161B]"
                >
                  Lihat Katalog
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-[#E6E6EB] bg-white px-5 text-sm font-medium text-[#1A1A1A] transition-colors hover:bg-[#F8F8FA]"
                >
                  <MessageCircle className="h-4 w-4 text-[#157347]" aria-hidden="true" />
                  Hubungi WhatsApp
                </a>
              </div>
            </div>

            <div className="relative min-h-[300px] overflow-hidden rounded-xl border border-[#E6E6EB] bg-[#F8F8FA] lg:col-span-7 lg:min-h-[440px]">
              <Image
                src="/images/hero-hospitality.jpg"
                alt="Handuk putih dan linen hotel tersusun rapi di ruangan minimalis"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 58vw"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </div>
          </div>

          <div className="border-y border-[#E6E6EB] bg-[#F8F8FA]">
            <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-[#E6E6EB] px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:divide-x lg:divide-y-0 lg:px-8">
              <div className="py-6 lg:pr-6">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">Kebutuhan B2B</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#666670]">
                  Untuk hotel, resort, vila, rumah sakit, klinik, dan commercial laundry.
                </p>
              </div>
              <div className="py-6 lg:px-6">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">Foto &amp; Harga Jelas</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#666670]">
                  Setiap barang di katalog menampilkan foto asli, satuan, dan harga rupiah.
                </p>
              </div>
              <div className="py-6 lg:px-6">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">Tanpa Ribet Daftar</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#666670]">
                  Langsung lihat seluruh koleksi barang tanpa perlu login atau membuat akun.
                </p>
              </div>
              <div className="py-6 lg:pl-6">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">Respon via WhatsApp</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#666670]">
                  Tanya stok, nego jumlah, dan pemesanan ditangani langsung melalui WhatsApp resmi.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Category Cards */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#1A1A1A] sm:text-3xl">
                Lini produk utama
              </h2>
              <p className="mt-2 text-sm text-[#666670]">
                Empat kategori perlengkapan operasional untuk standar kebersihan dan kenyamanan.
              </p>
            </div>
            <Link
              href="/catalog"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B82026] hover:text-[#8F161B]"
            >
              Semua produk
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PRODUCT_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/catalog?category=${cat.slug}`}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#E6E6EB] bg-white transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#F8F8FA]">
                  <Image
                    src={cat.image}
                    alt={cat.alt}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    referrerPolicy="no-referrer"
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-base font-semibold text-[#1A1A1A] group-hover:text-[#B82026]">
                    {cat.name}
                  </h3>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-[#666670]">
                    {cat.description}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#1A1A1A] group-hover:text-[#B82026]">
                    Lihat barang
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Latest Products from DB (only shown when real products exist) */}
        {latestProducts.length > 0 ? (
          <section className="border-t border-[#E6E6EB] bg-white py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-[#1A1A1A] sm:text-3xl">
                    Produk terbaru di katalog
                  </h2>
                  <p className="mt-2 text-sm text-[#666670]">
                    Barang yang baru ditambahkan beserta harga satuan terkini.
                  </p>
                </div>
                <Link
                  href="/catalog"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-[#B82026] hover:text-[#8F161B]"
                >
                  Lihat seluruh katalog
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {latestProducts.map((p) => {
                  const formattedPrice = formatIDR(p.price);
                  const productWa = buildProductWhatsAppUrl({
                    name: p.name,
                    priceFormatted: formattedPrice,
                    unit: p.unit,
                    slug: p.slug,
                  });
                  return (
                    <div
                      key={p.id}
                      className="flex flex-col overflow-hidden rounded-xl border border-[#E6E6EB] bg-white"
                    >
                      <Link href={`/catalog/${p.slug}`} className="relative aspect-[4/3] overflow-hidden bg-[#F8F8FA]">
                        {p.imageUrl ? (
                          <Image
                            src={p.imageUrl}
                            alt={p.name}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                            referrerPolicy="no-referrer"
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-xs text-[#666670]">
                            {p.categoryName}
                          </div>
                        )}
                      </Link>
                      <div className="flex flex-1 flex-col p-4">
                        <p className="text-xs text-[#666670]">{p.categoryName}</p>
                        <Link
                          href={`/catalog/${p.slug}`}
                          className="mt-1 text-sm font-semibold text-[#1A1A1A] hover:text-[#B82026]"
                        >
                          {p.name}
                        </Link>
                        <p className="mt-3 tabular-nums whitespace-nowrap text-base font-bold text-[#1A1A1A]">
                          {formattedPrice}
                          <span className="text-xs font-normal text-[#666670]"> / {p.unit}</span>
                        </p>
                        <a
                          href={productWa}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-4 inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-[#E6E6EB] bg-white px-3 text-xs font-medium text-[#157347] transition-colors hover:bg-[#EBF7F1]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Tanya via WhatsApp
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        ) : null}

        {/* Hotel vs Rumah Sakit Toggle */}
        <SectorToggleSection />

        {/* 3-Step Simple WhatsApp Flow */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight text-[#1A1A1A] sm:text-3xl">
              Cara pemesanan mudah via WhatsApp
            </h2>
            <p className="mt-2 text-sm text-[#666670]">
              Tidak perlu membuat akun—pilih barang dari katalog lalu langsung hubungi tim kami.
            </p>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-8 border-t border-[#E6E6EB] pt-10 md:grid-cols-3">
            {STEPS.map((step) => (
              <div key={step.num}>
                <p className="tabular-nums text-sm font-semibold text-[#B82026]">{step.num}</p>
                <h3 className="mt-2 text-base font-semibold text-[#1A1A1A]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#666670]">{step.desc}</p>
              </div>
            ))}
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-3">
            <Link
              href="/catalog"
              className="inline-flex h-10 items-center justify-center rounded-md bg-[#B82026] px-5 text-sm font-medium text-white transition-colors hover:bg-[#8F161B]"
            >
              Jelajahi Katalog
            </Link>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[#E6E6EB] bg-white px-5 text-sm font-medium text-[#1A1A1A] transition-colors hover:bg-[#F8F8FA]"
            >
              <MessageCircle className="h-4 w-4 text-[#157347]" aria-hidden="true" />
              Chat WhatsApp
            </a>
          </div>
        </section>

        <CustomerFaqSection />
      </main>

      <StorefrontFooter />
    </div>
  );
}
