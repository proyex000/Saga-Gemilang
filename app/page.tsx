import React from 'react';
import Link from 'next/link';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { CustomerFaqSection, SectorToggleSection } from '@/components/storefront/home-interactive';
import { buildWhatsAppUrl, DEFAULT_WHATSAPP_DISPLAY, getStoreSettings } from '@/lib/settings';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const CATEGORIES = [
  {
    slug: 'amenities',
    title: 'Amenities',
    desc: 'Sabun, sampo, dental kit, shower cap, slipper, comb, dan vanity kit kamar.',
    image: '/images/category-amenities.jpg',
    alt: 'Koleksi produk amenities kamar hotel',
  },
  {
    slug: 'laundry-chemicals',
    title: 'Laundry Chemicals',
    desc: 'Detergent, alkali, emulsifier, bleach, softener, neutralizer, dan spotting agent.',
    image: '/images/category-laundry.jpg',
    alt: 'Jerigen laundry chemicals komersial',
  },
  {
    slug: 'housekeeping-chemicals',
    title: 'Housekeeping Chemicals',
    desc: 'Pembersih lantai, kaca, toilet, disinfektan, scale remover, dan sanitizer.',
    image: '/images/category-housekeeping.jpg',
    alt: 'Botol pembersih dan disinfektan housekeeping',
  },
  {
    slug: 'linen-hotel-rumah-sakit',
    title: 'Linen Hotel & Rumah Sakit',
    desc: 'Bed sheet, sarung bantal, duvet cover, handuk, bathrobe, dan linen perawatan.',
    image: '/images/category-linen.jpg',
    alt: 'Tumpukan linen putih hotel dan rumah sakit',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Pilih Produk atau Ajukan RFQ',
    desc: 'Telusuri katalog produk dan harga grosir bertingkat, atau kirim daftar kebutuhan melalui halaman Penawaran.',
  },
  {
    num: '02',
    title: 'Lengkapi Profil B2B',
    desc: 'Daftarkan nama perusahaan, kontak PIC, alamat pengiriman, serta kebutuhan faktur pajak Anda.',
  },
  {
    num: '03',
    title: 'Konfirmasi Ongkir & Pembayaran',
    desc: 'Tim kami mengonfirmasi biaya pengiriman sebelum Anda mentransfer pembayaran dan mengunggah bukti transfer.',
  },
  {
    num: '04',
    title: 'Pengiriman & Dokumen Resmi',
    desc: 'Pesanan dikirim beserta surat jalan, invoice resmi, dan opsi unduh faktur pajak dari akun Anda.',
  },
];

export default async function HomePage() {
  const [settings, buyerSession] = await Promise.all([getStoreSettings(), getSession('BUYER')]);
  const waHref = buildWhatsAppUrl(
    settings.whatsappNumber,
    'Halo Saga Gemilang, saya ingin konsultasi pengadaan produk hospitality/medis.',
  );

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <StorefrontHeader isLoggedIn={Boolean(buyerSession)} />

      <main className="flex-1">
        {/* Hero Split Section */}
        <section className="bg-white">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-16">
            <div className="flex flex-col justify-center lg:col-span-5">
              <p className="text-sm font-medium text-[#B82026]">Hospitality Supplier</p>
              <h1 className="mt-3 text-4xl font-bold tracking-tight text-[#1A1A1A] sm:text-5xl lg:leading-[1.12]">
                Pengadaan terpadu untuk hotel dan fasilitas kesehatan
              </h1>
              <p className="mt-5 max-w-lg text-base leading-relaxed text-[#666670]">
                Solusi suplai amenities, laundry chemicals, housekeeping chemicals, serta linen
                hotel dan rumah sakit dalam satu alur pemesanan B2B yang rapi dan transparan.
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
                  Konsultasi WhatsApp
                </a>
              </div>
            </div>

            <div className="relative min-h-[300px] overflow-hidden rounded-xl border border-[#E6E6EB] bg-[#F8F8FA] lg:col-span-7 lg:min-h-[440px]">
              <img
                src="/images/hero-hospitality.jpg"
                alt="Handuk putih dan linen hotel tersusun rapi di ruangan minimalis"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Value Points Row below hero split — zero fabricated stats */}
          <div className="border-y border-[#E6E6EB] bg-[#F8F8FA]">
            <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-[#E6E6EB] px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:divide-x lg:divide-y-0 lg:px-8">
              <div className="py-6 lg:pr-6">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">Fokus Kebutuhan B2B</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#666670]">
                  Dirancang untuk hotel, resort, vila, rumah sakit, klinik, dan commercial laundry.
                </p>
              </div>
              <div className="py-6 lg:px-6">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">Harga Bertingkat Jelas</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#666670]">
                  Skema harga grosir otomatis tertera pada halaman detail produk sesuai volume.
                </p>
              </div>
              <div className="py-6 lg:px-6">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">Dokumen Pengadaan Resmi</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#666670]">
                  Tersedia ringkasan PO, invoice, surat jalan, serta opsi pengajuan Faktur Pajak.
                </p>
              </div>
              <div className="py-6 lg:pl-6">
                <h2 className="text-sm font-semibold text-[#1A1A1A]">Dukungan Langsung</h2>
                <p className="mt-1 text-xs leading-relaxed text-[#666670]">
                  Tim responsif siap membantu melalui formulir penawaran atau WhatsApp resmi.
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
                Empat kategori perlengkapan operasional yang mendukung standar kebersihan dan layanan.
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
            {CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/catalog?category=${cat.slug}`}
                className="group flex flex-col overflow-hidden rounded-xl border border-[#E6E6EB] bg-white transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#F8F8FA]">
                  <img
                    src={cat.image}
                    alt={cat.alt}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-base font-semibold text-[#1A1A1A] group-hover:text-[#B82026]">
                    {cat.title}
                  </h3>
                  <p className="mt-2 flex-1 text-xs leading-relaxed text-[#666670]">{cat.desc}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#1A1A1A] group-hover:text-[#B82026]">
                    Jelajahi
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Hotel vs Rumah Sakit Toggle */}
        <SectorToggleSection />

        {/* 4-Step B2B Ordering Flow */}
        <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight text-[#1A1A1A] sm:text-3xl">
              Alur pemesanan B2B dalam empat langkah
            </h2>
            <p className="mt-2 text-sm text-[#666670]">
              Dirancang agar proses pembelian perusahaan tetap cepat, terdokumentasi, dan mudah
              dipantau.
            </p>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-8 border-t border-[#E6E6EB] pt-10 sm:grid-cols-2 lg:grid-cols-4">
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
              href="/rfq"
              className="inline-flex h-10 items-center justify-center rounded-md bg-[#B82026] px-5 text-sm font-medium text-white transition-colors hover:bg-[#8F161B]"
            >
              Minta Penawaran
            </Link>
            <Link
              href="/register"
              className="inline-flex h-10 items-center justify-center rounded-md border border-[#E6E6EB] bg-white px-5 text-sm font-medium text-[#1A1A1A] transition-colors hover:bg-[#F8F8FA]"
            >
              Daftar Akun B2B
            </Link>
          </div>
        </section>

        {/* Customer FAQ */}
        <CustomerFaqSection />
      </main>

      <StorefrontFooter
        whatsappDigits={settings.whatsappNumber}
        whatsappDisplay={DEFAULT_WHATSAPP_DISPLAY}
        companyAddress={settings.companyAddress}
        companyEmail={settings.companyEmail}
      />
    </div>
  );
}
