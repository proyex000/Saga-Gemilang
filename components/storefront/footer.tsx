import React from 'react';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppUrl, DEFAULT_WHATSAPP_DIGITS, DEFAULT_WHATSAPP_DISPLAY } from '@/lib/settings';

export function StorefrontFooter({
  whatsappDigits = DEFAULT_WHATSAPP_DIGITS,
  whatsappDisplay = DEFAULT_WHATSAPP_DISPLAY,
  companyAddress,
  companyEmail,
}: {
  whatsappDigits?: string;
  whatsappDisplay?: string;
  companyAddress?: string | null;
  companyEmail?: string | null;
}) {
  const waHref = buildWhatsAppUrl(
    whatsappDigits,
    'Halo Saga Gemilang, saya ingin konsultasi pengadaan produk B2B.',
  );

  return (
    <>
      <footer className="bg-[#141416] text-neutral-300">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
            <div className="md:col-span-1">
              <div className="inline-block rounded-md bg-white px-3 py-2">
                <img
                  src="/brand/saga-gemilang-logo.svg"
                  alt="Saga Gemilang Hospitality Supplier"
                  className="h-8 w-auto"
                />
              </div>
              <p className="mt-4 max-w-xs text-sm leading-relaxed text-neutral-400">
                Pemasok B2B kebutuhan amenities, laundry chemicals, housekeeping chemicals, dan linen
                untuk hotel, resort, vila, rumah sakit, klinik, serta commercial laundry di Indonesia.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white">Lini Produk</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-neutral-400">
                <li>
                  <Link href="/catalog?category=amenities" className="transition-colors hover:text-white">
                    Amenities
                  </Link>
                </li>
                <li>
                  <Link href="/catalog?category=laundry-chemicals" className="transition-colors hover:text-white">
                    Laundry Chemicals
                  </Link>
                </li>
                <li>
                  <Link href="/catalog?category=housekeeping-chemicals" className="transition-colors hover:text-white">
                    Housekeeping Chemicals
                  </Link>
                </li>
                <li>
                  <Link href="/catalog?category=linen-hotel-rumah-sakit" className="transition-colors hover:text-white">
                    Linen Hotel &amp; Rumah Sakit
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white">Perusahaan &amp; Bantuan</h3>
              <ul className="mt-4 space-y-2.5 text-sm text-neutral-400">
                <li>
                  <Link href="/solutions/hotel" className="transition-colors hover:text-white">
                    Solusi Hotel &amp; Resort
                  </Link>
                </li>
                <li>
                  <Link href="/solutions/hospital" className="transition-colors hover:text-white">
                    Solusi Rumah Sakit &amp; Klinik
                  </Link>
                </li>
                <li>
                  <Link href="/rfq" className="transition-colors hover:text-white">
                    Minta Penawaran Harga
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="transition-colors hover:text-white">
                    Tentang Kami
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="transition-colors hover:text-white">
                    Kontak
                  </Link>
                </li>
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
                    <span className="tabular-nums">{whatsappDisplay}</span>
                  </a>
                </li>
                {companyEmail ? <li>{companyEmail}</li> : <li>Email: Dikonfirmasi Admin</li>}
                {companyAddress ? (
                  <li className="leading-relaxed">{companyAddress}</li>
                ) : (
                  <li>Alamat Kantor &amp; Gudang: Dikonfirmasi melalui WhatsApp</li>
                )}
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-neutral-400 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} Saga Gemilang — Hospitality Supplier. Seluruh hak dilindungi.</p>
            <div className="flex items-center gap-6">
              <Link href="/privacy-policy" className="transition-colors hover:text-white">
                Kebijakan Privasi
              </Link>
              <Link href="/terms" className="transition-colors hover:text-white">
                Syarat &amp; Ketentuan
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Konsultasi melalui WhatsApp Saga Gemilang"
        className="fixed bottom-5 right-5 z-30 inline-flex h-12 items-center gap-2 rounded-full bg-[#157347] px-4 text-sm font-medium text-white shadow-lg transition-transform hover:scale-[1.03] hover:bg-[#115E3A]"
      >
        <MessageCircle className="h-5 w-5" aria-hidden="true" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </>
  );
}
