'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type SectorKey = 'hotel' | 'hospital';

const SECTOR_CONTENT: Record<
  SectorKey,
  {
    headline: string;
    description: string;
    items: Array<{ title: string; detail: string }>;
    ctaLabel: string;
    ctaHref: string;
    imageSrc: string;
    imageAlt: string;
  }
> = {
  hotel: {
    headline: 'Kenyamanan kamar dan operasional housekeeping yang rapi',
    description:
      'Suplai rutin untuk hotel, resort, dan vila—mulai dari perlengkapan kamar tamu hingga bahan kimia laundry dan linen.',
    items: [
      {
        title: 'Guest Amenities',
        detail: 'Sabun, sampo, dental kit, shower cap, slipper, comb, dan vanity kit siap pakai.',
      },
      {
        title: 'Laundry & Housekeeping',
        detail: 'Detergent, alkali, softener, pembersih kaca, pembersih lantai, dan pengharum ruangan.',
      },
      {
        title: 'Linen Hotel',
        detail: 'Bed sheet, sarung bantal, duvet cover, handuk mandi, handuk wajah, bathrobe, dan bath mat.',
      },
    ],
    ctaLabel: 'Lihat Katalog Amenities',
    ctaHref: '/catalog?category=amenities',
    imageSrc: '/images/category-amenities.jpg',
    imageAlt: 'Perlengkapan amenities kamar hotel',
  },
  hospital: {
    headline: 'Standar kebersihan klinis dan linen perawatan yang terukur',
    description:
      'Kebutuhan operasional untuk rumah sakit, klinik, dan commercial laundry dengan pilihan produk kebersihan serta linen perawatan.',
    items: [
      {
        title: 'Disinfektan & Sanitasi',
        detail: 'Pembersih lantai, pembersih toilet, disinfektan, scale remover, dan sanitizer.',
      },
      {
        title: 'Laundry Komersial',
        detail: 'Detergent, emulsifier, oxygen/chlorine bleach, neutralizer/sour, dan spotting agent.',
      },
      {
        title: 'Linen Rumah Sakit',
        detail: 'Sprei, selimut, sarung bantal, dan linen kebutuhan pasien maupun ruang tindakan.',
      },
    ],
    ctaLabel: 'Lihat Katalog Housekeeping',
    ctaHref: '/catalog?category=housekeeping-chemicals',
    imageSrc: '/images/category-housekeeping.jpg',
    imageAlt: 'Peralatan pembersih dan disinfektan rumah sakit',
  },
};

export function SectorToggleSection() {
  const [sector, setSector] = useState<SectorKey>('hotel');
  const active = SECTOR_CONTENT[sector];

  return (
    <section className="border-t border-[#E6E6EB] bg-[#F8F8FA] py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <div className="max-w-xl">
            <h2 className="text-2xl font-bold tracking-tight text-[#1A1A1A] sm:text-3xl">
              Pilihan produk sesuai sektor Anda
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#666670] sm:text-base">
              Pilih sektor industri untuk melihat kebutuhan yang biasa digunakan di properti Anda.
            </p>
          </div>
          <div
            role="tablist"
            aria-label="Pilih sektor industri"
            className="inline-flex rounded-lg border border-[#E6E6EB] bg-white p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={sector === 'hotel'}
              onClick={() => setSector('hotel')}
              className={`whitespace-nowrap shrink-0 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                sector === 'hotel'
                  ? 'bg-[#B82026] text-white'
                  : 'text-[#666670] hover:text-[#1A1A1A]'
              }`}
            >
              Hotel &amp; Resort
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={sector === 'hospital'}
              onClick={() => setSector('hospital')}
              className={`whitespace-nowrap shrink-0 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                sector === 'hospital'
                  ? 'bg-[#B82026] text-white'
                  : 'text-[#666670] hover:text-[#1A1A1A]'
              }`}
            >
              Rumah Sakit &amp; Klinik
            </button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={sector}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="mt-10 grid grid-cols-1 items-stretch gap-8 overflow-hidden rounded-xl border border-[#E6E6EB] bg-white lg:grid-cols-12"
          >
            <div className="relative min-h-[280px] bg-[#F8F8FA] lg:col-span-5">
              <Image
                src={active.imageSrc}
                alt={active.imageAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                referrerPolicy="no-referrer"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-7">
              <div>
                <h3 className="text-xl font-bold text-[#1A1A1A] sm:text-2xl">{active.headline}</h3>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#666670]">
                  {active.description}
                </p>
                <div className="mt-8 grid grid-cols-1 gap-6 border-t border-[#E6E6EB] pt-6 sm:grid-cols-3">
                  {active.items.map((item) => (
                    <div key={item.title}>
                      <h4 className="text-sm font-semibold text-[#1A1A1A]">{item.title}</h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#666670]">{item.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-8">
                <Link
                  href={active.ctaHref}
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-[#1A1A1A] px-5 text-sm font-medium text-white transition-colors hover:bg-[#2E2E32]"
                >
                  {active.ctaLabel}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

const FAQ_ITEMS = [
  {
    q: 'Bagaimana cara memesan barang dari katalog Saga Gemilang?',
    a: 'Pilih barang yang Anda butuhkan di halaman Katalog, lalu tekan tombol Hubungi via WhatsApp. Pesan akan terisi otomatis dengan nama produk dan harga katalog agar pemesanan lebih cepat.',
  },
  {
    q: 'Apakah harga yang tampil di katalog sudah pasti?',
    a: 'Harga satuan yang tertera menjadi acuan katalog kami. Untuk pembelian jumlah besar, ketersediaan stok, dan biaya pengiriman, silakan konfirmasi langsung melalui WhatsApp.',
  },
  {
    q: 'Apakah perlu membuat akun untuk melihat katalog dan harga?',
    a: 'Tidak perlu. Seluruh pengunjung dapat langsung melihat daftar barang, foto, dan harga di halaman Katalog lalu menghubungi kami melalui WhatsApp.',
  },
  {
    q: 'Bagaimana informasi pengiriman dan pembayaran dikonfirmasi?',
    a: 'Seluruh detail pengiriman, jadwal kirim, serta instruksi pembayaran akan dikonfirmasi langsung oleh tim Saga Gemilang melalui WhatsApp resmi kami.',
  },
];

export function CustomerFaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section className="border-t border-[#E6E6EB] bg-white py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold tracking-tight text-[#1A1A1A] sm:text-3xl">
            Pertanyaan yang sering diajukan
          </h2>
          <p className="mt-2 text-sm text-[#666670]">
            Informasi singkat seputar katalog produk dan pemesanan melalui WhatsApp.
          </p>
        </div>

        <div className="mt-10 divide-y divide-[#E6E6EB] border-y border-[#E6E6EB]">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 py-5 text-left"
                >
                  <span className="text-sm font-semibold text-[#1A1A1A] sm:text-base">{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#666670] transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden"
                    >
                      <p className="pb-5 text-sm leading-relaxed text-[#666670]">{item.a}</p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
