import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { MessageCircle } from 'lucide-react';
import { PRODUCT_CATEGORIES } from '@/lib/categories';
import { buildWhatsAppUrl, WHATSAPP_DISPLAY } from '@/lib/whatsapp';

export function StorefrontFooter() {
  const waHref = buildWhatsAppUrl(
    'Halo Saga Gemilang, saya ingin menanyakan ketersediaan dan harga produk.',
  );

  return (
    <>
      <footer className="bg-[#141416] text-neutral-300">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
            <div>
              <div className="inline-block rounded-md bg-white px-3 py-2">
                <Image
                  src="/brand/saga-gemilang-logo.svg"
                  alt="Saga Gemilang Hospitality Supplier"
                  width={165}
                  height={33}
                  referrerPolicy="no-referrer"
                  className="h-8 w-auto"
                />
              </div>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-neutral-400">
                Hospitality Supplier untuk kebutuhan amenities, laundry chemicals, housekeeping
                chemicals, dan linen hotel maupun rumah sakit.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white">Kategori Katalog</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-neutral-400">
                {PRODUCT_CATEGORIES.map((cat) => (
                  <li key={cat.slug}>
                    <Link
                      href={`/catalog?category=${cat.slug}`}
                      className="transition-colors hover:text-white"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white">Hubungi Kami</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-neutral-400">
                <li>
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-white transition-colors hover:text-[#FDF2F2]"
                  >
                    <MessageCircle className="h-4 w-4 text-[#B82026]" aria-hidden="true" />
                    <span className="tabular-nums">{WHATSAPP_DISPLAY}</span>
                  </a>
                </li>
                <li>Pemesanan dan pertanyaan dilayani langsung melalui WhatsApp resmi kami.</li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-neutral-400 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} Saga Gemilang — Hospitality Supplier. Seluruh hak dilindungi.</p>
            <Link href="/pekerja/login" className="transition-colors hover:text-white">
              Masuk Pekerja
            </Link>
          </div>
        </div>
      </footer>

      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Hubungi Saga Gemilang melalui WhatsApp"
        className="fixed bottom-5 right-5 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-[#157347] px-4 text-sm font-medium text-white shadow-lg transition-transform hover:scale-[1.03] hover:bg-[#115E3A]"
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </>
  );
}
