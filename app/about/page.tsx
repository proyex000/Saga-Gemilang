import React from 'react';
import Link from 'next/link';
import { StorefrontHeader } from '@/components/storefront/header';
import { StorefrontFooter } from '@/components/storefront/footer';
import { getStoreSettings } from '@/lib/settings';
import { getSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const [settings, buyerSession] = await Promise.all([getStoreSettings(), getSession('BUYER')]);
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <StorefrontHeader isLoggedIn={Boolean(buyerSession)} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <p className="text-sm font-medium text-[#B82026]">Tentang Kami</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#1A1A1A]">
          Saga Gemilang — Hospitality Supplier
        </h1>
        <p className="mt-5 text-base leading-relaxed text-[#666670]">
          Saga Gemilang hadir sebagai mitra pengadaan B2B bagi hotel, resort, vila, rumah sakit,
          klinik, dan commercial laundry di Indonesia. Kami berfokus pada penyediaan perlengkapan
          operasional harian yang rapi, konsisten, dan didukung administrasi pemesanan yang jelas.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-6 border-t border-[#E6E6EB] pt-10 sm:grid-cols-2">
          <div>
            <h2 className="text-base font-semibold text-[#1A1A1A]">Amenities &amp; Linen</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#666670]">
              Perlengkapan kamar tamu dan rangkaian linen hotel maupun rumah sakit dengan standar
              kenyamanan dan ketahanan pakai komersial.
            </p>
          </div>
          <div>
            <h2 className="text-base font-semibold text-[#1A1A1A]">Laundry &amp; Housekeeping Chemicals</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#666670]">
              Rangkaian bahan kimia pembersihan dan pencucian profesional untuk menjaga standar
              kebersihan area publik, kamar tamu, maupun ruang perawatan.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href="/catalog"
            className="inline-flex h-10 items-center rounded-md bg-[#B82026] px-5 text-sm font-medium text-white hover:bg-[#8F161B]"
          >
            Lihat Katalog
          </Link>
          <Link
            href="/contact"
            className="inline-flex h-10 items-center rounded-md border border-[#E6E6EB] px-5 text-sm font-medium text-[#1A1A1A] hover:bg-[#F8F8FA]"
          >
            Hubungi Kami
          </Link>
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
